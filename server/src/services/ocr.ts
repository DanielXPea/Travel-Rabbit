import { LLMClient, Config } from "coze-coding-dev-sdk";

// 消费信息分类
export interface ParsedExpense {
  amount: number;
  currency: string;
  category: string;
  subCategory?: string;
  location?: string;
  merchantName?: string;
  paymentMethod?: string;
  expenseDate: string;
  description?: string;
}

// 消费类别关键词映射
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  '餐饮': ['餐厅', '饭店', '酒楼', '火锅', '烧烤', '快餐', '外卖', '咖啡', '奶茶', '甜品', '小吃'],
  '交通': ['地铁', '公交', '打车', '出租车', '滴滴', '高铁', '火车', '飞机', '航班', '加油', '停车', '过路费'],
  '住宿': ['酒店', '民宿', '客栈', '宾馆', '招待所'],
  '办公': ['文具', '打印', '复印', '办公用品', '电脑', '耗材'],
  '通讯': ['电话', '宽带', '流量', '手机'],
  '娱乐': ['电影', 'KTV', '酒吧', '景点', '门票', '旅游'],
  '其他': []
};

// 支付方式识别
const PAYMENT_METHOD_KEYWORDS: Record<string, string[]> = {
  '微信': ['微信支付', 'WeChat Pay', '微信'],
  '支付宝': ['支付宝', 'Alipay', '花呗', '借呗'],
  '银联': ['银联', 'UnionPay', '银行卡', '信用卡'],
  '现金': ['现金', '人民币']
};

export class OcrService {
  private client: LLMClient;

  constructor() {
    const config = new Config();
    this.client = new LLMClient(config);
  }

  /**
   * 从截图识别消费信息
   * 服务端文件：server/src/services/ocr.ts
   * 接口：POST /api/v1/ocr/recognize
   * Body参数：imageUrl: string (截图的URL)
   */
  async recognizeFromImage(imageUrl: string): Promise<ParsedExpense> {
    const prompt = `你是一个专业的消费记录识别助手。请分析这张支付截图，提取以下信息并以JSON格式返回：

必须返回的JSON格式：
{
  "amount": 金额（数字）,
  "currency": 货币（CNY/USD等，默认CNY）,
  "category": 消费类别（餐饮/交通/住宿/办公/通讯/娱乐/其他）,
  "subCategory": 子类别（可选）,
  "location": 消费地点,
  "merchantName": 商户名称,
  "paymentMethod": 支付方式（微信/支付宝/银联/现金）,
  "expenseDate": 消费时间（ISO 8601格式，如2024-01-15T12:30:00）,
  "description": 描述或备注
}

请根据截图内容识别并返回JSON，不要返回其他内容。如果无法识别某字段，使用null。`;

    const messages = [
      {
        role: "user" as const,
        content: [
          { type: "text" as const, text: prompt },
          {
            type: "image_url" as const,
            image_url: { url: imageUrl, detail: "high" as const }
          }
        ]
      }
    ];

    const response = await this.client.invoke(messages, {
      model: "doubao-seed-1-6-vision-250815",
      temperature: 0.3
    });

    // 解析JSON响应
    return this.parseLLMResponse(response.content);
  }

  /**
   * 从OCR文本识别消费信息（已截图但无法使用视觉模型时使用）
   * 服务端文件：server/src/services/ocr.ts
   * 接口：POST /api/v1/ocr/parse
   * Body参数：ocrText: string
   */
  async parseFromText(ocrText: string): Promise<ParsedExpense> {
    const prompt = `你是一个专业的消费记录识别助手。请分析以下OCR识别的文本，提取消费信息并以JSON格式返回：

必须返回的JSON格式：
{
  "amount": 金额（数字）,
  "currency": 货币（CNY/USD等，默认CNY）,
  "category": 消费类别（餐饮/交通/住宿/办公/通讯/娱乐/其他）,
  "subCategory": 子类别（可选）,
  "location": 消费地点,
  "merchantName": 商户名称,
  "paymentMethod": 支付方式（微信/支付宝/银联/现金）,
  "expenseDate": 消费时间（ISO 8601格式，如2024-01-15T12:30:00）,
  "description": 描述或备注
}

OCR文本内容：
${ocrText}

请根据文本内容识别并返回JSON，不要返回其他内容。`;

    const messages = [
      { role: "user" as const, content: prompt }
    ];

    const response = await this.client.invoke(messages, {
      temperature: 0.3
    });

    return this.parseLLMResponse(response.content);
  }

  /**
   * 智能分类消费类别（根据商户名、描述等）
   * 服务端文件：server/src/services/ocr.ts
   * 接口：POST /api/v1/ocr/classify
   * Body参数：merchantName: string, description?: string, location?: string
   */
  async classifyExpense(merchantName: string, description?: string, location?: string): Promise<{ category: string; subCategory: string }> {
    const text = `${merchantName} ${description || ''} ${location || ''}`;
    
    // 关键词匹配
    for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
      for (const keyword of keywords) {
        if (text.includes(keyword)) {
          return { category, subCategory: keyword };
        }
      }
    }

    // 使用AI分类
    const prompt = `根据以下消费信息，判断最合适的消费类别：
商户名称：${merchantName}
描述：${description || '无'}
地点：${location || '无'}

请从以下类别中选择一个：餐饮、交通、住宿、办公、通讯、娱乐、其他
只返回一个JSON格式：{"category": "类别", "subCategory": "子类别或空"}`;

    const messages = [{ role: "user" as const, content: prompt }];
    const response = await this.client.invoke(messages, { temperature: 0.3 });

    try {
      const result = JSON.parse(response.content);
      return { 
        category: result.category || '其他', 
        subCategory: result.subCategory || '' 
      };
    } catch {
      return { category: '其他', subCategory: '' };
    }
  }

  private parseLLMResponse(content: string): ParsedExpense {
    // 尝试提取JSON
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('无法解析LLM响应');
    }

    try {
      const parsed = JSON.parse(jsonMatch[0]);
      
      // 验证必要字段
      if (!parsed.amount || !parsed.category) {
        throw new Error('缺少必要字段');
      }

      // 标准化返回
      return {
        amount: parseFloat(parsed.amount) || 0,
        currency: parsed.currency || 'CNY',
        category: this.normalizeCategory(parsed.category),
        subCategory: parsed.subCategory || '',
        location: parsed.location || '',
        merchantName: parsed.merchantName || '',
        paymentMethod: this.normalizePaymentMethod(parsed.paymentMethod),
        expenseDate: this.normalizeDate(parsed.expenseDate),
        description: parsed.description || ''
      };
    } catch (e) {
      console.error('解析失败:', e);
      throw new Error('无法解析消费信息');
    }
  }

  private normalizeCategory(category: string): string {
    const map: Record<string, string> = {
      '餐饮': '餐饮',
      '餐饮美食': '餐饮',
      '交通': '交通',
      '出行交通': '交通',
      '住宿': '住宿',
      '酒店住宿': '住宿',
      '办公': '办公',
      '办公用品': '办公',
      '通讯': '通讯',
      '通信': '通讯',
      '娱乐': '娱乐',
      '休闲娱乐': '娱乐',
      '其他': '其他'
    };
    return map[category] || '其他';
  }

  private normalizePaymentMethod(method: string): string {
    if (!method) return '';
    const m = method.toLowerCase();
    if (m.includes('微信')) return '微信';
    if (m.includes('支付宝') || m.includes('花呗')) return '支付宝';
    if (m.includes('银联') || m.includes('银行卡') || m.includes('信用卡')) return '银联';
    if (m.includes('现金')) return '现金';
    return method;
  }

  private normalizeDate(dateStr: string): string {
    if (!dateStr) return new Date().toISOString();
    
    try {
      const date = new Date(dateStr);
      if (!isNaN(date.getTime())) {
        return date.toISOString();
      }
    } catch {}
    
    return new Date().toISOString();
  }
}

export const ocrService = new OcrService();
