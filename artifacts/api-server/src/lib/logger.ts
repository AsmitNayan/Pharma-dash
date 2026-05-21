import pino from "pino";

const isProduction = process.env.NODE_ENV === "production";
const serviceName = process.env.SERVICE_NAME ?? "api-server";

export const logger = pino({
  name: serviceName,
  level: process.env.LOG_LEVEL ?? "info",
  base: {
    service: serviceName,
    runtime: "nodejs",
    environment: process.env.NODE_ENV ?? "development",
    release: process.env.RELEASE_SHA,
  },
  redact: [
    "req.headers.authorization",
    "req.headers.cookie",
    "res.headers['set-cookie']",
  ],
  ...(isProduction
    ? {}
    : {
        transport: {
          target: "pino-pretty",
          options: { colorize: true },
        },
      }),
});
