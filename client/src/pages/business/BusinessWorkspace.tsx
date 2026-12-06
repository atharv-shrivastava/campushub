import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Eye,
  Globe,
  Plus,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';

const PLANS = [
  {
    tier: 'FREE' as const,
    name: 'Free Listing',
    tagline: 'Essential shared directory presence',
    maxOffers: 1,
    color: 'border-[#E6DEC9] bg-white',
    features: ['Basic public profile', 'Shared across all colleges', '1 active student offer'],
  },
  {
    tier: 'PLUS' as const,
    name: 'Business Plus',
    tagline: 'Stronger discovery & multiple offers',
    maxOffers: 4,
    color: 'border-[#4F46E5] bg-[#EEF2FF]/50',
    features: ['Enhanced profile & gallery', 'Up to 4 active student deals', 'Engagement analytics'],
  },
  {
    tier: 'PREMIUM' as const,
    name: 'Business Premium',
    tagline: 'Sustained visibility & sponsored slots',
    maxOffers: 12,
    color: 'border-[#F59E0B] bg-[#FEF3C7]/45',
    features: ['Sponsored directory highlight', 'Up to 12 active promotions', 'Priority support & full metrics'],
  },
];

export function BusinessWorkspace({ section }: { section: 'overview' | 'listing' | 'promotions' | 'insights' | 'profile' }) {
  const { pushToast, refreshUser } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [listingForm, setListingForm] = useState<any>({});
  const [promoForm, setPromoForm] = useState({
    title: '',
    description: '',
    promoType: 'Student Offer',
    couponCode: '',
    terms: 'Valid with student ID at checkout.',
    expiresAt: new Date(Date.now() + 21 * 24 * 3600 * 1000).toISOString().slice(0, 10),
    isFeatured: false,
    isSponsored: false,
  });

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/business/workspace');
      setData(res);
      setListingForm({
        businessName: res.business.businessName,
        category: res.business.category,
        description: res.business.description,
        address: res.business.address,
        city: res.business.city,
        locality: res.business.locality,
        contactPhone: res.business.contactPhone,
        contactEmail: res.business.contactEmail,
        operatingHours: res.business.operatingHours,
        websiteUrl: res.business.websiteUrl || '',
        bannerColor: res.business.bannerColor,
        isVisible: res.business.isVisible,
      });
    } catch (err: any) {
      pushToast(err.message || 'Failed to load business workspace', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [section]);

  if (loading || !data) {
    return <div className="h-64 animate-pulse rounded-3xl bg-white/70" />;
  }

  const { business, analytics } = data;
  const planTier = business.subscription?.planTier || 'FREE';

  const handleSaveListing = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/business/listing', { method: 'PATCH', body: JSON.stringify(listingForm) });
      await refreshUser();
      pushToast('Shared directory listing updated!');
      loadWorkspace();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/business/promotions', { method: 'POST', body: JSON.stringify(promoForm) });
      pushToast('Promotion published to all CampusHub students!');
      setPromoForm({
        title: '',
        description: '',
        promoType: 'Student Offer',
        couponCode: '',
        terms: 'Valid with student ID at checkout.',
        expiresAt: new Date(Date.now() + 21 * 24 * 3600 * 1000).toISOString().slice(0, 10),
        isFeatured: false,
        isSponsored: false,
      });
      loadWorkspace();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const togglePromo = async (id: string, isActive: boolean) => {
    await apiRequest(`/business/promotions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !isActive }),
    });
    pushToast(isActive ? 'Offer paused' : 'Offer activated', 'info');
    loadWorkspace();
  };

  const changePlan = async (tier: 'FREE' | 'PLUS' | 'PREMIUM') => {
    try {
      await apiRequest('/business/subscription', {
        method: 'POST',
        body: JSON.stringify({ planTier: tier }),
      });
      await refreshUser();
      pushToast(`Switched to ${tier} plan!`);
      loadWorkspace();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const maxBar = Math.max(...analytics.weeklyTrend.map((d: any) => d.views), 1);

  return (
    <div className="space-y-6">
      {/* Business Header */}
      <div className="editorial-card overflow-hidden">
        <div className="h-3 w-full" style={{ backgroundColor: business.bannerColor || '#4F46E5' }} />
        <div className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="editorial-pill bg-[#E0E7FF] text-[#312E81]">
                <Globe className="h-3.5 w-3.5" /> Platform-Wide Shared Listing
              </span>
              <span className="editorial-pill bg-[#CCFBF1] text-[#065F4F]">
                <ShieldCheck className="h-3.5 w-3.5" /> {business.verificationStatus}
              </span>
              <span className="editorial-pill bg-[#FEF3C7] text-[#92400E]">
                <Crown className="h-3.5 w-3.5" /> {planTier} Plan
              </span>
            </div>
            <h1 className="font-editorial mt-2 text-2xl font-extrabold text-[#162238] sm:text-3xl">
              {business.businessName}
            </h1>
            <p className="mt-1 text-sm text-[#51607A]">
              {business.category} · {business.locality}, {business.city}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E6DEC9] bg-[#FCF9F4] px-4 py-3 text-right">
            <p className="text-xs font-bold text-[#51607A]">Visibility Across All Colleges</p>
            <p className="font-editorial text-lg font-extrabold text-[#4F46E5]">
              {business.isVisible ? 'Live in Directory' : 'Hidden'}
            </p>
          </div>
        </div>
      </div>

      {/* OVERVIEW */}
      {section === 'overview' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Listing Views', value: analytics.viewsCount, icon: Eye, color: 'bg-[#E0E7FF] text-[#312E81]' },
            { label: 'Profile Visits', value: analytics.profileVisitsCount, icon: Store, color: 'bg-[#CCFBF1] text-[#065F4F]' },
            { label: 'Active Student Offers', value: analytics.activeOffersCount, icon: Tag, color: 'bg-[#FEF3C7] text-[#92400E]' },
            { label: 'Coupon & Offer Clicks', value: analytics.totalOfferClicks, icon: TrendingUp, color: 'bg-[#FAE8FF] text-[#86198F]' },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="editorial-card p-5">
                <span className={`editorial-pill ${stat.color}`}>
                  <Icon className="h-3.5 w-3.5" /> {stat.label}
                </span>
                <p className="font-editorial mt-3 text-3xl font-extrabold text-[#162238]">{stat.value}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* LISTING MANAGEMENT */}
      {section === 'listing' && (
        <form onSubmit={handleSaveListing} className="editorial-card max-w-3xl space-y-4 p-6">
          <h2 className="font-editorial text-xl font-bold text-[#162238]">Edit Shared Directory Listing</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              value={listingForm.businessName || ''}
              onChange={(e) => setListingForm({ ...listingForm, businessName: e.target.value })}
              placeholder="Business Name"
              className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm"
            />
            <select
              value={listingForm.category || ''}
              onChange={(e) => setListingForm({ ...listingForm, category: e.target.value })}
              className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm"
            >
              <option>Cafes & Restaurants</option>
              <option>Stationery & Printing</option>
              <option>Bookstores</option>
              <option>Coaching & Education</option>
              <option>Hostels & Accommodation</option>
              <option>Electronics & Accessories</option>
              <option>Gyms & Fitness</option>
            </select>
            <input
              required
              value={listingForm.city || ''}
              onChange={(e) => setListingForm({ ...listingForm, city: e.target.value })}
              placeholder="City"
              className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm"
            />
            <input
              required
              value={listingForm.locality || ''}
              onChange={(e) => setListingForm({ ...listingForm, locality: e.target.value })}
              placeholder="Locality"
              className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm"
            />
            <input
              required
              value={listingForm.address || ''}
              onChange={(e) => setListingForm({ ...listingForm, address: e.target.value })}
              placeholder="Full Street Address"
              className="sm:col-span-2 rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm"
            />
            <input
              value={listingForm.operatingHours || ''}
              onChange={(e) => setListingForm({ ...listingForm, operatingHours: e.target.value })}
              placeholder="Operating Hours"
              className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm"
            />
            <input
              value={listingForm.contactPhone || ''}
              onChange={(e) => setListingForm({ ...listingForm, contactPhone: e.target.value })}
              placeholder="Contact Phone"
              className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm"
            />
          </div>
          <textarea
            rows={3}
            value={listingForm.description || ''}
            onChange={(e) => setListingForm({ ...listingForm, description: e.target.value })}
            className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] p-3 text-sm"
          />
          <label className="flex items-center gap-2 text-xs font-bold text-[#162238]">
            <input
              type="checkbox"
              checked={listingForm.isVisible ?? true}
              onChange={(e) => setListingForm({ ...listingForm, isVisible: e.target.checked })}
              className="h-4 w-4 accent-[#4F46E5]"
            />
            Publicly visible in CampusHub shared business directory
          </label>
          <button type="submit" className="rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-extrabold text-white">
            Save Listing Changes
          </button>
        </form>
      )}

      {/* PROMOTIONS & OFFERS */}
      {section === 'promotions' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleCreatePromo} className="editorial-card space-y-3 p-6 lg:col-span-5">
            <h2 className="font-editorial flex items-center gap-2 text-lg font-bold text-[#162238]">
              <Plus className="h-5 w-5 text-[#4F46E5]" /> Launch Student Offer
            </h2>
            <p className="text-xs text-[#51607A]">
              Active allowance: {analytics.activeOffersCount} / {business.subscription?.maxOffers || 1} ({planTier} plan)
            </p>
            <input
              required
              value={promoForm.title}
              onChange={(e) => setPromoForm({ ...promoForm, title: e.target.value })}
              placeholder="Offer Headline (e.g. 20% Off Coffee)"
              className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={promoForm.promoType}
                onChange={(e) => setPromoForm({ ...promoForm, promoType: e.target.value })}
                className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              >
                <option>Student Offer</option>
                <option>Discount</option>
                <option>Limited-Time Deal</option>
                <option>Seasonal Promotion</option>
              </select>
              <input
                value={promoForm.couponCode}
                onChange={(e) => setPromoForm({ ...promoForm, couponCode: e.target.value.toUpperCase() })}
                placeholder="Coupon (e.g. STUDY20)"
                className="font-code rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
            </div>
            <input
              type="date"
              required
              value={promoForm.expiresAt}
              onChange={(e) => setPromoForm({ ...promoForm, expiresAt: e.target.value })}
              className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
            />
            <textarea
              required
              rows={3}
              value={promoForm.description}
              onChange={(e) => setPromoForm({ ...promoForm, description: e.target.value })}
              placeholder="Describe the discount & eligibility..."
              className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] p-2.5 text-sm"
            />
            <label className="flex items-center gap-2 text-xs font-bold text-[#162238]">
              <input
                type="checkbox"
                checked={promoForm.isSponsored}
                onChange={(e) => setPromoForm({ ...promoForm, isSponsored: e.target.checked })}
                className="h-4 w-4 accent-[#4F46E5]"
              />
              Mark as Sponsored / Featured Offer (clearly labelled in directory)
            </label>
            <button type="submit" className="w-full rounded-xl bg-[#4F46E5] py-2.5 text-sm font-extrabold text-white">
              Publish Offer
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-editorial text-lg font-bold text-[#162238]">Your Offers & Promotions</h2>
            {business.promotions.map((p: any) => (
              <div key={p.id} className="editorial-card flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="editorial-pill bg-[#E0E7FF] text-[#312E81]">{p.promoType}</span>
                    {p.couponCode && (
                      <span className="font-code rounded bg-[#162238] px-2 py-0.5 text-xs font-bold text-white">
                        {p.couponCode}
                      </span>
                    )}
                    {p.isSponsored && (
                      <span className="editorial-pill bg-[#FEF3C7] text-[#92400E]">Sponsored</span>
                    )}
                  </div>
                  <h3 className="mt-1.5 font-bold text-[#162238]">{p.title}</h3>
                  <p className="text-xs text-[#51607A]">
                    {p.clicksCount} clicks · Expires {new Date(p.expiresAt).toLocaleDateString()}
                  </p>
                </div>
                <button
                  onClick={() => togglePromo(p.id, p.isActive)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                    p.isActive ? 'bg-[#CCFBF1] text-[#065F4F]' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {p.isActive ? 'Active (Pause)' : 'Paused (Enable)'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* INSIGHTS & SUBSCRIPTION TIERS */}
      {section === 'insights' && (
        <div className="space-y-6">
          <div className="editorial-card p-6">
            <h2 className="font-editorial mb-4 flex items-center gap-2 text-lg font-bold text-[#162238]">
              <Sparkles className="h-5 w-5 text-[#4F46E5]" /> 7-Day Listing Discovery Reach
            </h2>
            <div className="flex h-44 items-end gap-3 pt-4">
              {analytics.weeklyTrend.map((d: any) => (
                <div key={d.day} className="flex flex-1 flex-col items-center gap-2">
                  <span className="font-code text-xs font-bold text-[#4F46E5]">{d.views}</span>
                  <div className="w-full max-w-[44px] rounded-t-xl bg-[#E0E7FF] p-0.5">
                    <div
                      className="w-full rounded-t-lg bg-[#4F46E5] transition-all"
                      style={{ height: `${Math.max(16, Math.round((d.views / maxBar) * 110))}px` }}
                    />
                  </div>
                  <span className="text-xs font-bold text-[#51607A]">{d.day}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {PLANS.map((pl) => {
              const current = planTier === pl.tier;
              return (
                <div key={pl.tier} className={`editorial-card border-2 p-5 ${pl.color}`}>
                  <div className="flex items-center justify-between">
                    <h3 className="font-editorial text-lg font-bold text-[#162238]">{pl.name}</h3>
                    {current && <span className="editorial-pill bg-[#162238] text-white">Current</span>}
                  </div>
                  <p className="mt-1 text-xs text-[#51607A]">{pl.tagline}</p>
                  <ul className="mt-4 space-y-2 text-xs font-semibold text-[#162238]">
                    {pl.features.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-[#0E9F87]" /> {f}
                      </li>
                    ))}
                  </ul>
                  <button
                    disabled={current}
                    onClick={() => changePlan(pl.tier)}
                    className="mt-5 w-full rounded-xl bg-[#162238] py-2.5 text-xs font-extrabold text-white disabled:opacity-45"
                  >
                    {current ? 'Active Plan' : `Switch to ${pl.name}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PROFILE */}
      {section === 'profile' && (
        <div className="editorial-card max-w-xl space-y-3 p-6">
          <h2 className="font-editorial text-xl font-bold text-[#162238]">Business Representative Account</h2>
          <p className="text-sm text-[#51607A]">
            Representative: <strong>{business.representativeInfo || 'Verified Owner'}</strong>
          </p>
          <p className="text-sm text-[#51607A]">
            Contact Email: <strong>{business.contactEmail}</strong>
          </p>
          <p className="text-sm text-[#51607A]">
            Directory Verification: <strong>{business.verificationStatus}</strong>
          </p>
          <div className="rounded-xl bg-[#EEF2FF] p-3.5 text-xs text-[#312E81]">
            Note: Student personal data is never sold or shared with businesses. All offer discovery happens anonymously inside the shared directory.
          </div>
        </div>
      )}
    </div>
  );
}
