import express, { type Request, type Response } from "express";
import { getSupabaseClient } from "../storage/database/supabase-client.js";

const router = express.Router();
const client = getSupabaseClient();

// 默认报销模板
const DEFAULT_TEMPLATE = {
  name: '标准差旅报销模板',
  description: '适用于一般差旅报销，包含餐饮、交通、住宿等常见类别',
  category_rules: {
    categories: ['餐饮', '交通', '住宿', '办公', '通讯', '娱乐', '其他'],
    limits: {
      '餐饮': { perDay: 300, perTrip: 2000 },
      '交通': { perDay: 200, perTrip: 1000 },
      '住宿': { perDay: 500, perTrip: 3000 },
    },
  },
  required_fields: ['category', 'amount', 'expense_date'],
  approval_flow: {
    steps: [
      { role: 'direct_manager', name: '直属经理审批' },
      { role: 'finance', name: '财务审批' },
    ],
  },
  is_default: true,
};

/**
 * 获取所有模板
 */
router.get("/", async (_req: Request, res: Response) => {
  try {
    const { data, error } = await client
      .from("reimbursement_templates")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) throw error;

    // 如果没有模板，创建默认模板
    if (!data || data.length === 0) {
      const { data: newTemplate, error: createError } = await client
        .from("reimbursement_templates")
        .insert(DEFAULT_TEMPLATE)
        .select()
        .single();

      if (createError) throw createError;
      return res.json({ success: true, data: [newTemplate] });
    }

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("获取模板失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 获取单个模板详情
 */
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { data, error } = await client
      .from("reimbursement_templates")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    if (!data) {
      return res.status(404).json({ success: false, error: "模板不存在" });
    }

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("获取模板详情失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 创建模板
 */
router.post("/", async (req: Request, res: Response) => {
  try {
    const { name, description, categoryRules, requiredFields, approvalFlow } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, error: "模板名称不能为空" });
    }

    const { data, error } = await client
      .from("reimbursement_templates")
      .insert({
        name,
        description,
        category_rules: categoryRules,
        required_fields: requiredFields,
        approval_flow: approvalFlow,
        is_default: false,
        is_active: true,
      })
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("创建模板失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 更新模板
 */
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description, categoryRules, requiredFields, approvalFlow } = req.body;

    const updates: any = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (categoryRules !== undefined) updates.category_rules = categoryRules;
    if (requiredFields !== undefined) updates.required_fields = requiredFields;
    if (approvalFlow !== undefined) updates.approval_flow = approvalFlow;
    updates.updated_at = new Date().toISOString();

    const { data, error } = await client
      .from("reimbursement_templates")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("更新模板失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 删除模板
 */
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // 检查是否是默认模板
    const { data: template } = await client
      .from("reimbursement_templates")
      .select("is_default")
      .eq("id", id)
      .single();

    if (template?.is_default) {
      return res.status(400).json({ success: false, error: "默认模板不能删除" });
    }

    const { error } = await client
      .from("reimbursement_templates")
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (error) throw error;

    res.json({ success: true });
  } catch (error: any) {
    console.error("删除模板失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 导入模板（从 JSON）
 */
router.post("/import", async (req: Request, res: Response) => {
  try {
    const { templateData } = req.body;

    if (!templateData || !templateData.name) {
      return res.status(400).json({ success: false, error: "模板数据格式错误" });
    }

    const { data, error } = await client
      .from("reimbursement_templates")
      .insert({
        name: templateData.name,
        description: templateData.description,
        category_rules: templateData.categoryRules || templateData.category_rules,
        required_fields: templateData.requiredFields || templateData.required_fields,
        approval_flow: templateData.approvalFlow || templateData.approval_flow,
        is_default: false,
        is_active: true,
      })
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("导入模板失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 根据模板生成报销单
 */
router.post("/:id/generate", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { tripId, expenseIds, title } = req.body;

    // 获取模板
    const { data: template, error: templateError } = await client
      .from("reimbursement_templates")
      .select("*")
      .eq("id", id)
      .single();

    if (templateError || !template) {
      return res.status(404).json({ success: false, error: "模板不存在" });
    }

    // 获取消费记录
    let expensesQuery = client
      .from("expenses")
      .select("*")
      .in("status", ["pending", "verified"]);

    if (expenseIds && expenseIds.length > 0) {
      expensesQuery = expensesQuery.in("id", expenseIds);
    } else if (tripId) {
      expensesQuery = expensesQuery.eq("trip_id", tripId);
    }

    const { data: expenses, error: expensesError } = await expensesQuery;

    if (expensesError) throw expensesError;

    // 根据模板规则筛选和验证消费记录
    const categoryRules = template.category_rules || {};
    const allowedCategories = categoryRules.categories || [];
    
    let filteredExpenses = expenses || [];
    if (allowedCategories.length > 0) {
      filteredExpenses = filteredExpenses.filter(e => 
        allowedCategories.includes(e.category)
      );
    }

    // 检查限额
    const limits = categoryRules.limits || {};
    const categoryTotals: Record<string, number> = {};
    filteredExpenses.forEach(e => {
      categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
    });

    const warnings: string[] = [];
    for (const [category, total] of Object.entries(categoryTotals)) {
      const limit = limits[category];
      if (limit && limit.perTrip && total > limit.perTrip) {
        warnings.push(`${category}超出限额：¥${total.toFixed(2)} / ¥${limit.perTrip}`);
      }
    }

    // 计算总金额
    const totalAmount = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

    // 创建报销单
    const { data: claim, error: claimError } = await client
      .from("reimbursement_claims")
      .insert({
        trip_id: tripId,
        title: title || `${template.name} - ${new Date().toLocaleDateString()}`,
        total_amount: totalAmount,
        status: 'draft',
      })
      .select()
      .single();

    if (claimError) throw claimError;

    // 创建报销明细
    if (filteredExpenses.length > 0) {
      const items = filteredExpenses.map(expense => ({
        claim_id: claim.id,
        expense_id: expense.id,
        amount: expense.amount,
      }));

      const { error: itemsError } = await client
        .from("reimbursement_items")
        .insert(items);

      if (itemsError) throw itemsError;

      // 更新消费记录状态
      await client
        .from("expenses")
        .update({ status: 'reimbursed', updated_at: new Date().toISOString() })
        .in("id", filteredExpenses.map(e => e.id));
    }

    res.json({
      success: true,
      data: claim,
      warnings: warnings.length > 0 ? warnings : undefined,
      stats: {
        totalExpenses: filteredExpenses.length,
        totalAmount,
        categoryTotals,
      },
    });
  } catch (error: any) {
    console.error("生成报销单失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 导出模板为 JSON
 */
router.get("/:id/export", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { data: template, error } = await client
      .from("reimbursement_templates")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !template) {
      return res.status(404).json({ success: false, error: "模板不存在" });
    }

    // 构造导出数据
    const exportData = {
      name: template.name,
      description: template.description,
      categoryRules: template.category_rules,
      requiredFields: template.required_fields,
      approvalFlow: template.approval_flow,
      exportVersion: '1.0',
      exportDate: new Date().toISOString(),
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${template.name}.json"`);
    res.send(JSON.stringify(exportData, null, 2));
  } catch (error: any) {
    console.error("导出模板失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
