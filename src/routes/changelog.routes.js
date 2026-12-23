import { Router } from "express";
import { renderChangelog } from "../controllers/changelog.controller.js";

const router = Router();

router.get("/", renderChangelog);

export default router;
