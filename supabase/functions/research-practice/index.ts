// ============================================================================
// research-practice — AI research assistant for clinic enrichment
//
// POST body (one of):
//   { "id": "<practice uuid>" }            research one practice
//   { "slug": "tamarack-dental" }          research one practice by slug
//   { "ids": ["<uuid>", ...] }             research a list (max `max` per call)
//   { "limit": 2 }                         research the N stalest active practices
// Optional: { "mode": "quick" }  half research (~60-90s): phone, email,
//   address, practice details (type/opened/operatories/staff/NPI/specialties),
//   ownership/DSO, and website/PMS provider. Default "full" does everything
//   (hours, billing, reviews, team names, access, ...).
// Optional: { "max": 2 }  hard cap per invocation (default 2, ceiling 4) —
//   an Opus research pass takes 1–3 min and the Edge runtime wall clock is
//   ~400s, so bigger sweeps happen across repeated invocations (cron).
//
// Responds 202 immediately with the queued run ids; the research itself runs
// in the background (EdgeRuntime.waitUntil), so neither curl nor pg_cron ever
// waits on a gateway timeout. Watch progress in public.research_runs — every
// run logs raw notes, extracted JSON, fields written, tokens, and errors.
//
// Auth: x-research-key header must match the RESEARCH_SECRET env var.
// ============================================================================

// Pinned: the version scripts/research.ts tested these settings with.
import Anthropic from "npm:@anthropic-ai/sdk@0.116.0";
import { zodOutputFormat } from "npm:@anthropic-ai/sdk@0.116.0/helpers/zod";
// The v4 API of the zod package the SDK itself resolves (3.25.76 ships v4 at
// /v4): zodOutputFormat builds the JSON Schema with zod v4, and a schema built
// with the v3 API fails there with "Cannot read properties of undefined
// (reading 'def')".
import { z } from "npm:zod@3.25.76/v4";
import { createClient } from "npm:@supabase/supabase-js@2";

// Claude Opus 5.5: the current Opus, $4 / $20 per million tokens (Opus 5 was
// $5 / $25). Its thinking is always on and its effort defaults to medium, so
// every call below sets effort explicitly.
const MODEL = "claude-opus-5-5";

// Research effort per mode. Quick is the focused lookup: low effort, which in
// testing (scripts/research.ts, 5 clinics) cost $0.08 to $0.17 a clinic but
// read little past the homepage. Full is the thorough pass: medium, the
// effort the full research has always run at; high was not tested.
const RESEARCH_EFFORT = { quick: "low", full: "medium" } as const;
// Extraction only transcribes the notes into the schema: low in both modes.
const EXTRACT_EFFORT = "low";

// Caps the text read from each fetched page: fetched page text was most of
// the input-token bill before this cap (scripts/research.ts).
const FETCH_MAX_CONTENT_TOKENS = 12_000;

// Server-side refusal fallback: if a safety classifier declines the research
// request, the API reruns it on a fallback model inside the same call.
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

// ---------------------------------------------------------------------------
// Extraction schema — every scalar carries per-field confidence + source_url
// ---------------------------------------------------------------------------
const Conf = z.enum(["confirmed", "estimated", "inferred", "unverified"]);
const FStr = z.object({ value: z.string().nullable(), confidence: Conf, source_url: z.string().nullable() });
const FInt = z.object({ value: z.number().int().nullable(), confidence: Conf, source_url: z.string().nullable() });
const FBool = z.object({ value: z.boolean().nullable(), confidence: Conf, source_url: z.string().nullable() });
const FArr = z.object({ value: z.array(z.string()).nullable(), confidence: Conf, source_url: z.string().nullable() });

const Extraction = z.object({
  phone: FStr, email: FStr, fax: FStr, booking_url: FStr, website: FStr,
  address_line1: FStr, address_line2: FStr, postal_code: FStr, address_normalized: FStr,
  npi: FStr,
  practice_type: z.object({
    value: z.enum(["general", "specialty", "multi-specialty"]).nullable(),
    confidence: Conf, source_url: z.string().nullable(),
  }),
  opened_year: FInt, operatory_count: FInt,
  provider_count_dentists: FInt, provider_count_hygienists: FInt,
  provider_count_assistants: FInt, provider_count_admin: FInt, staff_count: FInt,
  specialties: FArr,       // 'ortho','pedo','endo','perio','oral_surgery'
  services: FArr,          // 'invisalign','implants','sedation','emergency','whitening',...
  languages: FArr,
  insurance_plans: FArr,
  accepting_new_patients: FBool, accepts_walk_ins: FBool,
  wheelchair_accessible: FBool, transit_accessible: FBool,
  parking_type: FStr,      // 'free_lot','street','paid','none'
  direct_billing: FBool, cdcp_participating: FBool,
  fee_guide_aligned: FBool, published_pricing: FBool,
  open_evenings: FBool, open_saturdays: FBool, open_sundays: FBool,
  hours: z.object({
    value: z.array(z.object({
      day: z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]),
      open: z.string(),   // "08:00" 24h
      close: z.string(),
    })).nullable(),
    confidence: Conf,
    source_url: z.string().nullable(),
  }),
  ownership: z.object({
    ownership_type: z.enum(["independent", "dso", "group", "unknown"]),
    parent_group_name: z.string().nullable(),
    confidence: Conf,
    source_url: z.string().nullable(),
  }),
  technologies: z.array(z.object({
    name: z.string(),
    category: z.enum(["pms", "imaging", "ehr", "patient_comms", "scheduling", "billing", "website", "analytics", "other"]),
    vendor: z.string().nullable(),
    deployment: z.enum(["cloud", "on_premise"]).nullable(),
    detected_via: z.string().nullable(),   // 'booking_widget','website_scrape','job_posting'
    evidence_url: z.string().nullable(),
    confidence: Conf,
  })),
  providers: z.array(z.object({
    full_name: z.string(),
    credentials: z.string().nullable(),      // 'DDS','DMD','RDH'
    role: z.string().nullable(),             // 'owner_dentist','associate','hygienist'
    primary_specialty: z.string().nullable(),
  })),
  reviews: z.array(z.object({
    platform: z.string(),                    // 'google','facebook','yelp'
    rating: z.number().nullable(),
    review_count: z.number().int().nullable(),
    first_review_at: z.string().nullable(),        // YYYY-MM-DD
    most_recent_review_at: z.string().nullable(),  // YYYY-MM-DD
    source_url: z.string().nullable(),
  })),
  summary: z.string(),   // 2-4 sentence summary of what was found / what changed
});
type ExtractionT = z.infer<typeof Extraction>;

// Never let AI research claim 'confirmed' — that's reserved for human verification.
const clamp = (c: string) => (c === "confirmed" ? "estimated" : c);

// Verbose logging — shows up in `supabase functions serve` output (local) and
// the Functions logs tab (hosted).
const t0 = Date.now();
function log(tag: string, msg: string, extra?: unknown) {
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`[${secs}s] [${tag}] ${msg}${extra !== undefined ? " " + JSON.stringify(extra) : ""}`);
}

// Practice columns considered for the completeness score.
const COMPLETENESS_FIELDS = [
  "phone", "email", "website", "booking_url", "address_line1", "postal_code",
  "latitude", "longitude", "specialties", "services", "languages", "hours",
  "accepting_new_patients", "direct_billing", "opened_year", "operatory_count",
  "provider_count_dentists", "google_place_id", "domain", "insurance_plans",
];

// Fields only filled when currently null (curated data wins). Everything else
// in the enrichment set is overwritten by fresher research.
const FILL_IF_NULL = new Set(["phone", "email", "website", "address_line1", "address_line2", "postal_code"]);

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const secret = Deno.env.get("RESEARCH_SECRET");
  if (!secret || req.headers.get("x-research-key") !== secret) {
    return json({ error: "unauthorized" }, 401);
  }

  // The database is always the one the runtime serving this function
  // injects: locally (`supabase start`) SUPABASE_URL is the local gateway
  // (http://kong:8000) and SUPABASE_SERVICE_ROLE_KEY the local stack's key;
  // hosted, the project's own. The CLI skips any SUPABASE_* name in
  // supabase/functions/.env, so a key kept there never reaches this code.
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SECRET_KEY");
  const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!supabaseUrl || !serviceKey) return json({ error: "SUPABASE_URL or the service role key is not set" }, 500);
  if (!anthropicKey) return json({ error: "ANTHROPIC_API_KEY is not set" }, 500);

  const anthropic = new Anthropic({
    apiKey: anthropicKey,
    timeout: 180_000,
    maxRetries: 1,
  });
  const db = createClient(supabaseUrl, serviceKey);

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* empty body -> defaults */ }
  const max = Math.min(Number(body.max) || 2, 4);
  const mode: "quick" | "full" = body.mode === "quick" ? "quick" : "full";

  // -- Select target practices ---------------------------------------------
  let query = db.from("practices").select("*");
  if (typeof body.id === "string") query = query.eq("id", body.id);
  else if (typeof body.slug === "string") query = query.eq("slug", body.slug);
  else if (Array.isArray(body.ids)) query = query.in("id", body.ids as string[]);
  else {
    const limit = Math.min(Number(body.limit) || 1, 50);
    query = query.eq("status", "active")
      .order("last_crawled_at", { ascending: true, nullsFirst: true })
      .order("name")
      .limit(limit);
  }
  const { data: targets, error: selErr } = await query;
  if (selErr) return json({ error: selErr.message }, 500);
  if (!targets?.length) return json({ error: "no matching practices" }, 404);

  const batch = targets.slice(0, max);
  const skipped = targets.slice(max).map((p) => ({ id: p.id, name: p.name }));
  log("select", `matched ${targets.length} practice(s), researching ${batch.length}, skipping ${skipped.length}`,
    batch.map((p: Record<string, unknown>) => p.name));

  // Source ids for provenance / snapshots
  const { data: sources } = await db.from("sources").select("id,key").in("key", ["website_scrape", "google_places"]);
  const srcScrape = sources?.find((s) => s.key === "website_scrape")?.id ?? null;
  const srcGoogle = sources?.find((s) => s.key === "google_places")?.id ?? null;

  // Create the run rows up front so the caller gets ids to watch, then do the
  // actual research after responding — Opus + web search takes minutes, far
  // beyond any gateway timeout.
  log("select", `database ${new URL(supabaseUrl).host}`);

  const queued = [];
  for (const practice of batch) {
    const { data: run, error } = await db.from("research_runs")
      .insert({ practice_id: practice.id, model: MODEL, mode })
      .select("id").single();
    if (error) return json({ error: `research_runs insert: ${error.message}` }, 500);
    queued.push({ run_id: run.id, practice });
  }

  const work = (async () => {
    for (const { run_id, practice } of queued) {
      log("queue", `starting ${mode} run ${run_id} for "${practice.name}"`);
      await researchOne(anthropic, db, practice, run_id, mode, srcScrape, srcGoogle);
    }
    log("queue", "all queued runs finished");
  })();
  // deno-lint-ignore no-explicit-any
  (globalThis as any).EdgeRuntime?.waitUntil?.(work) ?? await work;

  return json({
    ok: true,
    model: MODEL,
    queued: queued.map((q) => ({
      run_id: q.run_id, practice_id: q.practice.id, name: q.practice.name, slug: q.practice.slug,
    })),
    mode,
    skipped,
    watch: "/admin/research, or select * from research_runs where id in (...); status flips to succeeded/failed",
  }, 202);
});

// ---------------------------------------------------------------------------
async function researchOne(
  anthropic: Anthropic,
  db: ReturnType<typeof createClient>,
  practice: Record<string, unknown>,
  runId: string,
  mode: "quick" | "full",
  srcScrape: string | null,
  srcGoogle: string | null,
) {
  const started = Date.now();
  const usage = { input: 0, output: 0, searches: 0 };

  try {
    // -- 1 · Research: Opus + server-side web search/fetch -------------------
    const known = {
      name: practice.name, city: practice.city, state: practice.state,
      country: practice.country, website: practice.website, phone: practice.phone,
      address: practice.address_line1, postal_code: practice.postal_code,
    };
    const knownBlock = `Known data (may be incomplete or stale):
${JSON.stringify(known, null, 2)}`;

    const researchPrompt = mode === "quick"
      ? `You are a dental-industry research analyst. Do a focused, fast lookup of this dental practice — a handful of targeted searches and page reads, not an exhaustive sweep. Cite a URL for each fact.

${knownBlock}

Find only:
1. Contact: phone, email, full street address, postal code.
2. Practice details: general vs specialty vs multi-specialty; year established; number of operatories; team size; specialties (ortho/pedo/endo/perio/oral_surgery); organization NPI if US (skip for Canadian practices).
3. Ownership: independent, or part of a DSO / group (e.g. dentalcorp, 123Dentist, Passion Dental)? Name the parent group if any.
4. Website technology: what the site is powered by / built with (CMS or builder), and the practice management / booking system if the booking link reveals it (e.g. Dentrix Ascend, Curve, ClearDent, ABELDent, Open Dental, NexHealth, LocalMed).

Start from their website${practice.website ? ` (${practice.website})` : ""} and their Google Business listing. Only report what you actually found; say "not found" where applicable.`
      : `You are a dental-industry research analyst. Research this dental practice and report everything you can verify, citing a URL for each fact.

${knownBlock}

Research and report on:
1. Contact & location: phone, email, fax, full street address, postal code, online booking URL.
2. Services & specialties: general vs specialty, invisalign, implants, sedation, emergency, whitening, ortho, pediatric; languages spoken.
3. Hours: per-day opening hours; evening/weekend availability.
4. Patient access: accepting new patients? walk-ins? wheelchair access, parking, transit.
5. Billing: direct insurance billing, CDCP participation, provincial fee guide alignment, published pricing, insurance plans mentioned.
6. Team: dentist names + credentials (DDS/DMD), hygienists, team size, number of operatories, year established.
7. Ownership: independent, or part of a DSO / group (e.g. dentalcorp, 123Dentist, Passion Dental)? Rebrands?
8. Technology: practice management system (check the booking widget's domain/vendor — e.g. Dentrix Ascend, Curve, ClearDent, ABELDent, Open Dental, NexHealth, LocalMed), website CMS/builder, chat widgets, analytics, review widgets.
9. Reviews: Google rating + review count; Facebook if visible; date of oldest and newest reviews if visible.

Start from their website${practice.website ? ` (${practice.website})` : ""} and their Google Business listing. Be thorough but only report what you actually found; say "not found" where applicable. Cite the URL next to each fact.`;

    const tag = String(practice.slug ?? practice.id);
    const tools = mode === "quick"
      ? [
        { type: "web_search_20260318", name: "web_search", max_uses: 4 },
        { type: "web_fetch_20260318", name: "web_fetch", max_uses: 5, max_content_tokens: FETCH_MAX_CONTENT_TOKENS },
      ]
      : [
        { type: "web_search_20260318", name: "web_search", max_uses: 8 },
        { type: "web_fetch_20260318", name: "web_fetch", max_uses: 10, max_content_tokens: FETCH_MAX_CONTENT_TOKENS },
      ];
    const effort = RESEARCH_EFFORT[mode];
    log(tag, `phase 1/3 RESEARCH (${mode}, effort=${effort}) — calling ${MODEL} with web_search + web_fetch`);
    let messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: researchPrompt }];
    // deno-lint-ignore no-explicit-any
    const research = (msgs: Anthropic.Beta.BetaMessageParam[]): Promise<any> =>
      anthropic.beta.messages.create({
        model: MODEL, max_tokens: 16000, output_config: { effort },
        betas: [FALLBACK_BETA], fallbacks: "default",
        // deno-lint-ignore no-explicit-any
        tools: tools as any, messages: msgs,
      // deno-lint-ignore no-explicit-any
      } as any);
    // deno-lint-ignore no-explicit-any
    let resp: any = await research(messages);
    tally(usage, resp);
    log(tag, `research responded: stop_reason=${resp.stop_reason}`,
      { searches: usage.searches, in_tokens: usage.input, out_tokens: usage.output });
    let guard = 0;
    while (resp.stop_reason === "pause_turn" && guard++ < 5) {
      log(tag, `pause_turn — server tools still working, continuing (round ${guard})`);
      messages = [...messages, { role: "assistant", content: resp.content }];
      resp = await research(messages);
      tally(usage, resp);
      log(tag, `research responded: stop_reason=${resp.stop_reason}`,
        { searches: usage.searches, in_tokens: usage.input, out_tokens: usage.output });
    }
    // The whole fallback chain declined: nothing to extract.
    if (resp.stop_reason === "refusal") {
      throw new Error(`research refused: ${resp.stop_details?.category ?? "unknown"} ${resp.stop_details?.explanation ?? ""}`.trim());
    }
    const notes = [...messages.filter((m) => m.role === "assistant"), { role: "assistant", content: resp.content }]
      .flatMap((m) => (Array.isArray(m.content) ? m.content : []))
      .filter((b: { type: string }) => b.type === "text")
      .map((b: { text: string }) => b.text)
      .join("\n");
    log(tag, `phase 1 done — ${notes.length} chars of research notes, ${usage.searches} searches used`);

    // Checkpoint: persist raw notes now so a crash mid-extraction still leaves
    // the research visible in research_runs.
    await db.from("research_runs").update({
      research_notes: notes.slice(0, 100_000),
      searches_used: usage.searches,
      input_tokens: usage.input,
      output_tokens: usage.output,
    }).eq("id", runId);

    // -- 2 · Extraction: structured outputs against the Zod schema ----------
    log(tag, `phase 2/3 EXTRACT — structured outputs against the Zod schema`);
    const parsed = await anthropic.messages.parse({
      model: MODEL, max_tokens: 16000, output_config: {
        effort: EXTRACT_EFFORT,
        format: zodOutputFormat(Extraction, "practice_extraction"),
      },
      messages: [{
        role: "user",
        content: `Below are research notes about the dental practice "${practice.name}" in ${practice.city}. Fill the extraction schema from them.

Rules:
- value = null whenever the notes don't establish the fact. Never guess.
- confidence: 'confirmed' only if read directly on the practice's own website or official listing; 'estimated' for reliable third-party info; 'inferred' for deductions.
- source_url: the URL the fact came from, when available.
- specialties use: ortho, pedo, endo, perio, oral_surgery. services use short slugs like invisalign, implants, sedation, emergency, whitening, walk_in, botox.
- hours in 24h "HH:MM" format.

RESEARCH NOTES:
${notes.slice(0, 60000)}`,
      }],
    });
    tally(usage, parsed);
    const x = parsed.parsed_output as ExtractionT | null;
    if (!x) throw new Error("extraction returned no parsed output");
    log(tag, `phase 2 done — extracted`, {
      technologies: x.technologies.length, providers: x.providers.length,
      reviews: x.reviews.length, summary: x.summary.slice(0, 140),
    });

    // -- 3 · Write back ------------------------------------------------------
    log(tag, `phase 3/3 WRITE — updating practices/provenance/reviews/tech/providers`);
    const updatedFields = await writeBack(db, practice, x, srcScrape, srcGoogle);
    log(tag, `phase 3 done — wrote ${updatedFields.length} practice fields`, updatedFields);

    // The website's preview image (og:image), read straight from its HTML:
    // web_fetch returns page text without the head's meta tags. Kept in the
    // run's extracted JSON only; practices has no column for it yet.
    const website = (x.website.value ?? practice.website) as string | null;
    const preview = website ? await fetchWebsitePreview(website) : null;
    if (preview) log(tag, `website preview image found`, preview.og_image_url);

    await db.from("research_runs").update({
      status: "succeeded",
      research_notes: notes.slice(0, 100_000),
      extracted: { ...x, website_preview: preview },
      updated_fields: updatedFields,
      searches_used: usage.searches,
      input_tokens: usage.input,
      output_tokens: usage.output,
      duration_ms: Date.now() - started,
      finished_at: new Date().toISOString(),
    }).eq("id", runId);

    log(String(practice.slug ?? practice.id),
      `✅ run ${runId} SUCCEEDED in ${Math.round((Date.now() - started) / 1000)}s`,
      { searches: usage.searches, input_tokens: usage.input, output_tokens: usage.output });
    return {
      id: practice.id, name: practice.name, status: "succeeded",
      updated_fields: updatedFields, summary: x.summary,
      technologies: x.technologies.map((t) => t.name),
      providers: x.providers.map((p) => p.full_name),
      reviews: x.reviews, run_id: runId,
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    log(String(practice.slug ?? practice.id), `❌ run ${runId} FAILED: ${message}`);
    if (e instanceof Error && e.stack) console.error(e.stack);
    await db.from("research_runs").update({
      status: "failed", error: message,
      input_tokens: usage.input, output_tokens: usage.output,
      duration_ms: Date.now() - started, finished_at: new Date().toISOString(),
    }).eq("id", runId);
    return { id: practice.id, name: practice.name, status: "failed", error: message, run_id: runId };
  }
}

// ---------------------------------------------------------------------------
async function writeBack(
  db: ReturnType<typeof createClient>,
  practice: Record<string, unknown>,
  x: ExtractionT,
  srcScrape: string | null,
  srcGoogle: string | null,
) {
  const updates: Record<string, unknown> = {};
  const provenance: Array<Record<string, unknown>> = [];
  const now = new Date().toISOString();

  const setField = (col: string, f: { value: unknown; confidence: string; source_url: string | null }) => {
    if (f.value === null || f.value === undefined) return;
    if (Array.isArray(f.value) && f.value.length === 0) return;
    if (FILL_IF_NULL.has(col) && practice[col] != null && practice[col] !== "") return;
    updates[col] = f.value;
    provenance.push({
      entity_type: "practices", entity_id: practice.id, field_name: col,
      value_text: String(Array.isArray(f.value) ? f.value.join(",") : typeof f.value === "object" ? JSON.stringify(f.value) : f.value).slice(0, 500),
      source_id: srcScrape, source_url: f.source_url,
      confidence: clamp(f.confidence), verified_at: now,
    });
  };

  const scalarMap: Array<[string, { value: unknown; confidence: string; source_url: string | null }]> = [
    ["phone", x.phone], ["email", x.email], ["fax", x.fax], ["booking_url", x.booking_url],
    ["website", x.website], ["address_line1", x.address_line1], ["address_line2", x.address_line2],
    ["postal_code", x.postal_code], ["address_normalized", x.address_normalized],
    ["npi", x.npi], ["practice_type", x.practice_type],
    ["opened_year", x.opened_year], ["operatory_count", x.operatory_count],
    ["provider_count_dentists", x.provider_count_dentists],
    ["provider_count_hygienists", x.provider_count_hygienists],
    ["provider_count_assistants", x.provider_count_assistants],
    ["provider_count_admin", x.provider_count_admin], ["staff_count", x.staff_count],
    ["specialties", x.specialties], ["services", x.services], ["languages", x.languages],
    ["insurance_plans", x.insurance_plans],
    ["accepting_new_patients", x.accepting_new_patients], ["accepts_walk_ins", x.accepts_walk_ins],
    ["wheelchair_accessible", x.wheelchair_accessible], ["transit_accessible", x.transit_accessible],
    ["parking_type", x.parking_type], ["direct_billing", x.direct_billing],
    ["cdcp_participating", x.cdcp_participating], ["fee_guide_aligned", x.fee_guide_aligned],
    ["published_pricing", x.published_pricing],
    ["open_evenings", x.open_evenings], ["open_saturdays", x.open_saturdays],
    ["open_sundays", x.open_sundays],
  ];
  for (const [col, f] of scalarMap) setField(col, f);

  if (updates.accepting_new_patients !== undefined) updates.accepting_new_patients_verified_at = now;

  // hours -> jsonb {mon: [["08:00","17:00"]], ...} + derived fields
  if (x.hours.value?.length) {
    const hoursJson: Record<string, string[][]> = {};
    let weekly = 0;
    for (const h of x.hours.value) {
      (hoursJson[h.day] ??= []).push([h.open, h.close]);
      const [oh, om] = h.open.split(":").map(Number);
      const [ch, cm] = h.close.split(":").map(Number);
      if (!Number.isNaN(oh) && !Number.isNaN(ch)) weekly += (ch * 60 + cm - oh * 60 - om) / 60;
    }
    updates.hours = hoursJson;
    updates.weekly_open_hours = Math.round(weekly * 10) / 10;
    if (updates.open_saturdays === undefined) updates.open_saturdays = "sat" in hoursJson;
    if (updates.open_sundays === undefined) updates.open_sundays = "sun" in hoursJson;
    if (updates.open_evenings === undefined) {
      updates.open_evenings = Object.values(hoursJson).some((iv) => iv.some(([, close]) => close >= "18:00"));
    }
    provenance.push({
      entity_type: "practices", entity_id: practice.id, field_name: "hours",
      value_text: JSON.stringify(hoursJson).slice(0, 500),
      source_id: srcScrape, source_url: x.hours.source_url,
      confidence: clamp(x.hours.confidence), verified_at: now,
    });
  }

  // domain from website
  const site = (updates.website ?? practice.website) as string | null;
  if (site) {
    try { updates.domain = new URL(site).hostname.replace(/^www\./, ""); } catch { /* ignore bad urls */ }
  }

  // ownership: only fill when currently unknown — never overwrite curated data
  if (x.ownership.ownership_type !== "unknown" && practice.ownership_type === "unknown") {
    updates.ownership_type = x.ownership.ownership_type;
    provenance.push({
      entity_type: "practices", entity_id: practice.id, field_name: "ownership_type",
      value_text: `${x.ownership.ownership_type}${x.ownership.parent_group_name ? ` (${x.ownership.parent_group_name})` : ""}`,
      source_id: srcScrape, source_url: x.ownership.source_url,
      confidence: clamp(x.ownership.confidence), verified_at: now,
      notes: x.ownership.parent_group_name ? `parent group: ${x.ownership.parent_group_name}` : null,
    });
  }

  // completeness score over merged row
  const merged = { ...practice, ...updates };
  const filled = COMPLETENESS_FIELDS.filter((f) => {
    const v = merged[f];
    return v != null && v !== "" && !(Array.isArray(v) && v.length === 0);
  }).length;
  updates.record_completeness_score = Math.round((filled / COMPLETENESS_FIELDS.length) * 100) / 100;
  updates.last_crawled_at = now;

  const { error: upErr } = await db.from("practices").update(updates).eq("id", practice.id);
  if (upErr) throw new Error(`practices update: ${upErr.message}`);

  if (provenance.length) {
    const { error } = await db.from("field_provenance")
      .upsert(provenance, { onConflict: "entity_type,entity_id,field_name" });
    if (error) throw new Error(`provenance: ${error.message}`);
  }

  // review snapshots — idempotent on (practice_id, platform, captured_at)
  const today = new Date().toISOString().slice(0, 10);
  for (const r of x.reviews) {
    if (r.rating == null && r.review_count == null) continue;
    const { error } = await db.from("review_snapshots").upsert({
      practice_id: practice.id, platform: r.platform.toLowerCase(),
      rating: r.rating, review_count: r.review_count,
      first_review_at: r.first_review_at, most_recent_review_at: r.most_recent_review_at,
      captured_at: today,
      source_id: r.platform.toLowerCase() === "google" ? srcGoogle : srcScrape,
    }, { onConflict: "practice_id,platform,captured_at" });
    if (error) throw new Error(`review_snapshots: ${error.message}`);
  }

  // technologies — upsert catalog entry, then link
  for (const t of x.technologies) {
    const { data: tech, error: techErr } = await db.from("technologies")
      .upsert({ name: t.name, category: t.category, vendor: t.vendor }, { onConflict: "name,category" })
      .select("id").single();
    if (techErr || !tech) continue;
    await db.from("practice_technologies").upsert({
      practice_id: practice.id, technology_id: tech.id, is_current: true,
      deployment: t.deployment, detected_via: t.detected_via, evidence_url: t.evidence_url,
      confidence: clamp(t.confidence), source_id: srcScrape, last_detected_at: now,
    }, { onConflict: "practice_id,technology_id" });
  }

  // providers — match by name, insert if new, link
  for (const p of x.providers) {
    const name = p.full_name.trim();
    if (!name) continue;
    const { data: existing } = await db.from("providers")
      .select("id").ilike("full_name", name).limit(1);
    let providerId = existing?.[0]?.id;
    if (!providerId) {
      const { data: created } = await db.from("providers")
        .insert({ full_name: name, credentials: p.credentials, primary_specialty: p.primary_specialty })
        .select("id").single();
      providerId = created?.id;
    }
    if (providerId) {
      await db.from("practice_providers").upsert({
        practice_id: practice.id, provider_id: providerId, role: p.role ?? "dentist",
      }, { onConflict: "practice_id,provider_id,role" });
    }
  }

  return Object.keys(updates).sort();
}

// ---------------------------------------------------------------------------
// A website's og:image (or twitter:image), absolute. Best effort: any failure,
// a non-HTML answer or no tag is null, never a failed run.
async function fetchWebsitePreview(site: string) {
  let page: URL;
  try {
    page = new URL(/^https?:\/\//i.test(site) ? site : `https://${site}`);
  } catch {
    return null;
  }
  try {
    const res = await fetch(page, {
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; research-practice/1.0)", Accept: "text/html" },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) {
      await res.body?.cancel();
      return null;
    }
    // The head is near the top: read at most 512 KB.
    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let html = "";
    while (html.length < 512_000) {
      const { done, value } = await reader.read();
      if (done) break;
      html += decoder.decode(value, { stream: true });
      if (/<\/head>/i.test(html)) break;
    }
    await reader.cancel();
    const metas = html.match(/<meta\b[^>]*>/gi) ?? [];
    const attr = (tag: string, name: string) =>
      new RegExp(`\\b${name}\\s*=\\s*(["'])(.*?)\\1`, "i").exec(tag)?.[2]?.trim();
    for (const key of ["og:image:secure_url", "og:image", "og:image:url", "twitter:image"]) {
      const tag = metas.find((m) => (attr(m, "property") ?? attr(m, "name"))?.toLowerCase() === key);
      const content = tag ? attr(tag, "content") : undefined;
      if (!content) continue;
      const image = new URL(content.replaceAll("&amp;", "&"), res.url || page);
      if (image.protocol !== "https:" && image.protocol !== "http:") continue;
      return { og_image_url: image.toString(), page_url: res.url || page.toString(), tag: key };
    }
    return null;
  } catch {
    return null;
  }
}

// deno-lint-ignore no-explicit-any
function tally(usage: { input: number; output: number; searches: number }, resp: any) {
  usage.input += resp.usage?.input_tokens ?? 0;
  usage.output += resp.usage?.output_tokens ?? 0;
  usage.searches += resp.usage?.server_tool_use?.web_search_requests ?? 0;
}

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload, null, 2), {
    status, headers: { "Content-Type": "application/json" },
  });
}
