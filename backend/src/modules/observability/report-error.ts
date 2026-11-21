import newrelic from "newrelic";

type DiagnosticError = Error & {
  code?: unknown;
  syscall?: unknown;
  port?: unknown;
  errors?: unknown[];
};

function describe(
  error: unknown,
  seen = new Set<unknown>(),
  depth = 0,
): string {
  if (error === null || typeof error !== "object" || seen.has(error)) {
    return "unknown nested error";
  }
  seen.add(error);

  const value = error as DiagnosticError;
  const fields = [value.code, value.syscall, value.port].filter(
    (field) => typeof field === "string" || typeof field === "number",
  );
  if (fields.length) return fields.join(" ");
  if (depth >= 2) return value.name || value.constructor?.name || "Error";

  const children = [
    ...(Array.isArray(value.errors) ? value.errors.slice(0, 5) : []),
    ...(value.cause === undefined ? [] : [value.cause]),
  ];
  return children.length
    ? children.map((child) => describe(child, seen, depth + 1)).join("; ")
    : value.name || value.constructor?.name || "Error";
}

function addAggregateMessage(error: Error) {
  const value = error as DiagnosticError;
  if (
    error.message ||
    !Array.isArray(value.errors) ||
    value.errors.length === 0
  )
    return;

  const summary = `${error.name || "AggregateError"} (${value.errors.length} nested errors): ${value.errors
    .slice(0, 5)
    .map((nested) => describe(nested))
    .join("; ")}`;
  error.message = summary;
  if (error.stack) {
    const newline = error.stack.indexOf("\n");
    error.stack = `${summary}${newline < 0 ? "" : error.stack.slice(newline)}`;
  }
}

export function reportError(error: unknown) {
  const failure =
    error instanceof Error
      ? error
      : new Error("Non-Error exception", { cause: error });
  addAggregateMessage(failure);
  newrelic.noticeError(failure);
}
