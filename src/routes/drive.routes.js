import { Router } from "express";
import {
  startDriveAuth,
  handleDriveCallback,
  getDriveFolders,
  disconnectDrive,
} from "../controllers/drive.controller.js";

const router = Router();

router.get("/auth", startDriveAuth);
router.get("/callback", handleDriveCallback);
router.get("/folders", getDriveFolders);
router.delete("/auth", disconnectDrive);

export default router;
