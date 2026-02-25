import express, { type Request, type Response } from "express";
import { getSupabaseClient } from "../storage/database/supabase-client.js";
import { ocrService, type ParsedExpense } from "../services/ocr.js";
import { expenses } from "../storage/database/shared/schema.js";
import { eq, desc } from "drizzle-orm";

const router = express.Router();
const client = getSupabaseClient();

/**
 * 获取消费记录列表
 * 服务端文件：server/src/routes/expenses.ts
 * 接口：GET /api/v1/expenses
 * Query参数：tripId?: string, category?: string, status?: string, startDate?: string, endDate?: string
 */
router.get("/", async (req: Request, res: Response) => {
  try {
    const { tripId, category, status, startDate, endDate, limit = 50, offset = 0 } = req.query;
    
    let query = client
      .from("expenses")
      .select("*")
      .order("expense_date", { ascending: false });

    if (tripId) {
      query = query.eq("trip_id", tripId as string);
    }
    if (category) {
      query = query.eq("category", category as string);
    }
    if (status) {
      query = query.eq("status", status as string);
    }
    if (startDate) {
      query = query.gte("expense_date", startDate as string);
    }
    if (endDate) {
      query = query.lte("expense_date", endDate as string);
    }

    const { data, error } = await query
      .range(Number(offset), Number(offset) + Number(limit) - 1);

    if (error) throw error;

    // 获取关联的发票
    let expensesWithInvoices = data || [];
    if (expensesWithInvoices.length > 0) {
      const expenseIds = expensesWithInvoices.map((e: any) => e.id);
      const { data: invoices } = await client
        .from("invoices")
        .select("*")
        .in("expense_id", expenseIds);

      expensesWithInvoices = expensesWithInvoices.map((expense: any) => ({
        ...expense,
        invoices: invoices?.filter((inv: any) => inv.expense_id === expense.id) || []
      }));
    }

    res.json({
      success: true,
      data: expensesWithInvoices,
      total: data?.length || 0
    });
  } catch (error: any) {
    console.error("获取消费记录失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 获取单条消费记录详情
 * 服务端文件：server/src/routes/expenses.ts
 * 接口：GET /api/v1/expenses/:id
 * Path参数：id: string
 */
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const { data: expense, error } = await client
      .from("expenses")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    if (!expense) {
      return res.status(404).json({ success: false, error: "消费记录不存在" });
    }

    // 获取关联的发票
    const { data: invoices } = await client
      .from("invoices")
      .select("*")
      .eq("expense_id", id);

    res.json({
      success: true,
      data: { ...expense, invoices: invoices || [] }
    });
  } catch (error: any) {
    console.error("获取消费记录详情失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 创建消费记录
 * 服务端文件：server/src/routes/expenses.ts
 * 接口：POST /api/v1/expenses
 * Body参数：tripId?: string, amount: number, category: string, location?: string, paymentMethod?: string, expenseDate: string, description?: string, merchantName?: string
 */
router.post("/", async (req: Request, res: Response) => {
  try {
    const { 
      tripId, amount, category, subCategory, location, 
      paymentMethod, expenseDate, description, merchantName,
      currency = 'CNY'
    } = req.body;

    if (!amount || !category || !expenseDate) {
      return res.status(400).json({ success: false, error: "缺少必要参数" });
    }

    const { data, error } = await client
      .from("expenses")
      .insert({
        trip_id: tripId || null,
        amount,
        currency,
        category,
        sub_category: subCategory || null,
        location: location || null,
        payment_method: paymentMethod || null,
        expense_date: expenseDate,
        description: description || null,
        merchant_name: merchantName || null,
        status: 'pending'
      })
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("创建消费记录失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 更新消费记录
 * 服务端文件：server/src/routes/expenses.ts
 * 接口：PUT /api/v1/expenses/:id
 * Path参数：id: string
 * Body参数：同创建参数
 */
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // 移除不允许更新的字段
    delete updates.id;
    delete updates.created_at;

    // 转换字段名
    const dbUpdates: any = {};
    if (updates.tripId !== undefined) dbUpdates.trip_id = updates.tripId;
    if (updates.amount !== undefined) dbUpdates.amount = updates.amount;
    if (updates.currency !== undefined) dbUpdates.currency = updates.currency;
    if (updates.category !== undefined) dbUpdates.category = updates.category;
    if (updates.subCategory !== undefined) dbUpdates.sub_category = updates.subCategory;
    if (updates.location !== undefined) dbUpdates.location = updates.location;
    if (updates.paymentMethod !== undefined) dbUpdates.payment_method = updates.paymentMethod;
    if (updates.expenseDate !== undefined) dbUpdates.expense_date = updates.expenseDate;
    if (updates.description !== undefined) dbUpdates.description = updates.description;
    if (updates.merchantName !== undefined) dbUpdates.merchant_name = updates.merchantName;
    if (updates.status !== undefined) dbUpdates.status = updates.status;

    dbUpdates.updated_at = new Date().toISOString();

    const { data, error } = await client
      .from("expenses")
      .update(dbUpdates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("更新消费记录失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 删除消费记录
 * 服务端文件：server/src/routes/expenses.ts
 * 接口：DELETE /api/v1/expenses/:id
 * Path参数：id: string
 */
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // 先删除关联的发票
    await client.from("invoices").delete().eq("expense_id", id);

    const { error } = await client
      .from("expenses")
      .delete()
      .eq("id", id);

    if (error) throw error;

    res.json({ success: true });
  } catch (error: any) {
    console.error("删除消费记录失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 从截图OCR识别消费信息并创建记录
 * 服务端文件：server/src/routes/expenses.ts
 * 接口：POST /api/v1/expenses/ocr
 * Body参数：imageUrl: string, tripId?: string
 */
router.post("/ocr", async (req: Request, res: Response) => {
  try {
    const { imageUrl, tripId } = req.body;

    if (!imageUrl) {
      return res.status(400).json({ success: false, error: "缺少截图URL" });
    }

    // 调用OCR服务识别消费信息
    const parsedExpense = await ocrService.recognizeFromImage(imageUrl);

    // 创建消费记录
    const { data, error } = await client
      .from("expenses")
      .insert({
        trip_id: tripId || null,
        amount: parsedExpense.amount,
        currency: parsedExpense.currency,
        category: parsedExpense.category,
        sub_category: parsedExpense.subCategory || null,
        location: parsedExpense.location || null,
        payment_method: parsedExpense.paymentMethod || null,
        expense_date: parsedExpense.expenseDate,
        description: parsedExpense.description || null,
        merchant_name: parsedExpense.merchantName || null,
        screenshot_url: imageUrl,
        raw_ocr_text: JSON.stringify(parsedExpense),
        status: 'pending'
      })
      .select()
      .single();

    if (error) throw error;

    res.json({ 
      success: true, 
      data,
      parsed: parsedExpense 
    });
  } catch (error: any) {
    console.error("OCR识别失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 手动OCR解析（当截图无法使用时）
 * 服务端文件：server/src/routes/expenses.ts
 * 接口：POST /api/v1/expenses/parse
 * Body参数：ocrText: string, tripId?: string
 */
router.post("/parse", async (req: Request, res: Response) => {
  try {
    const { ocrText, tripId } = req.body;

    if (!ocrText) {
      return res.status(400).json({ success: false, error: "缺少OCR文本" });
    }

    // 调用OCR服务解析文本
    const parsedExpense = await ocrService.parseFromText(ocrText);

    // 如果有tripId，先尝试智能分类
    if (tripId && parsedExpense.category === '其他') {
      const classification = await ocrService.classifyExpense(
        parsedExpense.merchantName || '',
        parsedExpense.description,
        parsedExpense.location
      );
      parsedExpense.category = classification.category;
      parsedExpense.subCategory = classification.subCategory;
    }

    // 创建消费记录
    const { data, error } = await client
      .from("expenses")
      .insert({
        trip_id: tripId || null,
        amount: parsedExpense.amount,
        currency: parsedExpense.currency,
        category: parsedExpense.category,
        sub_category: parsedExpense.subCategory || null,
        location: parsedExpense.location || null,
        payment_method: parsedExpense.paymentMethod || null,
        expense_date: parsedExpense.expenseDate,
        description: parsedExpense.description || null,
        merchant_name: parsedExpense.merchantName || null,
        raw_ocr_text: ocrText,
        status: 'pending'
      })
      .select()
      .single();

    if (error) throw error;

    res.json({ 
      success: true, 
      data,
      parsed: parsedExpense
    });
  } catch (error: any) {
    console.error("OCR解析失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 批量更新消费记录状态
 * 服务端文件：server/src/routes/expenses.ts
 * 接口：POST /api/v1/expenses/batch-update
 * Body参数：ids: string[], status: string
 */
router.post("/batch-update", async (req: Request, res: Response) => {
  try {
    const { ids, status } = req.body;

    if (!ids || !ids.length || !status) {
      return res.status(400).json({ success: false, error: "缺少必要参数" });
    }

    const { data, error } = await client
      .from("expenses")
      .update({ 
        status,
        updated_at: new Date().toISOString()
      })
      .in("id", ids)
      .select();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("批量更新失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 消费统计
 * 服务端文件：server/src/routes/expenses.ts
 * 接口：GET /api/v1/expenses/stats
 * Query参数：tripId?: string, startDate?: string, endDate?: string
 */
router.get("/stats/summary", async (req: Request, res: Response) => {
  try {
    const { tripId, startDate, endDate } = req.query;

    let query = client.from("expenses").select("*");
    
    if (tripId) {
      query = query.eq("trip_id", tripId as string);
    }
    if (startDate) {
      query = query.gte("expense_date", startDate as string);
    }
    if (endDate) {
      query = query.lte("expense_date", endDate as string);
    }

    const { data, error } = await query;
    if (error) throw error;

    // 统计
    const stats = {
      total: data?.length || 0,
      totalAmount: 0,
      byCategory: {} as Record<string, number>,
      byPaymentMethod: {} as Record<string, number>,
      byStatus: {} as Record<string, number>
    };

    data?.forEach((expense: any) => {
      stats.totalAmount += expense.amount || 0;
      
      // 按类别统计
      stats.byCategory[expense.category] = (stats.byCategory[expense.category] || 0) + expense.amount;
      
      // 按支付方式统计
      if (expense.payment_method) {
        stats.byPaymentMethod[expense.payment_method] = (stats.byPaymentMethod[expense.payment_method] || 0) + expense.amount;
      }
      
      // 按状态统计
      stats.byStatus[expense.status] = (stats.byStatus[expense.status] || 0) + 1;
    });

    res.json({ success: true, data: stats });
  } catch (error: any) {
    console.error("获取统计失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
