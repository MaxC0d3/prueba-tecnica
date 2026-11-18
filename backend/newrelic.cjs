const slowQueryThreshold = process.env.SLOW_QUERY_THRESHOLD ?? "100ms";
const slowQueryThresholdMs = Number(slowQueryThreshold.slice(0, -2));

if (
  !/^[1-9]\d*ms$/.test(slowQueryThreshold) ||
  !Number.isSafeInteger(slowQueryThresholdMs)
) {
  throw new Error(
    "SLOW_QUERY_THRESHOLD debe ser un número positivo de milisegundos, por ejemplo 100ms"
  );
}

exports.config = {
  app_name: [process.env.SERVICE_NAME || "cemaco-products-api"],
  agent_enabled: Boolean(process.env.NEW_RELIC_LICENSE_KEY),

  logging: {
    level: "warn",
    filepath: "stderr",
  },

  utilization: {
    detect_aws: false,
    detect_azure: false,
    detect_gcp: false,
  },

  slow_sql: {
    enabled: true,
  },

  transaction_tracer: {
    enabled: true,
    record_sql: "obfuscated",
    explain_threshold: slowQueryThresholdMs,
  },

  distributed_tracing: {
    enabled: true,
  },
};
