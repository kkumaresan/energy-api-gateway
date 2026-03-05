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

  optimizationServiceUrl:
    process.env.OPTIMIZATION_SERVICE_URL || "http://localhost:8083",

  alertServiceUrl: process.env.ALERT_SERVICE_URL || "http://localhost:8084",

  cors: {
    origin: process.env.CORS_ORIGIN || "*",
  },

  jwtSecret: process.env.JWT_SECRET || "dev-secret-change-in-prod",
  jwtAccessExpiry: "15m",
  jwtRefreshExpiry: "7d",

  dbPath: process.env.DB_PATH || "./data/platform.db",
  adminInitialPassword: process.env.ADMIN_INITIAL_PASSWORD || "admin-change-me",
};
