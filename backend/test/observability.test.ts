import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import newrelic from "newrelic";

process.env.NEW_RELIC_LICENSE_KEY = "";
const { config } = await import("../src/config.js");
const { log } = await import("../src/modules/observability/logger.js");
const { reportError } =
  await import("../src/modules/observability/report-error.js");

test("reportError preserves AggregateError identity and adds a safe network summary once", (t) => {
  const connectionError = Object.assign(new Error("private host details"), {
    code: "ECONNREFUSED",
    address: "127.0.0.1",
    port: 5432,
  });
  const cause = Object.assign(new Error("timeout"), { code: "ETIMEDOUT" });
  const failure = new AggregateError([connectionError], "", { cause });
  const originalStack = failure.stack;
  const report = t.mock.method(newrelic, "noticeError");

  reportError(failure);

  assert.equal(report.mock.callCount(), 1);
  assert.equal(report.mock.calls[0]?.arguments[0], failure);
  assert.match(failure.message, /ECONNREFUSED/);
  assert.match(failure.message, /5432/);
  assert.doesNotMatch(failure.message, /127\.0\.0\.1/);
  assert.doesNotMatch(failure.message, /private host details|timeout/);
  assert.equal(failure.cause, cause);
  assert.equal(failure.errors[0], connectionError);
  assert.ok(failure.stack?.includes("    at "));
  assert.notEqual(failure.stack, originalStack);
});

test("reportError retains connection timeout and PostgreSQL error details", (t) => {
  const failure = Object.assign(new Error("connection timeout"), {
    code: "ETIMEDOUT",
  });
  const report = t.mock.method(newrelic, "noticeError");

  reportError(failure);

  assert.equal(report.mock.callCount(), 1);
  assert.equal(report.mock.calls[0]?.arguments[0], failure);
  assert.equal(failure.message, "connection timeout");
  assert.equal(failure.code, "ETIMEDOUT");

  const postgresFailure = Object.assign(
    new Error('relation "users" does not exist'),
    {
      code: "42P01",
    },
  );
  reportError(postgresFailure);

  assert.equal(report.mock.callCount(), 2);
  assert.equal(report.mock.calls[1]?.arguments[0], postgresFailure);
  assert.equal(postgresFailure.message, 'relation "users" does not exist');
  assert.equal(postgresFailure.code, "42P01");
});

test("application logs keep their fields in both output formats", (t) => {
  const originalFormat = config.OBSERVABILITY_LOGGING_FORMAT;
  let output = "";
  t.mock.method(process.stdout, "write", (chunk: string) => {
    output = chunk;
    return true;
  });

  try {
    for (const format of ["json", "console"] as const) {
      config.OBSERVABILITY_LOGGING_FORMAT = format;
      log("info", "request_completed", {
        requestId: "test-id",
        ip: "127.0.0.1",
        "trace.id": "trace-id",
        "span.id": "span-id",
      });
      assert.match(output, /requestId/);
      assert.match(output, /test-id/);
      assert.match(output, /serviceName/);
      assert.match(output, /serviceEnvironment/);
      assert.match(output, /127\.0\.0\.1/);
      if (format === "json") {
        const entry = JSON.parse(output);
        assert.equal(entry.requestId, "test-id");
        assert.equal(entry["trace.id"], "trace-id");
        assert.equal(entry["span.id"], "span-id");
      } else {
        assert.match(output, /requestId="test-id"/);
        assert.match(output, /trace\.id="trace-id"/);
        assert.match(output, /span\.id="span-id"/);
      }
    }
  } finally {
    config.OBSERVABILITY_LOGGING_FORMAT = originalFormat;
  }
});

test("New Relic enables slow SQL samples at the configured threshold", () => {
  const configFile = fileURLToPath(new URL("../newrelic.cjs", import.meta.url));
  const load = (threshold: string) =>
    spawnSync(
      process.execPath,
      [
        "-e",
        "process.stdout.write(JSON.stringify(require(process.argv[1]).config))",
        configFile,
      ],
      {
        encoding: "utf8",
        env: { ...process.env, SLOW_QUERY_THRESHOLD: threshold },
      },
    );

  const valid = load("100ms");
  assert.equal(valid.status, 0, valid.stderr);
  const agent = JSON.parse(valid.stdout);
  assert.equal(agent.slow_sql.enabled, true);
  assert.equal(agent.transaction_tracer.explain_threshold, 100);

  const invalid = load("100s");
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.stderr, /SLOW_QUERY_THRESHOLD/);
  assert.notEqual(load("").status, 0);
});
