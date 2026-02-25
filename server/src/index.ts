import express from "express";
import cors from "cors";

const app = express();
const port = process.env.PORT || 9091;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Health check
app.get('/api/v1/health', (req, res) => {
  console.log('Health check success');
  res.status(200).json({ status: 'ok' });
});

// Import routes
import tripsRouter from './routes/trips.js';
import expensesRouter from './routes/expenses.js';
import invoicesRouter from './routes/invoices.js';
import reimbursementRouter from './routes/reimbursement.js';
import excelRouter from './routes/excel.js';
import pdfRouter from './routes/pdf.js';
import emailRouter from './routes/email.js';
import uploadRouter from './routes/upload.js';
import categoriesRouter from './routes/categories.js';
import templatesRouter from './routes/templates.js';
import authRouter from './routes/auth-simple.js';
import authPasswordRouter from './routes/auth-password.js';
import { authMiddleware } from './middleware/auth.js';

// Register routes
// 认证路由（部分需要认证）
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/auth', authPasswordRouter);
app.use('/api/v1/categories', categoriesRouter); // 类别暂时开放

// 需要认证的路由
app.use('/api/v1/trips', authMiddleware, tripsRouter);
app.use('/api/v1/expenses', authMiddleware, expensesRouter);
app.use('/api/v1/invoices', authMiddleware, invoicesRouter);
app.use('/api/v1/reimbursement', authMiddleware, reimbursementRouter);
app.use('/api/v1/excel', authMiddleware, excelRouter);
app.use('/api/v1/pdf', authMiddleware, pdfRouter);
app.use('/api/v1/email', authMiddleware, emailRouter);
app.use('/api/v1/upload', authMiddleware, uploadRouter);
app.use('/api/v1/templates', authMiddleware, templatesRouter);

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({ 
    success: false, 
    error: err.message || 'Internal server error' 
  });
});

app.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}/`);
});
