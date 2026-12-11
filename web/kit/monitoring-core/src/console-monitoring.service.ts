import { MonitoringService } from '@kit/monitoring-core';

/**
 * Serialize an Error for logging. `JSON.stringify(error)` returns `{}` because
 * an Error's `message`/`stack`/`name` are non-enumerable, which is why the
 * default console logging only surfaces an opaque digest. This pulls those
 * fields out explicitly, along with any own enumerable properties (e.g. a
 * Supabase PostgrestError's `code`/`details`/`hint`) and the Next.js `digest`.
 */
function serializeError(error: unknown) {
  if (!(error instanceof Error)) {
    return { error };
  }

  return {
    name: error.name,
    message: error.message,
    stack: error.stack,
    digest: (error as Error & { digest?: string }).digest,
    // PostgrestError and similar carry useful fields as own properties.
    ...Object.fromEntries(
      Object.getOwnPropertyNames(error)
        .filter((key) => !['name', 'message', 'stack'].includes(key))
        .map((key) => [
          key,
          (error as unknown as Record<string, unknown>)[key],
        ]),
    ),
  };
}

export class ConsoleMonitoringService implements MonitoringService {
  identifyUser(data: { id: string }) {
    console.log(`[Console Monitoring] Identified user`, data);
  }

  captureException<
    Extra extends Record<string, unknown>,
    Config extends Record<string, unknown>,
  >(error: Error & { digest?: string }, extra?: Extra, config?: Config) {
    console.error(
      `[Console Monitoring] Caught exception`,
      JSON.stringify(
        {
          ...serializeError(error),
          // Request context passed by onRequestError (path, routePath, method).
          ...(config ? { request: config } : {}),
          ...(extra && Object.keys(extra).length ? { extra } : {}),
        },
        null,
        2,
      ),
    );
  }

  captureEvent(event: string) {
    console.log(`[Console Monitoring] Captured event: ${event}`);
  }

  ready() {
    return Promise.resolve();
  }
}
