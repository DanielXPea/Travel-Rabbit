import express, { type Request, type Response } from "express";
import { getSupabaseClient } from "../storage/database/supabase-client.js";

const router = express.Router();
const client = getSupabaseClient();

/**
 * 获取差旅列表
 * 服务端文件：server/src/routes/trips.ts
 * 接口：GET /api/v1/trips
 * Query参数：status?: string
 */
router.get("/", async (req: Request, res: Response) => {
  try {
    const { status, limit = 50, offset = 0 } = req.query;
    
    let query = client
      .from("trips")
      .select("*")
      .order("created_at", { ascending: false });

    if (status) {
      query = query.eq("status", status as string);
    }

    const { data, error } = await query
      .range(Number(offset), Number(offset) + Number(limit) - 1);

    if (error) throw error;

    // 获取每个差旅的消费统计
    const tripsWithStats = await Promise.all((data || []).map(async (trip: any) => {
      const { data: expenses } = await client
        .from("expenses")
        .select("amount")
        .eq("trip_id", trip.id);
      
      const totalAmount = expenses?.reduce((sum: number, e: any) => sum + (e.amount || 0), 0) || 0;
      
      return {
        ...trip,
        totalExpenses: totalAmount,
        expenseCount: expenses?.length || 0
      };
    }));

    res.json({
      success: true,
      data: tripsWithStats,
      total: data?.length || 0
    });
  } catch (error: any) {
    console.error("获取差旅列表失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 获取单条差旅详情
 * 服务端文件：server/src/routes/trips.ts
 * 接口：GET /api/v1/trips/:id
 * Path参数：id: string
 */
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const { data: trip, error } = await client
      .from("trips")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    if (!trip) {
      return res.status(404).json({ success: false, error: "差旅不存在" });
    }

    // 获取关联的消费记录
    const { data: expenses } = await client
      .from("expenses")
      .select("*")
      .eq("trip_id", id)
      .order("expense_date", { ascending: false });

    // 获取关联的报销单
    const { data: claims } = await client
      .from("reimbursement_claims")
      .select("*")
      .eq("trip_id", id);

    res.json({
      success: true,
      data: {
        ...trip,
        expenses: expenses || [],
        claims: claims || []
      }
    });
  } catch (error: any) {
    console.error("获取差旅详情失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 创建差旅
 * 服务端文件：server/src/routes/trips.ts
 * 接口：POST /api/v1/trips
 * Body参数：name: string, destination?: string, startDate?: string, endDate?: string, totalBudget?: number, description?: string
 */
router.post("/", async (req: Request, res: Response) => {
  try {
    const { 
      name, destination, startDate, endDate, 
      totalBudget, description, status = 'planning'
    } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, error: "缺少差旅名称" });
    }

    const { data, error } = await client
      .from("trips")
      .insert({
        name,
        destination: destination || null,
        start_date: startDate || null,
        end_date: endDate || null,
        total_budget: totalBudget || null,
        description: description || null,
        status
      })
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("创建差旅失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 更新差旅
 * 服务端文件：server/src/routes/trips.ts
 * 接口：PUT /api/v1/trips/:id
 * Path参数：id: string
 * Body参数：同创建参数
 */
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    delete updates.id;
    delete updates.created_at;

    const dbUpdates: any = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.destination !== undefined) dbUpdates.destination = updates.destination;
    if (updates.startDate !== undefined) dbUpdates.start_date = updates.startDate;
    if (updates.endDate !== undefined) dbUpdates.end_date = updates.endDate;
    if (updates.totalBudget !== undefined) dbUpdates.total_budget = updates.totalBudget;
    if (updates.description !== undefined) dbUpdates.description = updates.description;
    if (updates.status !== undefined) dbUpdates.status = updates.status;

    dbUpdates.updated_at = new Date().toISOString();

    const { data, error } = await client
      .from("trips")
      .update(dbUpdates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("更新差旅失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 删除差旅
 * 服务端文件：server/src/routes/trips.ts
 * 接口：DELETE /api/v1/trips/:id
 * Path参数：id: string
 */
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // 先删除关联的消费记录和报销单
    await client.from("expenses").delete().eq("trip_id", id);
    await client.from("reimbursement_claims").delete().eq("trip_id", id);

    const { error } = await client
      .from("trips")
      .delete()
      .eq("id", id);

    if (error) throw error;

    res.json({ success: true });
  } catch (error: any) {
    console.error("删除差旅失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
