import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
export const businessRouter = Router();
businessRouter.use(authenticate);
// --- PLATFORM-WIDE DISCOVERY (NEVER filtered by student's college! PRD Section 6) ---
businessRouter.get('/discover', async (req, res) => {
    const category = req.query.category?.toString();
    const city = req.query.city?.toString();
    const locality = req.query.locality?.toString();
    const q = req.query.q?.toString().trim().toLowerCase();
    const withOffersOnly = req.query.withOffersOnly === 'true';
    const now = new Date();
    const [businesses, bookmarks] = await Promise.all([
        prisma.businessProfile.findMany({
            where: {
                isVisible: true,
                verificationStatus: { not: 'RESTRICTED' },
                ...(category && category !== 'ALL' ? { category } : {}),
                ...(city && city !== 'ALL' ? { city } : {}),
                ...(locality && locality !== 'ALL' ? { locality } : {}),
            },
            include: {
                subscription: true,
                promotions: {
                    where: {
                        isActive: true,
                        startsAt: { lte: now },
                        expiresAt: { gt: now }, // Expired promotions MUST stop appearing as active
                    },
                    orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
                },
            },
            orderBy: [{ isSponsored: 'desc' }, { viewsCount: 'desc' }, { createdAt: 'desc' }],
        }),
        prisma.bookmark.findMany({
            where: { userId: req.user.id, targetType: 'BUSINESS' },
            select: { targetId: true },
        }),
    ]);
    const savedSet = new Set(bookmarks.map((b) => b.targetId));
    let filtered = businesses;
    if (withOffersOnly) {
        filtered = filtered.filter((b) => b.promotions.length > 0);
    }
    if (q) {
        filtered = filtered.filter((b) => b.businessName.toLowerCase().includes(q) ||
            b.category.toLowerCase().includes(q) ||
            b.locality.toLowerCase().includes(q) ||
            b.city.toLowerCase().includes(q) ||
            b.description.toLowerCase().includes(q) ||
            b.promotions.some((p) => p.title.toLowerCase().includes(q)));
    }
    // Distinct cities & localities for filters
    const cities = Array.from(new Set(businesses.map((b) => b.city))).sort();
    const localities = Array.from(new Set(businesses.map((b) => b.locality))).sort();
    res.json({
        businesses: filtered.map((b) => ({
            ...b,
            isBookmarked: savedSet.has(b.id),
        })),
        facets: { cities, localities },
    });
});
businessRouter.get('/discover/:id', async (req, res) => {
    const now = new Date();
    const business = await prisma.businessProfile.findUnique({
        where: { id: req.params.id },
        include: {
            subscription: true,
            promotions: {
                where: { isActive: true, startsAt: { lte: now }, expiresAt: { gt: now } },
                orderBy: { isFeatured: 'desc' },
            },
        },
    });
    if (!business) {
        res.status(404).json({ error: 'Business not found' });
        return;
    }
    await prisma.businessProfile.update({
        where: { id: business.id },
        data: { viewsCount: { increment: 1 }, profileVisitsCount: { increment: 1 } },
    });
    res.json({ business });
});
businessRouter.post('/promotions/:id/click', async (req, res) => {
    const promo = await prisma.promotion.update({
        where: { id: req.params.id },
        data: { clicksCount: { increment: 1 } },
    });
    res.json({ clicksCount: promo.clicksCount });
});
// --- BUSINESS WORKSPACE ---
businessRouter.get('/workspace', requireRole('BUSINESS', 'ADMIN'), async (req, res) => {
    const business = await prisma.businessProfile.findFirst({
        where: { ownerUserId: req.user.id },
        include: {
            subscription: true,
            promotions: { orderBy: { createdAt: 'desc' } },
        },
    });
    if (!business) {
        res.status(404).json({ error: 'Business profile not found' });
        return;
    }
    const now = new Date();
    const activeOffers = business.promotions.filter((p) => p.isActive && new Date(p.expiresAt) > now);
    const totalClicks = business.promotions.reduce((acc, p) => acc + p.clicksCount, 0);
    res.json({
        business,
        analytics: {
            viewsCount: business.viewsCount,
            profileVisitsCount: business.profileVisitsCount,
            activeOffersCount: activeOffers.length,
            totalOfferClicks: totalClicks,
            weeklyTrend: [
                { day: 'Mon', views: Math.max(12, Math.round(business.viewsCount * 0.11)) },
                { day: 'Tue', views: Math.max(18, Math.round(business.viewsCount * 0.14)) },
                { day: 'Wed', views: Math.max(15, Math.round(business.viewsCount * 0.12)) },
                { day: 'Thu', views: Math.max(24, Math.round(business.viewsCount * 0.18)) },
                { day: 'Fri', views: Math.max(29, Math.round(business.viewsCount * 0.21)) },
                { day: 'Sat', views: Math.max(22, Math.round(business.viewsCount * 0.15)) },
                { day: 'Sun', views: Math.max(14, Math.round(business.viewsCount * 0.09)) },
            ],
        },
    });
});
const updateListingSchema = z.object({
    businessName: z.string().min(2).max(120).optional(),
    category: z.string().min(2).max(80).optional(),
    description: z.string().min(10).max(1000).optional(),
    address: z.string().min(4).max(250).optional(),
    city: z.string().min(2).max(80).optional(),
    locality: z.string().min(2).max(80).optional(),
    contactPhone: z.string().min(6).max(30).optional(),
    contactEmail: z.string().email().optional(),
    operatingHours: z.string().min(2).max(120).optional(),
    websiteUrl: z.string().optional(),
    bannerColor: z.string().optional(),
    isVisible: z.boolean().optional(),
    isSponsored: z.boolean().optional(),
});
businessRouter.patch('/listing', requireRole('BUSINESS', 'ADMIN'), async (req, res) => {
    const business = await prisma.businessProfile.findFirst({ where: { ownerUserId: req.user.id } });
    if (!business) {
        res.status(404).json({ error: 'Business not found' });
        return;
    }
    const parsed = updateListingSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid listing update' });
        return;
    }
    const updated = await prisma.businessProfile.update({
        where: { id: business.id },
        data: parsed.data,
    });
    res.json({ business: updated });
});
const promotionSchema = z.object({
    title: z.string().min(3).max(140),
    description: z.string().min(6).max(600),
    promoType: z.string().min(2).max(60),
    couponCode: z.string().max(40).optional(),
    terms: z.string().max(400).optional(),
    expiresAt: z.string(),
    isFeatured: z.boolean().default(false),
    isSponsored: z.boolean().default(false),
});
businessRouter.post('/promotions', requireRole('BUSINESS', 'ADMIN'), async (req, res) => {
    const business = await prisma.businessProfile.findFirst({
        where: { ownerUserId: req.user.id },
        include: { subscription: true, promotions: { where: { isActive: true } } },
    });
    if (!business) {
        res.status(404).json({ error: 'Business not found' });
        return;
    }
    const maxOffers = business.subscription?.maxOffers ?? 1;
    const activeCount = business.promotions.filter((p) => new Date(p.expiresAt) > new Date()).length;
    if (activeCount >= maxOffers) {
        res.status(403).json({
            error: `Your ${business.subscription?.planTier || 'FREE'} plan allows ${maxOffers} active offer(s). Upgrade your plan to run more offers.`,
        });
        return;
    }
    const parsed = promotionSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid promotion data', details: parsed.error.flatten() });
        return;
    }
    const promo = await prisma.promotion.create({
        data: {
            businessId: business.id,
            title: parsed.data.title,
            description: parsed.data.description,
            promoType: parsed.data.promoType,
            couponCode: parsed.data.couponCode || null,
            terms: parsed.data.terms || 'Valid with college student ID at checkout.',
            expiresAt: new Date(parsed.data.expiresAt),
            isFeatured: parsed.data.isFeatured,
            isSponsored: parsed.data.isSponsored,
        },
    });
    res.status(201).json({ promotion: promo });
});
businessRouter.patch('/promotions/:id', requireRole('BUSINESS', 'ADMIN'), async (req, res) => {
    const business = await prisma.businessProfile.findFirst({ where: { ownerUserId: req.user.id } });
    const promo = await prisma.promotion.findUnique({ where: { id: String(req.params.id) } });
    if (!business || !promo || promo.businessId !== business.id) {
        res.status(404).json({ error: 'Promotion not found' });
        return;
    }
    const updated = await prisma.promotion.update({
        where: { id: promo.id },
        data: {
            ...(typeof req.body.isActive === 'boolean' ? { isActive: req.body.isActive } : {}),
            ...(typeof req.body.isFeatured === 'boolean' ? { isFeatured: req.body.isFeatured } : {}),
            ...(typeof req.body.isSponsored === 'boolean' ? { isSponsored: req.body.isSponsored } : {}),
        },
    });
    res.json({ promotion: updated });
});
businessRouter.post('/subscription', requireRole('BUSINESS', 'ADMIN'), async (req, res) => {
    const planTier = req.body?.planTier?.toString();
    if (!['FREE', 'PLUS', 'PREMIUM'].includes(planTier || '')) {
        res.status(400).json({ error: 'Plan must be FREE, PLUS, or PREMIUM' });
        return;
    }
    const business = await prisma.businessProfile.findFirst({ where: { ownerUserId: req.user.id } });
    if (!business) {
        res.status(404).json({ error: 'Business not found' });
        return;
    }
    const maxOffers = planTier === 'PREMIUM' ? 12 : planTier === 'PLUS' ? 4 : 1;
    const sub = await prisma.businessSubscription.upsert({
        where: { businessId: business.id },
        update: {
            planTier: planTier,
            maxOffers,
            renewsAt: new Date(Date.now() + 30 * 24 * 3600 * 1000),
        },
        create: {
            businessId: business.id,
            planTier: planTier,
            maxOffers,
            renewsAt: new Date(Date.now() + 30 * 24 * 3600 * 1000),
        },
    });
    if (planTier === 'PREMIUM') {
        await prisma.businessProfile.update({
            where: { id: business.id },
            data: { isSponsored: true },
        });
    }
    res.json({ subscription: sub });
});
