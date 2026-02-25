import express, { type Request, type Response } from "express";
import { getSupabaseClient } from "../storage/database/supabase-client.js";
import { generateTokenPair, verifyRefreshToken } from "../utils/jwt.js";
import bcrypt from "bcryptjs";

const router = express.Router();
const client = getSupabaseClient();

const SALT_ROUNDS = 10;

/**
 * 生成6位验证码
 */
function generateCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// ========== 账号密码注册/登录 ==========

/**
 * 用户注册
 * POST /api/v1/auth/register
 */
router.post("/register", async (req: Request, res: Response) => {
  try {
    const { username, password, nickname } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        error: "用户名和密码不能为空"
      });
    }

    // 验证用户名格式（字母数字，4-20位）
    if (!/^[a-zA-Z0-9]{4,20}$/.test(username)) {
      return res.status(400).json({
        success: false,
        error: "用户名只能包含字母和数字，长度4-20位"
      });
    }

    // 验证密码强度（至少6位）
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: "密码长度至少6位"
      });
    }

    // 检查用户名是否已存在
    const { data: existingUser } = await client
      .from("users")
      .select("*")
      .eq("username", username)
      .limit(1);

    if (existingUser && existingUser.length > 0) {
      return res.status(409).json({
        success: false,
        error: "用户名已被注册"
      });
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    // 创建用户
    const { data: newUser, error } = await client
      .from("users")
      .insert({
        username,
        password: hashedPassword,
        nickname: nickname || `用户${username}`,
        login_type: "password",
        status: "active",
        last_login_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error || !newUser) {
      console.error("创建用户失败:", error);
      return res.status(500).json({
        success: false,
        error: "注册失败，请稍后重试"
      });
    }

    // 生成 Token
    const tokens = generateTokenPair({
      userId: newUser.id,
      username: newUser.username,
      loginType: "password",
    });

    // 保存会话
    await client.from("user_sessions").insert({
      user_id: newUser.id,
      token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
      expires_at: new Date(Date.now() + tokens.expiresIn * 1000).toISOString(),
      device_info: req.headers["user-agent"] || null,
    });

    res.json({
      success: true,
      message: "注册成功",
      data: {
        user: {
          id: newUser.id,
          username: newUser.username,
          nickname: newUser.nickname,
          avatar: newUser.avatar,
        },
        tokens,
      },
    });
  } catch (error: any) {
    console.error("注册失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 账号密码登录
 * POST /api/v1/auth/login
 */
router.post("/login", async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        error: "用户名和密码不能为空"
      });
    }

    // 查找用户
    const { data: users, error } = await client
      .from("users")
      .select("*")
      .eq("username", username)
      .limit(1);

    if (error) {
      console.error("查询用户失败:", error);
      return res.status(500).json({
        success: false,
        error: "登录失败，请稍后重试"
      });
    }

    if (!users || users.length === 0) {
      return res.status(401).json({
        success: false,
        error: "用户名或密码错误"
      });
    }

    const user = users[0];

    // 验证密码
    const isPasswordValid = await bcrypt.compare(password, user.password || "");

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: "用户名或密码错误"
      });
    }

    // 检查用户状态
    if (user.status === "banned") {
      return res.status(403).json({
        success: false,
        error: "账号已被禁用"
      });
    }

    // 更新最后登录时间
    await client
      .from("users")
      .update({
        last_login_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq("id", user.id);

    // 生成 Token
    const tokens = generateTokenPair({
      userId: user.id,
      username: user.username,
      loginType: "password",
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
      message: "登录成功",
      data: {
        user: {
          id: user.id,
          username: user.username,
          nickname: user.nickname,
          avatar: user.avatar,
        },
        tokens,
      },
    });
  } catch (error: any) {
    console.error("登录失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ========== 邮箱验证码登录 ==========

/**
 * 发送邮箱验证码
 * POST /api/v1/auth/send-email-code
 */
router.post("/send-email-code", async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    // 验证邮箱格式
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        error: "邮箱格式不正确"
      });
    }

    // 检查是否频繁发送（1分钟内）
    const { data: recentCode } = await client
      .from("email_verification_codes")
      .select("*")
      .eq("email", email)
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
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10分钟后过期

    // 保存验证码
    await client.from("email_verification_codes").insert({
      email,
      code,
      type: "login",
      expires_at: expiresAt.toISOString(),
    });

    // 沙箱环境：验证码显示在控制台
    console.log(`[邮箱验证码] 发送到 ${email}: ${code}`);

    res.json({
      success: true,
      message: "验证码已发送",
      code: code, // 沙箱环境返回验证码，方便测试
      expiresIn: 600, // 10分钟（秒）
    });
  } catch (error: any) {
    console.error("发送邮箱验证码失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 邮箱验证码登录/注册
 * POST /api/v1/auth/login/email
 */
router.post("/login/email", async (req: Request, res: Response) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({
        success: false,
        error: "邮箱和验证码不能为空"
      });
    }

    // 验证邮箱格式
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        error: "邮箱格式不正确"
      });
    }

    // 查找有效的验证码
    const { data: validCode } = await client
      .from("email_verification_codes")
      .select("*")
      .eq("email", email)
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
      .from("email_verification_codes")
      .update({ used_at: new Date().toISOString() })
      .eq("id", validCode[0].id);

    // 查找或创建用户
    let user;
    const { data: existingUser } = await client
      .from("users")
      .select("*")
      .eq("email", email)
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
      // 创建新用户
      const { data: newUser } = await client
        .from("users")
        .insert({
          email,
          nickname: `用户${email.split('@')[0]}`,
          login_type: "email",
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
      email: user.email,
      loginType: "email",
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
      message: "登录成功",
      data: {
        user: {
          id: user.id,
          email: user.email,
          nickname: user.nickname,
          avatar: user.avatar,
        },
        tokens,
      },
    });
  } catch (error: any) {
    console.error("邮箱登录失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ========== 通用功能 ==========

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

    const payload = verifyRefreshToken(refreshToken);
    if (!payload) {
      return res.status(401).json({
        success: false,
        error: "刷新令牌无效或已过期"
      });
    }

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

    const tokens = generateTokenPair({
      userId: payload.userId,
      loginType: payload.loginType,
    });

    await client
      .from("user_sessions")
      .update({
        token: tokens.accessToken,
        refresh_token: tokens.refreshToken,
        expires_at: new Date(Date.now() + tokens.expiresIn * 1000).toISOString(),
      })
      .eq("refresh_token", refreshToken);

    res.json({
      success: true,
      data: { tokens },
    });
  } catch (error: any) {
    console.error("刷新令牌失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 退出登录
 * POST /api/v1/auth/logout
 */
router.post("/logout", async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      await client
        .from("user_sessions")
        .delete()
        .eq("token", token);
    }

    res.json({ success: true, message: "退出登录成功" });
  } catch (error: any) {
    console.error("退出登录失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 获取当前用户信息
 * GET /api/v1/auth/me
 */
router.get("/me", async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({
        success: false,
        error: "未提供认证令牌"
      });
    }

    const token = authHeader.replace("Bearer ", "");

    const { data: session } = await client
      .from("user_sessions")
      .select("user_id")
      .eq("token", token)
      .gt("expires_at", new Date().toISOString())
      .limit(1);

    if (!session || session.length === 0) {
      return res.status(401).json({
        success: false,
        error: "会话已过期"
      });
    }

    const { data: user } = await client
      .from("users")
      .select("id, username, email, nickname, avatar, login_type, status")
      .eq("id", session[0].user_id)
      .single();

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "用户不存在"
      });
    }

    res.json({
      success: true,
      data: user,
    });
  } catch (error: any) {
    console.error("获取用户信息失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
