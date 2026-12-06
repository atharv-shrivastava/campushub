import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Award,
  Bookmark,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  Flag,
  Globe,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';
import { EmptyStateArt } from '../../components/CampusIllustrations';
import { ReportModal } from '../../components/ReportModal';

type DiscoverTab = 'businesses' | 'clubs' | 'leaderboard';

const BIZ_CATEGORIES = [
  'ALL',
  'Cafes & Restaurants',
  'Stationery & Printing',
  'Bookstores',
  'Coaching & Education',
  'Hostels & Accommodation',
  'Electronics & Accessories',
  'Gyms & Fitness',
];

export function StudentDiscover() {
  const { user, pushToast } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState<DiscoverTab>((searchParams.get('tab') as DiscoverTab) || 'businesses');

  const [businesses, setBusinesses] = useState<any[]>([]);
  const [facets, setFacets] = useState<{ cities: string[]; localities: string[] }>({ cities: [], localities: [] });
  const [clubs, setClubs] = useState<any[]>([]);
  const [leaders, setLeaders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Business filters (Platform-wide!)
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('ALL');
  const [city, setCity] = useState('ALL');
  const [locality, setLocality] = useState('ALL');
  const [withOffersOnly, setWithOffersOnly] = useState(false);
  const [selectedBiz, setSelectedBiz] = useState<any | null>(null);
  const [reportTarget, setReportTarget] = useState<{
    type: 'BUSINESS' | 'CLUB';
    id: string;
    title: string;
  } | null>(null);

  const switchTab = (next: DiscoverTab) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const loadBusinesses = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category !== 'ALL') params.set('category', category);
      if (city !== 'ALL') params.set('city', city);
      if (locality !== 'ALL') params.set('locality', locality);
      if (q.trim()) params.set('q', q.trim());
      if (withOffersOnly) params.set('withOffersOnly', 'true');
      const res = await apiRequest<{ businesses: any[]; facets: { cities: string[]; localities: string[] } }>(
        `/business/discover?${params.toString()}`
      );
      setBusinesses(res.businesses);
      setFacets(res.facets);
    } catch (err: any) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadClubs = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ clubs: any[] }>('/campus/clubs');
      setClubs(res.clubs);
    } catch (err: any) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadLeaderboard = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ leaders: any[] }>('/campus/leaderboard');
      setLeaders(res.leaders);
    } catch (err: any) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'businesses') loadBusinesses();
    else if (tab === 'clubs') loadClubs();
    else loadLeaderboard();
  }, [tab, category, city, locality, withOffersOnly, user?.studentProfile?.collegeId]);

  const openBusinessModal = async (biz: any) => {
    setSelectedBiz(biz);
    try {
      const res = await apiRequest<{ business: any }>(`/business/discover/${biz.id}`);
      setSelectedBiz(res.business);
    } catch {}
  };

  const copyCoupon = async (promo: any) => {
    if (promo.couponCode) {
      navigator.clipboard?.writeText(promo.couponCode);
    }
    try {
      await apiRequest(`/business/promotions/${promo.id}/click`, { method: 'POST' });
    } catch {}
    pushToast(
      promo.couponCode ? `Copied coupon code ${promo.couponCode}!` : 'Offer activated!'
    );
  };

  const toggleBizBookmark = async (bizId: string) => {
    try {
      const res = await apiRequest<{ isBookmarked: boolean }>('/academics/bookmarks/toggle', {
        method: 'POST',
        body: JSON.stringify({ targetType: 'BUSINESS', targetId: bizId }),
      });
      setBusinesses((prev) => prev.map((b) => (b.id === bizId ? { ...b, isBookmarked: res.isBookmarked } : b)));
      pushToast(res.isBookmarked ? 'Business saved!' : 'Removed from bookmarks', 'info');
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleFollowClub = async (clubId: string) => {
    try {
      const res = await apiRequest<{ following: boolean }>(`/campus/clubs/${clubId}/follow`, {
        method: 'POST',
      });
      pushToast(res.following ? 'Now following club!' : 'Unfollowed club', 'info');
      loadClubs();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleJoinClub = async (clubId: string) => {
    try {
      await apiRequest(`/campus/clubs/${clubId}/join`, { method: 'POST' });
      pushToast('Membership request sent to club coordinators!');
      loadClubs();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl border-2 border-[#E6DEC9] bg-white p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="editorial-pill bg-[#E0E7FF] text-[#312E81]">
              <Globe className="h-3.5 w-3.5" /> Beyond the Academic Feed
            </span>
            <h1 className="font-editorial mt-2 text-2xl font-extrabold text-[#162238] sm:text-3xl">
              Discover Businesses, Clubs & Champions
            </h1>
            <p className="mt-1 text-sm text-[#51607A]">
              Explore local businesses shared across ALL colleges, discover campus clubs, and celebrate top contributors.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'businesses' as const, label: 'Shared Businesses', icon: Store, bg: 'bg-[#4F46E5]' },
              { id: 'clubs' as const, label: 'College Clubs', icon: Users, bg: 'bg-[#F05D43]' },
              { id: 'leaderboard' as const, label: 'Karma Leaders', icon: Trophy, bg: 'bg-[#F59E0B]' },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => switchTab(t.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                    tab === t.id ? `${t.bg} text-white shadow-sm` : 'bg-[#F4EDE2] text-[#51607A]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* SHARED BUSINESS DIRECTORY (PLATFORM-WIDE) */}
      {tab === 'businesses' && (
        <div className="space-y-4">
          <div className="editorial-card space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#312E81]">
              <span className="inline-flex items-center gap-1.5 font-extrabold">
                <Compass className="h-4 w-4 text-[#4F46E5]" />
                Platform-Wide Directory: Visible across every institution, filtered by city, locality & category.
              </span>
              <label className="inline-flex cursor-pointer items-center gap-2 font-bold text-[#162238]">
                <input
                  type="checkbox"
                  checked={withOffersOnly}
                  onChange={(e) => setWithOffersOnly(e.target.checked)}
                  className="h-4 w-4 accent-[#4F46E5]"
                />
                Active Student Deals Only
              </label>
            </div>

            <div className="grid gap-3 md:grid-cols-12">
              <div className="relative md:col-span-5">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#51607A]" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadBusinesses()}
                  placeholder="Search cafes, print shops, hostels, coupons..."
                  className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] py-2.5 pl-10 pr-4 text-sm"
                />
              </div>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm font-semibold md:col-span-3"
              >
                <option value="ALL">All Cities</option>
                {facets.cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm font-semibold md:col-span-3"
              >
                <option value="ALL">All Localities</option>
                {facets.localities.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <button
                onClick={loadBusinesses}
                className="rounded-xl bg-[#4F46E5] px-4 py-2.5 text-sm font-bold text-white md:col-span-1"
              >
                Go
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {BIZ_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    category === cat ? 'bg-[#162238] text-white' : 'bg-[#F4EDE2] text-[#51607A]'
                  }`}
                >
                  {cat === 'ALL' ? 'All Services' : cat}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="h-48 animate-pulse rounded-2xl bg-white/70" />
          ) : businesses.length === 0 ? (
            <EmptyStateArt accent="#4F46E5" label="No businesses matched those filters." />
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {businesses.map((biz) => (
                <article key={biz.id} className="editorial-card editorial-card-interactive overflow-hidden flex flex-col justify-between">
                  <div>
                    <div
                      className="flex items-center justify-between px-5 py-3 text-xs font-extrabold text-white"
                      style={{ backgroundColor: biz.bannerColor || '#4F46E5' }}
                    >
                      <span>{biz.category}</span>
                      <div className="flex items-center gap-2">
                        {biz.isSponsored && (
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold text-[#162238]">
                            Sponsored Placement
                          </span>
                        )}
                        {biz.verificationStatus === 'VERIFIED' && (
                          <span className="inline-flex items-center gap-1">
                            <ShieldCheck className="h-3.5 w-3.5" /> Verified
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-5">
                      <h3 className="font-editorial text-xl font-bold text-[#162238]">{biz.businessName}</h3>
                      <p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-[#51607A]">
                        <MapPin className="h-3.5 w-3.5 text-[#4F46E5]" /> {biz.locality}, {biz.city} ·{' '}
                        <Clock className="ml-1 h-3.5 w-3.5" /> {biz.operatingHours}
                      </p>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#51607A]">{biz.description}</p>

                      {biz.promotions?.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {biz.promotions.map((p: any) => (
                            <div
                              key={p.id}
                              className="flex items-center justify-between gap-2 rounded-xl border border-[#F59E0B]/40 bg-[#FEF3C7]/60 p-3"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <Tag className="h-3.5 w-3.5 shrink-0 text-[#B45309]" />
                                  <span className="truncate text-xs font-extrabold text-[#78350F]">{p.title}</span>
                                  {p.isSponsored && (
                                    <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#B45309]">
                                      Featured
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-[11px] text-[#92400E]">
                                  Expires {new Date(p.expiresAt).toLocaleDateString()}
                                </p>
                              </div>
                              {p.couponCode && (
                                <button
                                  onClick={() => copyCoupon(p)}
                                  className="font-code inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#162238] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#4F46E5]"
                                >
                                  <Copy className="h-3 w-3" /> {p.couponCode}
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#F0E9DA] bg-[#FAF6EE]/60 px-5 py-3">
                    <button
                      onClick={() => openBusinessModal(biz)}
                      className="rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#4338CA]"
                    >
                      View Details & Directions
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => toggleBizBookmark(biz.id)}
                        className={`rounded-lg p-1.5 ${
                          biz.isBookmarked ? 'bg-[#FEF3C7] text-[#D97706]' : 'text-[#51607A]'
                        }`}
                      >
                        <Bookmark className="h-4 w-4" fill={biz.isBookmarked ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        onClick={() =>
                          setReportTarget({ type: 'BUSINESS', id: biz.id, title: biz.businessName })
                        }
                        className="rounded-lg p-1.5 text-[#51607A] hover:text-[#C83D24]"
                      >
                        <Flag className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* COLLEGE CLUBS TAB */}
      {tab === 'clubs' && (
        <div className="grid gap-5 md:grid-cols-2">
          {clubs.length === 0 ? (
            <div className="md:col-span-2">
              <EmptyStateArt accent="#F05D43" label="No verified clubs listed for this college yet." />
            </div>
          ) : (
            clubs.map((club) => {
              const myMem = club.myMembership;
              return (
                <article key={club.id} className="editorial-card overflow-hidden flex flex-col justify-between">
                  <div>
                    <div
                      className="flex items-center justify-between px-5 py-3 text-xs font-extrabold text-white"
                      style={{ backgroundColor: club.bannerColor || '#F05D43' }}
                    >
                      <span>{club.category}</span>
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5" /> Verified Club · {club.college?.shortName}
                      </span>
                    </div>
                    <div className="p-5">
                      <h3 className="font-editorial text-xl font-bold text-[#162238]">{club.name}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#51607A]">{club.description}</p>
                      <div className="mt-3 flex flex-wrap gap-3 text-xs font-bold text-[#51607A]">
                        <span>{club._count?.members || 0} followers & members</span>
                        <span>· {club._count?.events || 0} events</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0E9DA] bg-[#FAF6EE]/60 px-5 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleFollowClub(club.id)}
                        className={`rounded-xl px-3.5 py-2 text-xs font-extrabold ${
                          myMem
                            ? 'border border-[#0E9F87] bg-[#CCFBF1] text-[#065F4F]'
                            : 'bg-[#162238] text-white'
                        }`}
                      >
                        {myMem ? `Connected (${myMem.clubRole})` : 'Follow Club'}
                      </button>
                      {(!myMem || myMem.clubRole === 'FOLLOWER') && (
                        <button
                          onClick={() => handleJoinClub(club.id)}
                          className="rounded-xl border border-[#F05D43] bg-white px-3.5 py-2 text-xs font-extrabold text-[#C83D24] hover:bg-[#FFE4DE]"
                        >
                          Request Membership
                        </button>
                      )}
                    </div>
                    <button
                      onClick={() => setReportTarget({ type: 'CLUB', id: club.id, title: club.name })}
                      className="rounded-lg p-1.5 text-[#51607A] hover:text-[#C83D24]"
                    >
                      <Flag className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* KARMA LEADERBOARD TAB */}
      {tab === 'leaderboard' && (
        <div className="editorial-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E6DEC9] bg-[#FEF3C7]/60 px-6 py-4">
            <div>
              <h2 className="font-editorial text-xl font-bold text-[#162238]">
                {user?.studentProfile?.college?.shortName || 'College'} Contribution Leaderboard
              </h2>
              <p className="text-xs text-[#78350F]">
                Privacy-respecting rankings based on helpful notes, peer upvotes, and resolved Lost & Found items.
              </p>
            </div>
            <Trophy className="h-7 w-7 text-[#D97706]" />
          </div>
          <div className="divide-y divide-[#F0E9DA]">
            {leaders.map((l) => (
              <div key={l.userId} className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                <div className="flex items-center gap-4">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl font-editorial text-base font-extrabold ${
                      l.rank === 1
                        ? 'bg-[#F59E0B] text-white'
                        : l.rank === 2
                          ? 'bg-[#CBD5E1] text-[#162238]'
                          : l.rank === 3
                            ? 'bg-[#FED7AA] text-[#9A3412]'
                            : 'bg-[#F4EDE2] text-[#51607A]'
                    }`}
                  >
                    #{l.rank}
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-[#162238]">
                      {l.fullName} {l.userId === user?.id && <span className="text-[#0E9F87]">(You)</span>}
                    </p>
                    <p className="text-xs text-[#51607A]">
                      {l.branchCode} · Sem {l.semester} · {l.karmaLevel}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="hidden flex-wrap gap-1 sm:flex">
                    {l.badges?.slice(0, 3).map((b: any) => (
                      <span
                        key={b.id}
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                        style={{ backgroundColor: b.color }}
                      >
                        <Award className="h-3 w-3" /> {b.name}
                      </span>
                    ))}
                  </div>
                  <span className="editorial-pill bg-[#FEF3C7] text-[#92400E]">
                    <Sparkles className="h-3.5 w-3.5" /> {l.karmaPoints}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Business Details Modal */}
      {selectedBiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#162238]/50 p-4">
          <div className="editorial-card w-full max-w-lg overflow-hidden">
            <div
              className="flex items-center justify-between px-6 py-4 text-white"
              style={{ backgroundColor: selectedBiz.bannerColor || '#4F46E5' }}
            >
              <div>
                <span className="text-xs font-bold opacity-90">{selectedBiz.category}</span>
                <h3 className="font-editorial text-xl font-bold">{selectedBiz.businessName}</h3>
              </div>
              <button onClick={() => setSelectedBiz(null)} className="rounded-lg p-1 hover:bg-white/20">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 p-6">
              <p className="text-sm leading-relaxed text-[#51607A]">{selectedBiz.description}</p>
              <div className="space-y-2 rounded-2xl bg-[#FCF9F4] p-4 text-xs text-[#162238]">
                <p className="flex items-center gap-2 font-semibold">
                  <MapPin className="h-4 w-4 text-[#4F46E5]" /> {selectedBiz.address}, {selectedBiz.locality},{' '}
                  {selectedBiz.city}
                </p>
                <p className="flex items-center gap-2 font-semibold">
                  <Clock className="h-4 w-4 text-[#0E9F87]" /> Hours: {selectedBiz.operatingHours}
                </p>
                <p className="flex items-center gap-2 font-semibold">
                  <Phone className="h-4 w-4 text-[#F05D43]" /> {selectedBiz.contactPhone} · {selectedBiz.contactEmail}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(
                    `${selectedBiz.businessName} ${selectedBiz.address} ${selectedBiz.city}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#162238] px-4 py-2.5 text-xs font-extrabold text-white"
                >
                  <MapPin className="h-3.5 w-3.5" /> Open Directions <ExternalLink className="h-3 w-3" />
                </a>
                {selectedBiz.websiteUrl && (
                  <a
                    href={selectedBiz.websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD5C3] px-4 py-2.5 text-xs font-bold text-[#162238]"
                  >
                    Website <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {reportTarget && (
        <ReportModal
          targetType={reportTarget.type}
          targetId={reportTarget.id}
          targetTitle={reportTarget.title}
          onClose={() => setReportTarget(null)}
        />
      )}
    </div>
  );
}
