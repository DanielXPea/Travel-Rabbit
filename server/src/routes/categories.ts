import express, { type Request, type Response } from "express";
import { getSupabaseClient } from "../storage/database/supabase-client.js";

const router = express.Router();
const client = getSupabaseClient();

// 默认消费类别
const DEFAULT_CATEGORIES = [
  { name: '餐饮', icon: 'utensils', color: '#F59E0B', isDefault: true },
  { name: '交通', icon: 'car', color: '#3B82F6', isDefault: true },
  { name: '住宿', icon: 'hotel', color: '#8B5CF6', isDefault: true },
  { name: '办公', icon: 'briefcase', color: '#10B981', isDefault: true },
  { name: '通讯', icon: 'phone', color: '#EC4899', isDefault: true },
  { name: '娱乐', icon: 'film', color: '#6366F1', isDefault: true },
  { name: '其他', icon: 'ellipsis', color: '#6B7280', isDefault: true },
];

/**
 * 初始化默认类别
 */
router.post("/init", async (_req: Request, res: Response) => {
  try {
    // 检查是否已有类别
    const { data: existing } = await client
      .from("categories")
      .select("id")
      .limit(1);

    if (existing && existing.length > 0) {
      return res.json({ success: true, message: "类别已初始化" });
    }

    // 插入默认类别
    const { data, error } = await client
      .from("categories")
      .insert(DEFAULT_CATEGORIES.map((cat, index) => ({
        name: cat.name,
        icon: cat.icon,
        color: cat.color,
        is_default: cat.isDefault,
        sort_order: index,
      })))
      .select("id, name, icon, color, sort_order, is_default, is_active, created_at");

    if (error) throw error;

    // 映射返回数据
    const mappedData = (data || []).map(item => ({
      id: item.id,
      name: item.name,
      icon: item.icon,
      color: item.color,
      sortOrder: item.sort_order,
      isDefault: item.is_default,
      isActive: item.is_active,
      createdAt: item.created_at,
    }));

    res.json({ success: true, data: mappedData });
  } catch (error: any) {
    console.error("初始化类别失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 获取所有类别
 */
router.get("/", async (_req: Request, res: Response) => {
  try {
    const { data, error } = await client
      .from("categories")
      .select("id, name, icon, color, sort_order, is_default, is_active, created_at")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error) throw error;

    // 如果没有类别，自动初始化
    if (!data || data.length === 0) {
      const { data: newData, error: initError } = await client
        .from("categories")
        .insert(DEFAULT_CATEGORIES.map((cat, index) => ({
          name: cat.name,
          icon: cat.icon,
          color: cat.color,
          is_default: cat.isDefault,
          sort_order: index,
        })))
        .select("id, name, icon, color, sort_order, is_default, is_active, created_at");

      if (initError) throw initError;
      
      // 映射 snake_case 到 camelCase
      const mappedData = (newData || []).map(item => ({
        id: item.id,
        name: item.name,
        icon: item.icon,
        color: item.color,
        sortOrder: item.sort_order,
        isDefault: item.is_default,
        isActive: item.is_active,
        createdAt: item.created_at,
      }));
      
      return res.json({ success: true, data: mappedData });
    }

    // 映射 snake_case 到 camelCase
    const mappedData = data.map(item => ({
      id: item.id,
      name: item.name,
      icon: item.icon,
      color: item.color,
      sortOrder: item.sort_order,
      isDefault: item.is_default,
      isActive: item.is_active,
      createdAt: item.created_at,
    }));

    res.json({ success: true, data: mappedData });
  } catch (error: any) {
    console.error("获取类别失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 创建新类别
 */
router.post("/", async (req: Request, res: Response) => {
  try {
    const { name, icon, color } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, error: "类别名称不能为空" });
    }

    // 获取最大排序号
    const { data: maxOrder } = await client
      .from("categories")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1);

    const sortOrder = (maxOrder?.[0]?.sort_order ?? 0) + 1;

    const { data, error } = await client
      .from("categories")
      .insert({
        name,
        icon: icon || 'tag',
        color: color || '#6B7280',
        sort_order: sortOrder,
        is_default: false,
        is_active: true,
      })
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("创建类别失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 更新类别
 */
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, icon, color, sortOrder, isActive } = req.body;

    const updates: any = {};
    if (name !== undefined) updates.name = name;
    if (icon !== undefined) updates.icon = icon;
    if (color !== undefined) updates.color = color;
    if (sortOrder !== undefined) updates.sort_order = sortOrder;
    if (isActive !== undefined) updates.is_active = isActive;
    updates.updated_at = new Date().toISOString();

    const { data, error } = await client
      .from("categories")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("更新类别失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 删除类别（软删除）
 */
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // 检查是否是默认类别
    const { data: category } = await client
      .from("categories")
      .select("is_default")
      .eq("id", id)
      .single();

    if (category?.is_default) {
      return res.status(400).json({ success: false, error: "默认类别不能删除" });
    }

    const { error } = await client
      .from("categories")
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (error) throw error;

    res.json({ success: true });
  } catch (error: any) {
    console.error("删除类别失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 重新排序类别
 */
router.post("/reorder", async (req: Request, res: Response) => {
  try {
    const { categoryIds } = req.body;

    if (!Array.isArray(categoryIds)) {
      return res.status(400).json({ success: false, error: "参数格式错误" });
    }

    // 批量更新排序
    const updates = categoryIds.map((id, index) =>
      client
        .from("categories")
        .update({ sort_order: index, updated_at: new Date().toISOString() })
        .eq("id", id)
    );

    await Promise.all(updates);

    res.json({ success: true });
  } catch (error: any) {
    console.error("排序类别失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
