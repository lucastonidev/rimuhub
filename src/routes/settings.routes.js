import { Router } from "express";
import {
  getSettingsStatus,
  saveSettings,
  clearSettings,
  getShareLink,
} from "../controllers/settings.controller.js";

const router = Router();

router.get("/", getSettingsStatus);
router.get("/share-link", getShareLink);
router.post("/", saveSettings);
router.delete("/", clearSettings);

export default router;
