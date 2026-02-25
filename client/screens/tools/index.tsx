import React, { useState } from 'react';
import { View, ScrollView, TouchableOpacity, TextInput, Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';
import { FontAwesome6 } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { Spacing, BorderRadius } from '@/constants/theme';
import { excelApi, emailApi, tripsApi, Trip } from '@/utils/api';
import { useSafeRouter } from '@/hooks/useSafeRouter';

const createStyles = (theme: any) => ({
  container: {
    flex: 1,
    backgroundColor: theme.backgroundRoot,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  section: {
    marginBottom: Spacing["2xl"],
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: theme.textPrimary,
    marginBottom: Spacing.md,
  },
  card: {
    backgroundColor: theme.backgroundDefault,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    boxShadow: '0px 2px 8px rgba(0,0,0,0.08)',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    backgroundColor: theme.primary + '15',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    marginBottom: Spacing.md,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: theme.textPrimary,
    marginBottom: Spacing.xs,
  },
  cardDesc: {
    fontSize: 14,
    color: theme.textSecondary,
    marginBottom: Spacing.md,
  },
  button: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
    alignItems: 'center' as const,
  },
  primaryButton: {
    backgroundColor: theme.primary,
  },
  secondaryButton: {
    backgroundColor: theme.backgroundTertiary,
  },
  buttonRow: {
    flexDirection: 'row' as const,
    gap: Spacing.md,
  },
  input: {
    backgroundColor: theme.backgroundTertiary,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    fontSize: 16,
    color: theme.textPrimary,
  },
  loadingOverlay: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    zIndex: 999,
  },
  toolGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: Spacing.md,
  },
  toolCard: {
    width: '47%' as any,
    backgroundColor: theme.backgroundDefault,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    alignItems: 'center' as const,
  },
  toolIcon: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.lg,
    backgroundColor: theme.primary + '15',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    marginBottom: Spacing.md,
  },
  toolTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: theme.textPrimary,
    marginBottom: Spacing.xs,
    textAlign: 'center' as const,
  },
  toolDesc: {
    fontSize: 12,
    color: theme.textMuted,
    textAlign: 'center' as const,
  },
});

export default function ToolsScreen() {
  const { theme, isDark } = useTheme();
  const styles = createStyles(theme);
  const router = useSafeRouter();
  
  const [loading, setLoading] = useState(false);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [emailForm, setEmailForm] = useState({
    user: '',
    password: '',
  });

  const loadTrips = async () => {
    try {
      const result = await tripsApi.list();
      setTrips(result.data || []);
    } catch (error: any) {
      console.error('加载差旅失败:', error);
    }
  };

  const handleExportExcel = async () => {
    setLoading(true);
    try {
      Alert.alert('导出中', '正在导出消费记录...');
      const blob = await excelApi.exportExpenses();
      
      const fileUri = `${(FileSystem as any).cacheDirectory}expenses_${Date.now()}.xlsx`;
      
      if (Platform.OS === 'web') {
        // Web端直接下载
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64data = reader.result as string;
          const link = document.createElement('a');
          link.href = base64data;
          link.download = `expenses_${Date.now()}.xlsx`;
          link.click();
        };
        reader.readAsDataURL(blob);
      } else {
        // 移动端保存到文件系统
        await (FileSystem as any).writeAsStringAsync(fileUri, (blob as any).base64, {
          encoding: (FileSystem as any).EncodingType.Base64,
        });

        // 保存到相册
        const { status } = await MediaLibrary.requestPermissionsAsync();
        if (status === 'granted') {
          await MediaLibrary.createAssetAsync(fileUri);
          Alert.alert('成功', 'Excel已保存到相册');
        } else {
          Alert.alert('成功', `Excel已导出到: ${fileUri}`);
        }
      }
    } catch (error: any) {
      console.error('导出失败:', error);
      Alert.alert('错误', error.message || '导出失败');
    } finally {
      setLoading(false);
    }
  };

  const handleImportExcel = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || !result.assets[0]) {
        return;
      }

      setLoading(true);
      const file = result.assets[0];
      
      // 先加载差旅列表用于选择
      await loadTrips();

      const importResult = await excelApi.importExpenses({
        uri: file.uri,
        type: file.mimeType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        name: file.name,
      });

      if (importResult.success) {
        Alert.alert(
          '导入成功', 
          `成功导入 ${importResult.data.imported} 条消费记录${importResult.data.errors.length > 0 ? `，${importResult.data.errors.length} 条失败` : ''}`
        );
      }
    } catch (error: any) {
      console.error('导入失败:', error);
      Alert.alert('错误', error.message || '导入失败');
    } finally {
      setLoading(false);
    }
  };

  const handleFetchEmail = async () => {
    if (!emailForm.user || !emailForm.password) {
      Alert.alert('错误', '请输入邮箱账号和密码');
      return;
    }

    setLoading(true);
    try {
      Alert.alert('获取中', '正在从邮箱获取发票，请稍候...');
      
      const result = await emailApi.fetch({
        user: emailForm.user,
        password: emailForm.password,
      });

      if (result.success) {
        Alert.alert('成功', `找到 ${result.data.length || 0} 封可能包含发票的邮件`);
      }
    } catch (error: any) {
      console.error('获取邮件失败:', error);
      Alert.alert('错误', error.message || '获取失败，请检查邮箱配置');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <ThemedText variant="h3" color={theme.textPrimary} style={{ marginBottom: Spacing.xl }}>
            工具中心
          </ThemedText>

          {/* Excel导入导出 */}
          <View style={styles.section}>
            <ThemedText variant="title" color={theme.textPrimary} style={styles.sectionTitle}>
              📊 Excel 数据管理
            </ThemedText>

            <View style={styles.card}>
              <View style={styles.iconContainer}>
                <ThemedText variant="h4" color={theme.primary}>⬇️</ThemedText>
              </View>
              <ThemedText variant="title" color={theme.textPrimary} style={styles.cardTitle}>
                导出消费记录
              </ThemedText>
              <ThemedText variant="body" color={theme.textSecondary} style={styles.cardDesc}>
                将所有消费记录导出为Excel文件，方便备份和查看
              </ThemedText>
              <TouchableOpacity 
                style={[styles.button, styles.primaryButton]} 
                onPress={handleExportExcel}
                disabled={loading}
              >
                <ThemedText variant="smallMedium" color={theme.buttonPrimaryText}>
                  导出 Excel
                </ThemedText>
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <View style={styles.iconContainer}>
                <ThemedText variant="h4" color={theme.primary}>⬆️</ThemedText>
              </View>
              <ThemedText variant="title" color={theme.textPrimary} style={styles.cardTitle}>
                导入消费记录
              </ThemedText>
              <ThemedText variant="body" color={theme.textSecondary} style={styles.cardDesc}>
                从Excel文件批量导入消费记录，自动识别金额、类别、日期等信息
              </ThemedText>
              <TouchableOpacity 
                style={[styles.button, styles.secondaryButton]} 
                onPress={handleImportExcel}
                disabled={loading}
              >
                <ThemedText variant="smallMedium" color={theme.textSecondary}>
                  选择 Excel 文件导入
                </ThemedText>
              </TouchableOpacity>
            </View>
          </View>

          {/* 邮件读取 */}
          <View style={styles.section}>
            <ThemedText variant="title" color={theme.textPrimary} style={styles.sectionTitle}>
              📧 邮箱发票同步
            </ThemedText>

            <View style={styles.card}>
              <View style={styles.iconContainer}>
                <ThemedText variant="h4" color={theme.primary}>📧</ThemedText>
              </View>
              <ThemedText variant="title" color={theme.textPrimary} style={styles.cardTitle}>
                自动获取发票
              </ThemedText>
              <ThemedText variant="body" color={theme.textSecondary} style={styles.cardDesc}>
                连接邮箱后，自动扫描并提取发票邮件中的发票信息
              </ThemedText>

              <TextInput
                style={styles.input}
                placeholder="邮箱账号（如：example@qq.com）"
                placeholderTextColor={theme.textMuted}
                autoCapitalize="none"
                value={emailForm.user}
                onChangeText={(text) => setEmailForm({ ...emailForm, user: text })}
              />
              
              <TextInput
                style={styles.input}
                placeholder="邮箱密码/授权码"
                placeholderTextColor={theme.textMuted}
                secureTextEntry
                value={emailForm.password}
                onChangeText={(text) => setEmailForm({ ...emailForm, password: text })}
              />

              <TouchableOpacity 
                style={[styles.button, styles.primaryButton, { marginTop: Spacing.sm }]} 
                onPress={handleFetchEmail}
                disabled={loading}
              >
                <ThemedText variant="smallMedium" color={theme.buttonPrimaryText}>
                  {loading ? '获取中...' : '开始获取发票'}
                </ThemedText>
              </TouchableOpacity>
            </View>
          </View>

          {/* 数据管理 */}
          <View style={styles.section}>
            <ThemedText variant="title" color={theme.textPrimary} style={styles.sectionTitle}>
              ⚙️ 数据管理
            </ThemedText>

            <View style={styles.toolGrid}>
              <TouchableOpacity 
                style={styles.toolCard}
                onPress={() => router.push('/categories')}
              >
                <View style={styles.toolIcon}>
                  <FontAwesome6 name="tags" size={24} color={theme.primary} />
                </View>
                <ThemedText variant="bodyMedium" color={theme.textPrimary} style={styles.toolTitle}>
                  消费类别
                </ThemedText>
                <ThemedText variant="small" color={theme.textMuted} style={styles.toolDesc}>
                  自定义消费分类
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.toolCard}
                onPress={() => router.push('/templates')}
              >
                <View style={styles.toolIcon}>
                  <FontAwesome6 name="file-lines" size={24} color={theme.primary} />
                </View>
                <ThemedText variant="bodyMedium" color={theme.textPrimary} style={styles.toolTitle}>
                  报销模板
                </ThemedText>
                <ThemedText variant="small" color={theme.textMuted} style={styles.toolDesc}>
                  管理报销单模板
                </ThemedText>
              </TouchableOpacity>
            </View>
          </View>

          {/* PDF生成说明 */}
          <View style={styles.section}>
            <ThemedText variant="title" color={theme.textPrimary} style={styles.sectionTitle}>
              📄 PDF 报表
            </ThemedText>

            <View style={styles.card}>
              <View style={styles.iconContainer}>
                <ThemedText variant="h4" color={theme.primary}>📄</ThemedText>
              </View>
              <ThemedText variant="title" color={theme.textPrimary} style={styles.cardTitle}>
                生成报销单PDF
              </ThemedText>
              <ThemedText variant="body" color={theme.textSecondary} style={styles.cardDesc}>
                在报销管理页面，选择已有的报销单，点击&ldquo;生成PDF&rdquo;按钮即可导出打印版报销单
              </ThemedText>
              <View style={styles.buttonRow}>
                <TouchableOpacity 
                  style={[styles.button, styles.secondaryButton]} 
                  onPress={() => router.push('/reimbursement')}
                >
                  <ThemedText variant="smallMedium" color={theme.textSecondary}>
                    去生成
                  </ThemedText>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>

        {loading && (
          <View style={styles.loadingOverlay}>
            <View style={{ backgroundColor: theme.backgroundDefault, padding: Spacing.xl, borderRadius: BorderRadius.lg }}>
              <ThemedText variant="body" color={theme.textPrimary}>处理中...</ThemedText>
            </View>
          </View>
        )}
      </View>
    </Screen>
  );
}
