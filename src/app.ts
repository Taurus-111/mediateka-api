import cookieParser from "cookie-parser";
import express from "express";
import fs from "node:fs";
import { pinoHttp } from "pino-http";
import swaggerUi from "swagger-ui-express";
import YAML from "yaml";
import { authRouter } from "./auth/auth.router.ts";
import { logger } from "./logger.ts";
import { mediaRouter } from "./media/media.router.ts";
import { errorHandler } from "./middleware/error-handler.ts";
import { notFound } from "./middleware/not-found.ts";

export const app = express();
const openApiDocument = YAML.parse(
  fs.readFileSync(new URL("../docs/openapi.yaml", import.meta.url), "utf8"),
) as object;

app.use(
  pinoHttp({
    logger,
    customLogLevel: (_req, res, err) =>
      err !== undefined || res.statusCode >= 500 ? "error" : "info",
    serializers: {
      req: (req: { method: string; url: string }) => ({
        method: req.method,
        url: req.url,
      }),
      res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
    },
  }),
);
app.use(express.json());
app.use(cookieParser());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(openApiDocument, {
    customSiteTitle: "Mediateka API",
    swaggerOptions: {
      withCredentials: true,
      persistAuthorization: true,
    },
  }),
);

app.use("/auth", authRouter);
app.use("/media", mediaRouter);

app.use(notFound);
app.use(errorHandler);
