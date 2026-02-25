import express, { type Request, type Response } from "express";
import multer from "multer";
import xlsx from "xlsx";
import PDFDocument from "pdfkit";
import { getSupabaseClient } from "../storage/database/supabase-client.js";
import dayjs from "dayjs";

const router = express.Router();
const client = getSupabaseClient();

// 配置multer用于文件上传
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }
});

/**
 * 导出消费记录到Excel
 * 服务端文件：server/src/routes/excel.ts
 * 接口：GET /api/v1/excel/export
 * Query参数：tripId?: string, startDate?: string, endDate?: string
 */
router.get("/export", async (req: Request, res: Response) => {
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

    // 转换为Excel格式
    const excelData = (data || []).map((expense: any) => ({
      '日期': dayjs(expense.expense_date).format('YYYY-MM-DD HH:mm'),
      '金额': expense.amount,
      '货币': expense.currency,
      '类别': expense.category,
      '子类别': expense.sub_category || '',
      '商户名称': expense.merchant_name || '',
      '地点': expense.location || '',
      '支付方式': expense.payment_method || '',
      '描述': expense.description || '',
      '状态': expense.status
    }));

    const worksheet = xlsx.utils.json_to_sheet(excelData);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, '消费记录');

    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=expenses_${dayjs().format('YYYYMMDD')}.xlsx`);
    res.send(buffer);
  } catch (error: any) {
    console.error("导出Excel失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 导入Excel创建消费记录
 * 服务端文件：server/src/routes/excel.ts
 * 接口：POST /api/v1/excel/import
 * Form参数：file: file, tripId?: string
 */
router.post("/import", upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "请选择要导入的Excel文件" });
    }

    const { tripId } = req.query;
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = xlsx.utils.sheet_to_json(worksheet);

    const results = [];
    const errors = [];

    for (let i = 0; i < jsonData.length; i++) {
      const row = jsonData[i] as any;
      try {
        // 映射Excel列到数据库字段
        const amount = parseFloat(row['金额'] || row['amount'] || 0);
        if (!amount) {
          errors.push({ row: i + 2, error: '金额无效' });
          continue;
        }

        // 解析日期
        let expenseDate;
        const dateStr = row['日期'] || row['date'];
        if (dateStr) {
          expenseDate = dayjs(dateStr).toISOString();
        } else {
          expenseDate = new Date().toISOString();
        }

        const { data, error } = await client
          .from("expenses")
          .insert({
            trip_id: tripId || null,
            amount,
            currency: row['货币'] || row['currency'] || 'CNY',
            category: row['类别'] || row['category'] || '其他',
            sub_category: row['子类别'] || row['sub_category'] || null,
            merchant_name: row['商户名称'] || row['merchant'] || null,
            location: row['地点'] || row['location'] || null,
            payment_method: row['支付方式'] || row['payment_method'] || null,
            expense_date: expenseDate,
            description: row['描述'] || row['description'] || null,
            status: 'pending'
          })
          .select()
          .single();

        if (error) throw error;
        results.push(data);
      } catch (err: any) {
        errors.push({ row: i + 2, error: err.message });
      }
    }

    res.json({
      success: true,
      data: {
        imported: results.length,
        errors
      }
    });
  } catch (error: any) {
    console.error("导入Excel失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 解析Excel模板数据（预览）
 * 服务端文件：server/src/routes/excel.ts
 * 接口：POST /api/v1/excel/parse
 * Form参数：file: file
 */
router.post("/parse", upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "请选择要解析的Excel文件" });
    }

    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = xlsx.utils.sheet_to_json(worksheet);

    res.json({
      success: true,
      data: jsonData,
      total: jsonData.length
    });
  } catch (error: any) {
    console.error("解析Excel失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 生成报销单Excel
 * 服务端文件：server/src/routes/excel.ts
 * 接口：GET /api/v1/excel/reimbursement/:claimId
 * Path参数：claimId: string
 */
router.get("/reimbursement/:claimId", async (req: Request, res: Response) => {
  try {
    const { claimId } = req.params;

    // 获取报销单详情
    const { data: claim, error } = await client
      .from("reimbursement_claims")
      .select("*")
      .eq("id", claimId)
      .single();

    if (error) throw error;

    // 获取明细
    const { data: items } = await client
      .from("reimbursement_items")
      .select("*")
      .eq("claim_id", claimId);

    // 获取消费记录详情
    const expenseIds = items?.map((item: any) => item.expense_id) || [];
    const { data: expenses } = await client
      .from("expenses")
      .select("*")
      .in("id", expenseIds);

    // 构建Excel数据
    const excelData = (items || []).map((item: any) => {
      const expense = expenses?.find((e: any) => e.id === item.expense_id);
      return {
        '序号': items!.indexOf(item) + 1,
        '日期': expense ? dayjs(expense.expense_date).format('YYYY-MM-DD') : '',
        '类别': expense?.category || '',
        '商户名称': expense?.merchant_name || '',
        '地点': expense?.location || '',
        '金额': item.amount,
        '备注': item.notes || ''
      };
    });

    // 添加汇总行
    excelData.push({
      '序号': '',
      '日期': '',
      '类别': '',
      '商户名称': '合计',
      '地点': '',
      '金额': claim.total_amount,
      '备注': ''
    });

    const worksheet = xlsx.utils.json_to_sheet(excelData);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, '报销明细');

    // 添加报销单信息
    const infoData = [
      { '项目': '报销标题', '内容': claim.title },
      { '项目': '总金额', '内容': claim.total_amount },
      { '项目': '状态', '内容': claim.status },
      { '项目': '创建时间', '内容': dayjs(claim.created_at).format('YYYY-MM-DD HH:mm') },
      { '项目': '备注', '内容': claim.notes || '' }
    ];
    const infoSheet = xlsx.utils.json_to_sheet(infoData);
    xlsx.utils.book_append_sheet(workbook, infoSheet, '报销信息');

    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=reimbursement_${claimId}.xlsx`);
    res.send(buffer);
  } catch (error: any) {
    console.error("生成报销Excel失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
