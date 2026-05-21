import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

const healthcheckPaths = new Set(["/healthz", "/api/healthz"]);

app.use(
  pinoHttp({
    logger,
    autoLogging: {
      ignore(req) {
        return req.method === "OPTIONS" || healthcheckPaths.has(req.url?.split("?")[0] ?? "");
      },
    },
    customLogLevel(_req, res, err) {
      if (err || res.statusCode >= 500) {
        return "error";
      }
      if (res.statusCode >= 400) {
        return "warn";
      }
      return "info";
    },
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

export default app;
