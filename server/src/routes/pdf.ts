import express, { type Request, type Response } from "express";
import PDFDocument from "pdfkit";
import { getSupabaseClient } from "../storage/database/supabase-client.js";
import dayjs from "dayjs";

const router = express.Router();
const client = getSupabaseClient();

/**
 * 生成报销单PDF
 * 服务端文件：server/src/routes/pdf.ts
 * 接口：GET /api/v1/pdf/reimbursement/:claimId
 * Path参数：claimId: string
 */
router.get("/reimbursement/:claimId", async (req: Request, res: Response) => {
  try {
    const { claimId } = req.params;
    const { includeInvoices = 'true' } = req.query;

    // 获取报销单详情
    const { data: claim, error } = await client
      .from("reimbursement_claims")
      .select("*")
      .eq("id", claimId)
      .single();

    if (error) throw error;
    if (!claim) {
      return res.status(404).json({ success: false, error: "报销单不存在" });
    }

    // 获取明细
    const { data: items } = await client
      .from("reimbursement_items")
      .select("*")
      .eq("claim_id", claimId);

    // 获取消费记录和发票
    const expenseIds = items?.map((item: any) => item.expense_id) || [];
    const { data: expenses } = await client
      .from("expenses")
      .select("*")
      .in("id", expenseIds);

    // 获取发票
    const { data: allInvoices } = await client
      .from("invoices")
      .select("*")
      .in("expense_id", expenseIds);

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

    // 创建PDF
    const doc = new PDFDocument({ 
      size: 'A4',
      margin: 50,
      info: {
        Title: claim.title,
        Author: '差旅报销系统',
        Subject: '报销单'
      }
    });

    const chunks: Buffer[] = [];
    doc.on('data', chunk => chunks.push(chunk));
    doc.on('end', () => {});

    // 标题
    doc.fontSize(20).font('Helvetica-Bold').text('差旅报销单', { align: 'center' });
    doc.moveDown();

    // 基本信息
    doc.fontSize(12).font('Helvetica');
    doc.text(`报销标题：${claim.title}`);
    doc.text(`差旅名称：${trip?.name || '-'}`);
    doc.text(`总金额：¥${claim.total_amount.toFixed(2)}`);
    doc.text(`状态：${getStatusText(claim.status)}`);
    doc.text(`创建时间：${dayjs(claim.created_at).format('YYYY-MM-DD HH:mm')}`);
    if (claim.submit_date) {
      doc.text(`提交时间：${dayjs(claim.submit_date).format('YYYY-MM-DD HH:mm')}`);
    }
    if (claim.notes) {
      doc.text(`备注：${claim.notes}`);
    }
    doc.moveDown();

    // 消费明细表格
    doc.fontSize(14).font('Helvetica-Bold').text('消费明细', { underline: true });
    doc.moveDown(0.5);

    // 表头
    const tableTop = doc.y;
    const colWidths = [40, 80, 60, 100, 80, 80];
    const headers = ['序号', '日期', '类别', '商户', '地点', '金额'];
    
    doc.fontSize(10).font('Helvetica-Bold');
    let x = 50;
    headers.forEach((header, i) => {
      doc.text(header, x, tableTop, { width: colWidths[i], align: 'center' });
      x += colWidths[i];
    });

    // 表格线
    doc.moveTo(50, tableTop + 15).lineTo(545, tableTop + 15).stroke();
    doc.y = tableTop + 20;

    // 表格内容
    doc.font('Helvetica').fontSize(9);
    items?.forEach((item: any, index: number) => {
      const expense = expenses?.find((e: any) => e.id === item.expense_id);
      if (!expense) return;

      if (doc.y > 700) {
        doc.addPage();
        doc.y = 50;
      }

      x = 50;
      const row = [
        String(index + 1),
        dayjs(expense.expense_date).format('YYYY-MM-DD'),
        expense.category,
        (expense.merchant_name || '-').substring(0, 10),
        (expense.location || '-').substring(0, 8),
        `¥${item.amount.toFixed(2)}`
      ];

      row.forEach((cell, i) => {
        doc.text(cell, x, doc.y, { width: colWidths[i], align: 'center' });
        x += colWidths[i];
      });
      doc.moveDown(0.5);
    });

    // 合计
    doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown(0.5);
    doc.font('Helvetica-Bold').fontSize(11);
    doc.text(`合计：¥${claim.total_amount.toFixed(2)}`, 400, doc.y, { width: 100, align: 'right' });

    // 如果包含发票
    if (includeInvoices === 'true') {
      // 收集需要打印的发票
      const invoiceItems: any[] = [];
      expenses?.forEach((expense: any) => {
        const invoices = allInvoices?.filter((inv: any) => inv.expense_id === expense.id) || [];
        invoices.forEach((inv: any) => {
          invoiceItems.push({ expense, invoice: inv });
        });
      });

      if (invoiceItems.length > 0) {
        doc.addPage();
        doc.fontSize(14).font('Helvetica-Bold').text('发票清单', { underline: true });
        doc.moveDown();

        doc.fontSize(10).font('Helvetica');
        invoiceItems.forEach((item, index) => {
          if (doc.y > 700) {
            doc.addPage();
            doc.y = 50;
          }

          doc.text(`${index + 1}. ${item.expense.merchant_name || '未知商户'}`);
          doc.text(`   日期：${dayjs(item.expense.expense_date).format('YYYY-MM-DD')}`);
          doc.text(`   金额：¥${item.invoice.amount || item.expense.amount}`);
          if (item.invoice.invoice_no) {
            doc.text(`   发票号：${item.invoice.invoice_no}`);
          }
          if (item.invoice.url) {
            doc.text(`   发票URL：${item.invoice.url}`);
          }
          doc.moveDown(0.5);
        });
      }
    }

    // 页脚
    const pageCount = doc.bufferedPageRange().count;
    for (let i = 0; i < pageCount; i++) {
      doc.switchToPage(i);
      doc.fontSize(9).font('Helvetica');
      doc.text(
        `第 ${i + 1} 页 / 共 ${pageCount} 页`,
        50,
        doc.page.height - 50,
        { align: 'center' }
      );
    }

    doc.end();

    // 等待PDF生成完成
    await new Promise(resolve => doc.on('end', resolve));

    const pdfBuffer = Buffer.concat(chunks);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=reimbursement_${claimId}.pdf`);
    res.send(pdfBuffer);
  } catch (error: any) {
    console.error("生成PDF失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 生成发票打印PDF
 * 服务端文件：server/src/routes/pdf.ts
 * 接口：GET /api/v1/pdf/invoices/:expenseId
 * Path参数：expenseId: string
 */
router.get("/invoices/:expenseId", async (req: Request, res: Response) => {
  try {
    const { expenseId } = req.params;

    // 获取消费记录
    const { data: expense, error } = await client
      .from("expenses")
      .select("*")
      .eq("id", expenseId)
      .single();

    if (error) throw error;

    // 获取发票
    const { data: invoices } = await client
      .from("invoices")
      .select("*")
      .eq("expense_id", expenseId);

    // 创建PDF
    const doc = new PDFDocument({ size: 'A4', margin: 50 });

    const chunks: Buffer[] = [];
    doc.on('data', chunk => chunks.push(chunk));

    doc.fontSize(16).font('Helvetica-Bold').text('发票详情', { align: 'center' });
    doc.moveDown();

    // 消费信息
    doc.fontSize(12).font('Helvetica');
    doc.text(`商户：${expense.merchant_name || '-'}`);
    doc.text(`金额：¥${expense.amount}`);
    doc.text(`日期：${dayjs(expense.expense_date).format('YYYY-MM-DD HH:mm')}`);
    doc.text(`类别：${expense.category}`);
    doc.text(`地点：${expense.location || '-'}`);
    doc.moveDown();

    // 发票信息
    if (invoices && invoices.length > 0) {
      doc.fontSize(14).font('Helvetica-Bold').text('关联发票：');
      doc.moveDown();

      invoices.forEach((invoice: any, index: number) => {
        doc.fontSize(11).font('Helvetica');
        doc.text(`${index + 1}. 发票号：${invoice.invoice_no || '-'}`);
        doc.text(`   金额：¥${invoice.amount || expense.amount}`);
        doc.text(`   类型：${invoice.type === 'image' ? '图片' : '链接'}`);
        doc.text(`   URL：${invoice.url}`);
        if (invoice.seller_name) {
          doc.text(`   销售方：${invoice.seller_name}`);
        }
        doc.moveDown();
      });
    } else {
      doc.fontSize(12).font('Helvetica').text('暂无关联发票');
    }

    doc.end();

    await new Promise(resolve => doc.on('end', resolve));
    const pdfBuffer = Buffer.concat(chunks);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=invoice_${expenseId}.pdf`);
    res.send(pdfBuffer);
  } catch (error: any) {
    console.error("生成发票PDF失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

function getStatusText(status: string): string {
  const map: Record<string, string> = {
    'draft': '草稿',
    'submitted': '已提交',
    'approved': '已审批',
    'rejected': '已拒绝'
  };
  return map[status] || status;
}

export default router;
