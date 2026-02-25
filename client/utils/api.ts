import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createFormDataFile } from './index';

// 获取API基础URL
const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || 'http://localhost:9091';

// Token key
const TOKEN_KEY = '@auth_token';

// 获取 Token
async function getToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

// 通用请求方法
async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}/api/v1${endpoint}`;
  
  // 获取 token
  const token = await getToken();
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options.headers as Record<string, string>,
  };
  
  // 添加 Authorization header
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const response = await fetch(url, {
    ...options,
    headers,
  });

  // 处理非JSON响应（如文件下载）
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    const json = await response.json();
    if (!response.ok) {
      throw new Error(json.error || '请求失败');
    }
    return json;
  }

  if (!response.ok) {
    throw new Error(`请求失败: ${response.status}`);
  }

  return response as T;
}

// ============ 差旅相关API ============

export interface Trip {
  id: string;
  name: string;
  destination?: string;
  start_date?: string;
  end_date?: string;
  status: string;
  total_budget?: number;
  description?: string;
  created_at: string;
  totalExpenses?: number;
  expenseCount?: number;
}

export const tripsApi = {
  // 获取差旅列表
  list: async (params?: { status?: string; limit?: number; offset?: number }) => {
    const query = new URLSearchParams(params as any).toString();
    return request<{ success: boolean; data: Trip[] }>(`/trips${query ? `?${query}` : ''}`);
  },

  // 获取差旅详情
  get: async (id: string) => {
    return request<{ success: boolean; data: Trip & { expenses: Expense[]; claims: any[] } }>(`/trips/${id}`);
  },

  // 创建差旅
  create: async (data: { name: string; destination?: string; startDate?: string; endDate?: string; totalBudget?: number; description?: string }) => {
    return request<{ success: boolean; data: Trip }>('/trips', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // 更新差旅
  update: async (id: string, data: Partial<Trip>) => {
    return request<{ success: boolean; data: Trip }>(`/trips/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // 删除差旅
  delete: async (id: string) => {
    return request<{ success: boolean }>(`/trips/${id}`, {
      method: 'DELETE',
    });
  },
};

// ============ 消费记录相关API ============

export interface Expense {
  id: string;
  trip_id?: string;
  amount: number;
  currency: string;
  category: string;
  sub_category?: string;
  location?: string;
  payment_method?: string;
  expense_date: string;
  description?: string;
  merchant_name?: string;
  screenshot_url?: string;
  raw_ocr_text?: string;
  status: string;
  created_at: string;
  invoices?: Invoice[];
}

export const expensesApi = {
  // 获取消费记录列表
  list: async (params?: { tripId?: string; category?: string; status?: string; startDate?: string; endDate?: string; limit?: number; offset?: number }) => {
    const query = new URLSearchParams(params as any).toString();
    return request<{ success: boolean; data: Expense[]; total: number }>(`/expenses${query ? `?${query}` : ''}`);
  },

  // 获取消费记录详情
  get: async (id: string) => {
    return request<{ success: boolean; data: Expense }>(`/expenses/${id}`);
  },

  // 创建消费记录
  create: async (data: { tripId?: string; amount: number; category: string; subCategory?: string; location?: string; paymentMethod?: string; expenseDate: string; description?: string; merchantName?: string }) => {
    return request<{ success: boolean; data: Expense }>('/expenses', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // 更新消费记录
  update: async (id: string, data: Partial<Expense>) => {
    return request<{ success: boolean; data: Expense }>(`/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // 删除消费记录
  delete: async (id: string) => {
    return request<{ success: boolean }>(`/expenses/${id}`, {
      method: 'DELETE',
    });
  },

  // OCR识别并创建消费记录
  ocr: async (imageUrl: string, tripId?: string) => {
    return request<{ success: boolean; data: Expense; parsed: any }>('/expenses/ocr', {
      method: 'POST',
      body: JSON.stringify({ imageUrl, tripId }),
    });
  },

  // 手动OCR解析
  parse: async (ocrText: string, tripId?: string) => {
    return request<{ success: boolean; data: Expense; parsed: any }>('/expenses/parse', {
      method: 'POST',
      body: JSON.stringify({ ocrText, tripId }),
    });
  },

  // 批量更新状态
  batchUpdate: async (ids: string[], status: string) => {
    return request<{ success: boolean }>('/expenses/batch-update', {
      method: 'POST',
      body: JSON.stringify({ ids, status }),
    });
  },

  // 获取统计
  getStats: async (params?: { tripId?: string; startDate?: string; endDate?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return request<{ success: boolean; data: any }>(`/expenses/stats/summary${query ? `?${query}` : ''}`);
  },
};

// ============ 发票相关API ============

export interface Invoice {
  id: string;
  expense_id?: string;
  type: 'image' | 'link';
  url: string;
  invoice_no?: string;
  invoice_code?: string;
  amount?: number;
  tax_amount?: number;
  issue_date?: string;
  seller_name?: string;
  buyer_name?: string;
  status: string;
  notes?: string;
  created_at: string;
}

export const invoicesApi = {
  // 获取发票列表
  list: async (params?: { expenseId?: string; type?: string; status?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return request<{ success: boolean; data: Invoice[]; total: number }>(`/invoices${query ? `?${query}` : ''}`);
  },

  // 创建发票
  create: async (data: { expenseId?: string; type: string; url: string; invoiceNo?: string; invoiceCode?: string; amount?: number; taxAmount?: number; sellerName?: string; buyerName?: string; notes?: string }) => {
    return request<{ success: boolean; data: Invoice }>('/invoices', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // 关联发票到消费记录
  link: async (id: string, expenseId: string) => {
    return request<{ success: boolean; data: Invoice }>(`/invoices/${id}/link`, {
      method: 'POST',
      body: JSON.stringify({ expenseId }),
    });
  },

  // 删除发票
  delete: async (id: string) => {
    return request<{ success: boolean }>(`/invoices/${id}`, {
      method: 'DELETE',
    });
  },
};

// ============ 报销单相关API ============

export interface ReimbursementClaim {
  id: string;
  trip_id?: string;
  title: string;
  total_amount: number;
  currency: string;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  submit_date?: string;
  approved_date?: string;
  approver_name?: string;
  pdf_url?: string;
  notes?: string;
  created_at: string;
  items?: ReimbursementItem[];
}

export interface ReimbursementItem {
  id: string;
  claim_id: string;
  expense_id: string;
  amount: number;
  notes?: string;
  expense?: Expense;
  invoices?: Invoice[];
}

export const reimbursementApi = {
  // 获取报销单列表
  list: async (params?: { tripId?: string; status?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return request<{ success: boolean; data: ReimbursementClaim[]; total: number }>(`/reimbursement${query ? `?${query}` : ''}`);
  },

  // 获取报销单详情
  get: async (id: string) => {
    return request<{ success: boolean; data: ReimbursementClaim }>(`/reimbursement/${id}`);
  },

  // 创建报销单
  create: async (data: { tripId?: string; title: string; totalAmount: number; expenseIds?: string[]; notes?: string }) => {
    return request<{ success: boolean; data: ReimbursementClaim }>('/reimbursement', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // 更新报销单
  update: async (id: string, data: Partial<ReimbursementClaim>) => {
    return request<{ success: boolean; data: ReimbursementClaim }>(`/reimbursement/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // 删除报销单
  delete: async (id: string) => {
    return request<{ success: boolean }>(`/reimbursement/${id}`, {
      method: 'DELETE',
    });
  },

  // 添加报销明细
  addItem: async (claimId: string, data: { expenseId: string; amount?: number; notes?: string }) => {
    return request<{ success: boolean; data: any }>(`/reimbursement/${claimId}/items`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // 移除报销明细
  removeItem: async (claimId: string, itemId: string) => {
    return request<{ success: boolean }>(`/reimbursement/${claimId}/items/${itemId}`, {
      method: 'DELETE',
    });
  },
};

// ============ 文件上传API ============

export const uploadApi = {
  // 上传文件
  upload: async (file: { uri: string; type: string; name: string }) => {
    const formData = new FormData();
    formData.append('file', file as any);

    const response = await fetch(`${API_BASE_URL}/api/v1/upload`, {
      method: 'POST',
      body: formData,
    });

    const json = await response.json();
    if (!response.ok) {
      throw new Error(json.error || '上传失败');
    }
    return json as { success: boolean; data: { filename: string; url: string; size: number } };
  },
};

// ============ Excel导出API ============

export const excelApi = {
  // 导出消费记录
  exportExpenses: async (params?: { tripId?: string; startDate?: string; endDate?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    const response = await fetch(`${API_BASE_URL}/api/v1/excel/export${query ? `?${query}` : ''}`);
    
    if (!response.ok) {
      throw new Error('导出失败');
    }
    
    const blob = await response.blob();
    return blob;
  },

  // 导入消费记录
  importExpenses: async (file: { uri: string; type: string; name: string }, tripId?: string) => {
    const formData = new FormData();
    formData.append('file', file as any);
    if (tripId) {
      formData.append('tripId', tripId);
    }

    const response = await fetch(`${API_BASE_URL}/api/v1/excel/import`, {
      method: 'POST',
      body: formData,
    });

    return response.json() as Promise<{ success: boolean; data: { imported: number; errors: any[] } }>;
  },

  // 生成报销单Excel
  exportReimbursement: async (claimId: string) => {
    const response = await fetch(`${API_BASE_URL}/api/v1/excel/reimbursement/${claimId}`);
    
    if (!response.ok) {
      throw new Error('导出失败');
    }
    
    const blob = await response.blob();
    return blob;
  },
};

// ============ PDF生成API ============

export const pdfApi = {
  // 生成报销单PDF
  generateReimbursementPDF: async (claimId: string, includeInvoices: boolean = true) => {
    const query = includeInvoices ? '' : '?includeInvoices=false';
    const response = await fetch(`${API_BASE_URL}/api/v1/pdf/reimbursement/${claimId}${query}`);
    
    if (!response.ok) {
      throw new Error('生成失败');
    }
    
    const blob = await response.blob();
    return blob;
  },

  // 生成发票PDF
  generateInvoicePDF: async (expenseId: string) => {
    const response = await fetch(`${API_BASE_URL}/api/v1/pdf/invoices/${expenseId}`);
    
    if (!response.ok) {
      throw new Error('生成失败');
    }
    
    const blob = await response.blob();
    return blob;
  },
};

// ============ 邮件相关API ============

export interface EmailInvoice {
  id: string;
  expense_id?: string;
  email_subject: string;
  email_from: string;
  email_date?: string;
  attachment_url?: string;
  invoice_data?: any;
  status: string;
  created_at: string;
}

export const emailApi = {
  // 配置邮箱
  config: async (data: { user: string; password: string; host?: string; port?: number; tls?: boolean }) => {
    return request<{ success: boolean; message: string }>('/email/config', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // 获取邮件发票
  fetch: async (data: { user: string; password: string; startDate?: string; endDate?: string; keywords?: string[] }) => {
    return request<{ success: boolean; data: EmailInvoice[]; total: number }>('/email/fetch', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // 获取已同步的邮件发票
  listInvoices: async (params?: { status?: string; expenseId?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return request<{ success: boolean; data: EmailInvoice[] }>(`/email/invoices${query ? `?${query}` : ''}`);
  },

  // 关联邮件发票到消费记录
  linkInvoice: async (id: string, expenseId: string) => {
    return request<{ success: boolean; data: EmailInvoice }>(`/email/invoices/${id}/link`, {
      method: 'POST',
      body: JSON.stringify({ expenseId }),
    });
  },

  // 删除邮件发票
  deleteInvoice: async (id: string) => {
    return request<{ success: boolean }>(`/email/invoices/${id}`, {
      method: 'DELETE',
    });
  },
};
