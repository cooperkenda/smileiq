---
name: supabase-postgres-best-practices
description: Postgres performance optimization and best practices from Supabase, adapted for SmileIQ. Use this skill when writing, reviewing, or optimizing Postgres queries, schema designs, or database configurations.
license: MIT
metadata:
  author: supabase
  version: "1.1.1"
  organization: Supabase
  date: January 2026
  adapted: "SmileIQ: the repo's database rules come first."
  abstract: Comprehensive Postgres performance optimization guide for developers using Supabase and Postgres. Contains performance rules across 8 categories, prioritized by impact from critical (query performance, connection management) to incremental (advanced features). Each rule includes detailed explanations, incorrect vs. correct SQL examples, query plan analysis, and specific performance metrics to guide automated optimization and code generation.
---

# Supabase Postgres Best Practices

Comprehensive performance optimization guide for Postgres, maintained by
Supabase (the upstream copy is in `.agents/skills/`, tracked in
`skills-lock.json`). Contains rules across 8 categories, prioritized by
impact to guide query optimization and schema design.

## SmileIQ first

These rules are general. SmileIQ's own rules in `supabase/CLAUDE.md` and
`/postgres-supabase-expert` (`.claude/skills/postgres-expert/`) win where
they differ:

- **Primary keys**: SmileIQ uses `uuid primary key default
  gen_random_uuid()` on every table (`schema-primary-keys.md` prefers
  identity columns or UUIDv7). Keep the existing convention; the tables are
  far too small for v4 fragmentation to matter.
- **Schema changes** go into `supabase/schemas/` first and reach a
  migration through `pnpm supabase:db:diff`, reviewed by hand. The SQL in
  the rule files shows the end state, not the workflow.
- **RLS**: follow the access model in `supabase/CLAUDE.md`. Use
  `(select auth.uid())` in policies (`security-rls-performance.md`), and keep
  security definer helpers in the private `kit` schema with
  `search_path = ''`.
- **Connections and monitoring** (`conn-*`, `monitor-*`): the database is
  local only, with the pooler off in `supabase/config.toml`. Treat these
  rules as background; never change settings on the hosted project.
- **Reads through PostgREST**: avoid N+1 reads with embeds, and move
  aggregates into a database function before a read nears PostgREST's 1,000
  row page (`web/CLAUDE.md`, Loaders).
- **Trying a query plan**: `docker exec -i supabase_db_smileiq psql -U
  postgres`, then `explain (analyze, buffers)` inside a transaction you roll
  back.

## When to Apply

Reference these guidelines when:
- Writing SQL queries or designing schemas
- Implementing indexes or query optimization
- Reviewing database performance issues
- Configuring connection pooling or scaling
- Optimizing for Postgres-specific features
- Working with Row-Level Security (RLS)

## Rule Categories by Priority

| Priority | Category | Impact | Prefix |
|----------|----------|--------|--------|
| 1 | Query Performance | CRITICAL | `query-` |
| 2 | Connection Management | CRITICAL | `conn-` |
| 3 | Security & RLS | CRITICAL | `security-` |
| 4 | Schema Design | HIGH | `schema-` |
| 5 | Concurrency & Locking | MEDIUM-HIGH | `lock-` |
| 6 | Data Access Patterns | MEDIUM | `data-` |
| 7 | Monitoring & Diagnostics | LOW-MEDIUM | `monitor-` |
| 8 | Advanced Features | LOW | `advanced-` |

## How to Use

Read individual rule files for detailed explanations and SQL examples:

```
references/query-missing-indexes.md
references/query-partial-indexes.md
references/_sections.md
```

Each rule file contains:
- Brief explanation of why it matters
- Incorrect SQL example with explanation
- Correct SQL example with explanation
- Optional EXPLAIN output or metrics
- Additional context and references
- Supabase-specific notes (when applicable)

## References

- https://www.postgresql.org/docs/current/
- https://supabase.com/docs
- https://wiki.postgresql.org/wiki/Performance_Optimization
- https://supabase.com/docs/guides/database/overview
- https://supabase.com/docs/guides/auth/row-level-security
