import express, { type Request, type Response } from "express";
import { getSupabaseClient } from "../storage/database/supabase-client.js";

const router = express.Router();
const client = getSupabaseClient();

/**
 * 获取发票列表
 * 服务端文件：server/src/routes/invoices.ts
 * 接口：GET /api/v1/invoices
 * Query参数：expenseId?: string, type?: string, status?: string
 */
router.get("/", async (req: Request, res: Response) => {
  try {
    const { expenseId, type, status, limit = 50, offset = 0 } = req.query;
    
    let query = client
      .from("invoices")
      .select("*")
      .order("created_at", { ascending: false });

    if (expenseId) {
      query = query.eq("expense_id", expenseId as string);
    }
    if (type) {
      query = query.eq("type", type as string);
    }
    if (status) {
      query = query.eq("status", status as string);
    }

    const { data, error } = await query
      .range(Number(offset), Number(offset) + Number(limit) - 1);

    if (error) throw error;

    res.json({
      success: true,
      data: data || [],
      total: data?.length || 0
    });
  } catch (error: any) {
    console.error("获取发票列表失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 获取单条发票详情
 * 服务端文件：server/src/routes/invoices.ts
 * 接口：GET /api/v1/invoices/:id
 * Path参数：id: string
 */
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const { data: invoice, error } = await client
      .from("invoices")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    if (!invoice) {
      return res.status(404).json({ success: false, error: "发票不存在" });
    }

    // 获取关联的消费记录
    let expense = null;
    if (invoice.expense_id) {
      const result = await client
        .from("expenses")
        .select("*")
        .eq("id", invoice.expense_id)
        .single();
      expense = result.data;
    }

    res.json({
      success: true,
      data: { ...invoice, expense }
    });
  } catch (error: any) {
    console.error("获取发票详情失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 创建发票记录
 * 服务端文件：server/src/routes/invoices.ts
 * 接口：POST /api/v1/invoices
 * Body参数：expenseId?: string, type: string (image/link), url: string, invoiceNo?: string, invoiceCode?: string, amount?: number, taxAmount?: number, issueDate?: string, sellerName?: string, buyerName?: string, notes?: string
 */
router.post("/", async (req: Request, res: Response) => {
  try {
    const { 
      expenseId, type, url, invoiceNo, invoiceCode,
      amount, taxAmount, issueDate, sellerName, buyerName,
      notes
    } = req.body;

    if (!type || !url) {
      return res.status(400).json({ success: false, error: "缺少必要参数" });
    }

    const { data, error } = await client
      .from("invoices")
      .insert({
        expense_id: expenseId || null,
        type,
        url,
        invoice_no: invoiceNo || null,
        invoice_code: invoiceCode || null,
        amount: amount || null,
        tax_amount: taxAmount || null,
        issue_date: issueDate || null,
        seller_name: sellerName || null,
        buyer_name: buyerName || null,
        notes: notes || null,
        status: 'pending'
      })
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("创建发票记录失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 批量创建发票（用于邮件导入等场景）
 * 服务端文件：server/src/routes/invoices.ts
 * 接口：POST /api/v1/invoices/batch
 * Body参数：invoices: array
 */
router.post("/batch", async (req: Request, res: Response) => {
  try {
    const { invoices } = req.body;

    if (!invoices || !invoices.length) {
      return res.status(400).json({ success: false, error: "缺少发票数据" });
    }

    const records = invoices.map((inv: any) => ({
      expense_id: inv.expenseId || null,
      type: inv.type || 'image',
      url: inv.url,
      invoice_no: inv.invoiceNo || null,
      invoice_code: inv.invoiceCode || null,
      amount: inv.amount || null,
      tax_amount: inv.taxAmount || null,
      issue_date: inv.issueDate || null,
      seller_name: inv.sellerName || null,
      buyer_name: inv.buyerName || null,
      notes: inv.notes || null,
      status: 'pending'
    }));

    const { data, error } = await client
      .from("invoices")
      .insert(records)
      .select();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("批量创建发票失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 更新发票
 * 服务端文件：server/src/routes/invoices.ts
 * 接口：PUT /api/v1/invoices/:id
 * Path参数：id: string
 */
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    delete updates.id;
    delete updates.created_at;

    const dbUpdates: any = {};
    if (updates.expenseId !== undefined) dbUpdates.expense_id = updates.expenseId;
    if (updates.type !== undefined) dbUpdates.type = updates.type;
    if (updates.url !== undefined) dbUpdates.url = updates.url;
    if (updates.invoiceNo !== undefined) dbUpdates.invoice_no = updates.invoiceNo;
    if (updates.invoiceCode !== undefined) dbUpdates.invoice_code = updates.invoiceCode;
    if (updates.amount !== undefined) dbUpdates.amount = updates.amount;
    if (updates.taxAmount !== undefined) dbUpdates.tax_amount = updates.taxAmount;
    if (updates.issueDate !== undefined) dbUpdates.issue_date = updates.issueDate;
    if (updates.sellerName !== undefined) dbUpdates.seller_name = updates.sellerName;
    if (updates.buyerName !== undefined) dbUpdates.buyer_name = updates.buyerName;
    if (updates.status !== undefined) dbUpdates.status = updates.status;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes;

    dbUpdates.updated_at = new Date().toISOString();

    const { data, error } = await client
      .from("invoices")
      .update(dbUpdates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("更新发票失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 删除发票
 * 服务端文件：server/src/routes/invoices.ts
 * 接口：DELETE /api/v1/invoices/:id
 * Path参数：id: string
 */
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { error } = await client
      .from("invoices")
      .delete()
      .eq("id", id);

    if (error) throw error;

    res.json({ success: true });
  } catch (error: any) {
    console.error("删除发票失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 关联发票到消费记录
 * 服务端文件：server/src/routes/invoices.ts
 * 接口：POST /api/v1/invoices/:id/link
 * Path参数：id: string
 * Body参数：expenseId: string
 */
router.post("/:id/link", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { expenseId } = req.body;

    if (!expenseId) {
      return res.status(400).json({ success: false, error: "缺少消费记录ID" });
    }

    const { data, error } = await client
      .from("invoices")
      .update({ 
        expense_id: expenseId,
        status: 'linked',
        updated_at: new Date().toISOString()
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("关联发票失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
