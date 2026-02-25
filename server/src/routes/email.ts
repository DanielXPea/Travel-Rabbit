import express, { type Request, type Response } from "express";
import imap from "imap-simple";
import { getSupabaseClient } from "../storage/database/supabase-client.js";

const router = express.Router();
const client = getSupabaseClient();

// 邮件配置（需要用户在设置中配置）
interface EmailConfig {
  user: string;
  password: string;
  host: string;
  port: number;
  tls: boolean;
}

/**
 * 邮件发票查询配置
 * 服务端文件：server/src/routes/email.ts
 * 接口：POST /api/v1/email/config
 * Body参数：user: string, password: string, host?: string, port?: number, tls?: boolean
 */
router.post("/config", async (req: Request, res: Response) => {
  try {
    const { user, password, host = 'imap.qq.com', port = 993, tls = true } = req.body;

    if (!user || !password) {
      return res.status(400).json({ success: false, error: "缺少邮箱配置" });
    }

    // 测试连接
    const config: EmailConfig = { user, password, host, port, tls };
    
    try {
      const connection = await imap.connect(config);
      await connection.getBoxes();
      connection.end();
      
      res.json({ success: true, message: "邮箱连接成功" });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: `邮箱连接失败: ${err.message}` });
    }
  } catch (error: any) {
    console.error("配置邮箱失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 从邮件获取发票
 * 服务端文件：server/src/routes/email.ts
 * 接口：POST /api/v1/email/fetch
 * Body参数：user: string, password: string, startDate?: string, endDate?: string, keywords?: string[]
 */
router.post("/fetch", async (req: Request, res: Response) => {
  try {
    const { user, password, host = 'imap.qq.com', port = 993, tls = true, startDate, endDate, keywords = ['发票', '电子发票', '行程单'] } = req.body;

    if (!user || !password) {
      return res.status(400).json({ success: false, error: "缺少邮箱认证信息" });
    }

    const config: EmailConfig = { user, password, host, port, tls };
    
    const connection = await imap.connect(config);
    
    // 搜索条件
    const searchCriteria: any[] = [['SINCE', startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)]];
    if (endDate) {
      searchCriteria.push(['BEFORE', new Date(Date.now() + 24 * 60 * 60 * 1000)]);
    }

    // 添加关键词搜索
    const keywordCriteria = keywords.map(k => ['OR', 'SUBJECT', k]);
    searchCriteria.push(...keywordCriteria);

    await connection.openBox('INBOX');
    
    const messages = await connection.search(searchCriteria, {
      bodies: ['HEADER', 'TEXT'],
      markSeen: false
    });

    const invoices = [];

    for (const message of messages.slice(0, 20)) { // 限制处理数量
      try {
        const header = message.parts.filter((part: any) => part.which === 'HEADER')[0];
        const body = message.parts.filter((part: any) => part.which === 'TEXT')[0];

        const subject = header?.body?.subject?.[0] || '';
        const from = header?.body?.from?.[0] || '';
        const date = header?.body?.date?.[0] || '';
        const text = body?.body?.toString() || '';

        // 提取可能的发票信息
        const invoiceData = extractInvoiceInfo(text, subject);

        if (invoiceData || hasInvoiceAttachment(message)) {
          const emailInvoice = {
            emailSubject: subject,
            emailFrom: from,
            emailDate: date,
            invoiceData,
            status: 'pending',
            attachmentUrl: ''
          };

          // 保存到数据库
          const { data, error } = await client
            .from("email_invoices")
            .insert(emailInvoice)
            .select()
            .single();

          if (!error && data) {
            invoices.push(data);
          }
        }
      } catch (err) {
        console.error('处理邮件失败:', err);
      }
    }

    connection.end();

    res.json({
      success: true,
      data: invoices,
      total: invoices.length
    });
  } catch (error: any) {
    console.error("获取邮件发票失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 获取已同步的邮件发票列表
 * 服务端文件：server/src/routes/email.ts
 * 接口：GET /api/v1/email/invoices
 * Query参数：status?: string, expenseId?: string
 */
router.get("/invoices", async (req: Request, res: Response) => {
  try {
    const { status, expenseId } = req.query;

    let query = client
      .from("email_invoices")
      .select("*")
      .order("created_at", { ascending: false });

    if (status) {
      query = query.eq("status", status as string);
    }
    if (expenseId) {
      query = query.eq("expense_id", expenseId as string);
    }

    const { data, error } = await query.limit(50);

    if (error) throw error;

    res.json({
      success: true,
      data: data || []
    });
  } catch (error: any) {
    console.error("获取邮件发票列表失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 关联邮件发票到消费记录
 * 服务端文件：server/src/routes/email.ts
 * 接口：POST /api/v1/email/invoices/:id/link
 * Path参数：id: string
 * Body参数：expenseId: string
 */
router.post("/invoices/:id/link", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { expenseId } = req.body;

    if (!expenseId) {
      return res.status(400).json({ success: false, error: "缺少消费记录ID" });
    }

    // 更新邮件发票状态
    const { data: emailInvoice, error } = await client
      .from("email_invoices")
      .update({ 
        expense_id: expenseId,
        status: 'linked',
        updated_at: new Date().toISOString()
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    // 创建发票记录
    if (emailInvoice?.invoiceData) {
      await client
        .from("invoices")
        .insert({
          expense_id: expenseId,
          type: 'link',
          url: emailInvoice.invoiceData.url || '',
          invoice_no: emailInvoice.invoiceData.invoiceNo || null,
          amount: emailInvoice.invoiceData.amount || null,
          seller_name: emailInvoice.invoiceData.sellerName || null,
          issue_date: emailInvoice.invoiceData.issueDate || null,
          status: 'pending'
        });
    }

    res.json({ success: true, data: emailInvoice });
  } catch (error: any) {
    console.error("关联邮件发票失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 删除邮件发票记录
 * 服务端文件：server/src/routes/email.ts
 * 接口：DELETE /api/v1/email/invoices/:id
 * Path参数：id: string
 */
router.delete("/invoices/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { error } = await client
      .from("email_invoices")
      .delete()
      .eq("id", id);

    if (error) throw error;

    res.json({ success: true });
  } catch (error: any) {
    console.error("删除邮件发票失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 辅助函数：从邮件正文提取发票信息
function extractInvoiceInfo(text: string, subject: string): any | null {
  try {
    const info: any = {};
    
    // 发票号
    const invoiceNoMatch = text.match(/发票号[：:]\s*([A-Z0-9]{10,20})/i) 
      || text.match(/发票代码[：:]\s*([A-Z0-9]{10,20})/i);
    if (invoiceNoMatch) {
      info.invoiceNo = invoiceNoMatch[1];
    }

    // 金额
    const amountMatch = text.match(/金额[：:]\s*([\d,]+\.?\d*)/i)
      || text.match(/¥\s*([\d,]+\.?\d*)/);
    if (amountMatch) {
      info.amount = parseFloat(amountMatch[1].replace(/,/g, ''));
    }

    // 销售方
    const sellerMatch = text.match(/销售方[：:]\s*(.+?)(?:\n|$)/i);
    if (sellerMatch) {
      info.sellerName = sellerMatch[1].trim();
    }

    // 日期
    const dateMatch = text.match(/开票日期[：:]\s*(\d{4}[-/年]\d{1,2}[-/月]\d{1,2})/i);
    if (dateMatch) {
      info.issueDate = dateMatch[1].replace(/[年月日]/g, '-');
    }

    // URL（常见发票平台）
    const urlMatch = text.match(/(https?:\/\/[^\s]+(?:fapiao|invoice|bill)[^\s]*)/i);
    if (urlMatch) {
      info.url = urlMatch[1];
    }

    // 如果提取到任何发票信息
    if (Object.keys(info).length > 0) {
      return info;
    }

    return null;
  } catch {
    return null;
  }
}

// 检查邮件是否有附件
function hasInvoiceAttachment(message: any): boolean {
  const parts = message.parts || [];
  for (const part of parts) {
    if (part.disposition && part.disposition.toUpperCase().includes('ATTACHMENT')) {
      const filename = part.disposition.params?.filename || '';
      if (filename.match(/\.(pdf|jpg|jpeg|png|gif|webp)$/i)) {
        return true;
      }
    }
  }
  return false;
}

export default router;
