import express, { Router } from "express";
import {
  listItems,
  createItem,
  updateItem,
  removeItem,
  getFavicon,
  getFaviconCandidates,
  proxyIconImage,
  uploadItemImageToDrive,
} from "../controllers/items.controller.js";

const router = Router();

router.get("/", listItems);
router.get("/favicon", getFavicon);
router.get("/favicons", getFaviconCandidates);
router.get("/icon-proxy", proxyIconImage);
router.post(
  "/upload-drive",
  express.raw({ type: ["image/png", "application/octet-stream"], limit: "6mb" }),
  uploadItemImageToDrive,
);
router.post("/", createItem);
router.patch("/:id", updateItem);
router.delete("/:id", removeItem);

export default router;
