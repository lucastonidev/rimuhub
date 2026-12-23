import { Router } from "express";

const router = Router();

router.get("/", (req, res) => {
  res.render("index", {
    pageTitle: "Visualizar",
    activePage: "index",
    notFound: false,
  });
});

router.get("/add", (req, res) => {
  res.render("add", { pageTitle: "Adicionar Item", activePage: "add" });
});

router.get("/editor", (req, res) => {
  res.render("editor", { pageTitle: "Editor de Capa", activePage: "editor" });
});

router.get("/settings", (req, res) => {
  res.render("settings", {
    pageTitle: "Configurações",
    activePage: "settings",
  });
});

export default router;
