import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { createNotification } from '../lib/karma.js';
export const clubRouter = Router();
clubRouter.use(authenticate);
clubRouter.use(requireRole('CLUB', 'ADMIN'));
async function getOwnedClub(userId) {
    return prisma.clubProfile.findFirst({
        where: { ownerUserId: userId },
        include: {
            college: true,
            members: {
                include: {
                    user: { select: { id: true, fullName: true, email: true, karmaLevel: true } },
                },
                orderBy: { joinedAt: 'desc' },
            },
            events: {
                include: {
                    _count: { select: { registrations: true } },
                    registrations: {
                        include: { user: { select: { id: true, fullName: true, email: true } } },
                    },
                },
                orderBy: { eventDate: 'desc' },
            },
            announcements: { orderBy: { publishedAt: 'desc' } },
            polls: { include: { responses: true }, orderBy: { createdAt: 'desc' } },
        },
    });
}
clubRouter.get('/workspace', async (req, res) => {
    const club = await getOwnedClub(req.user.id);
    if (!club) {
        res.status(404).json({ error: 'Club workspace not found' });
        return;
    }
    const auditLogs = await prisma.auditLog.findMany({
        where: { targetId: club.id },
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: { actor: { select: { fullName: true } } },
    });
    const totalRegistrations = club.events.reduce((acc, e) => acc + e._count.registrations, 0);
    const totalEventViews = club.events.reduce((acc, e) => acc + e.viewsCount, 0);
    const activeMembers = club.members.filter((m) => m.status === 'ACTIVE' && m.clubRole !== 'FOLLOWER').length;
    const followers = club.members.filter((m) => m.clubRole === 'FOLLOWER').length;
    const pendingRequests = club.members.filter((m) => m.status === 'PENDING').length;
    res.json({
        club,
        stats: {
            activeMembers,
            followers,
            pendingRequests,
            totalEvents: club.events.length,
            totalRegistrations,
            totalEventViews,
        },
        auditLogs,
    });
});
const updateClubProfileSchema = z.object({
    name: z.string().min(2).max(120).optional(),
    category: z.string().min(2).max(60).optional(),
    description: z.string().min(10).max(1200).optional(),
    officialEmail: z.string().email().optional(),
    bannerColor: z.string().optional(),
    allowJoinRequests: z.boolean().optional(),
    socialLinks: z.record(z.string()).optional(),
});
clubRouter.patch('/profile', async (req, res) => {
    const club = await prisma.clubProfile.findFirst({ where: { ownerUserId: req.user.id } });
    if (!club) {
        res.status(404).json({ error: 'Club not found' });
        return;
    }
    const parsed = updateClubProfileSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid club update data' });
        return;
    }
    const updated = await prisma.clubProfile.update({
        where: { id: club.id },
        data: {
            ...parsed.data,
            ...(parsed.data.socialLinks ? { socialLinks: JSON.stringify(parsed.data.socialLinks) } : {}),
        },
    });
    res.json({ club: updated });
});
const eventSchema = z.object({
    title: z.string().min(3).max(160),
    description: z.string().min(8).max(2000),
    category: z.string().min(2).max(60),
    eventDate: z.string(),
    endTime: z.string().optional(),
    registrationDeadline: z.string().optional(),
    venue: z.string().min(2).max(160),
    directions: z.string().max(300).optional(),
    registrationType: z.enum(['INTERNAL', 'EXTERNAL']).default('INTERNAL'),
    registrationUrl: z.string().optional(),
    bannerColor: z.string().optional(),
    status: z.enum(['DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED']).default('PUBLISHED'),
});
clubRouter.post('/events', async (req, res) => {
    const club = await prisma.clubProfile.findFirst({ where: { ownerUserId: req.user.id } });
    if (!club) {
        res.status(404).json({ error: 'Club not found' });
        return;
    }
    // PRD Rule 2.3/2.5/4.2: Only verified clubs receive official publishing privileges
    if (club.verificationStatus !== 'VERIFIED') {
        res.status(403).json({
            error: `Club status is ${club.verificationStatus}. Only verified clubs can publish official events.`,
        });
        return;
    }
    const parsed = eventSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid event payload', details: parsed.error.flatten() });
        return;
    }
    const event = await prisma.event.create({
        data: {
            collegeId: club.collegeId,
            clubId: club.id,
            organiserName: club.name,
            organiserContact: club.officialEmail,
            title: parsed.data.title,
            description: parsed.data.description,
            category: parsed.data.category,
            eventDate: new Date(parsed.data.eventDate),
            endTime: parsed.data.endTime || null,
            registrationDeadline: parsed.data.registrationDeadline
                ? new Date(parsed.data.registrationDeadline)
                : null,
            venue: parsed.data.venue,
            directions: parsed.data.directions || null,
            registrationType: parsed.data.registrationType,
            registrationUrl: parsed.data.registrationUrl || null,
            bannerColor: parsed.data.bannerColor || club.bannerColor,
            status: parsed.data.status,
        },
    });
    await prisma.auditLog.create({
        data: {
            actorId: req.user.id,
            actorRole: 'CLUB_OWNER',
            action: 'CREATE_EVENT',
            targetType: 'CLUB',
            targetId: club.id,
            metadata: JSON.stringify({ eventId: event.id, title: event.title }),
        },
    });
    res.status(201).json({ event });
});
clubRouter.patch('/events/:id', async (req, res) => {
    const club = await prisma.clubProfile.findFirst({ where: { ownerUserId: req.user.id } });
    const event = await prisma.event.findUnique({ where: { id: req.params.id } });
    if (!club || !event || event.clubId !== club.id) {
        res.status(404).json({ error: 'Event not found in your club' });
        return;
    }
    const parsed = eventSchema.partial().safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid event update' });
        return;
    }
    const updated = await prisma.event.update({
        where: { id: event.id },
        data: {
            ...parsed.data,
            ...(parsed.data.eventDate ? { eventDate: new Date(parsed.data.eventDate) } : {}),
            ...(parsed.data.registrationDeadline
                ? { registrationDeadline: new Date(parsed.data.registrationDeadline) }
                : {}),
        },
    });
    res.json({ event: updated });
});
const announcementSchema = z.object({
    title: z.string().min(4).max(160),
    description: z.string().min(8).max(2000),
    category: z.string().min(2).max(80),
    priority: z.enum(['URGENT', 'IMPORTANT', 'NORMAL']).default('NORMAL'),
    expiresAt: z.string().optional(),
});
clubRouter.post('/announcements', async (req, res) => {
    const club = await prisma.clubProfile.findFirst({ where: { ownerUserId: req.user.id } });
    if (!club) {
        res.status(404).json({ error: 'Club not found' });
        return;
    }
    if (club.verificationStatus !== 'VERIFIED') {
        res.status(403).json({ error: 'Only verified clubs can publish official announcements' });
        return;
    }
    const parsed = announcementSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid announcement payload' });
        return;
    }
    const announcement = await prisma.announcement.create({
        data: {
            collegeId: club.collegeId,
            publisherId: req.user.id,
            clubId: club.id,
            title: parsed.data.title,
            description: parsed.data.description,
            category: parsed.data.category,
            priority: parsed.data.priority,
            isOfficial: true,
            expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
        },
    });
    res.status(201).json({ announcement });
});
const memberUpdateSchema = z.object({
    status: z.enum(['ACTIVE', 'REJECTED']).optional(),
    clubRole: z.enum(['MEMBER', 'CONTENT_MANAGER', 'EVENT_MANAGER', 'ADMINISTRATOR']).optional(),
});
clubRouter.patch('/members/:memberId', async (req, res) => {
    const club = await prisma.clubProfile.findFirst({ where: { ownerUserId: req.user.id } });
    if (!club) {
        res.status(404).json({ error: 'Club not found' });
        return;
    }
    const member = await prisma.clubMember.findUnique({ where: { id: req.params.memberId } });
    if (!member || member.clubId !== club.id) {
        res.status(404).json({ error: 'Member record not found' });
        return;
    }
    const parsed = memberUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid role or status update' });
        return;
    }
    const updated = await prisma.clubMember.update({
        where: { id: member.id },
        data: parsed.data,
        include: { user: { select: { id: true, fullName: true, email: true } } },
    });
    await prisma.auditLog.create({
        data: {
            actorId: req.user.id,
            actorRole: 'CLUB_OWNER',
            action: 'UPDATE_CLUB_MEMBER_ROLE',
            targetType: 'CLUB',
            targetId: club.id,
            metadata: JSON.stringify({
                memberId: member.id,
                memberName: updated.user.fullName,
                ...parsed.data,
            }),
        },
    });
    await createNotification({
        userId: updated.user.id,
        category: 'clubs',
        title: `${club.name} membership updated`,
        body: `Your role is now ${updated.clubRole} (${updated.status}).`,
        link: '/student/discover',
    });
    res.json({ member: updated });
});
