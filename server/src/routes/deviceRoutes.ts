import { Router } from "express";
import {
  deleteDevice,
  listDevices,
  registerDevice,
} from "../controllers/deviceController";
import { requireAuth } from "../middleware/authMiddleware";

const router = Router();

router.use(requireAuth);

router.get("/", listDevices);
router.post("/register", registerDevice);
router.delete("/:deviceId", deleteDevice);

export default router;
