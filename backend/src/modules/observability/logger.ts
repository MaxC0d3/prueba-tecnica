import newrelic from "newrelic";
import { config } from "../../config.js";

type Level = "info" | "warn" | "error";
type Fields = Record<string, string | number | boolean | undefined>;

export function log(level: Level, message: string, fields: Fields = {}) {
  let traceId: string | undefined;
  let spanId: string | undefined;
  try {
    ({ traceId, spanId } = newrelic.getTraceMetadata());
  } catch {
    /* Telemetry is optional. */
  }
  const entry = {
    timestamp: Date.now(),
    level,
    message,
    serviceName: config.SERVICE_NAME,
    serviceEnvironment: config.NODE_ENV,
    "trace.id": (fields["trace.id"] ?? traceId) || undefined,
    "span.id": (fields["span.id"] ?? spanId) || undefined,
    ...fields,
  };
  const output =
    config.OBSERVABILITY_LOGGING_FORMAT === "json"
      ? JSON.stringify(entry)
      : Object.entries(entry)
          .filter(([, value]) => value !== undefined)
          .map(([key, value]) => `${key}=${JSON.stringify(value)}`)
          .join(" ");
  process.stdout.write(`${output}\n`);
  try {
    newrelic.recordLogEvent(entry);
  } catch {
    /* Telemetry is optional. */
  }
}
