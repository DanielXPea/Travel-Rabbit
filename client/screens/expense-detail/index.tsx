import React, { useState, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeSearchParams } from '@/hooks/useSafeRouter';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { Spacing, BorderRadius, type ExtendedTheme } from '@/constants/theme';
import { expensesApi, Invoice, pdfApi } from '@/utils/api';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { convertToLocalTimeStr } from '@/utils';

const createStyles = (theme: ExtendedTheme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.backgroundRoot,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  header: {
    backgroundColor: theme.primary,
    padding: Spacing.xl,
    borderRadius: BorderRadius.xl,
    marginBottom: Spacing.xl,
  },
  amount: {
    fontSize: 36,
    fontWeight: '700' as const,
    color: '#fff',
  },
  merchantName: {
    fontSize: 18,
    color: 'rgba(255,255,255,0.9)',
    marginTop: Spacing.sm,
  },
  infoCard: {
    backgroundColor: theme.backgroundDefault,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    boxShadow: '0px 1px 3px rgba(0,0,0,0.05)',
  },
  infoRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  infoLabel: {
    fontSize: 14,
    color: theme.textMuted,
  },
  infoValue: {
    fontSize: 14,
    color: theme.textPrimary,
    fontWeight: '500' as const,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: theme.textPrimary,
    marginBottom: Spacing.md,
    marginTop: Spacing.md,
  },
  invoiceCard: {
    backgroundColor: theme.backgroundDefault,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
  },
  invoiceInfo: {
    flex: 1,
  },
  buttonRow: {
    flexDirection: 'row' as const,
    gap: Spacing.md,
    marginTop: Spacing.xl,
  },
  button: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center' as const,
  },
  primaryButton: {
    backgroundColor: theme.primary,
  },
  secondaryButton: {
    backgroundColor: theme.backgroundTertiary,
  },
});

export default function ExpenseDetailScreen() {
  const { theme, isDark } = useTheme();
  const styles = createStyles(theme);
  const router = useSafeRouter();
  const params = useSafeSearchParams<{ expenseId: string }>();
  
  const [expense, setExpense] = useState<any>(null);

  const loadExpense = useCallback(async () => {
    try {
      const result = await expensesApi.get(params.expenseId);
      setExpense(result.data);
    } catch (error: any) {
      console.error('加载消费详情失败:', error);
      Alert.alert('错误', '加载失败');
    }
  }, [params.expenseId]);

  useFocusEffect(
    useCallback(() => {
      if (params.expenseId) {
        loadExpense();
      }
    }, [params.expenseId, loadExpense])
  );

  const handleDelete = () => {
    Alert.alert('确认删除', '确定删除这条消费记录吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          try {
            await expensesApi.delete(params.expenseId);
            router.back();
          } catch (error: any) {
            Alert.alert('错误', error.message || '删除失败');
          }
        },
      },
    ]);
  };

  const handleGeneratePDF = async () => {
    try {
      Alert.alert('生成中', '正在生成PDF...');
      const blob = await pdfApi.generateInvoicePDF(params.expenseId);
      Alert.alert('成功', 'PDF已生成');
    } catch (error: any) {
      Alert.alert('错误', error.message || '生成失败');
    }
  };

  if (!expense) {
    return (
      <Screen backgroundColor={theme.backgroundRoot}>
        <View style={{ flex: 1, justifyContent: 'center' as const, alignItems: 'center' as const }}>
          <ThemedText variant="body" color={theme.textMuted}>加载中...</ThemedText>
        </View>
      </Screen>
    );
  }

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle="light">
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <ThemedText variant="h1" color="#fff" style={styles.amount}>
              ¥{expense.amount.toFixed(2)}
            </ThemedText>
            <ThemedText variant="body" color="rgba(255,255,255,0.9)" style={styles.merchantName}>
              {expense.merchant_name || expense.description || '未知商户'}
            </ThemedText>
          </View>

          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <ThemedText variant="body" color={theme.textMuted}>消费类别</ThemedText>
              <ThemedText variant="bodyMedium" color={theme.textPrimary}>{expense.category}</ThemedText>
            </View>
            {expense.sub_category && (
              <View style={styles.infoRow}>
                <ThemedText variant="body" color={theme.textMuted}>子类别</ThemedText>
                <ThemedText variant="bodyMedium" color={theme.textPrimary}>{expense.sub_category}</ThemedText>
              </View>
            )}
            <View style={styles.infoRow}>
              <ThemedText variant="body" color={theme.textMuted}>消费时间</ThemedText>
              <ThemedText variant="bodyMedium" color={theme.textPrimary}>
                {convertToLocalTimeStr(expense.expense_date)}
              </ThemedText>
            </View>
            {expense.location && (
              <View style={styles.infoRow}>
                <ThemedText variant="body" color={theme.textMuted}>消费地点</ThemedText>
                <ThemedText variant="bodyMedium" color={theme.textPrimary}>{expense.location}</ThemedText>
              </View>
            )}
            {expense.payment_method && (
              <View style={styles.infoRow}>
                <ThemedText variant="body" color={theme.textMuted}>支付方式</ThemedText>
                <ThemedText variant="bodyMedium" color={theme.textPrimary}>{expense.payment_method}</ThemedText>
              </View>
            )}
            {expense.description && (
              <View style={styles.infoRow}>
                <ThemedText variant="body" color={theme.textMuted}>备注</ThemedText>
                <ThemedText variant="bodyMedium" color={theme.textPrimary}>{expense.description}</ThemedText>
              </View>
            )}
          </View>

          {/* 发票信息 */}
          <ThemedText variant="title" color={theme.textPrimary} style={styles.sectionTitle}>
            关联发票 ({expense.invoices?.length || 0})
          </ThemedText>
          
          {expense.invoices && expense.invoices.length > 0 ? (
            expense.invoices.map((invoice: Invoice) => (
              <View key={invoice.id} style={styles.invoiceCard}>
                <View style={styles.invoiceInfo}>
                  <ThemedText variant="smallMedium" color={theme.textPrimary}>
                    {invoice.invoice_no || '无发票号'}
                  </ThemedText>
                  <ThemedText variant="caption" color={theme.textMuted}>
                    {invoice.type === 'image' ? '图片' : '链接'} | ¥{invoice.amount?.toFixed(2) || '0.00'}
                  </ThemedText>
                </View>
                <ThemedText variant="caption" color={theme.success}>
                  {invoice.status === 'verified' ? '✓ 已验证' : '待验证'}
                </ThemedText>
              </View>
            ))
          ) : (
            <View style={[styles.infoCard, { alignItems: 'center' as const }]}>
              <ThemedText variant="body" color={theme.textMuted}>暂无关联发票</ThemedText>
            </View>
          )}

          {/* 操作按钮 */}
          <View style={styles.buttonRow}>
            <TouchableOpacity 
              style={[styles.button, styles.secondaryButton]} 
              onPress={handleDelete}
            >
              <ThemedText variant="smallMedium" color={theme.textSecondary}>删除</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.button, styles.primaryButton]} 
              onPress={handleGeneratePDF}
            >
              <ThemedText variant="smallMedium" color={theme.buttonPrimaryText}>生成PDF</ThemedText>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </Screen>
  );
}
