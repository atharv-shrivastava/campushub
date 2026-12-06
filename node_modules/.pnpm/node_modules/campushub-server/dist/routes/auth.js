import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, signToken } from '../middleware/auth.js';
export const authRouter = Router();
const studentRegisterSchema = z.object({
    role: z.literal('STUDENT'),
    fullName: z.string().min(2).max(100),
    email: z.string().email(),
    password: z.string().min(6).max(100),
    collegeId: z.string().min(1),
    branchCode: z.string().min(2).max(20),
    branchName: z.string().min(2).max(100),
    academicYear: z.coerce.number().int().min(1).max(5),
    semester: z.coerce.number().int().min(1).max(10),
    bio: z.string().max(400).optional().default(''),
});
const clubRegisterSchema = z.object({
    role: z.literal('CLUB'),
    fullName: z.string().min(2).max(100),
    email: z.string().email(),
    password: z.string().min(6).max(100),
    collegeId: z.string().min(1),
    clubName: z.string().min(2).max(100),
    category: z.string().min(2).max(50),
    description: z.string().min(10).max(1000),
    officialEmail: z.string().email(),
    representativeInfo: z.string().min(3).max(300),
    socialLinks: z.record(z.string()).optional().default({}),
    bannerColor: z.string().optional().default('#F05D43'),
});
const businessRegisterSchema = z.object({
    role: z.literal('BUSINESS'),
    fullName: z.string().min(2).max(100),
    email: z.string().email(),
    password: z.string().min(6).max(100),
    businessName: z.string().min(2).max(120),
    category: z.string().min(2).max(80),
    description: z.string().min(10).max(1000),
    address: z.string().min(4).max(250),
    city: z.string().min(2).max(80),
    locality: z.string().min(2).max(80),
    contactPhone: z.string().min(6).max(30),
    contactEmail: z.string().email(),
    websiteUrl: z.string().optional().default(''),
    representativeInfo: z.string().min(3).max(300),
    operatingHours: z.string().optional().default('9:00 AM - 9:00 PM'),
    bannerColor: z.string().optional().default('#4F46E5'),
});
const registerSchema = z.discriminatedUnion('role', [
    studentRegisterSchema,
    clubRegisterSchema,
    businessRegisterSchema,
]);
authRouter.get('/colleges', async (_req, res) => {
    const colleges = await prisma.college.findMany({
        orderBy: { name: 'asc' },
        include: {
            departments: {
                orderBy: { code: 'asc' },
                include: {
                    subjects: {
                        orderBy: [{ year: 'asc' }, { semester: 'asc' }, { code: 'asc' }],
                    },
                },
            },
        },
    });
    res.json({ colleges });
});
authRouter.get('/demo-accounts', async (_req, res) => {
    const users = await prisma.user.findMany({
        where: {
            email: {
                in: [
                    'aarav@lnct.ac.in',
                    'meera@manit.ac.in',
                    'acm@lnct.ac.in',
                    'brewandbyte@local.biz',
                    'admin@campushub.app',
                ],
            },
            isDeleted: false,
        },
        include: {
            studentProfile: { include: { college: { select: { shortName: true, name: true } } } },
            ownedClubs: { select: { name: true, verificationStatus: true } },
            businessProfile: { select: { businessName: true, verificationStatus: true } },
        },
    });
    const demos = users.map((u) => ({
        email: u.email,
        fullName: u.fullName,
        role: u.role,
        subtitle: u.role === 'STUDENT' && u.studentProfile
            ? `${u.studentProfile.college.shortName} · ${u.studentProfile.branchCode} · Year ${u.studentProfile.academicYear} Sem ${u.studentProfile.semester}`
            : u.role === 'CLUB' && u.ownedClubs[0]
                ? `${u.ownedClubs[0].name} (${u.ownedClubs[0].verificationStatus})`
                : u.role === 'BUSINESS' && u.businessProfile
                    ? `${u.businessProfile.businessName} (Shared Directory)`
                    : 'Platform Governance & Moderation',
    }));
    res.json({ demos });
});
authRouter.post('/register', async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid registration details', details: parsed.error.flatten() });
        return;
    }
    const data = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } });
    if (existing) {
        res.status(409).json({ error: 'An account with this email already exists' });
        return;
    }
    const passwordHash = await bcrypt.hash(data.password, 10);
    if (data.role === 'STUDENT') {
        const college = await prisma.college.findUnique({ where: { id: data.collegeId } });
        if (!college) {
            res.status(400).json({ error: 'Selected college was not found' });
            return;
        }
        const institutionalMatch = college.domain
            ? data.email.toLowerCase().endsWith(`@${college.domain.toLowerCase()}`)
            : false;
        const user = await prisma.user.create({
            data: {
                email: data.email.toLowerCase(),
                passwordHash,
                fullName: data.fullName,
                role: 'STUDENT',
                verificationStatus: institutionalMatch ? 'VERIFIED' : 'UNVERIFIED',
                studentProfile: {
                    create: {
                        collegeId: data.collegeId,
                        branchCode: data.branchCode.toUpperCase(),
                        branchName: data.branchName,
                        academicYear: data.academicYear,
                        semester: data.semester,
                        bio: data.bio || '',
                    },
                },
                notifications: {
                    create: {
                        category: 'announcements',
                        title: `Welcome to CampusHub, ${data.fullName.split(' ')[0]}!`,
                        body: institutionalMatch
                            ? `Your ${college.shortName} institutional email is verified. Your feed is tailored to ${data.branchCode.toUpperCase()} Sem ${data.semester}.`
                            : `Your account is created. Complete college verification to unlock full publishing privileges.`,
                        link: '/student/home',
                    },
                },
            },
            include: {
                studentProfile: true,
                ownedClubs: true,
                businessProfile: true,
            },
        });
        const token = signToken(user.id, user.role);
        res.status(201).json({ token, user: sanitizeUser(user) });
        return;
    }
    if (data.role === 'CLUB') {
        const college = await prisma.college.findUnique({ where: { id: data.collegeId } });
        if (!college) {
            res.status(400).json({ error: 'Selected college was not found' });
            return;
        }
        const baseSlug = data.clubName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
        const user = await prisma.user.create({
            data: {
                email: data.email.toLowerCase(),
                passwordHash,
                fullName: data.fullName,
                role: 'CLUB',
                verificationStatus: 'PENDING',
                ownedClubs: {
                    create: {
                        collegeId: data.collegeId,
                        name: data.clubName,
                        slug,
                        category: data.category,
                        description: data.description,
                        officialEmail: data.officialEmail,
                        representativeInfo: data.representativeInfo,
                        socialLinks: JSON.stringify(data.socialLinks),
                        bannerColor: data.bannerColor,
                        verificationStatus: 'PENDING',
                    },
                },
                notifications: {
                    create: {
                        category: 'moderation',
                        title: 'Club verification submitted',
                        body: `${data.clubName} is pending platform verification before official publishing unlocks.`,
                        link: '/club/overview',
                    },
                },
            },
            include: {
                studentProfile: true,
                ownedClubs: true,
                businessProfile: true,
            },
        });
        await prisma.clubMember.create({
            data: {
                clubId: user.ownedClubs[0].id,
                userId: user.id,
                clubRole: 'OWNER',
                status: 'ACTIVE',
            },
        });
        const token = signToken(user.id, user.role);
        res.status(201).json({ token, user: sanitizeUser(user) });
        return;
    }
    // BUSINESS
    const user = await prisma.user.create({
        data: {
            email: data.email.toLowerCase(),
            passwordHash,
            fullName: data.fullName,
            role: 'BUSINESS',
            verificationStatus: 'UNVERIFIED',
            businessProfile: {
                create: {
                    businessName: data.businessName,
                    category: data.category,
                    description: data.description,
                    address: data.address,
                    city: data.city,
                    locality: data.locality,
                    contactPhone: data.contactPhone,
                    contactEmail: data.contactEmail,
                    websiteUrl: data.websiteUrl || null,
                    representativeInfo: data.representativeInfo,
                    operatingHours: data.operatingHours,
                    bannerColor: data.bannerColor,
                    verificationStatus: 'UNVERIFIED',
                    subscription: {
                        create: {
                            planTier: 'FREE',
                            maxOffers: 1,
                            renewsAt: new Date(Date.now() + 30 * 24 * 3600 * 1000),
                        },
                    },
                },
            },
            notifications: {
                create: {
                    category: 'promotions',
                    title: 'Business listing created in shared directory',
                    body: `${data.businessName} is live! Submit verification to display a Verified Business badge.`,
                    link: '/business/overview',
                },
            },
        },
        include: {
            studentProfile: true,
            ownedClubs: true,
            businessProfile: true,
        },
    });
    const token = signToken(user.id, user.role);
    res.status(201).json({ token, user: sanitizeUser(user) });
});
const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
});
authRouter.post('/login', async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Valid email and password are required' });
        return;
    }
    const user = await prisma.user.findUnique({
        where: { email: parsed.data.email.toLowerCase() },
        include: {
            studentProfile: { include: { college: true } },
            ownedClubs: { include: { college: true } },
            businessProfile: true,
        },
    });
    if (!user || user.isDeleted) {
        res.status(401).json({ error: 'Invalid credentials' });
        return;
    }
    if (user.verificationStatus === 'SUSPENDED') {
        res.status(403).json({ error: 'This account has been suspended by moderation' });
        return;
    }
    const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!ok) {
        res.status(401).json({ error: 'Invalid credentials' });
        return;
    }
    const token = signToken(user.id, user.role);
    res.json({ token, user: sanitizeUser(user) });
});
authRouter.get('/me', authenticate, async (req, res) => {
    const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: {
            studentProfile: { include: { college: true } },
            ownedClubs: { include: { college: true } },
            businessProfile: { include: { subscription: true } },
            userBadges: { include: { badge: true }, orderBy: { awardedAt: 'desc' } },
            karmaTransactions: { orderBy: { createdAt: 'desc' }, take: 25 },
        },
    });
    if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
    }
    res.json({ user: sanitizeUser(user) });
});
authRouter.get('/me/profile', authenticate, async (req, res) => {
    const userId = req.user.id;
    const [user, uploads, posts, bookmarks, registrations, clubMemberships] = await Promise.all([
        prisma.user.findUnique({
            where: { id: userId },
            include: {
                studentProfile: { include: { college: true } },
                userBadges: { include: { badge: true }, orderBy: { awardedAt: 'desc' } },
                karmaTransactions: { orderBy: { createdAt: 'desc' }, take: 30 },
            },
        }),
        prisma.academicResource.findMany({
            where: { uploaderId: userId, moderationState: { not: 'REMOVED' } },
            orderBy: { createdAt: 'desc' },
        }),
        prisma.communityPost.findMany({
            where: { authorId: userId, moderationState: { not: 'REMOVED' } },
            orderBy: { createdAt: 'desc' },
            include: { _count: { select: { comments: true } } },
        }),
        prisma.bookmark.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
        }),
        prisma.eventRegistration.findMany({
            where: { userId },
            include: { event: { include: { club: { select: { name: true } } } } },
            orderBy: { createdAt: 'desc' },
        }),
        prisma.clubMember.findMany({
            where: { userId },
            include: { club: { select: { id: true, name: true, category: true, bannerColor: true, verificationStatus: true } } },
        }),
    ]);
    // Hydrate bookmarked entities so previously bookmarked resources remain accessible even after academic profile change
    const resourceIds = bookmarks.filter((b) => b.targetType === 'RESOURCE').map((b) => b.targetId);
    const eventIds = bookmarks.filter((b) => b.targetType === 'EVENT').map((b) => b.targetId);
    const announcementIds = bookmarks.filter((b) => b.targetType === 'ANNOUNCEMENT').map((b) => b.targetId);
    const postIds = bookmarks.filter((b) => b.targetType === 'POST').map((b) => b.targetId);
    const businessIds = bookmarks.filter((b) => b.targetType === 'BUSINESS').map((b) => b.targetId);
    const [savedResources, savedEvents, savedAnnouncements, savedPosts, savedBusinesses] = await Promise.all([
        resourceIds.length ? prisma.academicResource.findMany({ where: { id: { in: resourceIds } } }) : [],
        eventIds.length ? prisma.event.findMany({ where: { id: { in: eventIds } } }) : [],
        announcementIds.length ? prisma.announcement.findMany({ where: { id: { in: announcementIds } } }) : [],
        postIds.length ? prisma.communityPost.findMany({ where: { id: { in: postIds } } }) : [],
        businessIds.length ? prisma.businessProfile.findMany({ where: { id: { in: businessIds } } }) : [],
    ]);
    res.json({
        profile: sanitizeUser(user),
        uploads,
        posts,
        registrations,
        clubMemberships,
        bookmarks: {
            resources: savedResources,
            events: savedEvents,
            announcements: savedAnnouncements,
            posts: savedPosts,
            businesses: savedBusinesses,
        },
    });
});
const updateAcademicSchema = z.object({
    collegeId: z.string().min(1),
    branchCode: z.string().min(2).max(20),
    branchName: z.string().min(2).max(100),
    academicYear: z.coerce.number().int().min(1).max(5),
    semester: z.coerce.number().int().min(1).max(10),
    bio: z.string().max(400).optional(),
    fullName: z.string().min(2).max(100).optional(),
});
authRouter.patch('/me/academic', authenticate, async (req, res) => {
    if (req.user.role !== 'STUDENT') {
        res.status(403).json({ error: 'Only student accounts have academic profiles' });
        return;
    }
    const parsed = updateAcademicSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid academic details', details: parsed.error.flatten() });
        return;
    }
    const college = await prisma.college.findUnique({ where: { id: parsed.data.collegeId } });
    if (!college) {
        res.status(400).json({ error: 'College not found' });
        return;
    }
    if (parsed.data.fullName) {
        await prisma.user.update({
            where: { id: req.user.id },
            data: { fullName: parsed.data.fullName },
        });
    }
    const updatedProfile = await prisma.studentProfile.update({
        where: { userId: req.user.id },
        data: {
            collegeId: parsed.data.collegeId,
            branchCode: parsed.data.branchCode.toUpperCase(),
            branchName: parsed.data.branchName,
            academicYear: parsed.data.academicYear,
            semester: parsed.data.semester,
            ...(parsed.data.bio !== undefined ? { bio: parsed.data.bio } : {}),
        },
        include: { college: true },
    });
    res.json({ studentProfile: updatedProfile });
});
const prefsSchema = z.object({
    notificationPrefs: z.record(z.boolean()).optional(),
    privacyPrefs: z.record(z.boolean()).optional(),
});
authRouter.patch('/me/preferences', authenticate, async (req, res) => {
    const parsed = prefsSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid preferences format' });
        return;
    }
    const updateData = {};
    if (parsed.data.notificationPrefs) {
        updateData.notificationPrefs = JSON.stringify(parsed.data.notificationPrefs);
    }
    if (parsed.data.privacyPrefs) {
        updateData.privacyPrefs = JSON.stringify(parsed.data.privacyPrefs);
    }
    const user = await prisma.user.update({
        where: { id: req.user.id },
        data: updateData,
    });
    res.json({
        notificationPrefs: JSON.parse(user.notificationPrefs),
        privacyPrefs: JSON.parse(user.privacyPrefs),
    });
});
authRouter.delete('/me', authenticate, async (req, res) => {
    await prisma.user.update({
        where: { id: req.user.id },
        data: {
            isDeleted: true,
            fullName: 'Deleted User',
            email: `deleted-${req.user.id}@removed.campushub`,
        },
    });
    res.json({ ok: true, message: 'Account and personal identifiers removed' });
});
function sanitizeUser(user) {
    if (!user)
        return null;
    const { passwordHash, ...rest } = user;
    let notificationPrefs = {};
    let privacyPrefs = {};
    try {
        notificationPrefs = JSON.parse(user.notificationPrefs || '{}');
    }
    catch { }
    try {
        privacyPrefs = JSON.parse(user.privacyPrefs || '{}');
    }
    catch { }
    return {
        ...rest,
        notificationPrefs,
        privacyPrefs,
    };
}
