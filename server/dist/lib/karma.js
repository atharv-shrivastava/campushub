import { prisma } from './prisma.js';
export function computeKarmaLevel(points) {
    if (points >= 300)
        return 'Campus Champion';
    if (points >= 150)
        return 'Trusted Contributor';
    if (points >= 75)
        return 'Active Contributor';
    if (points >= 25)
        return 'Contributor';
    return 'Newcomer';
}
export async function recordKarmaChange(params) {
    const { userId, delta, reason, sourceType, sourceId, notify = true } = params;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user)
        return null;
    const nextPoints = Math.max(0, user.karmaPoints + delta);
    const nextLevel = computeKarmaLevel(nextPoints);
    const [updatedUser, transaction] = await prisma.$transaction([
        prisma.user.update({
            where: { id: userId },
            data: {
                karmaPoints: nextPoints,
                karmaLevel: nextLevel,
            },
        }),
        prisma.karmaTransaction.create({
            data: {
                userId,
                delta,
                reason,
                sourceType,
                sourceId,
            },
        }),
    ]);
    // Check and grant milestone badges
    await syncUserBadges(userId, nextPoints);
    if (notify) {
        await prisma.notification.create({
            data: {
                userId,
                category: 'karma',
                title: delta >= 0 ? `+${delta} Karma earned!` : `Karma adjusted (${delta})`,
                body: `${reason}${nextLevel !== user.karmaLevel ? ` · Level up to ${nextLevel}!` : ''}`,
                link: '/student/profile',
            },
        });
    }
    return { updatedUser, transaction };
}
async function syncUserBadges(userId, points) {
    const [resourceCount, acceptedAnswers, resolvedLostFound, badges, existingBadges] = await Promise.all([
        prisma.academicResource.count({ where: { uploaderId: userId, moderationState: 'APPROVED' } }),
        prisma.comment.count({ where: { authorId: userId, isAccepted: true } }),
        prisma.lostFoundPost.count({ where: { posterId: userId, status: { in: ['RECOVERED', 'RETURNED'] } } }),
        prisma.badge.findMany(),
        prisma.userBadge.findMany({ where: { userId } }),
    ]);
    const ownedSlugs = new Set(existingBadges.map((b) => b.badgeId));
    const toGrant = [];
    for (const badge of badges) {
        if (ownedSlugs.has(badge.id))
            continue;
        if (badge.slug === 'first-notes' && resourceCount >= 1)
            toGrant.push(badge.id);
        if (badge.slug === 'scholar-sharer' && resourceCount >= 3)
            toGrant.push(badge.id);
        if (badge.slug === 'helpful-mentor' && acceptedAnswers >= 1)
            toGrant.push(badge.id);
        if (badge.slug === 'campus-guardian' && resolvedLostFound >= 1)
            toGrant.push(badge.id);
        if (badge.slug === 'karma-100' && points >= 100)
            toGrant.push(badge.id);
        if (badge.slug === 'campus-champion' && points >= 300)
            toGrant.push(badge.id);
    }
    if (toGrant.length > 0) {
        await prisma.userBadge.createMany({
            data: toGrant.map((badgeId) => ({ userId, badgeId })),
        });
    }
}
export async function createNotification(params) {
    const user = await prisma.user.findUnique({
        where: { id: params.userId },
        select: { notificationPrefs: true },
    });
    if (!user)
        return null;
    try {
        const prefs = JSON.parse(user.notificationPrefs);
        if (prefs[params.category] === false)
            return null;
    }
    catch {
        // default allow
    }
    return prisma.notification.create({ data: params });
}
