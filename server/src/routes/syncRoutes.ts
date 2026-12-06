import { Router } from "express";
import {
  pushSyncOperation,
  replaySyncOperations,
} from "../controllers/syncController";
import { requireAuth } from "../middleware/authMiddleware";

const router = Router();

router.use(requireAuth);

router.post("/operations", pushSyncOperation);
router.post("/replay", replaySyncOperations);

export default router;
