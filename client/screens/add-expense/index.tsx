import React, { useState, useRef } from 'react';
import { View, ScrollView, TouchableOpacity, TextInput, Alert, Image, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSafeSearchParams, useSafeRouter } from '@/hooks/useSafeRouter';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { Spacing, BorderRadius, type ExtendedTheme } from '@/constants/theme';
import { expensesApi, uploadApi } from '@/utils/api';

const createStyles = (theme: ExtendedTheme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.backgroundRoot,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: theme.textPrimary,
    marginBottom: Spacing.md,
  },
  input: {
    backgroundColor: theme.backgroundTertiary,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    fontSize: 16,
    color: theme.textPrimary,
  },
  inputRow: {
    flexDirection: 'row' as const,
    gap: Spacing.md,
  },
  halfInput: {
    flex: 1,
    backgroundColor: theme.backgroundTertiary,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: 16,
    color: theme.textPrimary,
  },
  categoryGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: Spacing.sm,
  },
  categoryChip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: theme.backgroundTertiary,
    minWidth: '30%' as any,
    alignItems: 'center' as const,
  },
  categoryChipActive: {
    backgroundColor: theme.primary,
  },
  imageSection: {
    backgroundColor: theme.backgroundDefault,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    alignItems: 'center' as const,
    borderWidth: 2,
    borderColor: theme.border,
    borderStyle: 'dashed' as const,
  },
  imagePreview: {
    width: '100%' as any as any,
    height: 200,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.md,
  },
  buttonRow: {
    flexDirection: 'row' as const,
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  button: {
    flex: 1,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.md,
    alignItems: 'center' as const,
  },
  primaryButton: {
    backgroundColor: theme.primary,
  },
  secondaryButton: {
    backgroundColor: theme.backgroundTertiary,
  },
  loadingOverlay: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    zIndex: 999,
  },
});

const CATEGORIES = ['餐饮', '交通', '住宿', '办公', '通讯', '娱乐', '其他'];
const PAYMENT_METHODS = ['微信', '支付宝', '银联', '现金'];

export default function AddExpenseScreen() {
  const { theme, isDark } = useTheme();
  const styles = createStyles(theme);
  const router = useSafeRouter();
  const params = useSafeSearchParams<{ tripId?: string; imageUri?: string }>();
  
  const [loading, setLoading] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [imageUri, setImageUri] = useState<string | null>(params.imageUri || null);
  const [formData, setFormData] = useState({
    amount: '',
    category: '',
    subCategory: '',
    merchantName: '',
    location: '',
    paymentMethod: '',
    expenseDate: new Date().toISOString().split('T')[0],
    description: '',
  });

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('权限不足', '需要相机权限来拍照');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleOcr = async () => {
    if (!imageUri) {
      Alert.alert('提示', '请先选择或拍摄截图');
      return;
    }

    setOcrLoading(true);
    try {
      // 上传图片
      const uploadResult = await uploadApi.upload({
        uri: imageUri,
        type: 'image/jpeg',
        name: 'screenshot.jpg',
      });
      
      // 调用OCR识别
      const ocrResult = await expensesApi.ocr(uploadResult.data.url, params.tripId);
      
      // 填充表单
      setFormData({
        amount: ocrResult.parsed.amount.toString(),
        category: ocrResult.parsed.category,
        subCategory: ocrResult.parsed.subCategory || '',
        merchantName: ocrResult.parsed.merchantName || '',
        location: ocrResult.parsed.location || '',
        paymentMethod: ocrResult.parsed.paymentMethod || '',
        expenseDate: ocrResult.parsed.expenseDate ? ocrResult.parsed.expenseDate.split('T')[0] : formData.expenseDate,
        description: ocrResult.parsed.description || '',
      });

      Alert.alert('识别成功', '已自动填充消费信息，请核实');
    } catch (error: any) {
      console.error('OCR识别失败:', error);
      Alert.alert('识别失败', error.message || '请手动输入');
    } finally {
      setOcrLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.amount || !formData.category) {
      Alert.alert('错误', '请填写金额和类别');
      return;
    }

    setLoading(true);
    try {
      const data = {
        tripId: params.tripId,
        amount: parseFloat(formData.amount),
        category: formData.category,
        subCategory: formData.subCategory || undefined,
        merchantName: formData.merchantName || undefined,
        location: formData.location || undefined,
        paymentMethod: formData.paymentMethod || undefined,
        expenseDate: new Date(formData.expenseDate).toISOString(),
        description: formData.description || undefined,
      };

      await expensesApi.create(data);
      Alert.alert('成功', '消费记录已保存', [
        { text: '确定', onPress: () => router.back() }
      ]);
    } catch (error: any) {
      console.error('保存失败:', error);
      Alert.alert('错误', error.message || '保存失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* 截图上传区域 */}
          <View style={styles.section}>
            <ThemedText variant="title" color={theme.textPrimary} style={styles.sectionTitle}>
              1. 上传支付截图（可选）
            </ThemedText>
            <View style={styles.imageSection}>
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={styles.imagePreview as any} resizeMode="contain" />
              ) : (
                <ThemedText variant="body" color={theme.textMuted}>
                  点击下方按钮选择或拍摄截图
                </ThemedText>
              )}
              <View style={[styles.buttonRow, { marginTop: Spacing.lg }]}>
                <TouchableOpacity style={[styles.button, styles.secondaryButton]} onPress={pickImage}>
                  <ThemedText variant="smallMedium" color={theme.textSecondary}>选择图片</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.button, styles.secondaryButton]} onPress={takePhoto}>
                  <ThemedText variant="smallMedium" color={theme.textSecondary}>拍照</ThemedText>
                </TouchableOpacity>
              </View>
              {imageUri && (
                <TouchableOpacity 
                  style={[styles.button, styles.primaryButton, { marginTop: Spacing.md }]} 
                  onPress={handleOcr}
                  disabled={ocrLoading}
                >
                  <ThemedText variant="smallMedium" color={theme.buttonPrimaryText}>
                    {ocrLoading ? '识别中...' : '🔍 智能识别消费信息'}
                  </ThemedText>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* 基本信息 */}
          <View style={styles.section}>
            <ThemedText variant="title" color={theme.textPrimary} style={styles.sectionTitle}>
              2. 填写消费信息
            </ThemedText>
            
            <TextInput
              style={styles.input}
              placeholder="金额 *"
              placeholderTextColor={theme.textMuted}
              keyboardType="decimal-pad"
              value={formData.amount}
              onChangeText={(text) => setFormData({ ...formData, amount: text })}
            />

            <ThemedText variant="smallMedium" color={theme.textSecondary} style={{ marginBottom: Spacing.sm }}>
              消费类别 *
            </ThemedText>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.categoryChip,
                    formData.category === cat && styles.categoryChipActive
                  ]}
                  onPress={() => setFormData({ ...formData, category: cat })}
                >
                  <ThemedText 
                    variant="smallMedium" 
                    color={formData.category === cat ? '#fff' : theme.textSecondary}
                  >
                    {cat}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.input}
              placeholder="商户名称"
              placeholderTextColor={theme.textMuted}
              value={formData.merchantName}
              onChangeText={(text) => setFormData({ ...formData, merchantName: text })}
            />

            <TextInput
              style={styles.input}
              placeholder="消费地点"
              placeholderTextColor={theme.textMuted}
              value={formData.location}
              onChangeText={(text) => setFormData({ ...formData, location: text })}
            />

            <View style={styles.inputRow}>
              <TextInput
                style={styles.halfInput}
                placeholder="消费日期 (YYYY-MM-DD)"
                placeholderTextColor={theme.textMuted}
                value={formData.expenseDate}
                onChangeText={(text) => setFormData({ ...formData, expenseDate: text })}
              />
              <TextInput
                style={styles.halfInput}
                placeholder="子类别"
                placeholderTextColor={theme.textMuted}
                value={formData.subCategory}
                onChangeText={(text) => setFormData({ ...formData, subCategory: text })}
              />
            </View>

            <ThemedText variant="smallMedium" color={theme.textSecondary} style={{ marginBottom: Spacing.sm, marginTop: Spacing.md }}>
              支付方式
            </ThemedText>
            <View style={styles.categoryGrid}>
              {PAYMENT_METHODS.map((method) => (
                <TouchableOpacity
                  key={method}
                  style={[
                    styles.categoryChip,
                    formData.paymentMethod === method && styles.categoryChipActive
                  ]}
                  onPress={() => setFormData({ ...formData, paymentMethod: method })}
                >
                  <ThemedText 
                    variant="smallMedium" 
                    color={formData.paymentMethod === method ? '#fff' : theme.textSecondary}
                  >
                    {method}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
              placeholder="备注说明"
              placeholderTextColor={theme.textMuted}
              multiline
              value={formData.description}
              onChangeText={(text) => setFormData({ ...formData, description: text })}
            />
          </View>

          {/* 提交按钮 */}
          <View style={styles.buttonRow}>
            <TouchableOpacity 
              style={[styles.button, styles.secondaryButton]} 
              onPress={() => router.back()}
            >
              <ThemedText variant="smallMedium" color={theme.textSecondary}>取消</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.button, styles.primaryButton]} 
              onPress={handleSave}
              disabled={loading}
            >
              <ThemedText variant="smallMedium" color={theme.buttonPrimaryText}>
                {loading ? '保存中...' : '保存记录'}
              </ThemedText>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </Screen>
  );
}
