export const config = {
  port: parseInt(process.env.API_PORT || "8080", 10),
  host: process.env.API_HOST || "0.0.0.0",

  influxdb: {
    url: process.env.INFLUXDB_URL || "http://localhost:8086",
    token: process.env.INFLUXDB_TOKEN || "energy-dev-token-2026",
    org: process.env.INFLUXDB_ORG || "energy-platform",
    bucket: process.env.INFLUXDB_BUCKET || "energy_data",
  },

  analyticsServiceUrl:
    process.env.ANALYTICS_SERVICE_URL || "http://localhost:8081",

  mlServiceUrl: process.env.ML_SERVICE_URL || "http://localhost:8082",

  cors: {
    origin: process.env.CORS_ORIGIN || "*",
  },
} as const;
