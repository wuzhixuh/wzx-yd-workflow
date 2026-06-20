import "dotenv/config";
import cors from "cors";
import express from "express";
import { categoriesRouter } from "./routes/categories.js";
import { categoryNodesRouter } from "./routes/categoryNodes.js";
import { dashboardRouter } from "./routes/dashboard.js";
import { inventoryRouter } from "./routes/inventory.js";
import { skusRouter } from "./routes/skus.js";

const app = express();
const port = Number(process.env.PORT ?? 4000);
const allowedOrigins = (process.env.CORS_ORIGIN ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(express.json());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`CORS blocked origin: ${origin}`));
    },
  }),
);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "phone-accessories-inventory-server" });
});

app.use("/api/categories", categoriesRouter);
app.use("/api/category-nodes", categoryNodesRouter);
app.use("/api/skus", skusRouter);
app.use("/api/inventory", inventoryRouter);
app.use("/api/dashboard", dashboardRouter);

app.listen(port, () => {
  console.log(`API server listening on http://127.0.0.1:${port}`);
});
