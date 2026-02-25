import type { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/jwt.js";

/**
 * 认证中间件 - 验证 JWT Token
 */
export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ 
      success: false, 
      error: "未提供认证令牌" 
    });
  }

  const payload = verifyAccessToken(token);

  if (!payload) {
    return res.status(401).json({ 
      success: false, 
      error: "认证令牌无效或已过期" 
    });
  }

  // 将用户信息附加到请求对象
  (req as any).userId = payload.userId;
  (req as any).userLoginType = payload.loginType;

  next();
}

/**
 * 可选认证中间件 - 如果有 Token 则验证，否则继续
 */
export function optionalAuthMiddleware(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (token) {
    const payload = verifyAccessToken(token);
    if (payload) {
      (req as any).userId = payload.userId;
      (req as any).userLoginType = payload.loginType;
    }
  }

  next();
}
