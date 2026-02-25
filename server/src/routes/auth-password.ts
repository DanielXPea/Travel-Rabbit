import express, { type Request, type Response } from "express";
import { getSupabaseClient } from "../storage/database/supabase-client.js";
import { generateTokenPair } from "../utils/jwt.js";
import bcrypt from "bcryptjs";

const router = express.Router();
const client = getSupabaseClient();

const SALT_ROUNDS = 10;

/**
 * 用户注册
 * POST /api/v1/auth/register
 */
router.post("/register", async (req: Request, res: Response) => {
  try {
    const { username, password, nickname } = req.body;

    // 验证参数
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        error: "用户名和密码不能为空"
      });
    }

    // 验证用户名格式（字母数字，6-20位）
    if (!/^[a-zA-Z0-9]{6,20}$/.test(username)) {
      return res.status(400).json({
        success: false,
        error: "用户名只能包含字母和数字，长度6-20位"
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
 * POST /api/v1/auth/login/password
 */
router.post("/login/password", async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;

    // 验证参数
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

export default router;
