import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';

const JWT_SECRET = process.env.JWT_SECRET || 'campushub-dev-secret-change-in-production-2026';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  verificationStatus: string;
  karmaPoints: number;
  karmaLevel: string;
  avatarUrl: string | null;
  studentProfile: {
    id: string;
    collegeId: string;
    branchCode: string;
    branchName: string;
    academicYear: number;
    semester: number;
    bio: string;
  } | null;
  ownedClubs: {
    id: string;
    collegeId: string;
    name: string;
    verificationStatus: string;
  }[];
  businessProfile: {
    id: string;
    businessName: string;
    verificationStatus: string;
  } | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function signToken(userId: string, role: string): string {
  return jwt.sign({ sub: userId, role }, JWT_SECRET, { expiresIn: '7d' });
}

async function loadAuthUser(userId: string): Promise<AuthUser | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      studentProfile: true,
      ownedClubs: {
        select: { id: true, collegeId: true, name: true, verificationStatus: true },
      },
      businessProfile: {
        select: { id: true, businessName: true, verificationStatus: true },
      },
    },
  });

  if (!user || user.isDeleted) return null;

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    verificationStatus: user.verificationStatus,
    karmaPoints: user.karmaPoints,
    karmaLevel: user.karmaLevel,
    avatarUrl: user.avatarUrl,
    studentProfile: user.studentProfile,
    ownedClubs: user.ownedClubs,
    businessProfile: user.businessProfile,
  };
}

export async function authenticate(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub: string; role: string };
    const user = await loadAuthUser(payload.sub);
    if (!user) {
      res.status(401).json({ error: 'Account not found or removed' });
      return;
    }
    if (user.verificationStatus === 'SUSPENDED') {
      res.status(403).json({ error: 'Account is suspended by platform moderation' });
      return;
    }
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token' });
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    try {
      const payload = jwt.verify(authHeader.slice(7), JWT_SECRET) as { sub: string };
      const user = await loadAuthUser(payload.sub);
      if (user) req.user = user;
    } catch {
      // ignore invalid optional token
    }
  }
  next();
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: `Access denied for role ${req.user.role}` });
      return;
    }
    next();
  };
}

export function requireActiveAccount(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (req.user.verificationStatus === 'RESTRICTED' || req.user.verificationStatus === 'SUSPENDED') {
    res.status(403).json({ error: 'Your account currently has restricted publishing privileges' });
    return;
  }
  next();
}
