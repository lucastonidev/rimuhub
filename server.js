import express from "express";
import path from "node:path";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import indexRoutes from "./src/routes/index.routes.js";
import itemsRoutes from "./src/routes/items.routes.js";
import changelogRoutes from "./src/routes/changelog.routes.js";
import settingsRoutes from "./src/routes/settings.routes.js";
import driveRoutes from "./src/routes/drive.routes.js";

if (!process.env.VERCEL) {
  dotenv.config({ path: ".env" });
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.use("/", indexRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/drive", driveRoutes);
app.use("/items", itemsRoutes);
app.use("/changelog", changelogRoutes);

app.use((req, res) => {
  if (req.path.startsWith("/items") || req.path.startsWith("/api/")) {
    return res.status(404).json({ error: "Rota não encontrada" });
  }
  return res.status(404).render("index", {
    pageTitle: "Não encontrado",
    activePage: "",
    notFound: true,
  });
});

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ error: err.message || "Erro interno do servidor" });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Rimuhub rodando em http://localhost:${PORT}`);
  });
}

export default app;
