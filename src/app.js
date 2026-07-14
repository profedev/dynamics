import express from "express";
import { generateDataset } from "./data/generator.js";
import { entityNames, metadataXml, serviceDocument } from "./lib/metadata.js";
import { queryEntity } from "./lib/odata.js";
import { requestOrigin } from "./lib/request-url.js";

export function createApp(options = {}) {
  const config = {
    seed: Number(options.seed ?? process.env.SEED ?? 365),
    months: Number(options.months ?? process.env.MONTHS ?? 24),
    invoiceCount: Number(options.invoiceCount ?? process.env.INVOICE_COUNT ?? 720)
  };
  const dataset = generateDataset(config);
  const entities = new Set(entityNames());
  const app = express();

  // Necesario detrás del proxy de Vercel para construir URLs HTTPS correctas.
  app.set("trust proxy", true);
  app.disable("x-powered-by");
  app.use(express.json({ limit: "1mb" }));
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, Prefer");
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.setHeader("OData-Version", "4.0");
    if (req.method === "OPTIONS") return res.sendStatus(204);
    return next();
  });

  app.get("/", (req, res) => {
    res.json({
      name: "Dynamics 365 F&O Rentabilidad Mock API",
      purpose: "POC educativa; no contiene datos reales de Microsoft Dynamics ni de Soriana.",
      serviceRoot: `${requestOrigin(req)}/data`,
      health: `${requestOrigin(req)}/health`
    });
  });

  app.get("/health", (req, res) => {
    res.json({
      status: "ok",
      generatedAt: new Date().toISOString(),
      configuration: config,
      recordCounts: Object.fromEntries(Object.entries(dataset).map(([name, rows]) => [name, rows.length]))
    });
  });

  app.get("/data", (req, res) => {
    const baseUrl = `${requestOrigin(req)}/data`;
    res.json(serviceDocument(baseUrl));
  });

  app.get("/data/$metadata", (req, res) => {
    res.type("application/xml").send(metadataXml());
  });

  app.get("/data/:entity", (req, res, next) => {
    try {
      const { entity } = req.params;
      if (!entities.has(entity)) {
        return res.status(404).json({
          error: {
            code: "EntityNotFound",
            message: `La entidad '${entity}' no existe.`,
            availableEntities: [...entities]
          }
        });
      }
      const payload = queryEntity(dataset[entity], req);
      payload["@odata.context"] = `${requestOrigin(req)}/data/$metadata#${entity}`;
      return res.json(payload);
    } catch (error) {
      return next(error);
    }
  });

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    return res.status(400).json({
      error: {
        code: "InvalidQuery",
        message: error.message
      }
    });
  });

  return app;
}
