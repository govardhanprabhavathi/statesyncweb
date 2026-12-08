import { NextFunction, Request, Response } from "express";
import { isDatabaseConnected } from "../config/database";
import { User } from "../models/User";
import { ApiError } from "../utils/ApiError";
import {
  AUTH_COOKIE_NAME,
  extractBearerToken,
  verifyAuthToken,
} from "../utils/token";

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token =
      req.cookies?.[AUTH_COOKIE_NAME] ||
      extractBearerToken(req.headers.authorization);
    if (!token || typeof token !== "string") {
      throw ApiError.unauthorized("Authentication required");
    }

    let payload;
    try {
      payload = verifyAuthToken(token);
    } catch {
      throw ApiError.unauthorized("Invalid or expired session");
    }

    if (!isDatabaseConnected()) {
      throw ApiError.serviceUnavailable();
    }

    const user = await User.findById(payload.userId);
    if (!user) {
      throw ApiError.unauthorized("User account no longer exists");
    }

    req.user = user.toPublicJSON();
    next();
  } catch (error) {
    next(error);
  }
}
