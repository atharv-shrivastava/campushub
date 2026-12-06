import express from 'express';
import cors from 'cors';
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
    ...(process.env.CLIENT_URL || '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  ]
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedClientOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin is not allowed by CampusHub CORS policy'));
    },
    credentials: true,
  })
);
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
