import express, { type Request, type Response } from "express";
import multer from "multer";
import { getSupabaseClient } from "../storage/database/supabase-client.js";

const router = express.Router();
const client = getSupabaseClient();

// 配置multer
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});

/**
 * 上传文件（截图、发票图片等）
 * 服务端文件：server/src/routes/upload.ts
 * 接口：POST /api/v1/upload
 * Form参数：file: file
 */
router.post("/", upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "请选择要上传的文件" });
    }

    const { originalname, mimetype, buffer, size } = req.file;

    // 生成唯一文件名
    const timestamp = Date.now();
    const ext = originalname.split('.').pop();
    const filename = `${timestamp}_${Math.random().toString(36).substring(7)}.${ext}`;

    // 存储到Supabase Storage（如果可用）或生成base64
    let fileUrl = '';
    
    try {
      // 尝试上传到Supabase Storage
      const { data, error } = await client
        .storage
        .from('files')
        .upload(filename, buffer, {
          contentType: mimetype,
          upsert: true
        });

      if (!error && data) {
        const { data: urlData } = client
          .storage
          .from('files')
          .getPublicUrl(filename);
        fileUrl = urlData.publicUrl;
      }
    } catch (storageError) {
      console.log('Storage not available, using base64');
    }

    // 如果Storage不可用，使用data URL
    if (!fileUrl) {
      const base64 = buffer.toString('base64');
      fileUrl = `data:${mimetype};base64,${base64}`;
    }

    res.json({
      success: true,
      data: {
        filename,
        url: fileUrl,
        size,
        contentType: mimetype
      }
    });
  } catch (error: any) {
    console.error("上传文件失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 上传多个文件
 * 服务端文件：server/src/routes/upload.ts
 * 接口：POST /api/v1/upload/multiple
 * Form参数：files: file[]
 */
router.post("/multiple", upload.array('files', 10), async (req: Request, res: Response) => {
  try {
    if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
      return res.status(400).json({ success: false, error: "请选择要上传的文件" });
    }

    const results = [];

    for (const file of req.files) {
      const { originalname, mimetype, buffer, size } = file;
      
      const timestamp = Date.now();
      const ext = originalname.split('.').pop();
      const filename = `${timestamp}_${Math.random().toString(36).substring(7)}.${ext}`;

      let fileUrl = '';
      
      try {
        const { data, error } = await client
          .storage
          .from('files')
          .upload(filename, buffer, {
            contentType: mimetype,
            upsert: true
          });

        if (!error && data) {
          const { data: urlData } = client
            .storage
            .from('files')
            .getPublicUrl(filename);
          fileUrl = urlData.publicUrl;
        }
      } catch (storageError) {
        console.log('Storage not available');
      }

      if (!fileUrl) {
        const base64 = buffer.toString('base64');
        fileUrl = `data:${mimetype};base64,${base64}`;
      }

      results.push({
        filename,
        url: fileUrl,
        size,
        contentType: mimetype
      });
    }

    res.json({
      success: true,
      data: results
    });
  } catch (error: any) {
    console.error("上传文件失败:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
