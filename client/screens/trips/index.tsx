import React, { useState, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useTheme } from '@/hooks/useTheme';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing, BorderRadius } from '@/constants/theme';
import { tripsApi, Trip } from '@/utils/api';
import { useSafeRouter } from '@/hooks/useSafeRouter';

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
  addButtonText: {
    color: theme.buttonPrimaryText,
    fontWeight: '600' as const,
  },
  card: {
    backgroundColor: theme.backgroundDefault,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    boxShadow: '0px 2px 4px rgba(0,0,0,0.05)',
  },
  cardHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: Spacing.sm,
  },
  tripName: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: theme.textPrimary,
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
  tripInfo: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    marginTop: Spacing.sm,
  },
  infoItem: {
    fontSize: 14,
    color: theme.textSecondary,
  },
  amount: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: theme.primary,
  },
  emptyText: {
    textAlign: 'center' as const,
    color: theme.textMuted,
    marginTop: Spacing.xl,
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
    maxHeight: '80%' as any,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: theme.textPrimary,
    marginBottom: Spacing.lg,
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
});

export default function TripsScreen() {
  const { theme, isDark } = useTheme();
  const styles = createStyles(theme);
  const router = useSafeRouter();
  
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    destination: '',
    startDate: '',
    endDate: '',
    totalBudget: '',
    description: '',
  });

  useFocusEffect(
    useCallback(() => {
      loadTrips();
    }, [])
  );

  const loadTrips = async () => {
    try {
      setLoading(true);
      const result = await tripsApi.list();
      setTrips(result.data || []);
    } catch (error: any) {
      console.error('加载差旅失败:', error);
      Alert.alert('错误', error.message || '加载失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      Alert.alert('错误', '请输入差旅名称');
      return;
    }

    try {
      const data = {
        name: formData.name,
        destination: formData.destination || undefined,
        startDate: formData.startDate || undefined,
        endDate: formData.endDate || undefined,
        totalBudget: formData.totalBudget ? parseFloat(formData.totalBudget) : undefined,
        description: formData.description || undefined,
      };

      if (editingTrip) {
        await tripsApi.update(editingTrip.id, data);
      } else {
        await tripsApi.create(data);
      }

      setModalVisible(false);
      resetForm();
      loadTrips();
    } catch (error: any) {
      console.error('保存失败:', error);
      Alert.alert('错误', error.message || '保存失败');
    }
  };

  const handleDelete = (trip: Trip) => {
    Alert.alert(
      '确认删除',
      `确定要删除差旅"${trip.name}"吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            try {
              await tripsApi.delete(trip.id);
              loadTrips();
            } catch (error: any) {
              Alert.alert('错误', error.message || '删除失败');
            }
          },
        },
      ]
    );
  };

  const resetForm = () => {
    setFormData({
      name: '',
      destination: '',
      startDate: '',
      endDate: '',
      totalBudget: '',
      description: '',
    });
    setEditingTrip(null);
  };

  const openEditModal = (trip?: Trip) => {
    if (trip) {
      setEditingTrip(trip);
      setFormData({
        name: trip.name,
        destination: trip.destination || '',
        startDate: trip.start_date ? trip.start_date.split('T')[0] : '',
        endDate: trip.end_date ? trip.end_date.split('T')[0] : '',
        totalBudget: trip.total_budget?.toString() || '',
        description: trip.description || '',
      });
    } else {
      resetForm();
    }
    setModalVisible(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'planning': return '#F59E0B';
      case 'active': return '#10B981';
      case 'completed': return '#6B7280';
      default: return '#6B7280';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'planning': return '规划中';
      case 'active': return '进行中';
      case 'completed': return '已完成';
      default: return status;
    }
  };

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <ThemedText variant="h3" color={theme.textPrimary}>我的差旅</ThemedText>
            <TouchableOpacity style={styles.addButton} onPress={() => openEditModal()}>
              <ThemedText variant="smallMedium" color={theme.buttonPrimaryText}>+ 新建差旅</ThemedText>
            </TouchableOpacity>
          </View>

          {loading ? (
            <ThemedText variant="body" color={theme.textMuted} style={{ textAlign: 'center' as const, marginTop: 40 }}>
              加载中...
            </ThemedText>
          ) : trips.length === 0 ? (
            <ThemedText variant="body" color={theme.textMuted} style={styles.emptyText}>
              暂无差旅记录，点击右上角创建
            </ThemedText>
          ) : (
            trips.map((trip) => (
              <TouchableOpacity 
                key={trip.id} 
                style={styles.card}
                onPress={() => router.push('/expenses', { tripId: trip.id, tripName: trip.name })}
                onLongPress={() => handleDelete(trip)}
              >
                <View style={styles.cardHeader}>
                  <ThemedText variant="title" color={theme.textPrimary}>{trip.name}</ThemedText>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(trip.status) }]}>
                    <ThemedText variant="caption" color="#fff">{getStatusText(trip.status)}</ThemedText>
                  </View>
                </View>
                
                <View style={styles.tripInfo}>
                  <ThemedText variant="small" color={theme.textSecondary}>
                    {trip.destination || '未设置目的地'}
                  </ThemedText>
                  <ThemedText variant="small" color={theme.textSecondary}>
                    {trip.expenseCount || 0} 笔消费
                  </ThemedText>
                </View>
                
                <View style={[styles.tripInfo, { marginTop: Spacing.sm }]}>
                  <ThemedText variant="small" color={theme.textSecondary}>
                    {trip.start_date ? `${trip.start_date.split('T')[0]} ~ ${trip.end_date ? trip.end_date.split('T')[0] : ''}` : '未设置日期'}
                  </ThemedText>
                  <ThemedText variant="title" color={theme.primary}>
                    ¥{trip.totalExpenses?.toFixed(2) || '0.00'}
                  </ThemedText>
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>

        {/* 新建/编辑弹窗 */}
        {modalVisible && (
          <View style={styles.modalOverlay}>
            <ScrollView contentContainerStyle={styles.modalContent}>
              <ThemedText variant="h4" color={theme.textPrimary} style={styles.modalTitle}>
                {editingTrip ? '编辑差旅' : '新建差旅'}
              </ThemedText>

              <TextInput
                style={styles.input}
                placeholder="差旅名称 *"
                placeholderTextColor={theme.textMuted}
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
              />

              <TextInput
                style={styles.input}
                placeholder="目的地"
                placeholderTextColor={theme.textMuted}
                value={formData.destination}
                onChangeText={(text) => setFormData({ ...formData, destination: text })}
              />

              <TextInput
                style={styles.input}
                placeholder="开始日期 (YYYY-MM-DD)"
                placeholderTextColor={theme.textMuted}
                value={formData.startDate}
                onChangeText={(text) => setFormData({ ...formData, startDate: text })}
              />

              <TextInput
                style={styles.input}
                placeholder="结束日期 (YYYY-MM-DD)"
                placeholderTextColor={theme.textMuted}
                value={formData.endDate}
                onChangeText={(text) => setFormData({ ...formData, endDate: text })}
              />

              <TextInput
                style={styles.input}
                placeholder="预算金额"
                placeholderTextColor={theme.textMuted}
                keyboardType="numeric"
                value={formData.totalBudget}
                onChangeText={(text) => setFormData({ ...formData, totalBudget: text })}
              />

              <TextInput
                style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                placeholder="描述"
                placeholderTextColor={theme.textMuted}
                multiline
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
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
      </View>
    </Screen>
  );
}
