import React, { useState, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, TextInput, Alert, RefreshControl } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeSearchParams } from '@/hooks/useSafeRouter';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { Spacing, BorderRadius } from '@/constants/theme';
import { expensesApi, Expense, tripsApi, Trip } from '@/utils/api';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { convertToLocalTimeStr } from '@/utils';

const createStyles = (theme: any) => ({
  container: {
    flex: 1,
    backgroundColor: theme.backgroundRoot,
  },
  header: {
    padding: Spacing.lg,
    backgroundColor: theme.primary,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: Spacing.xs,
  },
  statsRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-around' as const,
    paddingVertical: Spacing.lg,
    backgroundColor: theme.backgroundDefault,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  statItem: {
    alignItems: 'center' as const,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: theme.primary,
  },
  statLabel: {
    fontSize: 12,
    color: theme.textMuted,
    marginTop: Spacing.xs,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  filterRow: {
    flexDirection: 'row' as const,
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
    flexWrap: 'wrap' as const,
  },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: theme.backgroundTertiary,
  },
  filterChipActive: {
    backgroundColor: theme.primary,
  },
  card: {
    backgroundColor: theme.backgroundDefault,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    boxShadow: '0px 1px 3px rgba(0,0,0,0.05)',
  },
  cardLeft: {
    flex: 1,
  },
  cardRight: {
    alignItems: 'flex-end' as const,
  },
  categoryBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    backgroundColor: theme.backgroundTertiary,
    alignSelf: 'flex-start' as const,
    marginBottom: Spacing.xs,
  },
  categoryText: {
    fontSize: 12,
    color: theme.textSecondary,
  },
  merchantName: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: theme.textPrimary,
  },
  location: {
    fontSize: 12,
    color: theme.textMuted,
    marginTop: Spacing.xs,
  },
  amount: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: theme.primary,
  },
  date: {
    fontSize: 12,
    color: theme.textMuted,
    marginTop: Spacing.xs,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.xs,
  },
  emptyText: {
    textAlign: 'center' as const,
    color: theme.textMuted,
    marginTop: Spacing.xl,
  },
  addButton: {
    position: 'absolute' as const,
    right: Spacing.lg,
    bottom: Spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.primary,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    boxShadow: '0px 4px 8px rgba(0,0,0,0.2)',
  },
  fabButton: {
    width: '100%' as any as any,
    height: '100%' as any,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
});

const CATEGORIES = ['全部', '餐饮', '交通', '住宿', '办公', '通讯', '娱乐', '其他'];

export default function ExpensesScreen() {
  const { theme, isDark } = useTheme();
  const styles = createStyles(theme);
  const router = useSafeRouter();
  const params = useSafeSearchParams<{ tripId?: string; tripName?: string }>();
  
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('全部');
  const [stats, setStats] = useState({ total: 0, totalAmount: 0 });

  useFocusEffect(
    useCallback(() => {
      loadExpenses();
      loadStats();
    }, [params.tripId, categoryFilter])
  );

  const loadExpenses = async () => {
    try {
      setLoading(true);
      const result = await expensesApi.list({
        tripId: params.tripId,
        category: categoryFilter === '全部' ? undefined : categoryFilter,
      });
      setExpenses(result.data || []);
    } catch (error: any) {
      console.error('加载消费记录失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const result = await expensesApi.getStats({ tripId: params.tripId });
      setStats({
        total: result.data?.total || 0,
        totalAmount: result.data?.totalAmount || 0,
      });
    } catch (error: any) {
      console.error('加载统计失败:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadExpenses(), loadStats()]);
    setRefreshing(false);
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      '餐饮': '#F59E0B',
      '交通': '#3B82F6',
      '住宿': '#8B5CF6',
      '办公': '#6366F1',
      '通讯': '#10B981',
      '娱乐': '#EC4899',
      '其他': '#6B7280',
    };
    return colors[category] || '#6B7280';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return '#F59E0B';
      case 'verified': return '#10B981';
      case 'reimbursed': return '#3B82F6';
      default: return '#6B7280';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return '待确认';
      case 'verified': return '已确认';
      case 'reimbursed': return '已报销';
      default: return status;
    }
  };

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <View style={styles.container}>
        <View style={styles.header}>
          <ThemedText variant="h4" color="#fff">{params.tripName || '消费记录'}</ThemedText>
          <ThemedText variant="caption" color="rgba(255,255,255,0.8)">点击查看详情，长按删除</ThemedText>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <ThemedText variant="stat" color={theme.textPrimary}>{stats.total}</ThemedText>
            <ThemedText variant="caption" color={theme.textMuted}>消费笔数</ThemedText>
          </View>
          <View style={styles.statItem}>
            <ThemedText variant="stat" color={theme.primary}>¥{stats.totalAmount.toFixed(2)}</ThemedText>
            <ThemedText variant="caption" color={theme.textMuted}>消费总额</ThemedText>
          </View>
        </View>

        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.filterChip,
                  categoryFilter === cat && styles.filterChipActive
                ]}
                onPress={() => setCategoryFilter(cat)}
              >
                <ThemedText 
                  variant="smallMedium" 
                  color={categoryFilter === cat ? '#fff' : theme.textSecondary}
                >
                  {cat}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {loading ? (
            <ThemedText variant="body" color={theme.textMuted} style={styles.emptyText}>加载中...</ThemedText>
          ) : expenses.length === 0 ? (
            <ThemedText variant="body" color={theme.textMuted} style={styles.emptyText}>
              暂无消费记录
            </ThemedText>
          ) : (
            expenses.map((expense) => (
              <TouchableOpacity
                key={expense.id}
                style={styles.card}
                onPress={() => router.push('/expense-detail', { expenseId: expense.id })}
                onLongPress={() => {
                  Alert.alert('确认删除', '确定删除这条消费记录吗？', [
                    { text: '取消', style: 'cancel' },
                    {
                      text: '删除',
                      style: 'destructive',
                      onPress: async () => {
                        try {
                          await expensesApi.delete(expense.id);
                          loadExpenses();
                          loadStats();
                        } catch (error: any) {
                          Alert.alert('错误', error.message || '删除失败');
                        }
                      },
                    },
                  ]);
                }}
              >
                <View style={styles.cardLeft}>
                  <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(expense.category) + '20' }]}>
                    <ThemedText variant="caption" color={getCategoryColor(expense.category)}>
                      {expense.category}
                    </ThemedText>
                  </View>
                  <ThemedText variant="bodyMedium" color={theme.textPrimary}>
                    {expense.merchant_name || expense.description || '未知商户'}
                  </ThemedText>
                  <ThemedText variant="caption" color={theme.textMuted}>
                    {expense.location || ''} {expense.payment_method ? `| ${expense.payment_method}` : ''}
                  </ThemedText>
                </View>
                <View style={styles.cardRight}>
                  <ThemedText variant="title" color={theme.primary}>
                    ¥{expense.amount.toFixed(2)}
                  </ThemedText>
                  <ThemedText variant="caption" color={theme.textMuted}>
                    {expense.expense_date ? convertToLocalTimeStr(expense.expense_date).split(' ')[0] : ''}
                  </ThemedText>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(expense.status) + '20' }]}>
                    <ThemedText variant="tiny" color={getStatusColor(expense.status)}>
                      {getStatusText(expense.status)}
                    </ThemedText>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>

        {/* 悬浮按钮 */}
        <TouchableOpacity 
          style={styles.addButton}
          onPress={() => router.push('/add-expense', { tripId: params.tripId })}
        >
          <View style={styles.fabButton}>
            <ThemedText variant="h3" color="#fff">+</ThemedText>
          </View>
        </TouchableOpacity>
      </View>
    </Screen>
  );
}
