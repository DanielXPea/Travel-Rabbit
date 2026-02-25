import React, { useState, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, TextInput, Alert, RefreshControl } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { Spacing, BorderRadius } from '@/constants/theme';
import { invoicesApi, Invoice, expensesApi, Expense } from '@/utils/api';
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
  typeBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  typeText: {
    fontSize: 12,
    color: '#fff',
  },
  invoiceNo: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: theme.textPrimary,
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
  amount: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: theme.primary,
  },
  linkButton: {
    marginTop: Spacing.sm,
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
  },
  input: {
    backgroundColor: theme.backgroundTertiary,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    fontSize: 16,
    color: theme.textPrimary,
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
    padding: Spacing.md,
    backgroundColor: theme.backgroundTertiary,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
});

export default function InvoicesScreen() {
  const { theme, isDark } = useTheme();
  const styles = createStyles(theme);
  const router = useSafeRouter();
  
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [linkingInvoice, setLinkingInvoice] = useState<Invoice | null>(null);
  const [formData, setFormData] = useState({
    type: 'image',
    url: '',
    invoiceNo: '',
    amount: '',
    sellerName: '',
    notes: '',
  });

  useFocusEffect(
    useCallback(() => {
      loadInvoices();
    }, [])
  );

  const loadInvoices = async () => {
    try {
      setLoading(true);
      const result = await invoicesApi.list();
      setInvoices(result.data || []);
    } catch (error: any) {
      console.error('加载发票失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadExpenses = async () => {
    try {
      const result = await expensesApi.list({ limit: 100 });
      setExpenses(result.data || []);
    } catch (error: any) {
      console.error('加载消费记录失败:', error);
    }
  };

  const handleSave = async () => {
    if (!formData.url) {
      Alert.alert('错误', '请输入发票URL或链接');
      return;
    }

    try {
      await invoicesApi.create({
        type: formData.type as 'image' | 'link',
        url: formData.url,
        invoiceNo: formData.invoiceNo || undefined,
        amount: formData.amount ? parseFloat(formData.amount) : undefined,
        sellerName: formData.sellerName || undefined,
        notes: formData.notes || undefined,
      });

      setModalVisible(false);
      resetForm();
      loadInvoices();
    } catch (error: any) {
      Alert.alert('错误', error.message || '保存失败');
    }
  };

  const handleLink = async (expenseId: string) => {
    if (!linkingInvoice) return;

    try {
      await invoicesApi.link(linkingInvoice.id, expenseId);
      setLinkingInvoice(null);
      loadInvoices();
      Alert.alert('成功', '发票已关联到消费记录');
    } catch (error: any) {
      Alert.alert('错误', error.message || '关联失败');
    }
  };

  const resetForm = () => {
    setFormData({
      type: 'image',
      url: '',
      invoiceNo: '',
      amount: '',
      sellerName: '',
      notes: '',
    });
  };

  const getTypeColor = (type: string) => {
    return type === 'image' ? '#3B82F6' : '#10B981';
  };

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <ThemedText variant="h3" color={theme.textPrimary}>发票管理</ThemedText>
            <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
              <ThemedText variant="smallMedium" color={theme.buttonPrimaryText}>+ 添加发票</ThemedText>
            </TouchableOpacity>
          </View>

          {loading ? (
            <ThemedText variant="body" color={theme.textMuted} style={{ textAlign: 'center' as const, marginTop: 40 }}>
              加载中...
            </ThemedText>
          ) : invoices.length === 0 ? (
            <ThemedText variant="body" color={theme.textMuted} style={{ textAlign: 'center' as const, marginTop: 40 }}>
              暂无发票记录
            </ThemedText>
          ) : (
            invoices.map((invoice) => (
              <View key={invoice.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={[styles.typeBadge, { backgroundColor: getTypeColor(invoice.type) }]}>
                    <ThemedText variant="caption" color="#fff">
                      {invoice.type === 'image' ? '图片' : '链接'}
                    </ThemedText>
                  </View>
                  <ThemedText variant="caption" color={theme.textMuted}>
                    {invoice.invoice_no || '无发票号'}
                  </ThemedText>
                </View>

                {invoice.seller_name && (
                  <ThemedText variant="bodyMedium" color={theme.textPrimary}>
                    {invoice.seller_name}
                  </ThemedText>
                )}

                <View style={styles.infoRow}>
                  <ThemedText variant="small" color={theme.textSecondary}>
                    {invoice.issue_date ? convertToLocalTimeStr(invoice.issue_date).split(' ')[0] : ''}
                  </ThemedText>
                  <ThemedText variant="title" color={theme.primary}>
                    ¥{invoice.amount?.toFixed(2) || '0.00'}
                  </ThemedText>
                </View>

                {invoice.expense_id ? (
                  <ThemedText variant="caption" color={theme.success} style={{ marginTop: Spacing.sm }}>
                    ✓ 已关联到消费记录
                  </ThemedText>
                ) : (
                  <TouchableOpacity 
                    style={styles.linkButton}
                    onPress={async () => {
                      await loadExpenses();
                      setLinkingInvoice(invoice);
                    }}
                  >
                    <ThemedText variant="smallMedium" color={theme.primary}>
                      关联到消费记录
                    </ThemedText>
                  </TouchableOpacity>
                )}
              </View>
            ))
          )}
        </ScrollView>

        {/* 添加发票弹窗 */}
        {modalVisible && (
          <View style={styles.modalOverlay}>
            <ScrollView contentContainerStyle={styles.modalContent}>
              <ThemedText variant="h4" color={theme.textPrimary} style={{ marginBottom: Spacing.lg }}>
                添加发票
              </ThemedText>

              <View style={{ flexDirection: 'row' as const, gap: Spacing.sm, marginBottom: Spacing.md }}>
                <TouchableOpacity
                  style={{ 
                    flex: 1, 
                    padding: Spacing.md, 
                    borderRadius: BorderRadius.md, 
                    backgroundColor: formData.type === 'image' ? theme.primary : theme.backgroundTertiary,
                    alignItems: 'center' as const
                  }}
                  onPress={() => setFormData({ ...formData, type: 'image' })}
                >
                  <ThemedText variant="smallMedium" color={formData.type === 'image' ? '#fff' : theme.textSecondary}>
                    图片
                  </ThemedText>
                </TouchableOpacity>
                <TouchableOpacity
                  style={{ 
                    flex: 1, 
                    padding: Spacing.md, 
                    borderRadius: BorderRadius.md, 
                    backgroundColor: formData.type === 'link' ? theme.primary : theme.backgroundTertiary,
                    alignItems: 'center' as const
                  }}
                  onPress={() => setFormData({ ...formData, type: 'link' })}
                >
                  <ThemedText variant="smallMedium" color={formData.type === 'link' ? '#fff' : theme.textSecondary}>
                    链接
                  </ThemedText>
                </TouchableOpacity>
              </View>

              <TextInput
                style={styles.input}
                placeholder={formData.type === 'image' ? '发票图片URL *' : '发票链接URL *'}
                placeholderTextColor={theme.textMuted}
                value={formData.url}
                onChangeText={(text) => setFormData({ ...formData, url: text })}
              />

              <TextInput
                style={styles.input}
                placeholder="发票号"
                placeholderTextColor={theme.textMuted}
                value={formData.invoiceNo}
                onChangeText={(text) => setFormData({ ...formData, invoiceNo: text })}
              />

              <TextInput
                style={styles.input}
                placeholder="金额"
                placeholderTextColor={theme.textMuted}
                keyboardType="decimal-pad"
                value={formData.amount}
                onChangeText={(text) => setFormData({ ...formData, amount: text })}
              />

              <TextInput
                style={styles.input}
                placeholder="销售方名称"
                placeholderTextColor={theme.textMuted}
                value={formData.sellerName}
                onChangeText={(text) => setFormData({ ...formData, sellerName: text })}
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity style={styles.cancelButton} onPress={() => { setModalVisible(false); resetForm(); }}>
                  <ThemedText variant="smallMedium" color={theme.textSecondary}>取消</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity style={styles.confirmButton} onPress={handleSave}>
                  <ThemedText variant="smallMedium" color={theme.buttonPrimaryText}>保存</ThemedText>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        )}

        {/* 关联消费记录弹窗 */}
        {linkingInvoice && (
          <View style={styles.modalOverlay}>
            <ScrollView contentContainerStyle={styles.modalContent}>
              <ThemedText variant="h4" color={theme.textPrimary} style={{ marginBottom: Spacing.lg }}>
                选择关联的消费记录
              </ThemedText>

              {expenses.length === 0 ? (
                <ThemedText variant="body" color={theme.textMuted}>暂无消费记录</ThemedText>
              ) : (
                expenses.map((expense) => (
                  <TouchableOpacity
                    key={expense.id}
                    style={styles.expenseItem}
                    onPress={() => handleLink(expense.id)}
                  >
                    <View>
                      <ThemedText variant="smallMedium" color={theme.textPrimary}>
                        {expense.merchant_name || expense.description || '未知'}
                      </ThemedText>
                      <ThemedText variant="caption" color={theme.textMuted}>
                        {expense.expense_date?.split('T')[0]}
                      </ThemedText>
                    </View>
                    <ThemedText variant="title" color={theme.primary}>
                      ¥{expense.amount.toFixed(2)}
                    </ThemedText>
                  </TouchableOpacity>
                ))
              )}

              <TouchableOpacity 
                style={[styles.cancelButton, { marginTop: Spacing.lg }]} 
                onPress={() => setLinkingInvoice(null)}
              >
                <ThemedText variant="smallMedium" color={theme.textSecondary}>取消</ThemedText>
              </TouchableOpacity>
            </ScrollView>
          </View>
        )}
      </View>
    </Screen>
  );
}
