import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  Alert,
  useColorScheme,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { FontAwesome6 } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useTheme } from '@/hooks/useTheme';
import { Spacing, BorderRadius } from '@/constants/theme';

const API_BASE = process.env.EXPO_PUBLIC_BACKEND_BASE_URL;

interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  sortOrder: number;
  isDefault: boolean;
  isActive: boolean;
}

const DEFAULT_ICONS = [
  'utensils', 'car', 'bed', 'shopping-bag', 'phone',
  'gamepad', 'circle-question', 'plane', 'train-subway', 'gas-pump',
  'receipt', 'coffee', 'film', 'gift', 'heart',
];

const DEFAULT_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
  '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
];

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
    headerTitle: {
      fontSize: 24,
      fontWeight: '700' as const,
      color: theme.textPrimary,
    },
    headerSubtitle: {
      fontSize: 14,
      color: theme.textMuted,
      marginTop: Spacing.xs,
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
    addButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '600' as const,
    },
    listContainer: {
      padding: Spacing.lg,
    },
    categoryItem: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      backgroundColor: theme.backgroundDefault,
      padding: Spacing.md,
      borderRadius: BorderRadius.lg,
      marginBottom: Spacing.md,
      ...(!isDark && {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
      }),
    },
    categoryIconContainer: {
      width: 48,
      height: 48,
      borderRadius: BorderRadius.lg,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
    },
    categoryInfo: {
      flex: 1,
      marginLeft: Spacing.md,
    },
    categoryName: {
      fontSize: 16,
      fontWeight: '600' as const,
      color: theme.textPrimary,
    },
    categoryMeta: {
      fontSize: 12,
      color: theme.textMuted,
      marginTop: 2,
    },
    categoryActions: {
      flexDirection: 'row' as const,
      gap: Spacing.sm,
    },
    actionButton: {
      width: 36,
      height: 36,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.backgroundTertiary,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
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
      maxWidth: 400,
      backgroundColor: theme.backgroundDefault,
      borderRadius: BorderRadius.xl,
      padding: Spacing.lg,
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: '700' as const,
      color: theme.textPrimary,
      marginBottom: Spacing.lg,
    },
    inputLabel: {
      fontSize: 14,
      fontWeight: '500' as const,
      color: theme.textSecondary,
      marginBottom: Spacing.sm,
    },
    input: {
      backgroundColor: theme.backgroundTertiary,
      padding: Spacing.md,
      borderRadius: BorderRadius.lg,
      fontSize: 16,
      color: theme.textPrimary,
      marginBottom: Spacing.lg,
    },
    sectionLabel: {
      fontSize: 14,
      fontWeight: '500' as const,
      color: theme.textSecondary,
      marginBottom: Spacing.sm,
      marginTop: Spacing.sm,
    },
    iconGrid: {
      flexDirection: 'row' as const,
      flexWrap: 'wrap' as const,
      gap: Spacing.sm,
      marginBottom: Spacing.lg,
    },
    iconItem: {
      width: 44,
      height: 44,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.backgroundTertiary,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
    },
    iconItemSelected: {
      backgroundColor: theme.primary,
    },
    colorGrid: {
      flexDirection: 'row' as const,
      flexWrap: 'wrap' as const,
      gap: Spacing.sm,
      marginBottom: Spacing.lg,
    },
    colorItem: {
      width: 36,
      height: 36,
      borderRadius: 18,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    colorItemSelected: {
      borderColor: theme.textPrimary,
    },
    modalButtons: {
      flexDirection: 'row' as const,
      gap: Spacing.md,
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
    cancelButtonText: {
      color: theme.textSecondary,
      fontSize: 14,
      fontWeight: '600' as const,
    },
    saveButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '600' as const,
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

export default function CategoriesScreen() {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('circle-question');
  const [selectedColor, setSelectedColor] = useState(DEFAULT_COLORS[0]);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/v1/categories`);
      const result = await response.json();
      if (result.success) {
        setCategories(result.data);
      }
    } catch (error) {
      console.error('获取类别失败:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchCategories();
    }, [fetchCategories])
  );

  const handleAdd = () => {
    setEditingCategory(null);
    setName('');
    setSelectedIcon('circle-question');
    setSelectedColor(DEFAULT_COLORS[0]);
    setModalVisible(true);
  };

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setName(category.name);
    setSelectedIcon(category.icon);
    setSelectedColor(category.color);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('提示', '请输入类别名称');
      return;
    }

    try {
      const payload = {
        name: name.trim(),
        icon: selectedIcon,
        color: selectedColor,
      };

      let response;
      if (editingCategory) {
        response = await fetch(`${API_BASE}/api/v1/categories/${editingCategory.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        response = await fetch(`${API_BASE}/api/v1/categories`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      const result = await response.json();
      if (result.success) {
        setModalVisible(false);
        fetchCategories();
      } else {
        Alert.alert('错误', result.error || '操作失败');
      }
    } catch (error) {
      console.error('保存类别失败:', error);
      Alert.alert('错误', '保存失败');
    }
  };

  const handleDelete = (category: Category) => {
    if (category.isDefault) {
      Alert.alert('提示', '默认类别不能删除');
      return;
    }

    Alert.alert(
      '确认删除',
      `确定要删除类别"${category.name}"吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(
                `${API_BASE}/api/v1/categories/${category.id}`,
                { method: 'DELETE' }
              );
              const result = await response.json();
              if (result.success) {
                fetchCategories();
              } else {
                Alert.alert('错误', result.error || '删除失败');
              }
            } catch (error) {
              console.error('删除类别失败:', error);
              Alert.alert('错误', '删除失败');
            }
          },
        },
      ]
    );
  };

  return (
    <Screen backgroundColor={theme.backgroundRoot} statusBarStyle={isDark ? 'light' : 'dark'}>
      <View style={styles.container}>
        <ThemedView level="root" style={styles.header}>
          <ThemedText variant="h3" color={theme.textPrimary}>
            消费类别
          </ThemedText>
          <ThemedText variant="body" color={theme.textMuted}>
            管理您的消费分类
          </ThemedText>
          <TouchableOpacity style={styles.addButton} onPress={handleAdd}>
            <FontAwesome6 name="plus" size={14} color="#FFFFFF" />
            <ThemedText variant="bodyMedium" color="#FFFFFF">
              新增类别
            </ThemedText>
          </TouchableOpacity>
        </ThemedView>

        <ScrollView style={styles.listContainer}>
          {categories.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIcon}>
                <FontAwesome6 name="tags" size={24} color={theme.textMuted} />
              </View>
              <ThemedText variant="body" color={theme.textMuted}>
                暂无消费类别，点击上方按钮添加
              </ThemedText>
            </View>
          ) : (
            categories.map((category) => (
              <View key={category.id} style={styles.categoryItem}>
                <View
                  style={[
                    styles.categoryIconContainer,
                    { backgroundColor: category.color + '20' },
                  ]}
                >
                  <FontAwesome6
                    name={category.icon}
                    size={20}
                    color={category.color}
                  />
                </View>
                <View style={styles.categoryInfo}>
                  <ThemedText variant="bodyMedium" color={theme.textPrimary}>
                    {category.name}
                  </ThemedText>
                  <ThemedText variant="small" color={theme.textMuted}>
                    {category.isDefault ? '默认类别' : '自定义'}
                  </ThemedText>
                </View>
                <View style={styles.categoryActions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleEdit(category)}
                  >
                    <FontAwesome6 name="pen" size={14} color={theme.textSecondary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleDelete(category)}
                  >
                    <FontAwesome6 name="trash" size={14} color="#FF6B6B" />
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
              {editingCategory ? '编辑类别' : '新增类别'}
            </ThemedText>

            <ThemedText variant="smallMedium" color={theme.textSecondary}>
              类别名称
            </ThemedText>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="输入类别名称"
              placeholderTextColor={theme.textMuted}
            />

            <ThemedText variant="smallMedium" color={theme.textSecondary}>
              图标
            </ThemedText>
            <View style={styles.iconGrid}>
              {DEFAULT_ICONS.map((icon) => (
                <TouchableOpacity
                  key={icon}
                  style={[
                    styles.iconItem,
                    selectedIcon === icon && styles.iconItemSelected,
                  ]}
                  onPress={() => setSelectedIcon(icon)}
                >
                  <FontAwesome6
                    name={icon}
                    size={18}
                    color={selectedIcon === icon ? '#FFFFFF' : theme.textMuted}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <ThemedText variant="smallMedium" color={theme.textSecondary}>
              颜色
            </ThemedText>
            <View style={styles.colorGrid}>
              {DEFAULT_COLORS.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorItem,
                    { backgroundColor: color },
                    selectedColor === color && styles.colorItemSelected,
                  ]}
                  onPress={() => setSelectedColor(color)}
                />
              ))}
            </View>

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
