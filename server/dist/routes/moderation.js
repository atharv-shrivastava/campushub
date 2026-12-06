import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { createNotification, recordKarmaChange } from '../lib/karma.js';
export const moderationRouter = Router();
moderationRouter.use(authenticate);
// --- USER REPORTING (Section 4.7) ---
const reportSchema = z.object({
    targetType: z.enum([
        'RESOURCE',
        'EVENT',
        'ANNOUNCEMENT',
        'LOST_FOUND',
        'POST',
        'COMMENT',
        'CLUB',
        'BUSINESS',
        'PROMOTION',
        'REPORT',
    ]),
    targetId: z.string().min(1),
    category: z.enum([
        'Spam',
        'Fake or misleading information',
        'Inappropriate content',
        'Harassment',
        'Copyright infringement',
        'Fraud or scam',
        'Duplicate content',
        'Wrong college or academic category',
        'Other',
    ]),
    explanation: z.string().max(600).optional().default(''),
});
moderationRouter.post('/reports', async (req, res) => {
    const parsed = reportSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid report payload', details: parsed.error.flatten() });
        return;
    }
    const { targetType, targetId, category, explanation } = parsed.data;
    // Determine reportedUserId where applicable
    let reportedUserId = null;
    if (targetType === 'RESOURCE') {
        const r = await prisma.academicResource.findUnique({ where: { id: targetId } });
        reportedUserId = r?.uploaderId || null;
    }
    else if (targetType === 'POST') {
        const p = await prisma.communityPost.findUnique({ where: { id: targetId } });
        reportedUserId = p?.authorId || null;
    }
    else if (targetType === 'LOST_FOUND') {
        const lf = await prisma.lostFoundPost.findUnique({ where: { id: targetId } });
        reportedUserId = lf?.posterId || null;
    }
    else if (targetType === 'CLUB') {
        const c = await prisma.clubProfile.findUnique({ where: { id: targetId } });
        reportedUserId = c?.ownerUserId || null;
    }
    else if (targetType === 'BUSINESS') {
        const b = await prisma.businessProfile.findUnique({ where: { id: targetId } });
        reportedUserId = b?.ownerUserId || null;
    }
    const report = await prisma.report.create({
        data: {
            reporterId: req.user.id,
            targetType,
            targetId,
            reportedUserId,
            category,
            explanation,
            status: 'SUBMITTED',
        },
    });
    // PRD Rule 4.1/4.7: Content does NOT vanish after 1 report; multiple independent reports put it UNDER_REVIEW
    const reportCount = await prisma.report.count({
        where: { targetType, targetId, status: { in: ['SUBMITTED', 'UNDER_REVIEW'] } },
    });
    if (reportCount >= 2 && targetType === 'RESOURCE') {
        await prisma.academicResource.updateMany({
            where: { id: targetId },
            data: { moderationState: 'UNDER_REVIEW' },
        });
    }
    res.status(201).json({
        report: {
            id: report.id,
            status: report.status,
            category: report.category,
            createdAt: report.createdAt,
        },
        message: 'Report submitted safely. Your identity remains confidential from the reported user.',
    });
});
// --- IN-APP NOTIFICATIONS (Section 09) ---
moderationRouter.get('/notifications', async (req, res) => {
    const notifications = await prisma.notification.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        take: 40,
    });
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({ notifications, unreadCount });
});
moderationRouter.patch('/notifications/read-all', async (req, res) => {
    await prisma.notification.updateMany({
        where: { userId: req.user.id, isRead: false },
        data: { isRead: true },
    });
    res.json({ ok: true });
});
moderationRouter.patch('/notifications/:id/read', async (req, res) => {
    await prisma.notification.updateMany({
        where: { id: req.params.id, userId: req.user.id },
        data: { isRead: true },
    });
    res.json({ ok: true });
});
// --- PLATFORM ADMIN & MODERATION CONSOLE (Section 3.4, 4.7, 5.6) ---
moderationRouter.get('/admin/overview', requireRole('ADMIN'), async (_req, res) => {
    const [reports, clubs, businesses, colleges, auditLogs, counts] = await Promise.all([
        prisma.report.findMany({
            include: {
                reporter: { select: { id: true, fullName: true, role: true } }, // visible ONLY to moderators, never to reported users
                actions: { include: { moderator: { select: { fullName: true } } } },
            },
            orderBy: { createdAt: 'desc' },
        }),
        prisma.clubProfile.findMany({
            include: { college: { select: { shortName: true, name: true } }, owner: { select: { fullName: true, email: true } } },
            orderBy: { createdAt: 'desc' },
        }),
        prisma.businessProfile.findMany({
            include: { subscription: true, owner: { select: { fullName: true, email: true } } },
            orderBy: { createdAt: 'desc' },
        }),
        prisma.college.findMany({
            include: { _count: { select: { studentProfiles: true, clubProfiles: true, resources: true, events: true } } },
            orderBy: { name: 'asc' },
        }),
        prisma.auditLog.findMany({
            include: { actor: { select: { fullName: true, role: true } } },
            orderBy: { createdAt: 'desc' },
            take: 30,
        }),
        Promise.all([
            prisma.user.count({ where: { isDeleted: false } }),
            prisma.academicResource.count(),
            prisma.event.count(),
            prisma.report.count({ where: { status: { in: ['SUBMITTED', 'UNDER_REVIEW'] } } }),
        ]),
    ]);
    res.json({
        metrics: {
            totalUsers: counts[0],
            totalResources: counts[1],
            totalEvents: counts[2],
            openReports: counts[3],
        },
        reports,
        clubs,
        businesses,
        colleges,
        auditLogs,
    });
});
const resolveReportSchema = z.object({
    status: z.enum(['UNDER_REVIEW', 'ACTION_TAKEN', 'DISMISSED', 'CLOSED']),
    actionType: z.enum([
        'NO_ACTION',
        'REMOVE_CONTENT',
        'REQUEST_CORRECTION',
        'ISSUE_WARNING',
        'RESTRICT_ACCOUNT',
        'SUSPEND_ACCOUNT',
        'DEDUCT_KARMA',
    ]),
    notes: z.string().max(500).optional().default(''),
    karmaDelta: z.coerce.number().int().min(-100).max(0).optional().default(0),
});
moderationRouter.post('/admin/reports/:id/resolve', requireRole('ADMIN'), async (req, res) => {
    const report = await prisma.report.findUnique({ where: { id: String(req.params.id) } });
    if (!report) {
        res.status(404).json({ error: 'Report not found' });
        return;
    }
    const parsed = resolveReportSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid moderation decision' });
        return;
    }
    const { status, actionType, notes, karmaDelta } = parsed.data;
    const [updatedReport, action] = await prisma.$transaction([
        prisma.report.update({
            where: { id: report.id },
            data: { status },
        }),
        prisma.moderationAction.create({
            data: {
                reportId: report.id,
                moderatorId: req.user.id,
                actionType,
                notes,
                karmaDelta,
            },
        }),
        prisma.auditLog.create({
            data: {
                actorId: req.user.id,
                actorRole: 'ADMIN',
                action: `MODERATION_${actionType}`,
                targetType: report.targetType,
                targetId: report.targetId,
                metadata: JSON.stringify({ reportId: report.id, status, notes }),
            },
        }),
    ]);
    // Apply content removal if moderator decided REMOVE_CONTENT
    if (actionType === 'REMOVE_CONTENT') {
        if (report.targetType === 'RESOURCE') {
            await prisma.academicResource.updateMany({ where: { id: report.targetId }, data: { moderationState: 'REMOVED' } });
        }
        else if (report.targetType === 'POST') {
            await prisma.communityPost.updateMany({ where: { id: report.targetId }, data: { moderationState: 'REMOVED' } });
        }
        else if (report.targetType === 'LOST_FOUND') {
            await prisma.lostFoundPost.updateMany({ where: { id: report.targetId }, data: { moderationState: 'REMOVED' } });
        }
        else if (report.targetType === 'EVENT') {
            await prisma.event.updateMany({ where: { id: report.targetId }, data: { moderationState: 'REMOVED' } });
        }
    }
    if (report.reportedUserId) {
        if (actionType === 'RESTRICT_ACCOUNT') {
            await prisma.user.update({ where: { id: report.reportedUserId }, data: { verificationStatus: 'RESTRICTED' } });
        }
        else if (actionType === 'SUSPEND_ACCOUNT') {
            await prisma.user.update({ where: { id: report.reportedUserId }, data: { verificationStatus: 'SUSPENDED' } });
        }
        if ((actionType === 'DEDUCT_KARMA' || karmaDelta < 0) && karmaDelta < 0) {
            await recordKarmaChange({
                userId: report.reportedUserId,
                delta: karmaDelta,
                reason: `Moderation action: ${notes || report.category}`,
                sourceType: 'MODERATION_DEDUCTION',
                sourceId: report.id,
            });
        }
    }
    await createNotification({
        userId: report.reporterId,
        category: 'moderation',
        title: `Report update (${status})`,
        body: `Your report regarding ${report.category} has been reviewed (${actionType.replace(/_/g, ' ')}).`,
    });
    res.json({ report: updatedReport, action });
});
moderationRouter.patch('/admin/verify/:targetType/:id', requireRole('ADMIN'), async (req, res) => {
    const targetType = String(req.params.targetType);
    const id = String(req.params.id);
    const status = req.body?.status?.toString();
    if (!status) {
        res.status(400).json({ error: 'Verification status required' });
        return;
    }
    if (targetType === 'club') {
        const club = await prisma.clubProfile.update({
            where: { id },
            data: { verificationStatus: status },
        });
        await prisma.user.update({
            where: { id: club.ownerUserId },
            data: { verificationStatus: status === 'VERIFIED' ? 'VERIFIED' : status },
        });
        await createNotification({
            userId: club.ownerUserId,
            category: 'moderation',
            title: `Club verification updated: ${status}`,
            body: status === 'VERIFIED'
                ? `${club.name} is now verified and has full event & announcement publishing privileges!`
                : `${club.name} verification status changed to ${status}.`,
            link: '/club/overview',
        });
        await prisma.auditLog.create({
            data: {
                actorId: req.user.id,
                actorRole: 'ADMIN',
                action: `VERIFY_CLUB_${status}`,
                targetType: 'CLUB',
                targetId: club.id,
            },
        });
        res.json({ club });
        return;
    }
    if (targetType === 'business') {
        const biz = await prisma.businessProfile.update({
            where: { id },
            data: { verificationStatus: status },
        });
        await createNotification({
            userId: biz.ownerUserId,
            category: 'moderation',
            title: `Business verification: ${status}`,
            body: `${biz.businessName} status is now ${status}.`,
            link: '/business/overview',
        });
        await prisma.auditLog.create({
            data: {
                actorId: req.user.id,
                actorRole: 'ADMIN',
                action: `VERIFY_BUSINESS_${status}`,
                targetType: 'BUSINESS',
                targetId: biz.id,
            },
        });
        res.json({ business: biz });
        return;
    }
    res.status(400).json({ error: 'Unknown verification target type' });
});
moderationRouter.post('/admin/colleges', requireRole('ADMIN'), async (req, res) => {
    const schema = z.object({
        name: z.string().min(3).max(160),
        shortName: z.string().min(2).max(20),
        city: z.string().min(2).max(80),
        state: z.string().min(2).max(80),
        domain: z.string().optional(),
        accentColor: z.string().optional().default('#0E9F87'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid college details' });
        return;
    }
    const college = await prisma.college.create({
        data: {
            ...parsed.data,
            departments: {
                create: [
                    { code: 'CSE', name: 'Computer Science & Engineering' },
                    { code: 'ECE', name: 'Electronics & Communication' },
                    { code: 'ME', name: 'Mechanical Engineering' },
                ],
            },
        },
    });
    res.status(201).json({ college });
});
