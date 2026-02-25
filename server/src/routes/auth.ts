import express, { type Request, type Response } from "express";
import { getSupabaseClient } from "../storage/database/supabase-client.js";
import { generateTokenPair, verifyRefreshToken } from "../utils/jwt.js";
import { authMiddleware } from "../middleware/auth.js";

const router = express.Router();
const client = getSupabaseClient();

// ========== 工具函数 ==========

/**
 * 生成6位验证码
 */
function generateCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * 发送验证码（模拟实现）
 */
async function sendVerificationCode(phoneNumber: string, code: string): Promise<void> {
  // 实际项目中需要对接阿里云短信、腾讯云短信等服务
  console.log(`[模拟短信] 发送验证码到 ${phoneNumber}: ${code}`);
  
  // TODO: 对接真实短信服务
  // const result = await smsClient.send({
  //   phoneNumber,
  //   templateCode: 'SMS_TEMPLATE_ID',
  //   templateParam: { code }
  // });
}

// ========== 路由 ==========

/**
 * 发送验证码
 * POST /api/v1/auth/send-code
 */
router.post("/send-code", async (req: Request, res: Response) => {
  try {
    const { phoneNumber } = req.body;

    // 验证手机号格式
    if (!phoneNumber || !/^1[3-9]\d{9}$/.test(phoneNumber)) {
      return res.status(400).json({ 
        success: false, 
        error: "手机号格式不正确" 
      });
    }

    // 检查是否频繁发送（1分钟内）
    const { data: recentCode } = await client
      .from("phone_verification_codes")
      .select("*")
      .eq("phone_number", phoneNumber)
      .gte("created_at", new Date(Date.now() - 60 * 1000).toISOString())
      .order("created_at", { ascending: false })
      .limit(1);

    if (recentCode && recentCode.length > 0) {
      return res.status(429).json({ 
        success: false, 
        error: "验证码发送过于频繁，请稍后再试" 
      });
    }

    // 生成验证码
    const code = generateCode();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5分钟后过期

    // 保存验证码
    await client.from("phone_verification_codes").insert({
      phone_number: phoneNumber,
      code,
      type: "login",
      expires_at: expiresAt.toISOString(),
    });

    // 发送验证码
    await sendVerificationCode(phoneNumber, code);

    res.json({ 
      success: true, 
      message: "验证码已发送",
      expiresIn: 300, // 5分钟（秒）
      code: code, // 返回验证码用于测试
    });
  } catch (error: any) {
    console.error("发送验证码失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 手机号验证码登录/注册
 * POST /api/v1/auth/login/phone
 */
router.post("/login/phone", async (req: Request, res: Response) => {
  try {
    const { phoneNumber, code } = req.body;

    // 验证参数
    if (!phoneNumber || !code) {
      return res.status(400).json({ 
        success: false, 
        error: "手机号和验证码不能为空" 
      });
    }

    // 验证手机号格式
    if (!/^1[3-9]\d{9}$/.test(phoneNumber)) {
      return res.status(400).json({ 
        success: false, 
        error: "手机号格式不正确" 
      });
    }

    // 查找有效的验证码
    const { data: validCode } = await client
      .from("phone_verification_codes")
      .select("*")
      .eq("phone_number", phoneNumber)
      .eq("code", code)
      .eq("type", "login")
      .gt("expires_at", new Date().toISOString())
      .is("used_at", null)
      .order("created_at", { ascending: false })
      .limit(1);

    if (!validCode || validCode.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: "验证码无效或已过期" 
      });
    }

    // 标记验证码为已使用
    await client
      .from("phone_verification_codes")
      .update({ used_at: new Date().toISOString() })
      .eq("id", validCode[0].id);

    // 查找或创建用户
    let user;
    const { data: existingUser } = await client
      .from("users")
      .select("*")
      .eq("phone_number", phoneNumber)
      .limit(1);

    if (existingUser && existingUser.length > 0) {
      // 更新最后登录时间
      user = existingUser[0];
      await client
        .from("users")
        .update({ 
          last_login_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq("id", user.id);
    } else {
      // 创建新用户
      const { data: newUser } = await client
        .from("users")
        .insert({
          phone_number: phoneNumber,
          nickname: `用户${phoneNumber.slice(-4)}`,
          login_type: "phone",
          status: "active",
          last_login_at: new Date().toISOString(),
        })
        .select()
        .single();

      user = newUser;
    }

    if (!user) {
      return res.status(500).json({ 
        success: false, 
        error: "用户创建失败" 
      });
    }

    // 生成 Token
    const tokens = generateTokenPair({
      userId: user.id,
      phoneNumber: user.phone_number || undefined,
      loginType: "phone",
    });

    // 保存会话
    await client.from("user_sessions").insert({
      user_id: user.id,
      token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
      expires_at: new Date(Date.now() + tokens.expiresIn * 1000).toISOString(),
      device_info: req.headers["user-agent"] || null,
    });

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          phoneNumber: user.phone_number,
          nickname: user.nickname,
          avatar: user.avatar,
        },
        tokens,
      },
    });
  } catch (error: any) {
    console.error("手机号登录失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 微信登录（模拟实现）
 * POST /api/v1/auth/login/wechat
 */
router.post("/login/wechat", async (req: Request, res: Response) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({ 
        success: false, 
        error: "微信授权码不能为空" 
      });
    }

    // TODO: 实际项目中需要调用微信开放平台 API
    // 1. 使用 code 换取 access_token 和 openid
    // 2. 使用 access_token 获取用户信息
    
    // 模拟实现：生成一个假的 openid
    const mockOpenid = `mock_openid_${Date.now()}`;
    
    // 查找或创建用户
    let user;
    const { data: existingUser } = await client
      .from("users")
      .select("*")
      .eq("wechat_openid", mockOpenid)
      .limit(1);

    if (existingUser && existingUser.length > 0) {
      user = existingUser[0];
      await client
        .from("users")
        .update({ 
          last_login_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq("id", user.id);
    } else {
      const { data: newUser } = await client
        .from("users")
        .insert({
          wechat_openid: mockOpenid,
          nickname: "微信用户",
          login_type: "wechat",
          status: "active",
          last_login_at: new Date().toISOString(),
        })
        .select()
        .single();

      user = newUser;
    }

    if (!user) {
      return res.status(500).json({ 
        success: false, 
        error: "用户创建失败" 
      });
    }

    // 生成 Token
    const tokens = generateTokenPair({
      userId: user.id,
      wechatOpenid: user.wechat_openid || undefined,
      loginType: "wechat",
    });

    // 保存会话
    await client.from("user_sessions").insert({
      user_id: user.id,
      token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
      expires_at: new Date(Date.now() + tokens.expiresIn * 1000).toISOString(),
      device_info: req.headers["user-agent"] || null,
    });

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          nickname: user.nickname,
          avatar: user.avatar,
        },
        tokens,
      },
    });
  } catch (error: any) {
    console.error("微信登录失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 刷新 Token
 * POST /api/v1/auth/refresh
 */
router.post("/refresh", async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ 
        success: false, 
        error: "刷新令牌不能为空" 
      });
    }

    // 验证 Refresh Token
    const payload = verifyRefreshToken(refreshToken);
    if (!payload) {
      return res.status(401).json({ 
        success: false, 
        error: "刷新令牌无效或已过期" 
      });
    }

    // 查找会话
    const { data: session } = await client
      .from("user_sessions")
      .select("*")
      .eq("refresh_token", refreshToken)
      .gt("expires_at", new Date().toISOString())
      .limit(1);

    if (!session || session.length === 0) {
      return res.status(401).json({ 
        success: false, 
        error: "会话已失效，请重新登录" 
      });
    }

    // 获取用户信息
    const { data: user } = await client
      .from("users")
      .select("*")
      .eq("id", payload.userId)
      .limit(1);

    if (!user || user.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: "用户不存在" 
      });
    }

    // 生成新 Token
    const tokens = generateTokenPair({
      userId: user[0].id,
      phoneNumber: user[0].phone_number || undefined,
      wechatOpenid: user[0].wechat_openid || undefined,
      loginType: user[0].login_type as 'phone' | 'wechat',
    });

    // 更新会话
    await client
      .from("user_sessions")
      .update({ 
        token: tokens.accessToken,
        refresh_token: tokens.refreshToken,
        expires_at: new Date(Date.now() + tokens.expiresIn * 1000).toISOString()
      })
      .eq("id", session[0].id);

    res.json({
      success: true,
      data: {
        tokens,
      },
    });
  } catch (error: any) {
    console.error("刷新 Token 失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 登出
 * POST /api/v1/auth/logout
 */
router.post("/logout", async (req: Request, res: Response) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (token) {
      // 删除会话
      await client
        .from("user_sessions")
        .delete()
        .eq("token", token);
    }

    res.json({ success: true });
  } catch (error: any) {
    console.error("登出失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 获取当前用户信息
 * GET /api/v1/auth/me
 */
router.get("/me", authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        error: "未授权" 
      });
    }

    const { data: user } = await client
      .from("users")
      .select("id, phone_number, wechat_openid, nickname, avatar, login_type, created_at")
      .eq("id", userId)
      .limit(1);

    if (!user || user.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: "用户不存在" 
      });
    }

    res.json({ 
      success: true, 
      data: user[0] 
    });
  } catch (error: any) {
    console.error("获取用户信息失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
