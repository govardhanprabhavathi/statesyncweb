import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Device } from "../models/Device";
import { Workspace } from "../models/Workspace";
import { getSocketServer } from "../sockets/ioRegistry";
import { ApiError } from "../utils/ApiError";

const registerDeviceSchema = z.object({
  deviceKey: z.string().trim().min(4).max(128),
  name: z.string().trim().min(1).max(120),
  platform: z.string().trim().max(80).optional().default("Web Browser"),
  activeWorkspaceId: z.string().nullable().optional(),
});

export async function getFormattedUserDevices(userId: string) {
  const devices = await Device.find({ userId })
    .sort({ lastSeenAt: -1 })
    .populate("activeWorkspaceId", "name")
    .lean();
  return devices.map((d) => ({
    ...d,
    id: d._id.toString(),
  }));
}

export async function listDevices(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw ApiError.unauthorized();

    const devices = await getFormattedUserDevices(req.user.id);

    res.status(200).json({
      success: true,
      devices,
    });
  } catch (error) {
    next(error);
  }
}

export async function registerDevice(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const data = registerDeviceSchema.parse(req.body);

    let verifiedWorkspaceId = null;
    if (
      data.activeWorkspaceId &&
      mongoose.Types.ObjectId.isValid(data.activeWorkspaceId)
    ) {
      const ws = await Workspace.findOne({
        _id: data.activeWorkspaceId,
        ownerId: req.user.id,
      }).select("_id");
      if (ws) verifiedWorkspaceId = ws._id;
    }

    const device = await Device.findOneAndUpdate(
      { userId: req.user.id, deviceKey: data.deviceKey },
      {
        userId: req.user.id,
        deviceKey: data.deviceKey,
        name: data.name,
        platform: data.platform,
        userAgent: String(req.headers["user-agent"] ?? "").slice(0, 400),
        status: "online",
        activeWorkspaceId: verifiedWorkspaceId,
        lastSeenAt: new Date(),
      },
      { upsert: true, returnDocument: "after" }
    );

    const io = getSocketServer();
    if (io) {
      const devices = await getFormattedUserDevices(req.user.id);
      io.to(`user:${req.user.id}`).emit("devices:updated", { devices });
    }

    res.status(200).json({
      success: true,
      device: {
        ...device.toObject(),
        id: device._id.toString(),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteDevice(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const deviceId = String(req.params.deviceId ?? "");
    if (!mongoose.Types.ObjectId.isValid(deviceId)) {
      throw ApiError.badRequest("Invalid device ID");
    }

    const deleted = await Device.findOneAndDelete({
      _id: deviceId,
      userId: req.user.id,
    });
    if (!deleted) {
      throw ApiError.notFound("Device not found");
    }

    const io = getSocketServer();
    if (io) {
      const devices = await getFormattedUserDevices(req.user.id);
      io.to(`user:${req.user.id}`).emit("devices:updated", { devices });
    }

    res.status(200).json({
      success: true,
      message: "Device removed",
    });
  } catch (error) {
    next(error);
  }
}
