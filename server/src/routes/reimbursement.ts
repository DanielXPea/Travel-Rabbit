import express, { type Request, type Response } from "express";
import { getSupabaseClient } from "../storage/database/supabase-client.js";

const router = express.Router();
const client = getSupabaseClient();

/**
 * 获取报销单列表
 * 服务端文件：server/src/routes/reimbursement.ts
 * 接口：GET /api/v1/reimbursement
 * Query参数：tripId?: string, status?: string
 */
router.get("/", async (req: Request, res: Response) => {
  try {
    const { tripId, status, limit = 50, offset = 0 } = req.query;
    
    let query = client
      .from("reimbursement_claims")
      .select("*")
      .order("created_at", { ascending: false });

    if (tripId) {
      query = query.eq("trip_id", tripId as string);
    }
    if (status) {
      query = query.eq("status", status as string);
    }

    const { data, error } = await query
      .range(Number(offset), Number(offset) + Number(limit) - 1);

    if (error) throw error;

    // 获取每个报销单的明细
    const claimsWithItems = await Promise.all((data || []).map(async (claim: any) => {
      const { data: items } = await client
        .from("reimbursement_items")
        .select("*")
        .eq("claim_id", claim.id);

      return {
        ...claim,
        items: items || []
      };
    }));

    res.json({
      success: true,
      data: claimsWithItems,
      total: data?.length || 0
    });
  } catch (error: any) {
    console.error("获取报销单列表失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 获取单条报销单详情
 * 服务端文件：server/src/routes/reimbursement.ts
 * 接口：GET /api/v1/reimbursement/:id
 * Path参数：id: string
 */
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const { data: claim, error } = await client
      .from("reimbursement_claims")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    if (!claim) {
      return res.status(404).json({ success: false, error: "报销单不存在" });
    }

    // 获取明细
    const { data: items } = await client
      .from("reimbursement_items")
      .select("*")
      .eq("claim_id", id);

    // 获取每个明细对应的消费记录和发票
    const itemsWithDetails = await Promise.all((items || []).map(async (item: any) => {
      const { data: expense } = await client
        .from("expenses")
        .select("*")
        .eq("id", item.expense_id)
        .single();

      const { data: invoices } = await client
        .from("invoices")
        .select("*")
        .eq("expense_id", item.expense_id);

      return {
        ...item,
        expense,
        invoices: invoices || []
      };
    }));

    // 获取差旅信息
    let trip = null;
    if (claim.trip_id) {
      const tripResult = await client
        .from("trips")
        .select("*")
        .eq("id", claim.trip_id)
        .single();
      trip = tripResult.data;
    }

    res.json({
      success: true,
      data: {
        ...claim,
        items: itemsWithDetails,
        trip
      }
    });
  } catch (error: any) {
    console.error("获取报销单详情失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 创建报销单
 * 服务端文件：server/src/routes/reimbursement.ts
 * 接口：POST /api/v1/reimbursement
 * Body参数：tripId?: string, title: string, totalAmount: number, expenseIds?: string[], notes?: string
 */
router.post("/", async (req: Request, res: Response) => {
  try {
    const { tripId, title, totalAmount, expenseIds, notes, currency = 'CNY' } = req.body;

    if (!title || !totalAmount) {
      return res.status(400).json({ success: false, error: "缺少必要参数" });
    }

    // 创建报销单
    const { data: claim, error } = await client
      .from("reimbursement_claims")
      .insert({
        trip_id: tripId || null,
        title,
        total_amount: totalAmount,
        currency,
        notes: notes || null,
        status: 'draft'
      })
      .select()
      .single();

    if (error) throw error;

    // 如果有消费记录ID，创建明细
    if (expenseIds && expenseIds.length > 0) {
      const items = expenseIds.map((expenseId: string) => ({
        claim_id: claim.id,
        expense_id: expenseId,
        // 获取消费记录的金额
      }));

      // 获取消费记录金额
      const { data: expenses } = await client
        .from("expenses")
        .select("id, amount")
        .in("id", expenseIds);

      const itemsWithAmount = items.map((item: any) => {
        const expense = expenses?.find((e: any) => e.id === item.expense_id);
        return {
          ...item,
          amount: expense?.amount || 0
        };
      });

      await client
        .from("reimbursement_items")
        .insert(itemsWithAmount);

      // 更新消费记录状态
      await client
        .from("expenses")
        .update({ status: 'reimbursed' })
        .in("id", expenseIds);
    }

    res.json({ success: true, data: claim });
  } catch (error: any) {
    console.error("创建报销单失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 更新报销单
 * 服务端文件：server/src/routes/reimbursement.ts
 * 接口：PUT /api/v1/reimbursement/:id
 * Path参数：id: string
 */
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    delete updates.id;
    delete updates.created_at;

    const dbUpdates: any = {};
    if (updates.title !== undefined) dbUpdates.title = updates.title;
    if (updates.totalAmount !== undefined) dbUpdates.total_amount = updates.totalAmount;
    if (updates.currency !== undefined) dbUpdates.currency = updates.currency;
    if (updates.status !== undefined) {
      dbUpdates.status = updates.status;
      if (updates.status === 'submitted') {
        dbUpdates.submit_date = new Date().toISOString();
      } else if (updates.status === 'approved') {
        dbUpdates.approved_date = new Date().toISOString();
      }
    }
    if (updates.approverName !== undefined) dbUpdates.approver_name = updates.approverName;
    if (updates.pdfUrl !== undefined) dbUpdates.pdf_url = updates.pdfUrl;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes;

    dbUpdates.updated_at = new Date().toISOString();

    const { data, error } = await client
      .from("reimbursement_claims")
      .update(dbUpdates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("更新报销单失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 删除报销单
 * 服务端文件：server/src/routes/reimbursement.ts
 * 接口：DELETE /api/v1/reimbursement/:id
 * Path参数：id: string
 */
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // 先获取报销单关联的消费记录，恢复状态
    const { data: items } = await client
      .from("reimbursement_items")
      .select("expense_id")
      .eq("claim_id", id);

    if (items && items.length > 0) {
      const expenseIds = items.map((item: any) => item.expense_id);
      await client
        .from("expenses")
        .update({ status: 'pending' })
        .in("id", expenseIds);
    }

    // 删除明细
    await client
      .from("reimbursement_items")
      .delete()
      .eq("claim_id", id);

    // 删除报销单
    const { error } = await client
      .from("reimbursement_claims")
      .delete()
      .eq("id", id);

    if (error) throw error;

    res.json({ success: true });
  } catch (error: any) {
    console.error("删除报销单失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 添加报销明细
 * 服务端文件：server/src/routes/reimbursement.ts
 * 接口：POST /api/v1/reimbursement/:id/items
 * Path参数：id: string
 * Body参数：expenseId: string, amount?: number, notes?: string
 */
router.post("/:id/items", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { expenseId, amount, notes } = req.body;

    if (!expenseId) {
      return res.status(400).json({ success: false, error: "缺少消费记录ID" });
    }

    // 如果没有指定金额，从消费记录获取
    let finalAmount = amount;
    if (!finalAmount) {
      const { data: expense } = await client
        .from("expenses")
        .select("amount")
        .eq("id", expenseId)
        .single();
      finalAmount = expense?.amount || 0;
    }

    const { data, error } = await client
      .from("reimbursement_items")
      .insert({
        claim_id: id,
        expense_id: expenseId,
        amount: finalAmount,
        notes: notes || null
      })
      .select()
      .single();

    if (error) throw error;

    // 更新报销单总金额
    await recalculateClaimTotal(id);

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("添加报销明细失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 移除报销明细
 * 服务端文件：server/src/routes/reimbursement.ts
 * 接口：DELETE /api/v1/reimbursement/:claimId/items/:itemId
 * Path参数：claimId: string, itemId: string
 */
router.delete("/:claimId/items/:itemId", async (req: Request, res: Response) => {
  try {
    const { claimId, itemId } = req.params;

    // 获取明细信息
    const { data: item } = await client
      .from("reimbursement_items")
      .select("expense_id")
      .eq("id", itemId)
      .single();

    // 删除明细
    const { error } = await client
      .from("reimbursement_items")
      .delete()
      .eq("id", itemId);

    if (error) throw error;

    // 恢复消费记录状态
    if (item?.expense_id) {
      await client
        .from("expenses")
        .update({ status: 'pending' })
        .eq("id", item.expense_id);
    }

    // 更新报销单总金额
    await recalculateClaimTotal(claimId);

    res.json({ success: true });
  } catch (error: any) {
    console.error("移除报销明细失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 重新计算报销单总金额
async function recalculateClaimTotal(claimId: string) {
  const { data: items } = await client
    .from("reimbursement_items")
    .select("amount")
    .eq("claim_id", claimId);

  const total = items?.reduce((sum: number, item: any) => sum + (item.amount || 0), 0) || 0;

  await client
    .from("reimbursement_claims")
    .update({ 
      total_amount: total,
      updated_at: new Date().toISOString()
    })
    .eq("id", claimId);
}

export default router;
