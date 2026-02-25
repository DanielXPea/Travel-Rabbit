import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE = process.env.EXPO_PUBLIC_BACKEND_BASE_URL;

interface User {
  id: string;
  phoneNumber?: string;
  nickname?: string;
  avatar?: string | null;
  loginType: 'phone' | 'wechat';
}

interface AuthContextData {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  loginWithPhone: (phoneNumber: string, code: string) => Promise<void>;
  loginWithWechat: (code: string) => Promise<void>;
  sendVerificationCode: (phoneNumber: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

const TOKEN_KEY = '@auth_token';
const USER_KEY = '@user_data';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // 初始化：从本地存储加载认证状态
  useEffect(() => {
    loadAuthState();
  }, []);

  const loadAuthState = async () => {
    try {
      const [token, userData] = await Promise.all([
        AsyncStorage.getItem(TOKEN_KEY),
        AsyncStorage.getItem(USER_KEY),
      ]);

      if (token && userData) {
        setUser(JSON.parse(userData));
      }
    } catch (error) {
      console.error('加载认证状态失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveAuthState = async (token: string, userData: User) => {
    try {
      await Promise.all([
        AsyncStorage.setItem(TOKEN_KEY, token),
        AsyncStorage.setItem(USER_KEY, JSON.stringify(userData)),
      ]);
    } catch (error) {
      console.error('保存认证状态失败:', error);
    }
  };

  const clearAuthState = async () => {
    try {
      await Promise.all([
        AsyncStorage.removeItem(TOKEN_KEY),
        AsyncStorage.removeItem(USER_KEY),
      ]);
    } catch (error) {
      console.error('清除认证状态失败:', error);
    }
  };

  const sendVerificationCode = useCallback(async (phoneNumber: string) => {
    const response = await fetch(`${API_BASE}/api/v1/auth/send-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phoneNumber }),
    });

    const result = await response.json();
    if (!result.success) {
      throw new Error(result.error || '发送验证码失败');
    }
  }, []);

  const loginWithPhone = useCallback(async (phoneNumber: string, code: string) => {
    const response = await fetch(`${API_BASE}/api/v1/auth/login/phone`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phoneNumber, code }),
    });

    const result = await response.json();
    if (!result.success) {
      throw new Error(result.error || '登录失败');
    }

    const { user: userData, tokens } = result.data;
    
    await saveAuthState(tokens.accessToken, userData);
    setUser(userData);
  }, []);

  const loginWithWechat = useCallback(async (code: string) => {
    const response = await fetch(`${API_BASE}/api/v1/auth/login/wechat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });

    const result = await response.json();
    if (!result.success) {
      throw new Error(result.error || '微信登录失败');
    }

    const { user: userData, tokens } = result.data;
    
    await saveAuthState(tokens.accessToken, userData);
    setUser(userData);
  }, []);

  const logout = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem(TOKEN_KEY);
      if (token) {
        await fetch(`${API_BASE}/api/v1/auth/logout`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
        });
      }
    } catch (error) {
      console.error('登出请求失败:', error);
    } finally {
      await clearAuthState();
      setUser(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = await AsyncStorage.getItem(TOKEN_KEY);
    if (!token) {
      await clearAuthState();
      setUser(null);
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/api/v1/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      const result = await response.json();
      if (result.success) {
        setUser(result.data);
      } else {
        await clearAuthState();
        setUser(null);
      }
    } catch (error) {
      console.error('刷新用户信息失败:', error);
      await clearAuthState();
      setUser(null);
    }
  }, []);

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    loginWithPhone,
    loginWithWechat,
    sendVerificationCode,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth 必须在 AuthProvider 内部使用');
  }
  return context;
}
