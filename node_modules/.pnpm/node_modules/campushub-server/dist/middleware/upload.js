import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
const ALLOWED_EXTENSIONS = new Set([
    '.pdf',
    '.txt',
    '.md',
    '.csv',
    '.doc',
    '.docx',
    '.ppt',
    '.pptx',
    '.png',
    '.jpg',
    '.jpeg',
    '.webp',
    '.zip',
]);
const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, UPLOADS_DIR);
    },
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const safeBase = path
            .basename(file.originalname, ext)
            .replace(/[^a-zA-Z0-9_-]/g, '_')
            .slice(0, 40);
        const unique = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}${ext}`;
        cb(null, unique);
    },
});
export const uploadMiddleware = multer({
    storage,
    limits: {
        fileSize: 12 * 1024 * 1024, // 12 MB
    },
    fileFilter: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (!ALLOWED_EXTENSIONS.has(ext)) {
            cb(new Error(`Unsupported file format (${ext}). Allowed: PDF, Docs, Slides, Images, Text, Markdown, ZIP.`));
            return;
        }
        cb(null, true);
    },
});
export function computeFileHash(filePath) {
    const data = fs.readFileSync(filePath);
    return crypto.createHash('sha256').update(data).digest('hex');
}
export function extractPreviewText(filePath, ext) {
    if (['.txt', '.md', '.csv'].includes(ext.toLowerCase())) {
        try {
            const content = fs.readFileSync(filePath, 'utf-8');
            return content.slice(0, 2500);
        }
        catch {
            return null;
        }
    }
    return null;
}
