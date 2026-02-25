import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-change-in-production';

interface TokenPayload {
  userId: string;
  phoneNumber?: string;
  wechatOpenid?: string;
  loginType: 'phone' | 'wechat';
}

interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

/**
 * 生成 Access Token
 */
export function generateAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: '7d', // 7天有效期
  });
}

/**
 * 生成 Refresh Token
 */
export function generateRefreshToken(userId: string): string {
  return jwt.sign({ userId }, JWT_REFRESH_SECRET, {
    expiresIn: '30d', // 30天有效期
  });
}

/**
 * 生成 Token 对（Access + Refresh）
 */
export function generateTokenPair(payload: TokenPayload): TokenPair {
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload.userId);
  
  return {
    accessToken,
    refreshToken,
    expiresIn: 7 * 24 * 60 * 60, // 7天（秒）
  };
}

/**
 * 验证 Access Token
 */
export function verifyAccessToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch (error) {
    return null;
  }
}

/**
 * 验证 Refresh Token
 */
export function verifyRefreshToken(token: string): { userId: string } | null {
  try {
    return jwt.verify(token, JWT_REFRESH_SECRET) as { userId: string };
  } catch (error) {
    return null;
  }
}

/**
 * 从 Token 中提取用户ID
 */
export function getUserIdFromToken(token: string): string | null {
  const payload = verifyAccessToken(token);
  return payload?.userId || null;
}
