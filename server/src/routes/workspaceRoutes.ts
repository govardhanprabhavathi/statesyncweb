import { Router } from "express";
import {
  createSnapshot,
  listWorkspaceHistory,
  restoreSnapshot,
} from "../controllers/recoveryController";
import {
  createWorkspace,
  deleteWorkspace,
  getWorkspaceById,
  listWorkspaces,
  saveWorkspaceStateDirect,
  updateWorkspace,
} from "../controllers/workspaceController";
import { requireAuth } from "../middleware/authMiddleware";

const router = Router();

router.use(requireAuth);

router.get("/", listWorkspaces);
router.post("/", createWorkspace);
router.get("/:id", getWorkspaceById);
router.patch("/:id", updateWorkspace);
router.delete("/:id", deleteWorkspace);
router.put("/:id/state", saveWorkspaceStateDirect);

router.get("/:id/history", listWorkspaceHistory);
router.post("/:id/snapshots", createSnapshot);
router.post("/:id/restore/:historyId", restoreSnapshot);

export default router;
