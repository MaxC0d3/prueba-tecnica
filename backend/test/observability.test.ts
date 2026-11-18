import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

process.env.NEW_RELIC_LICENSE_KEY = "";
const { config } = await import("../src/config.js");
const { log } = await import("../src/modules/observability/logger.js");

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
      log("info", "request_completed", { requestId: "test-id", ip: "127.0.0.1" });
      assert.match(output, /requestId/);
      assert.match(output, /test-id/);
      assert.match(output, /serviceName/);
      assert.match(output, /serviceEnvironment/);
      assert.match(output, /127\.0\.0\.1/);
      if (format === "json") assert.equal(JSON.parse(output).requestId, "test-id");
      else assert.match(output, /requestId="test-id"/);
    }
  } finally {
    config.OBSERVABILITY_LOGGING_FORMAT = originalFormat;
  }
});

test("New Relic enables slow SQL samples at the configured threshold", () => {
  const configFile = fileURLToPath(new URL("../newrelic.cjs", import.meta.url));
  const load = (threshold: string) => spawnSync(
    process.execPath,
    ["-e", "process.stdout.write(JSON.stringify(require(process.argv[1]).config))", configFile],
    { encoding: "utf8", env: { ...process.env, SLOW_QUERY_THRESHOLD: threshold } },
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
