import React, { useState, useMemo } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { FontAwesome6 } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/contexts/AuthContext';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { Spacing, BorderRadius } from '@/constants/theme';

function createStyles(theme: any, isDark: boolean) {
  return {
    container: {
      flex: 1,
      backgroundColor: theme.backgroundRoot,
    },
    scrollContent: {
      flexGrow: 1,
      padding: Spacing.lg,
    },
    header: {
      alignItems: 'center' as const,
      marginTop: Spacing['3xl'],
      marginBottom: Spacing['2xl'],
    },
    logoContainer: {
      width: 80,
      height: 80,
      borderRadius: BorderRadius.xl,
      backgroundColor: theme.primary,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      marginBottom: Spacing.lg,
    },
    title: {
      fontSize: 24,
      fontWeight: '700' as const,
      color: theme.textPrimary,
      marginBottom: Spacing.sm,
    },
    subtitle: {
      fontSize: 14,
      color: theme.textMuted,
    },
    tabContainer: {
      flexDirection: 'row' as const,
      marginBottom: Spacing.lg,
      backgroundColor: theme.backgroundTertiary,
      borderRadius: BorderRadius.lg,
      padding: 4,
    },
    tab: {
      flex: 1,
      paddingVertical: Spacing.md,
      alignItems: 'center' as const,
      borderRadius: BorderRadius.md,
    },
    tabActive: {
      backgroundColor: theme.backgroundDefault,
    },
    tabText: {
      fontSize: 14,
      color: theme.textMuted,
    },
    tabTextActive: {
      color: theme.textPrimary,
      fontWeight: '600' as const,
    },
    formContainer: {
      backgroundColor: theme.backgroundDefault,
      borderRadius: BorderRadius.xl,
      padding: Spacing.xl,
      marginBottom: Spacing.lg,
    },
    inputGroup: {
      marginBottom: Spacing.lg,
    },
    inputLabel: {
      fontSize: 14,
      fontWeight: '500' as const,
      color: theme.textSecondary,
      marginBottom: Spacing.sm,
    },
    inputContainer: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      backgroundColor: theme.backgroundTertiary,
      borderRadius: BorderRadius.lg,
      paddingHorizontal: Spacing.md,
    },
    inputIcon: {
      marginRight: Spacing.sm,
    },
    input: {
      flex: 1,
      paddingVertical: Spacing.md,
      fontSize: 16,
      color: theme.textPrimary,
    },
    codeInputContainer: {
      flexDirection: 'row' as const,
      gap: Spacing.md,
    },
    codeInput: {
      flex: 1,
    },
    sendCodeButton: {
      backgroundColor: theme.primary,
      paddingVertical: Spacing.md,
      paddingHorizontal: Spacing.lg,
      borderRadius: BorderRadius.lg,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      minWidth: 100,
    },
    sendCodeButtonDisabled: {
      backgroundColor: theme.textMuted,
    },
    loginButton: {
      backgroundColor: theme.primary,
      paddingVertical: Spacing.lg,
      borderRadius: BorderRadius.lg,
      alignItems: 'center' as const,
      marginTop: Spacing.md,
    },
    loginButtonDisabled: {
      opacity: 0.6,
    },
    divider: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      marginVertical: Spacing.lg,
    },
    dividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: theme.border,
    },
    dividerText: {
      marginHorizontal: Spacing.md,
      fontSize: 14,
      color: theme.textMuted,
    },
    registerButton: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      backgroundColor: theme.backgroundTertiary,
      paddingVertical: Spacing.lg,
      borderRadius: BorderRadius.lg,
      gap: Spacing.sm,
    },
    linkText: {
      color: theme.primary,
      fontWeight: '600' as const,
    },
  };
}

export default function LoginScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const { loginWithPhone } = useAuth(); // 暂时保留，后面替换
  const router = useSafeRouter();

  const [loginType, setLoginType] = useState<'account' | 'email'>('account');
  const [isRegister, setIsRegister] = useState(false);
  
  // 账号登录字段
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  
  // 邮箱登录字段
  const [email, setEmail] = useState('');
  const [emailCode, setEmailCode] = useState('');
  const [countdown, setCountdown] = useState(0);
  
  const [loading, setLoading] = useState(false);

  const handleSendEmailCode = async () => {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      Alert.alert('提示', '请输入正确的邮箱地址');
      return;
    }

    try {
      setLoading(true);
      const API_BASE = process.env.EXPO_PUBLIC_BACKEND_BASE_URL;
      const response = await fetch(`${API_BASE}/api/v1/auth/send-email-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error || '发送验证码失败');
      }
      
      Alert.alert('成功', `验证码: ${result.code}`);
      
      setCountdown(60);
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (error: any) {
      Alert.alert('错误', error.message || '发送验证码失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAccountLogin = async () => {
    if (!username || !password) {
      Alert.alert('提示', '请输入用户名和密码');
      return;
    }

    try {
      setLoading(true);
      const API_BASE = process.env.EXPO_PUBLIC_BACKEND_BASE_URL;
      const endpoint = isRegister ? '/api/v1/auth/register' : '/api/v1/auth/login';
      
      const body = isRegister 
        ? { username, password, nickname: nickname || username }
        : { username, password };
      
      const response = await fetch(`${API_BASE}/api/v1/auth${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error || (isRegister ? '注册失败' : '登录失败'));
      }
      
      // 保存登录状态
      const { user, tokens } = result.data;
      
      // 使用 AsyncStorage 保存登录状态
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      await AsyncStorage.setItem('@auth_token', tokens.accessToken);
      await AsyncStorage.setItem('@user_data', JSON.stringify(user));
      
      Alert.alert('成功', isRegister ? '注册成功' : '登录成功');
      router.replace('/');
    } catch (error: any) {
      Alert.alert('错误', error.message || (isRegister ? '注册失败' : '登录失败'));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async () => {
    if (!email || !emailCode) {
      Alert.alert('提示', '请输入邮箱和验证码');
      return;
    }

    try {
      setLoading(true);
      const API_BASE = process.env.EXPO_PUBLIC_BACKEND_BASE_URL;
      
      const response = await fetch(`${API_BASE}/api/v1/auth/login/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: emailCode }),
      });
      
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error || '登录失败');
      }
      
      Alert.alert('成功', '登录成功');
      router.replace('/');
    } catch (error: any) {
      Alert.alert('错误', error.message || '登录失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = () => {
    if (loginType === 'account') {
      handleAccountLogin();
    } else {
      handleEmailLogin();
    }
  };

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <FontAwesome6 name="receipt" size={40} color="#FFFFFF" />
            </View>
            <ThemedText variant="h3" color={theme.textPrimary}>
              差旅兔
            </ThemedText>
            <ThemedText variant="body" color={theme.textMuted}>
              {isRegister ? '创建新账号' : '欢迎使用，请登录'}
            </ThemedText>
          </View>

          {/* Tab Switch */}
          {!isRegister && (
            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[styles.tab, loginType === 'account' && styles.tabActive]}
                onPress={() => setLoginType('account')}
              >
                <ThemedText
                  variant="body"
                  color={loginType === 'account' ? theme.textPrimary : theme.textMuted}
                >
                  账号登录
                </ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, loginType === 'email' && styles.tabActive]}
                onPress={() => setLoginType('email')}
              >
                <ThemedText
                  variant="body"
                  color={loginType === 'email' ? theme.textPrimary : theme.textMuted}
                >
                  邮箱登录
                </ThemedText>
              </TouchableOpacity>
            </View>
          )}

          {/* Form */}
          <ThemedView level="default" style={styles.formContainer}>
            {loginType === 'account' ? (
              <>
                {/* Username Input */}
                <View style={styles.inputGroup}>
                  <ThemedText variant="smallMedium" color={theme.textSecondary}>
                    用户名
                  </ThemedText>
                  <View style={styles.inputContainer}>
                    <FontAwesome6
                      name="user"
                      size={18}
                      color={theme.textMuted}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="请输入用户名"
                      placeholderTextColor={theme.textMuted}
                      autoCapitalize="none"
                      value={username}
                      onChangeText={setUsername}
                    />
                  </View>
                </View>

                {/* Password Input */}
                <View style={styles.inputGroup}>
                  <ThemedText variant="smallMedium" color={theme.textSecondary}>
                    密码
                  </ThemedText>
                  <View style={styles.inputContainer}>
                    <FontAwesome6
                      name="lock"
                      size={18}
                      color={theme.textMuted}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="请输入密码"
                      placeholderTextColor={theme.textMuted}
                      secureTextEntry
                      value={password}
                      onChangeText={setPassword}
                    />
                  </View>
                </View>

                {/* Nickname Input (Register only) */}
                {isRegister && (
                  <View style={styles.inputGroup}>
                    <ThemedText variant="smallMedium" color={theme.textSecondary}>
                      昵称（可选）
                    </ThemedText>
                    <View style={styles.inputContainer}>
                      <FontAwesome6
                        name="smile"
                        size={18}
                        color={theme.textMuted}
                        style={styles.inputIcon}
                      />
                      <TextInput
                        style={styles.input}
                        placeholder="请输入昵称"
                        placeholderTextColor={theme.textMuted}
                        value={nickname}
                        onChangeText={setNickname}
                      />
                    </View>
                  </View>
                )}
              </>
            ) : (
              <>
                {/* Email Input */}
                <View style={styles.inputGroup}>
                  <ThemedText variant="smallMedium" color={theme.textSecondary}>
                    邮箱地址
                  </ThemedText>
                  <View style={styles.inputContainer}>
                    <FontAwesome6
                      name="envelope"
                      size={18}
                      color={theme.textMuted}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="请输入邮箱"
                      placeholderTextColor={theme.textMuted}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      value={email}
                      onChangeText={setEmail}
                    />
                  </View>
                </View>

                {/* Email Code Input */}
                <View style={styles.inputGroup}>
                  <ThemedText variant="smallMedium" color={theme.textSecondary}>
                    验证码
                  </ThemedText>
                  <View style={styles.codeInputContainer}>
                    <View style={[styles.inputContainer, styles.codeInput]}>
                      <FontAwesome6
                        name="shield"
                        size={18}
                        color={theme.textMuted}
                        style={styles.inputIcon}
                      />
                      <TextInput
                        style={styles.input}
                        placeholder="请输入验证码"
                        placeholderTextColor={theme.textMuted}
                        keyboardType="number-pad"
                        maxLength={6}
                        value={emailCode}
                        onChangeText={setEmailCode}
                      />
                    </View>
                    <TouchableOpacity
                      style={[
                        styles.sendCodeButton,
                        (countdown > 0 || loading) && styles.sendCodeButtonDisabled,
                      ]}
                      onPress={handleSendEmailCode}
                      disabled={countdown > 0 || loading}
                    >
                      <ThemedText variant="smallMedium" color="#FFFFFF">
                        {countdown > 0 ? `${countdown}s` : '获取验证码'}
                      </ThemedText>
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            )}

            {/* Submit Button */}
            <TouchableOpacity
              style={[styles.loginButton, loading && styles.loginButtonDisabled]}
              onPress={handleSubmit}
              disabled={loading}
            >
              <ThemedText variant="bodyMedium" color="#FFFFFF">
                {loading 
                  ? (isRegister ? '注册中...' : '登录中...') 
                  : (isRegister ? '注册' : '登录')
                }
              </ThemedText>
            </TouchableOpacity>
          </ThemedView>

          {/* Switch between login and register */}
          <TouchableOpacity
            style={styles.registerButton}
            onPress={() => {
              setIsRegister(!isRegister);
              if (!isRegister) setLoginType('account');
            }}
          >
            <ThemedText variant="body" color={theme.textSecondary}>
              {isRegister ? '已有账号？' : '还没有账号？'}
            </ThemedText>
            <ThemedText variant="bodyMedium" style={styles.linkText}>
              {isRegister ? '立即登录' : '立即注册'}
            </ThemedText>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
