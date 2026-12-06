import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { UPLOADS_DIR } from './middleware/upload.js';
import { authRouter } from './routes/auth.js';
import { academicsRouter } from './routes/academics.js';
import { campusRouter } from './routes/campus.js';
import { clubRouter } from './routes/club.js';
import { businessRouter } from './routes/business.js';
import { moderationRouter } from './routes/moderation.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
const allowedClientOrigins = new Set(
  [
    'http://localhost:5173',
    'https://campushub-web-two.vercel.app',
    'https://campushub-web-shashishrivastava0290-2666.vercel.app',
    'https://campushub-web-git-main-shashishrivastava0290-2666.vercel.app',
    'https://campushub-ou5bcbz0g-shashishrivastava0290-2666.vercel.app',
    ...(process.env.CLIENT_URL || '')
      .split(',')
      .map((origin) => origin.trim().replace(/\\/$/, ''))
      .filter(Boolean),
  ]
);

app.use((req, res, next) => {
  const origin = req.header('Origin');

  if (origin && allowedClientOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
  }

  if (req.method === 'OPTIONS') {
    if (origin && !allowedClientOrigins.has(origin)) {
      res.status(403).json({ error: 'Origin is not allowed by CampusHub CORS policy' });
      return;
    }

    res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      req.header('Access-Control-Request-Headers') || 'Content-Type, Authorization'
    );
    res.setHeader('Access-Control-Max-Age', '86400');
    res.sendStatus(204);
    return;
  }

  next();
});
app.use(express.json({ limit: '2mb' }));

// Rate limiting for API safety (Section 10.5)
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 240,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

// Safe static serving for uploaded documents/images
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'campushub-api', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRouter);
app.use('/api/academics', academicsRouter);
app.use('/api/campus', campusRouter);
app.use('/api/club', clubRouter);
app.use('/api/business', businessRouter);
app.use('/api', moderationRouter);

// Error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`CampusHub API running at http://localhost:${PORT}`);
});
