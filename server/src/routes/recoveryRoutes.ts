import { Router } from "express";
import {
  getRecoverableSessions,
  listConflicts,
  listGlobalHistory,
  markSessionInterrupted,
  resolveConflictHandler,
} from "../controllers/recoveryController";
import { requireAuth } from "../middleware/authMiddleware";

const router = Router();

router.use(requireAuth);

router.get("/history", listGlobalHistory);
router.get("/recovery/sessions", getRecoverableSessions);
router.post("/recovery/mark-interrupted", markSessionInterrupted);
router.get("/conflicts", listConflicts);
router.post("/conflicts/:conflictId/resolve", resolveConflictHandler);

export default router;
