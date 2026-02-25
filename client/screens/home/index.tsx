import React, { useState, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing, BorderRadius } from '@/constants/theme';
import { tripsApi, expensesApi, reimbursementApi } from '@/utils/api';
import { useSafeRouter } from '@/hooks/useSafeRouter';

const createStyles = (theme: any) => ({
  container: {
    flex: 1,
    backgroundColor: theme.backgroundRoot,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing["6xl"],
  },
  header: {
    marginBottom: Spacing.xl,
  },
  greeting: {
    fontSize: 14,
    color: theme.textSecondary,
    marginBottom: Spacing.xs,
  },
  title: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: theme.textPrimary,
  },
  statsCard: {
    backgroundColor: theme.primary,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  statsLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  statsValue: {
    fontSize: 36,
    fontWeight: '700' as const,
    color: '#fff',
    marginTop: Spacing.xs,
  },
  statsRow: {
    flexDirection: 'row' as const,
    marginTop: Spacing.lg,
    gap: Spacing.xl,
  },
  statsItem: {
    color: 'rgba(255,255,255,0.8)',
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: theme.textPrimary,
  },
  quickActions: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: Spacing.md,
  },
  actionCard: {
    width: '47%' as any,
    backgroundColor: theme.backgroundDefault,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    boxShadow: '0px 2px 8px rgba(0,0,0,0.06)',
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: theme.primary + '15',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    marginBottom: Spacing.sm,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: theme.textPrimary,
    marginBottom: Spacing.xs,
  },
  actionDesc: {
    fontSize: 12,
    color: theme.textMuted,
  },
  recentCard: {
    backgroundColor: theme.backgroundDefault,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
  },
  recentLeft: {
    flex: 1,
  },
  recentTitle: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: theme.textPrimary,
  },
  recentTime: {
    fontSize: 12,
    color: theme.textMuted,
    marginTop: 2,
  },
  recentAmount: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: theme.primary,
  },
});

const QUICK_ACTIONS = [
  { key: 'scan', title: '扫码识别', desc: '拍照识别消费', icon: '📷', route: '/add-expense' },
  { key: 'trip', title: '新建差旅', desc: '创建新出差', icon: '✈️', route: '/trips' },
  { key: 'invoice', title: '添加发票', desc: '记录发票信息', icon: '🧾', route: '/invoices' },
  { key: 'reimburse', title: '创建报销', desc: '生成报销单', icon: '💰', route: '/reimbursement' },
];

export default function HomeScreen() {
  const { theme, isDark } = useTheme();
  const styles = createStyles(theme);
  const router = useSafeRouter();
  
  const [stats, setStats] = useState({
    totalTrips: 0,
    totalExpenses: 0,
    totalAmount: 0,
    pendingReimbursements: 0,
  });
  const [recentExpenses, setRecentExpenses] = useState<any[]>([]);

  const loadData = useCallback(async () => {
    try {
      const [tripsResult, expensesResult, claimsResult] = await Promise.all([
        tripsApi.list(),
        expensesApi.list({ limit: 5 }),
        reimbursementApi.list({ status: 'draft' }),
      ]);

      const trips = tripsResult.data || [];
      const expenses = expensesResult.data || [];
      const claims = claimsResult.data || [];

      const totalAmount = expenses.reduce((sum, e) => sum + e.amount, 0);
      const pendingAmount = claims.reduce((sum, c) => sum + c.total_amount, 0);

      setStats({
        totalTrips: trips.length,
        totalExpenses: expenses.length,
        totalAmount,
        pendingReimbursements: pendingAmount,
      });

      setRecentExpenses(expenses);
    } catch (error: any) {
      console.error('加载数据失败:', error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <ThemedText variant="body" color={theme.textSecondary} style={styles.greeting}>
              欢迎回来
            </ThemedText>
            <ThemedText variant="h2" color={theme.textPrimary} style={styles.title}>
              差旅报销
            </ThemedText>
          </View>

          {/* 统计卡片 */}
          <View style={styles.statsCard}>
            <ThemedText variant="body" style={styles.statsLabel}>本月消费总计</ThemedText>
            <ThemedText variant="displayMedium" color="#fff" style={styles.statsValue}>
              ¥{stats.totalAmount.toFixed(2)}
            </ThemedText>
            <View style={styles.statsRow}>
              <View>
                <ThemedText variant="h4" color="#fff">{stats.totalTrips}</ThemedText>
                <ThemedText variant="caption" style={styles.statsItem}>差旅次数</ThemedText>
              </View>
              <View>
                <ThemedText variant="h4" color="#fff">{stats.totalExpenses}</ThemedText>
                <ThemedText variant="caption" style={styles.statsItem}>消费记录</ThemedText>
              </View>
              <View>
                <ThemedText variant="h4" color="#fff">¥{stats.pendingReimbursements.toFixed(0)}</ThemedText>
                <ThemedText variant="caption" style={styles.statsItem}>待报销</ThemedText>
              </View>
            </View>
          </View>

          {/* 快捷操作 */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText variant="title" color={theme.textPrimary}>快捷操作</ThemedText>
            </View>
            <View style={styles.quickActions}>
              {QUICK_ACTIONS.map((action) => (
                <TouchableOpacity
                  key={action.key}
                  style={styles.actionCard}
                  onPress={() => router.push(action.route as any)}
                >
                  <View style={styles.actionIcon}>
                    <ThemedText variant="h4">{action.icon}</ThemedText>
                  </View>
                  <ThemedText variant="smallMedium" color={theme.textPrimary} style={styles.actionTitle}>
                    {action.title}
                  </ThemedText>
                  <ThemedText variant="caption" color={theme.textMuted} style={styles.actionDesc}>
                    {action.desc}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* 最近消费 */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText variant="title" color={theme.textPrimary}>最近消费</ThemedText>
              <TouchableOpacity onPress={() => router.push('/expenses')}>
                <ThemedText variant="small" color={theme.primary}>查看全部</ThemedText>
              </TouchableOpacity>
            </View>
            
            {recentExpenses.length === 0 ? (
              <ThemedText variant="body" color={theme.textMuted} style={{ textAlign: 'center' as const, padding: Spacing.xl }}>
                暂无消费记录
              </ThemedText>
            ) : (
              recentExpenses.map((expense) => (
                <TouchableOpacity
                  key={expense.id}
                  style={styles.recentCard}
                  onPress={() => router.push('/expense-detail', { expenseId: expense.id })}
                >
                  <View style={styles.recentLeft}>
                    <ThemedText variant="smallMedium" color={theme.textPrimary}>
                      {expense.merchant_name || expense.description || '未知消费'}
                    </ThemedText>
                    <ThemedText variant="caption" color={theme.textMuted} style={styles.recentTime}>
                      {expense.category} | {expense.expense_date?.split('T')[0]}
                    </ThemedText>
                  </View>
                  <ThemedText variant="title" color={theme.primary}>
                    ¥{expense.amount.toFixed(2)}
                  </ThemedText>
                </TouchableOpacity>
              ))
            )}
          </View>
        </ScrollView>
      </View>
    </Screen>
  );
}
