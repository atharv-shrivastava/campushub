import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireActiveAccount } from '../middleware/auth.js';
import { createNotification, recordKarmaChange } from '../lib/karma.js';
import { formatPollForUser } from './academics.js';
export const campusRouter = Router();
campusRouter.use(authenticate);
function getCollegeScope(req) {
    return req.query.collegeId?.toString() || req.user?.studentProfile?.collegeId || req.user?.ownedClubs?.[0]?.collegeId;
}
// --- EVENTS (College-specific) ---
campusRouter.get('/events', async (req, res) => {
    const collegeId = getCollegeScope(req);
    if (!collegeId) {
        res.json({ events: [] });
        return;
    }
    const category = req.query.category?.toString();
    const timeframe = req.query.timeframe?.toString() || 'upcoming';
    const now = new Date();
    const [events, registrations, bookmarks] = await Promise.all([
        prisma.event.findMany({
            where: {
                collegeId,
                moderationState: { not: 'REMOVED' },
                ...(category && category !== 'ALL' ? { category } : {}),
                ...(timeframe === 'upcoming'
                    ? { eventDate: { gte: new Date(now.getTime() - 12 * 3600 * 1000) }, status: 'PUBLISHED' }
                    : timeframe === 'past'
                        ? { status: { in: ['PUBLISHED', 'COMPLETED', 'CANCELLED'] }, OR: [{ eventDate: { lt: now } }, { status: 'COMPLETED' }] }
                        : { status: { in: ['PUBLISHED', 'COMPLETED', 'CANCELLED'] } }),
            },
            include: {
                club: { select: { id: true, name: true, category: true, verificationStatus: true } },
                _count: { select: { registrations: true } },
            },
            orderBy: { eventDate: timeframe === 'past' ? 'desc' : 'asc' },
        }),
        prisma.eventRegistration.findMany({
            where: { userId: req.user.id },
            select: { eventId: true },
        }),
        prisma.bookmark.findMany({
            where: { userId: req.user.id, targetType: 'EVENT' },
            select: { targetId: true },
        }),
    ]);
    const regSet = new Set(registrations.map((r) => r.eventId));
    const savedSet = new Set(bookmarks.map((b) => b.targetId));
    res.json({
        events: events.map((e) => ({
            ...e,
            isRegistered: regSet.has(e.id),
            isBookmarked: savedSet.has(e.id),
        })),
    });
});
campusRouter.post('/events/:id/register', async (req, res) => {
    const event = await prisma.event.findUnique({ where: { id: req.params.id } });
    if (!event || event.status !== 'PUBLISHED') {
        res.status(404).json({ error: 'Event not available for registration' });
        return;
    }
    const studentCollege = req.user.studentProfile?.collegeId;
    if (studentCollege && studentCollege !== event.collegeId) {
        res.status(403).json({ error: 'Events are scoped to your registered college' });
        return;
    }
    const existing = await prisma.eventRegistration.findUnique({
        where: { eventId_userId: { eventId: event.id, userId: req.user.id } },
    });
    if (existing) {
        await prisma.eventRegistration.delete({ where: { id: existing.id } });
        res.json({ registered: false });
        return;
    }
    await prisma.eventRegistration.create({
        data: {
            eventId: event.id,
            userId: req.user.id,
            note: req.body?.note?.toString() || null,
        },
    });
    await createNotification({
        userId: req.user.id,
        category: 'events',
        title: `Registered for ${event.title}`,
        body: `See you at ${event.venue} on ${new Date(event.eventDate).toLocaleDateString()}.`,
        link: '/student/campus',
    });
    res.json({ registered: true });
});
// --- ANNOUNCEMENTS (College-specific) ---
campusRouter.get('/announcements', async (req, res) => {
    const collegeId = getCollegeScope(req);
    if (!collegeId) {
        res.json({ announcements: [] });
        return;
    }
    const category = req.query.category?.toString();
    const includeExpired = req.query.includeExpired === 'true';
    const now = new Date();
    const [items, bookmarks] = await Promise.all([
        prisma.announcement.findMany({
            where: {
                collegeId,
                moderationState: { not: 'REMOVED' },
                ...(category && category !== 'ALL' ? { category } : {}),
                ...(includeExpired ? {} : { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }),
            },
            include: {
                club: { select: { id: true, name: true, verificationStatus: true } },
                publisher: { select: { fullName: true, role: true } },
            },
            orderBy: [{ publishedAt: 'desc' }],
        }),
        prisma.bookmark.findMany({
            where: { userId: req.user.id, targetType: 'ANNOUNCEMENT' },
            select: { targetId: true },
        }),
    ]);
    const savedSet = new Set(bookmarks.map((b) => b.targetId));
    res.json({
        announcements: items.map((a) => ({
            ...a,
            isExpired: Boolean(a.expiresAt && new Date(a.expiresAt) <= now),
            isBookmarked: savedSet.has(a.id),
        })),
    });
});
// --- LOST & FOUND (College-specific with controlled contact & ownership check) ---
campusRouter.get('/lost-found', async (req, res) => {
    const collegeId = getCollegeScope(req);
    if (!collegeId) {
        res.json({ items: [] });
        return;
    }
    const listingType = req.query.listingType?.toString();
    const q = req.query.q?.toString().trim().toLowerCase();
    const posts = await prisma.lostFoundPost.findMany({
        where: {
            collegeId,
            moderationState: { not: 'REMOVED' },
            ...(listingType && listingType !== 'ALL' ? { listingType } : {}),
        },
        include: {
            poster: { select: { id: true, fullName: true, karmaLevel: true } },
            claims: {
                include: { claimant: { select: { id: true, fullName: true } } },
                orderBy: { createdAt: 'desc' },
            },
        },
        orderBy: { createdAt: 'desc' },
    });
    const filtered = q
        ? posts.filter((p) => p.itemName.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.location.toLowerCase().includes(q))
        : posts;
    // Protect sensitive details: only poster sees all claims; others see count and their own claim
    res.json({
        items: filtered.map((p) => {
            const isPoster = p.posterId === req.user.id;
            return {
                ...p,
                claimsCount: p.claims.length,
                claims: isPoster ? p.claims : p.claims.filter((c) => c.claimantId === req.user.id),
            };
        }),
    });
});
const lostFoundCreateSchema = z.object({
    listingType: z.enum(['LOST', 'FOUND']),
    itemName: z.string().min(2).max(120),
    category: z.string().min(2).max(60),
    description: z.string().min(6).max(600),
    location: z.string().min(2).max(160),
    dateOccurred: z.string(),
    contactPreference: z.enum(['IN_APP', 'CAMPUS_DESK', 'EMAIL_RELAY']).default('IN_APP'),
    verificationPrompt: z.string().min(4).max(200).optional(),
});
campusRouter.post('/lost-found', requireActiveAccount, async (req, res) => {
    const collegeId = getCollegeScope(req);
    if (!collegeId) {
        res.status(400).json({ error: 'Select a college before posting to Lost & Found' });
        return;
    }
    const parsed = lostFoundCreateSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid Lost & Found post', details: parsed.error.flatten() });
        return;
    }
    const item = await prisma.lostFoundPost.create({
        data: {
            collegeId,
            posterId: req.user.id,
            listingType: parsed.data.listingType,
            itemName: parsed.data.itemName,
            category: parsed.data.category,
            description: parsed.data.description,
            location: parsed.data.location,
            dateOccurred: new Date(parsed.data.dateOccurred),
            contactPreference: parsed.data.contactPreference,
            verificationPrompt: parsed.data.verificationPrompt ||
                'Describe a unique mark, sticker, or detail to verify ownership.',
        },
        include: {
            poster: { select: { id: true, fullName: true, karmaLevel: true } },
        },
    });
    res.status(201).json({ item: { ...item, claims: [], claimsCount: 0 } });
});
const claimSchema = z.object({
    message: z.string().min(4).max(400),
    verificationAnswer: z.string().min(2).max(300),
});
campusRouter.post('/lost-found/:id/claim', requireActiveAccount, async (req, res) => {
    const post = await prisma.lostFoundPost.findUnique({ where: { id: String(req.params.id) } });
    if (!post) {
        res.status(404).json({ error: 'Lost & Found item not found' });
        return;
    }
    if (post.posterId === req.user.id) {
        res.status(400).json({ error: 'You cannot submit a claim on your own post' });
        return;
    }
    const parsed = claimSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Provide both a message and ownership verification answer' });
        return;
    }
    const claim = await prisma.lostFoundClaim.create({
        data: {
            postId: post.id,
            claimantId: req.user.id,
            message: parsed.data.message,
            verificationAnswer: parsed.data.verificationAnswer,
        },
        include: { claimant: { select: { id: true, fullName: true } } },
    });
    await createNotification({
        userId: post.posterId,
        category: 'announcements',
        title: `New claim response for "${post.itemName}"`,
        body: `${req.user.fullName} submitted an ownership verification response.`,
        link: '/student/campus',
    });
    res.status(201).json({ claim });
});
campusRouter.patch('/lost-found/:id/resolve', async (req, res) => {
    const post = await prisma.lostFoundPost.findUnique({ where: { id: req.params.id } });
    if (!post) {
        res.status(404).json({ error: 'Item not found' });
        return;
    }
    if (post.posterId !== req.user.id && req.user.role !== 'ADMIN') {
        res.status(403).json({ error: 'Only the original poster can mark this item resolved' });
        return;
    }
    if (post.status !== 'OPEN') {
        res.status(400).json({ error: 'Item is already resolved' });
        return;
    }
    const nextStatus = post.listingType === 'LOST' ? 'RECOVERED' : 'RETURNED';
    const updated = await prisma.lostFoundPost.update({
        where: { id: post.id },
        data: { status: nextStatus },
    });
    await recordKarmaChange({
        userId: post.posterId,
        delta: 5,
        reason: `Verified Lost & Found resolution for "${post.itemName}"`,
        sourceType: 'LOST_FOUND_RESOLVED',
        sourceId: post.id,
    });
    res.json({ item: updated });
});
// --- COMMUNITY DISCUSSIONS & POLLS (College-specific) ---
campusRouter.get('/discussions', async (req, res) => {
    const collegeId = getCollegeScope(req);
    if (!collegeId) {
        res.json({ posts: [] });
        return;
    }
    const space = req.query.space?.toString();
    const q = req.query.q?.toString().trim().toLowerCase();
    const [posts, bookmarks] = await Promise.all([
        prisma.communityPost.findMany({
            where: {
                collegeId,
                moderationState: { not: 'REMOVED' },
                ...(space && space !== 'ALL' ? { space } : {}),
            },
            include: {
                author: { select: { id: true, fullName: true, karmaLevel: true, karmaPoints: true } },
                upvotes: { where: { userId: req.user.id }, select: { id: true } },
                comments: {
                    where: { moderationState: { not: 'REMOVED' } },
                    include: { author: { select: { id: true, fullName: true, karmaLevel: true } } },
                    orderBy: [{ isAccepted: 'desc' }, { createdAt: 'asc' }],
                },
            },
            orderBy: { createdAt: 'desc' },
        }),
        prisma.bookmark.findMany({
            where: { userId: req.user.id, targetType: 'POST' },
            select: { targetId: true },
        }),
    ]);
    const savedSet = new Set(bookmarks.map((b) => b.targetId));
    const filtered = q
        ? posts.filter((p) => p.title.toLowerCase().includes(q) ||
            p.body.toLowerCase().includes(q) ||
            p.space.toLowerCase().includes(q))
        : posts;
    res.json({
        posts: filtered.map((p) => {
            let tags = [];
            try {
                tags = JSON.parse(p.tags);
            }
            catch { }
            return {
                ...p,
                tags,
                hasUpvoted: p.upvotes.length > 0,
                isBookmarked: savedSet.has(p.id),
            };
        }),
    });
});
const postSchema = z.object({
    space: z.string().min(2).max(80),
    title: z.string().min(4).max(180),
    body: z.string().min(6).max(2000),
    tags: z.array(z.string()).max(5).optional().default([]),
});
campusRouter.post('/discussions', requireActiveAccount, async (req, res) => {
    const collegeId = getCollegeScope(req);
    if (!collegeId) {
        res.status(400).json({ error: 'Select a college first' });
        return;
    }
    const parsed = postSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid post data', details: parsed.error.flatten() });
        return;
    }
    const post = await prisma.communityPost.create({
        data: {
            collegeId,
            authorId: req.user.id,
            space: parsed.data.space,
            title: parsed.data.title,
            body: parsed.data.body,
            tags: JSON.stringify(parsed.data.tags),
        },
        include: {
            author: { select: { id: true, fullName: true, karmaLevel: true, karmaPoints: true } },
            comments: true,
        },
    });
    res.status(201).json({
        post: {
            ...post,
            tags: parsed.data.tags,
            hasUpvoted: false,
            isBookmarked: false,
        },
    });
});
campusRouter.post('/discussions/:id/upvote', async (req, res) => {
    const post = await prisma.communityPost.findUnique({ where: { id: req.params.id } });
    if (!post) {
        res.status(404).json({ error: 'Post not found' });
        return;
    }
    if (post.authorId === req.user.id) {
        res.status(400).json({ error: 'You cannot upvote your own post' });
        return;
    }
    const existing = await prisma.communityPostUpvote.findUnique({
        where: { postId_userId: { postId: post.id, userId: req.user.id } },
    });
    if (existing) {
        await prisma.$transaction([
            prisma.communityPostUpvote.delete({ where: { id: existing.id } }),
            prisma.communityPost.update({
                where: { id: post.id },
                data: { upvotesCount: { decrement: 1 } },
            }),
        ]);
        res.json({ hasUpvoted: false, upvotesCount: Math.max(0, post.upvotesCount - 1) });
        return;
    }
    await prisma.$transaction([
        prisma.communityPostUpvote.create({ data: { postId: post.id, userId: req.user.id } }),
        prisma.communityPost.update({
            where: { id: post.id },
            data: { upvotesCount: { increment: 1 } },
        }),
    ]);
    res.json({ hasUpvoted: true, upvotesCount: post.upvotesCount + 1 });
});
campusRouter.post('/discussions/:id/comments', requireActiveAccount, async (req, res) => {
    const post = await prisma.communityPost.findUnique({ where: { id: String(req.params.id) } });
    if (!post) {
        res.status(404).json({ error: 'Post not found' });
        return;
    }
    const body = req.body?.body?.toString().trim();
    if (!body || body.length < 2) {
        res.status(400).json({ error: 'Reply text is required' });
        return;
    }
    const comment = await prisma.comment.create({
        data: {
            postId: post.id,
            authorId: req.user.id,
            body,
        },
        include: { author: { select: { id: true, fullName: true, karmaLevel: true } } },
    });
    if (post.authorId !== req.user.id) {
        await createNotification({
            userId: post.authorId,
            category: 'discussions',
            title: `New reply on "${post.title}"`,
            body: `${req.user.fullName}: ${body.slice(0, 90)}`,
            link: '/student/campus',
        });
    }
    res.status(201).json({ comment });
});
campusRouter.post('/comments/:id/accept', async (req, res) => {
    const comment = await prisma.comment.findUnique({
        where: { id: req.params.id },
        include: { post: true },
    });
    if (!comment) {
        res.status(404).json({ error: 'Comment not found' });
        return;
    }
    if (comment.post.authorId !== req.user.id && req.user.role !== 'ADMIN') {
        res.status(403).json({ error: 'Only the post author can mark a helpful answer' });
        return;
    }
    if (comment.authorId === req.user.id) {
        res.status(400).json({ error: 'Cannot accept your own reply for Karma' });
        return;
    }
    if (comment.isAccepted) {
        res.json({ ok: true });
        return;
    }
    await prisma.$transaction([
        prisma.comment.update({ where: { id: comment.id }, data: { isAccepted: true, helpfulCount: { increment: 1 } } }),
        prisma.communityPost.update({ where: { id: comment.postId }, data: { isSolved: true } }),
    ]);
    await recordKarmaChange({
        userId: comment.authorId,
        delta: 5,
        reason: `Helpful answer accepted on "${comment.post.title}"`,
        sourceType: 'HELPFUL_ANSWER',
        sourceId: comment.id,
    });
    res.json({ ok: true });
});
// --- POLLS ---
campusRouter.get('/polls', async (req, res) => {
    const collegeId = getCollegeScope(req);
    if (!collegeId) {
        res.json({ polls: [] });
        return;
    }
    const polls = await prisma.poll.findMany({
        where: { collegeId, moderationState: { not: 'REMOVED' } },
        include: {
            club: { select: { id: true, name: true } },
            responses: true,
        },
        orderBy: { createdAt: 'desc' },
    });
    res.json({ polls: polls.map((p) => formatPollForUser(p, req.user.id)) });
});
const createPollSchema = z.object({
    question: z.string().min(5).max(200),
    options: z.array(z.string().min(1).max(100)).min(2).max(6),
    closesAt: z.string(),
    showResultsBeforeEnd: z.boolean().default(true),
});
campusRouter.post('/polls', requireActiveAccount, async (req, res) => {
    const collegeId = getCollegeScope(req);
    if (!collegeId) {
        res.status(400).json({ error: 'College context required' });
        return;
    }
    const parsed = createPollSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid poll', details: parsed.error.flatten() });
        return;
    }
    const optionsJson = JSON.stringify(parsed.data.options.map((label, idx) => ({ id: `opt_${idx + 1}`, label })));
    const poll = await prisma.poll.create({
        data: {
            collegeId,
            creatorId: req.user.id,
            question: parsed.data.question,
            optionsJson,
            closesAt: new Date(parsed.data.closesAt),
            showResultsBeforeEnd: parsed.data.showResultsBeforeEnd,
        },
        include: { club: { select: { id: true, name: true } }, responses: true },
    });
    res.status(201).json({ poll: formatPollForUser(poll, req.user.id) });
});
campusRouter.post('/polls/:id/vote', async (req, res) => {
    const poll = await prisma.poll.findUnique({
        where: { id: req.params.id },
        include: { club: { select: { id: true, name: true } }, responses: true },
    });
    if (!poll) {
        res.status(404).json({ error: 'Poll not found' });
        return;
    }
    const studentCollege = req.user.studentProfile?.collegeId;
    if (studentCollege && studentCollege !== poll.collegeId) {
        res.status(403).json({ error: 'College-specific polls restrict participation to that college' });
        return;
    }
    if (new Date(poll.closesAt) <= new Date()) {
        res.status(400).json({ error: 'This poll has closed' });
        return;
    }
    const optionId = req.body?.optionId?.toString();
    if (!optionId) {
        res.status(400).json({ error: 'Option ID required' });
        return;
    }
    const existing = await prisma.pollResponse.findUnique({
        where: { pollId_userId: { pollId: poll.id, userId: req.user.id } },
    });
    if (existing) {
        res.status(409).json({ error: 'You have already voted in this poll' });
        return;
    }
    await prisma.pollResponse.create({
        data: { pollId: poll.id, userId: req.user.id, optionId },
    });
    const updatedPoll = await prisma.poll.findUnique({
        where: { id: poll.id },
        include: { club: { select: { id: true, name: true } }, responses: true },
    });
    res.json({ poll: formatPollForUser(updatedPoll, req.user.id) });
});
// --- STUDENT CLUB DISCOVERY ---
campusRouter.get('/clubs', async (req, res) => {
    const collegeId = getCollegeScope(req);
    if (!collegeId) {
        res.json({ clubs: [] });
        return;
    }
    const clubs = await prisma.clubProfile.findMany({
        where: { collegeId, verificationStatus: 'VERIFIED' },
        include: {
            college: { select: { shortName: true, name: true } },
            members: { where: { userId: req.user.id } },
            events: {
                where: { status: 'PUBLISHED' },
                orderBy: { eventDate: 'asc' },
                take: 3,
            },
            announcements: {
                orderBy: { publishedAt: 'desc' },
                take: 2,
            },
            _count: { select: { members: true, events: true } },
        },
        orderBy: { name: 'asc' },
    });
    res.json({
        clubs: clubs.map((c) => ({
            ...c,
            myMembership: c.members[0] || null,
        })),
    });
});
campusRouter.post('/clubs/:id/follow', async (req, res) => {
    const club = await prisma.clubProfile.findUnique({ where: { id: req.params.id } });
    if (!club) {
        res.status(404).json({ error: 'Club not found' });
        return;
    }
    const existing = await prisma.clubMember.findUnique({
        where: { clubId_userId: { clubId: club.id, userId: req.user.id } },
    });
    if (existing) {
        if (existing.clubRole === 'FOLLOWER') {
            await prisma.clubMember.delete({ where: { id: existing.id } });
            res.json({ following: false, status: null });
            return;
        }
        res.json({ following: true, status: existing.status, clubRole: existing.clubRole });
        return;
    }
    await prisma.clubMember.create({
        data: {
            clubId: club.id,
            userId: req.user.id,
            clubRole: 'FOLLOWER',
            status: 'ACTIVE',
        },
    });
    res.json({ following: true, status: 'ACTIVE', clubRole: 'FOLLOWER' });
});
campusRouter.post('/clubs/:id/join', async (req, res) => {
    const club = await prisma.clubProfile.findUnique({ where: { id: req.params.id } });
    if (!club || !club.allowJoinRequests) {
        res.status(400).json({ error: 'Club is not currently accepting membership requests' });
        return;
    }
    const existing = await prisma.clubMember.findUnique({
        where: { clubId_userId: { clubId: club.id, userId: req.user.id } },
    });
    if (existing && existing.clubRole !== 'FOLLOWER') {
        res.json({ membership: existing });
        return;
    }
    const membership = existing
        ? await prisma.clubMember.update({
            where: { id: existing.id },
            data: { clubRole: 'MEMBER', status: 'PENDING' },
        })
        : await prisma.clubMember.create({
            data: {
                clubId: club.id,
                userId: req.user.id,
                clubRole: 'MEMBER',
                status: 'PENDING',
            },
        });
    await createNotification({
        userId: club.ownerUserId,
        category: 'clubs',
        title: `Membership request for ${club.name}`,
        body: `${req.user.fullName} requested to join your club.`,
        link: '/club/members',
    });
    res.json({ membership });
});
// --- KARMA LEADERBOARD (College-wise, privacy-aware) ---
campusRouter.get('/leaderboard', async (req, res) => {
    const collegeId = getCollegeScope(req);
    if (!collegeId) {
        res.json({ leaders: [] });
        return;
    }
    const students = await prisma.studentProfile.findMany({
        where: { collegeId },
        include: {
            user: {
                select: {
                    id: true,
                    fullName: true,
                    karmaPoints: true,
                    karmaLevel: true,
                    privacyPrefs: true,
                    isDeleted: true,
                    userBadges: { include: { badge: true } },
                },
            },
        },
        orderBy: { user: { karmaPoints: 'desc' } },
        take: 25,
    });
    const leaders = students
        .filter((s) => {
        if (s.user.isDeleted)
            return false;
        try {
            const prefs = JSON.parse(s.user.privacyPrefs || '{}');
            return prefs.showOnLeaderboard !== false;
        }
        catch {
            return true;
        }
    })
        .map((s, idx) => ({
        rank: idx + 1,
        userId: s.user.id,
        fullName: s.user.fullName,
        branchCode: s.branchCode,
        semester: s.semester,
        karmaPoints: s.user.karmaPoints,
        karmaLevel: s.user.karmaLevel,
        badges: s.user.userBadges.map((ub) => ub.badge),
    }));
    res.json({ leaders });
});
