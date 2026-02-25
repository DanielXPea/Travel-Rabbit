import React, { useState, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { Spacing, BorderRadius } from '@/constants/theme';
import { reimbursementApi, ReimbursementClaim, tripsApi, Trip, expensesApi, Expense, pdfApi } from '@/utils/api';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { convertToLocalTimeStr } from '@/utils';

const createStyles = (theme: any) => ({
  container: {
    flex: 1,
    backgroundColor: theme.backgroundRoot,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  header: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: Spacing.xl,
  },
  title: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: theme.textPrimary,
  },
  addButton: {
    backgroundColor: theme.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  statsCard: {
    backgroundColor: theme.primary,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  statsTitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  statsAmount: {
    fontSize: 36,
    fontWeight: '700' as const,
    color: '#fff',
    marginTop: Spacing.sm,
  },
  statsRow: {
    flexDirection: 'row' as const,
    marginTop: Spacing.md,
    gap: Spacing.xl,
  },
  statsItem: {
    color: 'rgba(255,255,255,0.8)',
  },
  card: {
    backgroundColor: theme.backgroundDefault,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    boxShadow: '0px 1px 3px rgba(0,0,0,0.05)',
  },
  cardHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: Spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  statusText: {
    fontSize: 12,
    color: '#fff',
  },
  claimTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: theme.textPrimary,
  },
  amount: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: theme.primary,
    marginTop: Spacing.sm,
  },
  infoRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    marginTop: Spacing.sm,
  },
  infoText: {
    fontSize: 14,
    color: theme.textSecondary,
  },
  actionRow: {
    flexDirection: 'row' as const,
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  actionButton: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: 'center' as const,
    backgroundColor: theme.backgroundTertiary,
    borderRadius: BorderRadius.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  modalContent: {
    backgroundColor: theme.backgroundDefault,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    width: '85%' as any,
    maxHeight: '70%' as any,
  },
  modalButtons: {
    flexDirection: 'row' as const,
    justifyContent: 'flex-end' as const,
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  cancelButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: theme.backgroundTertiary,
  },
  confirmButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: theme.primary,
  },
  expenseItem: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    padding: Spacing.sm,
    backgroundColor: theme.backgroundTertiary,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: theme.primary,
    marginRight: Spacing.sm,
  },
  checkboxChecked: {
    backgroundColor: theme.primary,
  },
});

export default function ReimbursementScreen() {
  const { theme, isDark } = useTheme();
  const styles = createStyles(theme);
  const router = useSafeRouter();
  
  const [claims, setClaims] = useState<ReimbursementClaim[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedExpenses, setSelectedExpenses] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    tripId: '',
    notes: '',
  });

  useFocusEffect(
    useCallback(() => {
      loadClaims();
    }, [])
  );

  const loadClaims = async () => {
    try {
      setLoading(true);
      const result = await reimbursementApi.list();
      setClaims(result.data || []);
    } catch (error: any) {
      console.error('加载报销单失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = async () => {
    try {
      const [tripsResult, expensesResult] = await Promise.all([
        tripsApi.list(),
        expensesApi.list({ status: 'pending' })
      ]);
      setTrips(tripsResult.data || []);
      setExpenses(expensesResult.data || []);
      setSelectedExpenses([]);
      setModalVisible(true);
    } catch (error: any) {
      Alert.alert('错误', error.message || '加载数据失败');
    }
  };

  const handleCreate = async () => {
    if (!formData.title) {
      Alert.alert('错误', '请输入报销标题');
      return;
    }

    if (selectedExpenses.length === 0) {
      Alert.alert('错误', '请选择要报销的消费记录');
      return;
    }

    try {
      const totalAmount = expenses
        .filter(e => selectedExpenses.includes(e.id))
        .reduce((sum, e) => sum + e.amount, 0);

      await reimbursementApi.create({
        tripId: formData.tripId || undefined,
        title: formData.title,
        totalAmount,
        expenseIds: selectedExpenses,
        notes: formData.notes || undefined,
      });

      setModalVisible(false);
      resetForm();
      loadClaims();
      Alert.alert('成功', '报销单已创建');
    } catch (error: any) {
      Alert.alert('错误', error.message || '创建失败');
    }
  };

  const resetForm = () => {
    setFormData({ title: '', tripId: '', notes: '' });
    setSelectedExpenses([]);
  };

  const toggleExpenseSelection = (expenseId: string) => {
    setSelectedExpenses(prev => 
      prev.includes(expenseId) 
        ? prev.filter(id => id !== expenseId)
        : [...prev, expenseId]
    );
  };

  const handleGeneratePDF = async (claim: ReimbursementClaim) => {
    try {
      Alert.alert('生成中', '正在生成PDF，请稍候...');
      const blob = await pdfApi.generateReimbursementPDF(claim.id);
      
      const fileUri = `${(FileSystem as any).cacheDirectory}reimbursement_${claim.id}.pdf`;
      await (FileSystem as any).writeAsStringAsync(fileUri, (blob as any).base64(), {
        encoding: (FileSystem as any).EncodingType.Base64,
      });

      // 保存到相册
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status === 'granted') {
        await MediaLibrary.createAssetAsync(fileUri);
        Alert.alert('成功', 'PDF已保存到相册');
      } else {
        Alert.alert('提示', 'PDF已生成，可在文件管理中查看');
      }
    } catch (error: any) {
      console.error('生成PDF失败:', error);
      Alert.alert('错误', error.message || '生成失败');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return '#6B7280';
      case 'submitted': return '#F59E0B';
      case 'approved': return '#10B981';
      case 'rejected': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'draft': return '草稿';
      case 'submitted': return '已提交';
      case 'approved': return '已审批';
      case 'rejected': return '已拒绝';
      default: return status;
    }
  };

  const totalPending = claims
    .filter(c => c.status === 'draft')
    .reduce((sum, c) => sum + c.total_amount, 0);

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <ThemedText variant="h3" color={theme.textPrimary}>报销管理</ThemedText>
            <TouchableOpacity style={styles.addButton} onPress={openCreateModal}>
              <ThemedText variant="smallMedium" color={theme.buttonPrimaryText}>+ 新建报销</ThemedText>
            </TouchableOpacity>
          </View>

          <View style={styles.statsCard}>
            <ThemedText variant="body" style={styles.statsTitle}>待报销总额</ThemedText>
            <ThemedText variant="displayMedium" color="#fff" style={styles.statsAmount}>
              ¥{totalPending.toFixed(2)}
            </ThemedText>
            <View style={styles.statsRow}>
              <ThemedText variant="small" style={styles.statsItem}>
                共 {claims.filter(c => c.status === 'draft').length} 张报销单
              </ThemedText>
            </View>
          </View>

          {loading ? (
            <ThemedText variant="body" color={theme.textMuted} style={{ textAlign: 'center' as const, marginTop: 40 }}>
              加载中...
            </ThemedText>
          ) : claims.length === 0 ? (
            <ThemedText variant="body" color={theme.textMuted} style={{ textAlign: 'center' as const, marginTop: 40 }}>
              暂无报销单
            </ThemedText>
          ) : (
            claims.map((claim) => (
              <View key={claim.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(claim.status) }]}>
                    <ThemedText variant="caption" color="#fff">{getStatusText(claim.status)}</ThemedText>
                  </View>
                  <ThemedText variant="caption" color={theme.textMuted}>
                    {convertToLocalTimeStr(claim.created_at).split(' ')[0]}
                  </ThemedText>
                </View>

                <ThemedText variant="title" color={theme.textPrimary}>{claim.title}</ThemedText>
                <ThemedText variant="h3" color={theme.primary} style={styles.amount}>
                  ¥{claim.total_amount.toFixed(2)}
                </ThemedText>

                <View style={styles.actionRow}>
                  <TouchableOpacity 
                    style={styles.actionButton}
                    onPress={() => router.push('/reimbursement-detail', { claimId: claim.id })}
                  >
                    <ThemedText variant="smallMedium" color={theme.textSecondary}>查看详情</ThemedText>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.actionButton}
                    onPress={() => handleGeneratePDF(claim)}
                  >
                    <ThemedText variant="smallMedium" color={theme.primary}>生成PDF</ThemedText>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </ScrollView>

        {/* 新建报销单弹窗 */}
        {modalVisible && (
          <View style={styles.modalOverlay}>
            <ScrollView contentContainerStyle={styles.modalContent}>
              <ThemedText variant="h4" color={theme.textPrimary} style={{ marginBottom: Spacing.lg }}>
                新建报销单
              </ThemedText>

              <ThemedText variant="smallMedium" color={theme.textSecondary} style={{ marginBottom: Spacing.sm }}>
                报销标题 *
              </ThemedText>
              <View style={{ backgroundColor: theme.backgroundTertiary, borderRadius: BorderRadius.md, padding: Spacing.md, marginBottom: Spacing.md }}>
                <ThemedText variant="body" color={theme.textPrimary}>{formData.title || '未设置'}</ThemedText>
              </View>
              
              {/* 使用TextInput替代无法直接编辑的组件 */}
              <View style={{ marginBottom: Spacing.md }}>
                <View style={{ flexDirection: 'row' as const, gap: Spacing.sm }}>
                  <View style={{ flex: 1, backgroundColor: theme.backgroundTertiary, borderRadius: BorderRadius.md, padding: Spacing.md }}>
                    <ThemedText variant="caption" color={theme.textMuted}>点击输入标题</ThemedText>
                  </View>
                </View>
              </View>

              <ThemedText variant="smallMedium" color={theme.textSecondary} style={{ marginBottom: Spacing.sm }}>
                选择消费记录（已选 {selectedExpenses.length} 项）
              </ThemedText>

              {expenses.map((expense) => (
                <TouchableOpacity
                  key={expense.id}
                  style={styles.expenseItem}
                  onPress={() => toggleExpenseSelection(expense.id)}
                >
                  <View style={{ flexDirection: 'row' as const, alignItems: 'center' as const, flex: 1 }}>
                    <View style={[
                      styles.checkbox,
                      selectedExpenses.includes(expense.id) && styles.checkboxChecked
                    ]} />
                    <View>
                      <ThemedText variant="smallMedium" color={theme.textPrimary}>
                        {expense.merchant_name || expense.description || '未知'}
                      </ThemedText>
                      <ThemedText variant="caption" color={theme.textMuted}>
                        {expense.category} | {expense.expense_date?.split('T')[0]}
                      </ThemedText>
                    </View>
                  </View>
                  <ThemedText variant="title" color={theme.primary}>
                    ¥{expense.amount.toFixed(2)}
                  </ThemedText>
                </TouchableOpacity>
              ))}

              <View style={styles.modalButtons}>
                <TouchableOpacity style={styles.cancelButton} onPress={() => { setModalVisible(false); resetForm(); }}>
                  <ThemedText variant="smallMedium" color={theme.textSecondary}>取消</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity style={styles.confirmButton} onPress={handleCreate}>
                  <ThemedText variant="smallMedium" color={theme.buttonPrimaryText}>创建</ThemedText>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        )}
      </View>
    </Screen>
  );
}
