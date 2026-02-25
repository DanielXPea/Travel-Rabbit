import React, { useState, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeSearchParams } from '@/hooks/useSafeRouter';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { Spacing, BorderRadius, type ExtendedTheme } from '@/constants/theme';
import { reimbursementApi, pdfApi } from '@/utils/api';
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
  title: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
  },
  amount: {
    fontSize: 36,
    fontWeight: '700' as const,
    color: '#fff',
    marginTop: Spacing.xs,
  },
  statusBadge: {
    position: 'absolute' as const,
    top: Spacing.xl,
    right: Spacing.xl,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.md,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  statusText: {
    fontSize: 12,
    color: '#fff',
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
  itemCard: {
    backgroundColor: theme.backgroundDefault,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
  },
  itemInfo: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: theme.textPrimary,
  },
  itemMeta: {
    fontSize: 12,
    color: theme.textMuted,
    marginTop: 2,
  },
  itemAmount: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: theme.primary,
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
  dangerButton: {
    backgroundColor: theme.error,
  },
});

export default function ReimbursementDetailScreen() {
  const { theme, isDark } = useTheme();
  const styles = createStyles(theme);
  const router = useSafeRouter();
  const params = useSafeSearchParams<{ claimId: string }>();
  
  const [claim, setClaim] = useState<any>(null);

  const loadClaim = useCallback(async () => {
    try {
      const result = await reimbursementApi.get(params.claimId);
      setClaim(result.data);
    } catch (error: any) {
      console.error('加载报销单详情失败:', error);
      Alert.alert('错误', '加载失败');
    }
  }, [params.claimId]);

  useFocusEffect(
    useCallback(() => {
      if (params.claimId) {
        loadClaim();
      }
    }, [params.claimId, loadClaim])
  );

  const handleGeneratePDF = async (includeInvoices: boolean) => {
    try {
      Alert.alert('生成中', '正在生成PDF，请稍候...');
      const blob = await pdfApi.generateReimbursementPDF(params.claimId, includeInvoices);
      Alert.alert('成功', 'PDF已生成');
    } catch (error: any) {
      console.error('生成PDF失败:', error);
      Alert.alert('错误', error.message || '生成失败');
    }
  };

  const handleSubmit = async () => {
    Alert.alert('确认提交', '确定要提交此报销单吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '提交',
        onPress: async () => {
          try {
            await reimbursementApi.update(params.claimId, { status: 'submitted' });
            loadClaim();
            Alert.alert('成功', '报销单已提交');
          } catch (error: any) {
            Alert.alert('错误', error.message || '提交失败');
          }
        },
      },
    ]);
  };

  const handleDelete = () => {
    Alert.alert('确认删除', '确定删除此报销单吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          try {
            await reimbursementApi.delete(params.claimId);
            router.back();
          } catch (error: any) {
            Alert.alert('错误', error.message || '删除失败');
          }
        },
      },
    ]);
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

  if (!claim) {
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
            <ThemedText variant="body" style={styles.title}>{claim.title}</ThemedText>
            <ThemedText variant="displayMedium" color="#fff" style={styles.amount}>
              ¥{claim.total_amount.toFixed(2)}
            </ThemedText>
            <View style={styles.statusBadge}>
              <ThemedText variant="caption" color="#fff">
                {getStatusText(claim.status)}
              </ThemedText>
            </View>
          </View>

          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <ThemedText variant="body" color={theme.textMuted}>差旅</ThemedText>
              <ThemedText variant="bodyMedium" color={theme.textPrimary}>
                {claim.trip?.name || '-'}
              </ThemedText>
            </View>
            <View style={styles.infoRow}>
              <ThemedText variant="body" color={theme.textMuted}>创建时间</ThemedText>
              <ThemedText variant="bodyMedium" color={theme.textPrimary}>
                {convertToLocalTimeStr(claim.created_at)}
              </ThemedText>
            </View>
            {claim.submit_date && (
              <View style={styles.infoRow}>
                <ThemedText variant="body" color={theme.textMuted}>提交时间</ThemedText>
                <ThemedText variant="bodyMedium" color={theme.textPrimary}>
                  {convertToLocalTimeStr(claim.submit_date)}
                </ThemedText>
              </View>
            )}
            {claim.notes && (
              <View style={styles.infoRow}>
                <ThemedText variant="body" color={theme.textMuted}>备注</ThemedText>
                <ThemedText variant="bodyMedium" color={theme.textPrimary}>{claim.notes}</ThemedText>
              </View>
            )}
          </View>

          <ThemedText variant="title" color={theme.textPrimary} style={styles.sectionTitle}>
            报销明细 ({claim.items?.length || 0})
          </ThemedText>

          {claim.items?.map((item: any) => (
            <View key={item.id} style={styles.itemCard}>
              <View style={styles.itemInfo}>
                <ThemedText variant="smallMedium" color={theme.textPrimary}>
                  {item.expense?.merchant_name || item.expense?.description || '未知'}
                </ThemedText>
                <ThemedText variant="caption" color={theme.textMuted} style={styles.itemMeta}>
                  {item.expense?.category} | {item.expense?.expense_date?.split('T')[0]}
                </ThemedText>
              </View>
              <ThemedText variant="title" color={theme.primary}>
                ¥{item.amount.toFixed(2)}
              </ThemedText>
            </View>
          ))}

          {/* 操作按钮 */}
          <View style={styles.buttonRow}>
            {claim.status === 'draft' && (
              <>
                <TouchableOpacity 
                  style={[styles.button, styles.dangerButton]} 
                  onPress={handleDelete}
                >
                  <ThemedText variant="smallMedium" color="#fff">删除</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.button, styles.primaryButton]} 
                  onPress={handleSubmit}
                >
                  <ThemedText variant="smallMedium" color={theme.buttonPrimaryText}>提交</ThemedText>
                </TouchableOpacity>
              </>
            )}
            {claim.status !== 'draft' && (
              <TouchableOpacity 
                style={[styles.button, styles.primaryButton]} 
                onPress={() => handleGeneratePDF(true)}
              >
                <ThemedText variant="smallMedium" color={theme.buttonPrimaryText}>生成PDF</ThemedText>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </View>
    </Screen>
  );
}
