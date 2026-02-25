import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  Alert,
  Switch,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { FontAwesome6 } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useTheme } from '@/hooks/useTheme';
import { Spacing, BorderRadius } from '@/constants/theme';

const API_BASE = process.env.EXPO_PUBLIC_BACKEND_BASE_URL;

interface Template {
  id: string;
  name: string;
  description: string | null;
  categoryRules: {
    categories: string[];
    limits?: Record<string, { perDay?: number; perTrip?: number }>;
  } | null;
  requiredFields: string[] | null;
  isDefault: boolean;
  isActive: boolean;
}

interface FormData {
  name: string;
  description: string;
  selectedCategories: string[];
  requiredFields: {
    category: boolean;
    amount: boolean;
    expenseDate: boolean;
    location: boolean;
    description: boolean;
    invoice: boolean;
  };
  limits: Record<string, { perDay: string; perTrip: string }>;
}

const AVAILABLE_CATEGORIES = ['餐饮', '交通', '住宿', '办公', '通讯', '娱乐', '其他'];

function createStyles(theme: any, isDark: boolean) {
  return {
    container: {
      flex: 1,
      backgroundColor: theme.backgroundRoot,
    },
    header: {
      padding: Spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    addButton: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      backgroundColor: theme.primary,
      paddingVertical: Spacing.md,
      paddingHorizontal: Spacing.lg,
      borderRadius: BorderRadius.lg,
      alignSelf: 'flex-start' as const,
      marginTop: Spacing.md,
      gap: Spacing.sm,
    },
    listContainer: {
      padding: Spacing.lg,
    },
    templateCard: {
      backgroundColor: theme.backgroundDefault,
      borderRadius: BorderRadius.lg,
      padding: Spacing.lg,
      marginBottom: Spacing.lg,
      ...(!isDark && {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
      }),
    },
    templateHeader: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'flex-start' as const,
      marginBottom: Spacing.sm,
    },
    templateTitle: {
      flex: 1,
    },
    defaultBadge: {
      backgroundColor: theme.primary,
      paddingHorizontal: Spacing.sm,
      paddingVertical: 4,
      borderRadius: BorderRadius.sm,
      marginLeft: Spacing.sm,
    },
    defaultBadgeText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '600' as const,
    },
    templateDescription: {
      fontSize: 14,
      color: theme.textMuted,
      marginBottom: Spacing.md,
    },
    templateMeta: {
      flexDirection: 'row' as const,
      gap: Spacing.lg,
    },
    metaItem: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: Spacing.xs,
    },
    templateActions: {
      flexDirection: 'row' as const,
      justifyContent: 'flex-end' as const,
      gap: Spacing.sm,
      marginTop: Spacing.md,
      paddingTop: Spacing.md,
      borderTopWidth: 1,
      borderTopColor: theme.border,
    },
    actionBtn: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: Spacing.xs,
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.md,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.backgroundTertiary,
    },
    primaryActionBtn: {
      backgroundColor: theme.primary,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      padding: Spacing.lg,
    },
    modalContent: {
      width: '100%' as any,
      maxWidth: 500,
      maxHeight: '80%' as any,
      backgroundColor: theme.backgroundDefault,
      borderRadius: BorderRadius.xl,
      padding: Spacing.lg,
    },
    modalScroll: {
      maxHeight: '70%' as any,
    },
    input: {
      backgroundColor: theme.backgroundTertiary,
      padding: Spacing.md,
      borderRadius: BorderRadius.lg,
      fontSize: 16,
      color: theme.textPrimary,
      marginBottom: Spacing.md,
    },
    textarea: {
      height: 80,
      textAlignVertical: 'top' as const,
    },
    section: {
      marginBottom: Spacing.lg,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '600' as const,
      color: theme.textPrimary,
      marginBottom: Spacing.md,
    },
    categoryGrid: {
      flexDirection: 'row' as const,
      flexWrap: 'wrap' as const,
      gap: Spacing.sm,
    },
    categoryChip: {
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.md,
      borderRadius: BorderRadius.lg,
      backgroundColor: theme.backgroundTertiary,
      borderWidth: 1,
      borderColor: 'transparent',
    },
    categoryChipSelected: {
      backgroundColor: theme.primary,
      borderColor: theme.primary,
    },
    categoryChipText: {
      fontSize: 14,
      color: theme.textSecondary,
    },
    categoryChipTextSelected: {
      color: '#FFFFFF',
    },
    switchRow: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      paddingVertical: Spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    limitRow: {
      flexDirection: 'row' as const,
      gap: Spacing.md,
      marginTop: Spacing.sm,
    },
    limitInput: {
      flex: 1,
      backgroundColor: theme.backgroundTertiary,
      padding: Spacing.sm,
      borderRadius: BorderRadius.md,
      fontSize: 14,
      color: theme.textPrimary,
    },
    modalButtons: {
      flexDirection: 'row' as const,
      gap: Spacing.md,
      marginTop: Spacing.lg,
    },
    modalButton: {
      flex: 1,
      padding: Spacing.md,
      borderRadius: BorderRadius.lg,
      alignItems: 'center' as const,
    },
    cancelButton: {
      backgroundColor: theme.backgroundTertiary,
    },
    saveButton: {
      backgroundColor: theme.primary,
    },
    emptyContainer: {
      padding: Spacing['3xl'],
      alignItems: 'center' as const,
    },
    emptyIcon: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: theme.backgroundTertiary,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      marginBottom: Spacing.md,
    },
    emptyText: {
      fontSize: 14,
      color: theme.textMuted,
    },
  };
}

export default function TemplatesScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [formData, setFormData] = useState<FormData>({
    name: '',
    description: '',
    selectedCategories: [],
    requiredFields: {
      category: true,
      amount: true,
      expenseDate: true,
      location: false,
      description: false,
      invoice: false,
    },
    limits: {},
  });

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/v1/templates`);
      const result = await response.json();
      if (result.success) {
        setTemplates(result.data);
      }
    } catch (error) {
      console.error('获取模板失败:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchTemplates();
    }, [fetchTemplates])
  );

  const handleAdd = () => {
    setEditingTemplate(null);
    setFormData({
      name: '',
      description: '',
      selectedCategories: [],
      requiredFields: {
        category: true,
        amount: true,
        expenseDate: true,
        location: false,
        description: false,
        invoice: false,
      },
      limits: {},
    });
    setModalVisible(true);
  };

  const handleEdit = (template: Template) => {
    setEditingTemplate(template);
    const selectedCats = template.categoryRules?.categories || [];
    const limits: Record<string, { perDay: string; perTrip: string }> = {};
    
    if (template.categoryRules?.limits) {
      Object.entries(template.categoryRules.limits).forEach(([cat, lim]) => {
        limits[cat] = {
          perDay: lim.perDay?.toString() || '',
          perTrip: lim.perTrip?.toString() || '',
        };
      });
    }

    setFormData({
      name: template.name,
      description: template.description || '',
      selectedCategories: selectedCats,
      requiredFields: {
        category: template.requiredFields?.includes('category') ?? true,
        amount: template.requiredFields?.includes('amount') ?? true,
        expenseDate: template.requiredFields?.includes('expense_date') ?? true,
        location: template.requiredFields?.includes('location') ?? false,
        description: template.requiredFields?.includes('description') ?? false,
        invoice: template.requiredFields?.includes('invoice') ?? false,
      },
      limits,
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      Alert.alert('提示', '请输入模板名称');
      return;
    }

    if (formData.selectedCategories.length === 0) {
      Alert.alert('提示', '请至少选择一个消费类别');
      return;
    }

    // 构建 limits
    const limits: Record<string, { perDay?: number; perTrip?: number }> = {};
    Object.entries(formData.limits).forEach(([cat, lim]) => {
      limits[cat] = {};
      if (lim.perDay) limits[cat].perDay = parseFloat(lim.perDay);
      if (lim.perTrip) limits[cat].perTrip = parseFloat(lim.perTrip);
    });

    // 构建 requiredFields
    const requiredFields: string[] = [];
    if (formData.requiredFields.category) requiredFields.push('category');
    if (formData.requiredFields.amount) requiredFields.push('amount');
    if (formData.requiredFields.expenseDate) requiredFields.push('expense_date');
    if (formData.requiredFields.location) requiredFields.push('location');
    if (formData.requiredFields.description) requiredFields.push('description');
    if (formData.requiredFields.invoice) requiredFields.push('invoice');

    const payload = {
      name: formData.name.trim(),
      description: formData.description,
      categoryRules: {
        categories: formData.selectedCategories,
        limits,
      },
      requiredFields,
    };

    try {
      let response;
      if (editingTemplate) {
        response = await fetch(`${API_BASE}/api/v1/templates/${editingTemplate.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        response = await fetch(`${API_BASE}/api/v1/templates`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      const result = await response.json();
      if (result.success) {
        setModalVisible(false);
        fetchTemplates();
      } else {
        Alert.alert('错误', result.error || '操作失败');
      }
    } catch (error) {
      console.error('保存模板失败:', error);
      Alert.alert('错误', '保存失败');
    }
  };

  const handleDelete = (template: Template) => {
    if (template.isDefault) {
      Alert.alert('提示', '默认模板不能删除');
      return;
    }

    Alert.alert(
      '确认删除',
      `确定要删除模板"${template.name}"吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(
                `${API_BASE}/api/v1/templates/${template.id}`,
                { method: 'DELETE' }
              );
              const result = await response.json();
              if (result.success) {
                fetchTemplates();
              } else {
                Alert.alert('错误', result.error || '删除失败');
              }
            } catch (error) {
              console.error('删除模板失败:', error);
              Alert.alert('错误', '删除失败');
            }
          },
        },
      ]
    );
  };

  const handleGenerate = (template: Template) => {
    Alert.alert(
      '使用模板',
      `使用"${template.name}"生成报销单？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          onPress: async () => {
            try {
              const response = await fetch(
                `${API_BASE}/api/v1/templates/${template.id}/generate`,
                {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({}),
                }
              );
              const result = await response.json();
              if (result.success) {
                Alert.alert(
                  '生成成功',
                  `已生成报销单，共${result.stats.totalExpenses}笔消费，总计¥${result.stats.totalAmount.toFixed(2)}`
                );
              } else {
                Alert.alert('错误', result.error || '生成失败');
              }
            } catch (error) {
              console.error('生成报销单失败:', error);
              Alert.alert('错误', '生成失败');
            }
          },
        },
      ]
    );
  };

  const toggleCategory = (category: string) => {
    setFormData(prev => {
      const selected = prev.selectedCategories.includes(category)
        ? prev.selectedCategories.filter(c => c !== category)
        : [...prev.selectedCategories, category];
      return { ...prev, selectedCategories: selected };
    });
  };

  const updateLimit = (category: string, field: 'perDay' | 'perTrip', value: string) => {
    setFormData(prev => ({
      ...prev,
      limits: {
        ...prev.limits,
        [category]: {
          ...prev.limits[category],
          [field]: value,
        },
      },
    }));
  };

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <View style={styles.container}>
        <ThemedView level="root" style={styles.header}>
          <ThemedText variant="h3" color={theme.textPrimary}>
            报销模板
          </ThemedText>
          <ThemedText variant="body" color={theme.textMuted}>
            管理报销单生成模板
          </ThemedText>
          <TouchableOpacity style={styles.addButton} onPress={handleAdd}>
            <FontAwesome6 name="plus" size={14} color="#FFFFFF" />
            <ThemedText variant="bodyMedium" color="#FFFFFF">
              新建模板
            </ThemedText>
          </TouchableOpacity>
        </ThemedView>

        <ScrollView style={styles.listContainer}>
          {templates.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIcon}>
                <FontAwesome6 name="file-lines" size={24} color={theme.textMuted} />
              </View>
              <ThemedText variant="body" color={theme.textMuted}>
                暂无报销模板，点击上方按钮创建
              </ThemedText>
            </View>
          ) : (
            templates.map((template) => (
              <View key={template.id} style={styles.templateCard}>
                <View style={styles.templateHeader}>
                  <View style={styles.templateTitle}>
                    <ThemedText variant="bodyMedium" color={theme.textPrimary}>
                      {template.name}
                    </ThemedText>
                    {template.isDefault && (
                      <View style={styles.defaultBadge}>
                        <ThemedText variant="small" color="#FFFFFF">
                          默认
                        </ThemedText>
                      </View>
                    )}
                  </View>
                </View>

                {template.description && (
                  <ThemedText variant="body" color={theme.textMuted}>
                    {template.description}
                  </ThemedText>
                )}

                <View style={styles.templateMeta}>
                  <View style={styles.metaItem}>
                    <FontAwesome6 name="tags" size={12} color={theme.textMuted} />
                    <ThemedText variant="small" color={theme.textMuted}>
                      {template.categoryRules?.categories?.length || 0} 类别
                    </ThemedText>
                  </View>
                  <View style={styles.metaItem}>
                    <FontAwesome6 name="list-check" size={12} color={theme.textMuted} />
                    <ThemedText variant="small" color={theme.textMuted}>
                      {template.requiredFields?.length || 0} 必填
                    </ThemedText>
                  </View>
                </View>

                <View style={styles.templateActions}>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => handleEdit(template)}
                  >
                    <FontAwesome6 name="pen" size={12} color={theme.textSecondary} />
                    <ThemedText variant="small" color={theme.textSecondary}>
                      编辑
                    </ThemedText>
                  </TouchableOpacity>
                  {!template.isDefault && (
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => handleDelete(template)}
                    >
                      <FontAwesome6 name="trash" size={12} color="#FF6B6B" />
                      <ThemedText variant="small" color="#FF6B6B">
                        删除
                      </ThemedText>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.primaryActionBtn]}
                    onPress={() => handleGenerate(template)}
                  >
                    <FontAwesome6 name="wand-magic-sparkles" size={12} color="#FFFFFF" />
                    <ThemedText variant="small" color="#FFFFFF">
                      生成报销单
                    </ThemedText>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <ThemedView level="default" style={styles.modalContent}>
            <ThemedText variant="h4" color={theme.textPrimary}>
              {editingTemplate ? '编辑模板' : '新建模板'}
            </ThemedText>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.section}>
                <ThemedText variant="smallMedium" color={theme.textSecondary}>
                  模板名称 *
                </ThemedText>
                <TextInput
                  style={styles.input}
                  value={formData.name}
                  onChangeText={(text) => setFormData(p => ({ ...p, name: text }))}
                  placeholder="输入模板名称"
                  placeholderTextColor={theme.textMuted}
                />

                <ThemedText variant="smallMedium" color={theme.textSecondary}>
                  描述
                </ThemedText>
                <TextInput
                  style={[styles.input, styles.textarea]}
                  value={formData.description}
                  onChangeText={(text) => setFormData(p => ({ ...p, description: text }))}
                  placeholder="输入模板描述"
                  placeholderTextColor={theme.textMuted}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <View style={styles.section}>
                <ThemedText variant="bodyMedium" color={theme.textPrimary}>
                  包含的消费类别 *
                </ThemedText>
                <View style={styles.categoryGrid}>
                  {AVAILABLE_CATEGORIES.map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.categoryChip,
                        formData.selectedCategories.includes(cat) && styles.categoryChipSelected,
                      ]}
                      onPress={() => toggleCategory(cat)}
                    >
                      <ThemedText
                        variant="small"
                        color={formData.selectedCategories.includes(cat) ? '#FFFFFF' : theme.textSecondary}
                      >
                        {cat}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {formData.selectedCategories.length > 0 && (
                <View style={styles.section}>
                  <ThemedText variant="bodyMedium" color={theme.textPrimary}>
                    类别限额（可选）
                  </ThemedText>
                  {formData.selectedCategories.map((cat) => (
                    <View key={cat} style={{ marginBottom: Spacing.md }}>
                      <ThemedText variant="smallMedium" color={theme.textSecondary}>
                        {cat}
                      </ThemedText>
                      <View style={styles.limitRow}>
                        <TextInput
                          style={styles.limitInput}
                          value={formData.limits[cat]?.perDay || ''}
                          onChangeText={(v) => updateLimit(cat, 'perDay', v)}
                          placeholder="每日限额"
                          placeholderTextColor={theme.textMuted}
                          keyboardType="decimal-pad"
                        />
                        <TextInput
                          style={styles.limitInput}
                          value={formData.limits[cat]?.perTrip || ''}
                          onChangeText={(v) => updateLimit(cat, 'perTrip', v)}
                          placeholder="每次差旅限额"
                          placeholderTextColor={theme.textMuted}
                          keyboardType="decimal-pad"
                        />
                      </View>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.section}>
                <ThemedText variant="bodyMedium" color={theme.textPrimary}>
                  必填字段
                </ThemedText>
                {[
                  { key: 'category', label: '消费类别' },
                  { key: 'amount', label: '金额' },
                  { key: 'expenseDate', label: '消费日期' },
                  { key: 'location', label: '消费地点' },
                  { key: 'description', label: '备注说明' },
                  { key: 'invoice', label: '发票信息' },
                ].map(({ key, label }) => (
                  <View key={key} style={styles.switchRow}>
                    <ThemedText variant="body" color={theme.textPrimary}>
                      {label}
                    </ThemedText>
                    <Switch
                      value={formData.requiredFields[key as keyof FormData['requiredFields']]}
                      onValueChange={(v) => 
                        setFormData(p => ({
                          ...p,
                          requiredFields: { ...p.requiredFields, [key]: v },
                        }))
                      }
                      trackColor={{ false: theme.border, true: theme.primary }}
                    />
                  </View>
                ))}
              </View>
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <ThemedText variant="bodyMedium" color={theme.textSecondary}>
                  取消
                </ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSave}
              >
                <ThemedText variant="bodyMedium" color="#FFFFFF">
                  保存
                </ThemedText>
              </TouchableOpacity>
            </View>
          </ThemedView>
        </View>
      </Modal>
    </Screen>
  );
}
