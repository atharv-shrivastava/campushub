import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireActiveAccount } from '../middleware/auth.js';
import { uploadMiddleware, computeFileHash, extractPreviewText } from '../middleware/upload.js';
import { recordKarmaChange } from '../lib/karma.js';
import path from 'node:path';
export const academicsRouter = Router();
academicsRouter.use(authenticate);
// Student Home aggregated endpoint (college-scoped)
academicsRouter.get('/home', async (req, res) => {
    const user = req.user;
    const collegeId = req.query.collegeId?.toString() || user.studentProfile?.collegeId;
    if (!collegeId) {
        res.json({ announcements: [], events: [], resources: [], polls: [], clubs: [] });
        return;
    }
    const branchCode = user.studentProfile?.branchCode;
    const semester = user.studentProfile?.semester;
    const now = new Date();
    const [announcements, events, resources, polls, clubs, bookmarks] = await Promise.all([
        prisma.announcement.findMany({
            where: {
                collegeId,
                moderationState: { not: 'REMOVED' },
                OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
            },
            include: { club: { select: { id: true, name: true } }, publisher: { select: { fullName: true, role: true } } },
            orderBy: [{ priority: 'asc' }, { publishedAt: 'desc' }],
            take: 4,
        }),
        prisma.event.findMany({
            where: {
                collegeId,
                status: 'PUBLISHED',
                moderationState: { not: 'REMOVED' },
                eventDate: { gte: new Date(now.getTime() - 24 * 3600 * 1000) },
            },
            include: {
                club: { select: { id: true, name: true, verificationStatus: true } },
                _count: { select: { registrations: true } },
            },
            orderBy: { eventDate: 'asc' },
            take: 4,
        }),
        prisma.academicResource.findMany({
            where: {
                collegeId,
                moderationState: 'APPROVED',
                ...(branchCode ? { branchCode } : {}),
                ...(semester ? { semester } : {}),
            },
            include: {
                uploader: { select: { id: true, fullName: true, karmaLevel: true } },
            },
            orderBy: { createdAt: 'desc' },
            take: 6,
        }),
        prisma.poll.findMany({
            where: {
                collegeId,
                moderationState: { not: 'REMOVED' },
                closesAt: { gt: now },
            },
            include: {
                club: { select: { id: true, name: true } },
                responses: true,
            },
            orderBy: { createdAt: 'desc' },
            take: 3,
        }),
        prisma.clubProfile.findMany({
            where: { collegeId, verificationStatus: 'VERIFIED' },
            include: { _count: { select: { members: true, events: true } } },
            take: 4,
        }),
        prisma.bookmark.findMany({
            where: { userId: user.id },
            select: { targetType: true, targetId: true },
        }),
    ]);
    const bookmarkSet = new Set(bookmarks.map((b) => `${b.targetType}:${b.targetId}`));
    res.json({
        announcements: announcements.map((a) => ({ ...a, isBookmarked: bookmarkSet.has(`ANNOUNCEMENT:${a.id}`) })),
        events: events.map((e) => ({ ...e, isBookmarked: bookmarkSet.has(`EVENT:${e.id}`) })),
        resources: resources.map((r) => ({ ...r, isBookmarked: bookmarkSet.has(`RESOURCE:${r.id}`) })),
        polls: polls.map((p) => formatPollForUser(p, user.id)),
        clubs,
    });
});
// List Academic Resources (with college scope, branch/sem/subject/type filters, and balanced popularity ranking)
academicsRouter.get('/resources', async (req, res) => {
    const user = req.user;
    const collegeId = req.query.collegeId?.toString() || user.studentProfile?.collegeId;
    const branchCode = req.query.branchCode?.toString();
    const semester = req.query.semester ? Number(req.query.semester) : undefined;
    const academicYear = req.query.academicYear ? Number(req.query.academicYear) : undefined;
    const resourceType = req.query.resourceType?.toString();
    const subjectCode = req.query.subjectCode?.toString();
    const q = req.query.q?.toString().trim().toLowerCase();
    const sort = req.query.sort?.toString() || 'newest';
    const resources = await prisma.academicResource.findMany({
        where: {
            moderationState: { not: 'REMOVED' },
            OR: [
                { collegeId: collegeId || '__none__' },
                { sharingScope: 'PLATFORM' },
            ],
            ...(branchCode && branchCode !== 'ALL' ? { branchCode } : {}),
            ...(semester ? { semester } : {}),
            ...(academicYear ? { academicYear } : {}),
            ...(resourceType && resourceType !== 'ALL' ? { resourceType } : {}),
            ...(subjectCode && subjectCode !== 'ALL' ? { subjectCode } : {}),
        },
        include: {
            uploader: { select: { id: true, fullName: true, karmaLevel: true, karmaPoints: true } },
            college: { select: { shortName: true, name: true } },
            feedback: { where: { userId: user.id }, select: { isUseful: true } },
        },
        orderBy: { createdAt: 'desc' },
    });
    const bookmarks = await prisma.bookmark.findMany({
        where: { userId: user.id, targetType: 'RESOURCE' },
        select: { targetId: true },
    });
    const savedSet = new Set(bookmarks.map((b) => b.targetId));
    let filtered = resources;
    if (q) {
        filtered = resources.filter((r) => r.title.toLowerCase().includes(q) ||
            r.subjectName.toLowerCase().includes(q) ||
            r.subjectCode.toLowerCase().includes(q) ||
            r.description.toLowerCase().includes(q));
    }
    // Quality-weighted sorting when sort === 'useful' (does not rely solely on downloads!)
    if (sort === 'useful') {
        filtered = [...filtered].sort((a, b) => {
            const scoreA = a.usefulCount * 4 +
                Math.min(a.downloadsCount, 50) * 0.4 +
                (a.description.length > 20 ? 3 : 0) +
                (a.moderationState === 'APPROVED' ? 5 : -10);
            const scoreB = b.usefulCount * 4 +
                Math.min(b.downloadsCount, 50) * 0.4 +
                (b.description.length > 20 ? 3 : 0) +
                (b.moderationState === 'APPROVED' ? 5 : -10);
            return scoreB - scoreA;
        });
    }
    res.json({
        resources: filtered.map((r) => ({
            ...r,
            isBookmarked: savedSet.has(r.id),
            markedUsefulByMe: r.feedback.some((f) => f.isUseful),
        })),
    });
});
const createResourceSchema = z.object({
    collegeId: z.string().min(1),
    branchCode: z.string().min(2).max(20),
    academicYear: z.coerce.number().int().min(1).max(5),
    semester: z.coerce.number().int().min(1).max(10),
    subjectName: z.string().min(2).max(120),
    subjectCode: z.string().min(2).max(30),
    resourceType: z.string().min(2).max(80),
    title: z.string().min(3).max(160),
    description: z.string().max(800).optional().default(''),
    previewText: z.string().max(2500).optional(),
});
academicsRouter.post('/resources', requireActiveAccount, uploadMiddleware.single('file'), async (req, res) => {
    const parsed = createResourceSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid resource metadata', details: parsed.error.flatten() });
        return;
    }
    const data = parsed.data;
    const file = req.file;
    let fileHash = null;
    let previewText = data.previewText || null;
    if (file) {
        fileHash = computeFileHash(file.path);
        // Anti-abuse duplicate file check within same college & subject
        const duplicate = await prisma.academicResource.findFirst({
            where: {
                collegeId: data.collegeId,
                subjectCode: data.subjectCode.toUpperCase(),
                fileHash,
                moderationState: { not: 'REMOVED' },
            },
        });
        if (duplicate) {
            res.status(409).json({
                error: `Duplicate file detected: "${duplicate.title}" already exists for ${data.subjectCode.toUpperCase()}.`,
            });
            return;
        }
        if (!previewText) {
            previewText = extractPreviewText(file.path, path.extname(file.originalname));
        }
    }
    const resource = await prisma.academicResource.create({
        data: {
            collegeId: data.collegeId,
            uploaderId: req.user.id,
            branchCode: data.branchCode.toUpperCase(),
            academicYear: data.academicYear,
            semester: data.semester,
            subjectName: data.subjectName,
            subjectCode: data.subjectCode.toUpperCase(),
            resourceType: data.resourceType,
            title: data.title,
            description: data.description,
            fileName: file ? file.originalname : `${data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`,
            fileType: file ? path.extname(file.originalname).replace('.', '').toUpperCase() || 'FILE' : 'MD',
            fileSize: file ? file.size : (previewText?.length || 1200),
            storageKey: file ? `/uploads/${file.filename}` : '',
            previewText: previewText ||
                `# ${data.title}\n\nSubject: ${data.subjectName} (${data.subjectCode.toUpperCase()})\nType: ${data.resourceType}\n\n${data.description || 'Study material uploaded to CampusHub.'}`,
            fileHash,
            moderationState: 'APPROVED',
        },
        include: {
            uploader: { select: { id: true, fullName: true, karmaLevel: true, karmaPoints: true } },
            college: { select: { shortName: true, name: true } },
        },
    });
    await recordKarmaChange({
        userId: req.user.id,
        delta: 10,
        reason: `Uploaded approved academic resource "${data.title}" (${data.subjectCode.toUpperCase()})`,
        sourceType: 'RESOURCE_UPLOAD',
        sourceId: resource.id,
    });
    res.status(201).json({ resource });
});
const editResourceSchema = z.object({
    title: z.string().min(3).max(160).optional(),
    description: z.string().max(800).optional(),
    subjectName: z.string().min(2).max(120).optional(),
    subjectCode: z.string().min(2).max(30).optional(),
    resourceType: z.string().min(2).max(80).optional(),
    semester: z.coerce.number().int().min(1).max(10).optional(),
    academicYear: z.coerce.number().int().min(1).max(5).optional(),
});
academicsRouter.patch('/resources/:id', async (req, res) => {
    const resource = await prisma.academicResource.findUnique({ where: { id: req.params.id } });
    if (!resource) {
        res.status(404).json({ error: 'Resource not found' });
        return;
    }
    if (resource.uploaderId !== req.user.id && req.user.role !== 'ADMIN') {
        res.status(403).json({ error: 'You can only edit your own uploads' });
        return;
    }
    const parsed = editResourceSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid metadata update' });
        return;
    }
    const updated = await prisma.academicResource.update({
        where: { id: resource.id },
        data: {
            ...parsed.data,
            ...(parsed.data.subjectCode ? { subjectCode: parsed.data.subjectCode.toUpperCase() } : {}),
        },
    });
    res.json({ resource: updated });
});
academicsRouter.delete('/resources/:id', async (req, res) => {
    const resource = await prisma.academicResource.findUnique({ where: { id: req.params.id } });
    if (!resource) {
        res.status(404).json({ error: 'Resource not found' });
        return;
    }
    if (resource.uploaderId !== req.user.id && req.user.role !== 'ADMIN') {
        res.status(403).json({ error: 'You can only delete your own uploads' });
        return;
    }
    await prisma.academicResource.delete({ where: { id: resource.id } });
    res.json({ ok: true });
});
academicsRouter.post('/resources/:id/download', async (req, res) => {
    const resource = await prisma.academicResource.update({
        where: { id: req.params.id },
        data: { downloadsCount: { increment: 1 } },
    });
    res.json({ downloadsCount: resource.downloadsCount });
});
academicsRouter.post('/resources/:id/useful', async (req, res) => {
    const resource = await prisma.academicResource.findUnique({ where: { id: req.params.id } });
    if (!resource) {
        res.status(404).json({ error: 'Resource not found' });
        return;
    }
    // Anti-abuse rule (Section 4.6): Prevent self-engagement
    if (resource.uploaderId === req.user.id) {
        res.status(400).json({ error: 'You cannot mark your own upload as useful' });
        return;
    }
    const existing = await prisma.resourceFeedback.findUnique({
        where: { resourceId_userId: { resourceId: resource.id, userId: req.user.id } },
    });
    if (existing) {
        await prisma.$transaction([
            prisma.resourceFeedback.delete({ where: { id: existing.id } }),
            prisma.academicResource.update({
                where: { id: resource.id },
                data: { usefulCount: { decrement: 1 } },
            }),
        ]);
        res.json({ markedUseful: false, usefulCount: Math.max(0, resource.usefulCount - 1) });
        return;
    }
    await prisma.$transaction([
        prisma.resourceFeedback.create({
            data: { resourceId: resource.id, userId: req.user.id, isUseful: true },
        }),
        prisma.academicResource.update({
            where: { id: resource.id },
            data: { usefulCount: { increment: 1 } },
        }),
    ]);
    await recordKarmaChange({
        userId: resource.uploaderId,
        delta: 3,
        reason: `Resource "${resource.title}" was marked useful by a peer`,
        sourceType: 'RESOURCE_USEFUL',
        sourceId: resource.id,
    });
    res.json({ markedUseful: true, usefulCount: resource.usefulCount + 1 });
});
const toggleBookmarkSchema = z.object({
    targetType: z.enum(['RESOURCE', 'EVENT', 'ANNOUNCEMENT', 'POST', 'BUSINESS']),
    targetId: z.string().min(1),
});
academicsRouter.post('/bookmarks/toggle', async (req, res) => {
    const parsed = toggleBookmarkSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid bookmark request' });
        return;
    }
    const { targetType, targetId } = parsed.data;
    const existing = await prisma.bookmark.findUnique({
        where: { userId_targetType_targetId: { userId: req.user.id, targetType, targetId } },
    });
    if (existing) {
        await prisma.bookmark.delete({ where: { id: existing.id } });
        res.json({ isBookmarked: false });
        return;
    }
    await prisma.bookmark.create({
        data: { userId: req.user.id, targetType, targetId },
    });
    res.json({ isBookmarked: true });
});
export function formatPollForUser(poll, userId) {
    let options = [];
    try {
        options = JSON.parse(poll.optionsJson);
    }
    catch { }
    const responses = poll.responses || [];
    const myVote = responses.find((r) => r.userId === userId)?.optionId || null;
    const isClosed = new Date(poll.closesAt) <= new Date();
    const canSeeResults = isClosed || poll.showResultsBeforeEnd || Boolean(myVote);
    const counts = {};
    for (const opt of options)
        counts[opt.id] = 0;
    for (const r of responses) {
        counts[r.optionId] = (counts[r.optionId] || 0) + 1;
    }
    return {
        id: poll.id,
        question: poll.question,
        closesAt: poll.closesAt,
        isClosed,
        visibility: poll.visibility,
        showResultsBeforeEnd: poll.showResultsBeforeEnd,
        club: poll.club,
        totalVotes: responses.length,
        myVote,
        canSeeResults,
        options: options.map((o) => ({
            id: o.id,
            label: o.label,
            votes: canSeeResults ? counts[o.id] || 0 : null,
            percentage: canSeeResults && responses.length > 0
                ? Math.round(((counts[o.id] || 0) / responses.length) * 100)
                : null,
        })),
    };
}
