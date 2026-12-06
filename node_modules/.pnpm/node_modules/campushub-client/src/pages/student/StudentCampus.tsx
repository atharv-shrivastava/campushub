import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Archive,
  Bookmark,
  Calendar,
  CheckCircle2,
  Flag,
  HelpCircle,
  MapPin,
  Megaphone,
  MessageSquare,
  Plus,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Vote,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';
import { EmptyStateArt } from '../../components/CampusIllustrations';
import { ReportModal } from '../../components/ReportModal';
import type { PollItem } from '../../types';

type CampusTab = 'events' | 'announcements' | 'lost-found' | 'discussions';

const DISCUSSION_SPACES = [
  'ALL',
  'Academics',
  'Programming and Technology',
  'Placements',
  'Internships',
  'College Life',
  'Events',
  'General Discussions',
];

export function StudentCampus() {
  const { user, refreshUser, pushToast } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as CampusTab) || 'events';
  const [tab, setTab] = useState<CampusTab>(initialTab);

  // Data states
  const [events, setEvents] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [lostItems, setLostItems] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [polls, setPolls] = useState<PollItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [eventTimeframe, setEventTimeframe] = useState<'upcoming' | 'past'>('upcoming');
  const [eventCat, setEventCat] = useState('ALL');
  const [showExpired, setShowExpired] = useState(false);
  const [lfFilter, setLfFilter] = useState<'ALL' | 'LOST' | 'FOUND'>('ALL');
  const [lfSearch, setLfSearch] = useState('');
  const [spaceFilter, setSpaceFilter] = useState('ALL');

  // Modals
  const [reportTarget, setReportTarget] = useState<{
    type: 'EVENT' | 'ANNOUNCEMENT' | 'LOST_FOUND' | 'POST';
    id: string;
    title: string;
  } | null>(null);
  const [claimTarget, setClaimTarget] = useState<any | null>(null);
  const [claimMsg, setClaimMsg] = useState('');
  const [claimAnswer, setClaimAnswer] = useState('');
  const [newLfOpen, setNewLfOpen] = useState(false);
  const [lfForm, setLfForm] = useState({
    listingType: 'LOST' as 'LOST' | 'FOUND',
    itemName: '',
    category: 'Electronics',
    description: '',
    location: '',
    dateOccurred: new Date().toISOString().slice(0, 10),
    contactPreference: 'IN_APP' as 'IN_APP' | 'CAMPUS_DESK' | 'EMAIL_RELAY',
    verificationPrompt: '',
  });
  const [newPostOpen, setNewPostOpen] = useState(false);
  const [postForm, setPostForm] = useState({
    space: 'Academics',
    title: '',
    body: '',
    tagsText: '',
  });
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [newPollOpen, setNewPollOpen] = useState(false);
  const [pollForm, setPollForm] = useState({
    question: '',
    opt1: '',
    opt2: '',
    opt3: '',
    days: 5,
  });

  const switchTab = (next: CampusTab) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const loadData = async () => {
    setLoading(true);
    try {
      if (tab === 'events') {
        const res = await apiRequest<{ events: any[] }>(
          `/campus/events?timeframe=${eventTimeframe}&category=${encodeURIComponent(eventCat)}`
        );
        setEvents(res.events);
      } else if (tab === 'announcements') {
        const res = await apiRequest<{ announcements: any[] }>(
          `/campus/announcements?includeExpired=${showExpired}`
        );
        setAnnouncements(res.announcements);
      } else if (tab === 'lost-found') {
        const res = await apiRequest<{ items: any[] }>(
          `/campus/lost-found?listingType=${lfFilter}&q=${encodeURIComponent(lfSearch)}`
        );
        setLostItems(res.items);
      } else {
        const [discRes, pollRes] = await Promise.all([
          apiRequest<{ posts: any[] }>(`/campus/discussions?space=${encodeURIComponent(spaceFilter)}`),
          apiRequest<{ polls: PollItem[] }>('/campus/polls'),
        ]);
        setPosts(discRes.posts);
        setPolls(pollRes.polls);
      }
    } catch (err: any) {
      pushToast(err.message || 'Failed to load campus data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [tab, eventTimeframe, eventCat, showExpired, lfFilter, spaceFilter, user?.studentProfile?.collegeId]);

  const toggleBookmark = async (targetType: 'EVENT' | 'ANNOUNCEMENT' | 'POST', targetId: string) => {
    try {
      const res = await apiRequest<{ isBookmarked: boolean }>('/academics/bookmarks/toggle', {
        method: 'POST',
        body: JSON.stringify({ targetType, targetId }),
      });
      if (targetType === 'EVENT') {
        setEvents((prev) => prev.map((e) => (e.id === targetId ? { ...e, isBookmarked: res.isBookmarked } : e)));
      } else if (targetType === 'ANNOUNCEMENT') {
        setAnnouncements((prev) =>
          prev.map((a) => (a.id === targetId ? { ...a, isBookmarked: res.isBookmarked } : a))
        );
      } else {
        setPosts((prev) => prev.map((p) => (p.id === targetId ? { ...p, isBookmarked: res.isBookmarked } : p)));
      }
      pushToast(res.isBookmarked ? 'Bookmarked!' : 'Removed bookmark', 'info');
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleRsvp = async (ev: any) => {
    try {
      const res = await apiRequest<{ registered: boolean }>(`/campus/events/${ev.id}/register`, {
        method: 'POST',
      });
      pushToast(res.registered ? `Registered for ${ev.title}!` : 'Registration cancelled', 'info');
      loadData();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleCreateLf = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/campus/lost-found', {
        method: 'POST',
        body: JSON.stringify(lfForm),
      });
      pushToast('Lost & Found post published to your college feed');
      setNewLfOpen(false);
      setLfForm({
        listingType: 'LOST',
        itemName: '',
        category: 'Electronics',
        description: '',
        location: '',
        dateOccurred: new Date().toISOString().slice(0, 10),
        contactPreference: 'IN_APP',
        verificationPrompt: '',
      });
      loadData();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimTarget) return;
    try {
      await apiRequest(`/campus/lost-found/${claimTarget.id}/claim`, {
        method: 'POST',
        body: JSON.stringify({ message: claimMsg, verificationAnswer: claimAnswer }),
      });
      pushToast('Safe claim submitted! Poster will verify your answer.');
      setClaimTarget(null);
      setClaimMsg('');
      setClaimAnswer('');
      loadData();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleResolveLf = async (id: string) => {
    try {
      await apiRequest(`/campus/lost-found/${id}/resolve`, { method: 'PATCH' });
      pushToast('Item marked resolved! +5 Karma awarded.');
      await refreshUser();
      loadData();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const tags = postForm.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 5);
      await apiRequest('/campus/discussions', {
        method: 'POST',
        body: JSON.stringify({
          space: postForm.space,
          title: postForm.title,
          body: postForm.body,
          tags,
        }),
      });
      pushToast('Discussion posted!');
      setNewPostOpen(false);
      setPostForm({ space: 'Academics', title: '', body: '', tagsText: '' });
      loadData();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleUpvotePost = async (id: string) => {
    try {
      const res = await apiRequest<{ hasUpvoted: boolean; upvotesCount: number }>(
        `/campus/discussions/${id}/upvote`,
        { method: 'POST' }
      );
      setPosts((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, hasUpvoted: res.hasUpvoted, upvotesCount: res.upvotesCount } : p
        )
      );
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleAddComment = async (postId: string) => {
    const body = (replyText[postId] || '').trim();
    if (!body) return;
    try {
      await apiRequest(`/campus/discussions/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      });
      setReplyText((prev) => ({ ...prev, [postId]: '' }));
      pushToast('Reply added');
      loadData();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleAcceptAnswer = async (commentId: string) => {
    try {
      await apiRequest(`/campus/comments/${commentId}/accept`, { method: 'POST' });
      pushToast('Accepted as helpful answer (+5 Karma to helper)!');
      loadData();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleVotePoll = async (pollId: string, optionId: string) => {
    try {
      const res = await apiRequest<{ poll: PollItem }>(`/campus/polls/${pollId}/vote`, {
        method: 'POST',
        body: JSON.stringify({ optionId }),
      });
      setPolls((prev) => prev.map((p) => (p.id === pollId ? res.poll : p)));
      pushToast('Vote recorded!');
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const options = [pollForm.opt1, pollForm.opt2, pollForm.opt3].map((s) => s.trim()).filter(Boolean);
    if (options.length < 2) {
      pushToast('Provide at least 2 poll options', 'error');
      return;
    }
    try {
      await apiRequest('/campus/polls', {
        method: 'POST',
        body: JSON.stringify({
          question: pollForm.question,
          options,
          closesAt: new Date(Date.now() + pollForm.days * 24 * 3600 * 1000).toISOString(),
          showResultsBeforeEnd: true,
        }),
      });
      pushToast('Poll launched!');
      setNewPollOpen(false);
      setPollForm({ question: '', opt1: '', opt2: '', opt3: '', days: 5 });
      loadData();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const sp = user?.studentProfile;

  return (
    <div className="space-y-6">
      {/* Header & College Isolation Indicator */}
      <div className="rounded-3xl border-2 border-[#E6DEC9] bg-white p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="editorial-pill bg-[#FFE4DE] text-[#9A2B17]">
              College-Specific Campus Feed · {sp?.college?.shortName || 'Your College'}
            </span>
            <h1 className="font-editorial mt-2 text-2xl font-extrabold text-[#162238] sm:text-3xl">
              Campus Pulse & Community
            </h1>
            <p className="mt-1 text-sm text-[#51607A]">
              Events, official notices, verified Lost & Found, discussions, and live polls separated by college.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'events' as const, label: 'Events', icon: Calendar, color: 'bg-[#F05D43]' },
              { id: 'announcements' as const, label: 'Notices', icon: Megaphone, color: 'bg-[#0E9F87]' },
              { id: 'lost-found' as const, label: 'Lost & Found', icon: HelpCircle, color: 'bg-[#F59E0B]' },
              { id: 'discussions' as const, label: 'Community & Polls', icon: MessageSquare, color: 'bg-[#C026D3]' },
            ].map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => switchTab(t.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                    active ? `${t.color} text-white shadow-sm` : 'bg-[#F4EDE2] text-[#51607A] hover:text-[#162238]'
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

      {/* EVENTS TAB */}
      {tab === 'events' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {['ALL', 'Hackathon', 'Workshop', 'Cultural', 'Seminar', 'Sports'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setEventCat(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    eventCat === cat ? 'bg-[#162238] text-white' : 'bg-white border border-[#E6DEC9] text-[#51607A]'
                  }`}
                >
                  {cat === 'ALL' ? 'All Events' : cat}
                </button>
              ))}
            </div>
            <div className="inline-flex rounded-xl border border-[#E6DEC9] bg-white p-1">
              <button
                onClick={() => setEventTimeframe('upcoming')}
                className={`rounded-lg px-3 py-1 text-xs font-bold ${
                  eventTimeframe === 'upcoming' ? 'bg-[#F05D43] text-white' : 'text-[#51607A]'
                }`}
              >
                Upcoming
              </button>
              <button
                onClick={() => setEventTimeframe('past')}
                className={`rounded-lg px-3 py-1 text-xs font-bold ${
                  eventTimeframe === 'past' ? 'bg-[#162238] text-white' : 'text-[#51607A]'
                }`}
              >
                Past Events
              </button>
            </div>
          </div>

          {loading ? (
            <div className="h-48 animate-pulse rounded-2xl bg-white/70" />
          ) : events.length === 0 ? (
            <EmptyStateArt accent="#F05D43" label="No events match this filter at your college." />
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {events.map((ev) => (
                <article key={ev.id} className="editorial-card overflow-hidden flex flex-col justify-between">
                  <div>
                    <div
                      className="flex items-center justify-between px-5 py-3 text-xs font-extrabold text-white"
                      style={{ backgroundColor: ev.bannerColor || '#F05D43' }}
                    >
                      <span className="flex items-center gap-2">
                        {ev.category}
                        {ev.isSponsored && (
                          <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px]">
                            Sponsored · {ev.sponsorName}
                          </span>
                        )}
                      </span>
                      <span>{new Date(ev.eventDate).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
                    </div>
                    <div className="p-5">
                      <div className="mb-1 flex items-center gap-2 text-xs font-bold text-[#0E9F87]">
                        <span>{ev.club?.name || ev.organiserName}</span>
                        {ev.club?.verificationStatus === 'VERIFIED' && (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <h3 className="font-editorial text-xl font-bold text-[#162238]">{ev.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#51607A]">{ev.description}</p>
                      <div className="mt-3 rounded-xl bg-[#FCF9F4] p-3 text-xs text-[#51607A]">
                        <p className="flex items-center gap-1.5 font-bold text-[#162238]">
                          <MapPin className="h-3.5 w-3.5 text-[#F05D43]" /> {ev.venue}
                        </p>
                        {ev.directions && <p className="mt-0.5 pl-5">{ev.directions}</p>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#F0E9DA] bg-[#FAF6EE]/60 px-5 py-3">
                    <div className="flex items-center gap-2">
                      {ev.status === 'PUBLISHED' && (
                        <button
                          onClick={() => handleRsvp(ev)}
                          className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                            ev.isRegistered
                              ? 'bg-[#CCFBF1] text-[#065F4F] border border-[#0E9F87]'
                              : 'bg-[#162238] text-white hover:bg-[#233454]'
                          }`}
                        >
                          {ev.isRegistered ? 'Registered ✓' : 'Register Now'}
                        </button>
                      )}
                      <span className="text-xs font-bold text-[#51607A]">
                        {ev._count?.registrations || 0} registered
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => toggleBookmark('EVENT', ev.id)}
                        className={`rounded-lg p-1.5 ${
                          ev.isBookmarked ? 'bg-[#FEF3C7] text-[#D97706]' : 'text-[#51607A] hover:bg-white'
                        }`}
                      >
                        <Bookmark className="h-4 w-4" fill={ev.isBookmarked ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(window.location.href);
                          pushToast('Event link copied!', 'info');
                        }}
                        className="rounded-lg p-1.5 text-[#51607A] hover:bg-white"
                      >
                        <Share2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setReportTarget({ type: 'EVENT', id: ev.id, title: ev.title })}
                        className="rounded-lg p-1.5 text-[#51607A] hover:bg-[#FFE4DE] hover:text-[#C83D24]"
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

      {/* ANNOUNCEMENTS TAB */}
      {tab === 'announcements' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-[#51607A]">
              Official announcements from verified college admins & approved clubs
            </p>
            <button
              onClick={() => setShowExpired((s) => !s)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold ${
                showExpired ? 'border-[#162238] bg-[#162238] text-white' : 'border-[#E6DEC9] bg-white text-[#51607A]'
              }`}
            >
              <Archive className="h-3.5 w-3.5" />
              {showExpired ? 'Showing Expired Archive' : 'Show Archived Notices'}
            </button>
          </div>

          {announcements.length === 0 ? (
            <EmptyStateArt accent="#0E9F87" label="No campus announcements right now." />
          ) : (
            <div className="space-y-3">
              {announcements.map((a) => (
                <article
                  key={a.id}
                  className={`editorial-card p-5 ${a.isExpired ? 'opacity-65 bg-[#FAF6EE]' : ''}`}
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`editorial-pill ${
                          a.priority === 'URGENT'
                            ? 'bg-[#FFE4DE] text-[#C83D24]'
                            : a.priority === 'IMPORTANT'
                              ? 'bg-[#FEF3C7] text-[#92400E]'
                              : 'bg-[#CCFBF1] text-[#065F4F]'
                        }`}
                      >
                        {a.priority}
                      </span>
                      <span className="editorial-pill bg-[#F4EDE2] text-[#162238]">{a.category}</span>
                      {a.isOfficial && (
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0E9F87]">
                          <ShieldCheck className="h-4 w-4" /> Verified Official Notice
                        </span>
                      )}
                      {a.isExpired && <span className="editorial-pill bg-slate-200 text-slate-700">Expired</span>}
                    </div>
                    <span className="text-xs text-[#51607A]">
                      {new Date(a.publishedAt).toLocaleDateString()} · {a.club?.name || a.publisher?.fullName}
                    </span>
                  </div>
                  <h3 className="font-editorial text-lg font-bold text-[#162238]">{a.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#51607A]">{a.description}</p>
                  <div className="mt-3 flex items-center justify-end gap-1.5">
                    <button
                      onClick={() => toggleBookmark('ANNOUNCEMENT', a.id)}
                      className={`rounded-lg p-1.5 ${
                        a.isBookmarked ? 'bg-[#FEF3C7] text-[#D97706]' : 'text-[#51607A] hover:bg-[#F4EDE2]'
                      }`}
                    >
                      <Bookmark className="h-4 w-4" fill={a.isBookmarked ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      onClick={() => setReportTarget({ type: 'ANNOUNCEMENT', id: a.id, title: a.title })}
                      className="rounded-lg p-1.5 text-[#51607A] hover:bg-[#FFE4DE] hover:text-[#C83D24]"
                    >
                      <Flag className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* LOST & FOUND TAB */}
      {tab === 'lost-found' && (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              {(['ALL', 'LOST', 'FOUND'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setLfFilter(f)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-extrabold ${
                    lfFilter === f ? 'bg-[#162238] text-white' : 'border border-[#E6DEC9] bg-white text-[#51607A]'
                  }`}
                >
                  {f === 'ALL' ? 'All Items' : f === 'LOST' ? 'Lost Items' : 'Found Items'}
                </button>
              ))}
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#51607A]" />
                <input
                  value={lfSearch}
                  onChange={(e) => setLfSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadData()}
                  placeholder="Search item or spot..."
                  className="rounded-xl border border-[#DFD5C3] bg-white py-1.5 pl-8 pr-3 text-xs"
                />
              </div>
            </div>
            <button
              onClick={() => setNewLfOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F59E0B] px-4 py-2.5 text-xs font-extrabold text-[#162238] shadow-sm hover:bg-[#D97706] hover:text-white"
            >
              <Plus className="h-4 w-4" /> Report Lost / Found Item
            </button>
          </div>

          <div className="rounded-2xl border border-[#F59E0B]/40 bg-[#FEF3C7]/60 px-4 py-3 text-xs text-[#78350F]">
            <strong>Privacy & Ownership Protection:</strong> Contact details are shielded behind a controlled verification challenge. Resolving a verified item earns <strong>+5 Karma</strong>.
          </div>

          {lostItems.length === 0 ? (
            <EmptyStateArt accent="#F59E0B" label="No Lost & Found items logged right now." />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {lostItems.map((item) => {
                const isPoster = item.posterId === user?.id;
                const resolved = item.status !== 'OPEN';
                return (
                  <article key={item.id} className="editorial-card p-5">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`editorial-pill ${
                            item.listingType === 'LOST'
                              ? 'bg-[#FFE4DE] text-[#C83D24]'
                              : 'bg-[#CCFBF1] text-[#065F4F]'
                          }`}
                        >
                          {item.listingType}
                        </span>
                        <span className="editorial-pill bg-[#F4EDE2] text-[#162238]">{item.category}</span>
                        {resolved && (
                          <span className="editorial-pill bg-emerald-100 text-emerald-800">{item.status}</span>
                        )}
                      </div>
                      <span className="text-xs text-[#51607A]">
                        {new Date(item.dateOccurred).toLocaleDateString()}
                      </span>
                    </div>

                    <h3 className="font-editorial text-lg font-bold text-[#162238]">{item.itemName}</h3>
                    <p className="mt-1 text-sm text-[#51607A]">{item.description}</p>
                    <p className="mt-2 flex items-center gap-1 text-xs font-bold text-[#162238]">
                      <MapPin className="h-3.5 w-3.5 text-[#F05D43]" /> {item.location}
                    </p>

                    {item.claims?.length > 0 && (
                      <div className="mt-3 space-y-2 rounded-xl border border-[#E6DEC9] bg-[#FCF9F4] p-3">
                        <p className="text-[11px] font-extrabold uppercase text-[#51607A]">
                          {isPoster ? 'Incoming Verification Claims' : 'Your Submitted Claim'}
                        </p>
                        {item.claims.map((c: any) => (
                          <div key={c.id} className="text-xs text-[#162238]">
                            <strong>{c.claimant?.fullName}:</strong> {c.message} ·{' '}
                            <span className="italic text-[#0E9F87]">Verification: "{c.verificationAnswer}"</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0E9DA] pt-3">
                      <span className="text-xs text-[#51607A]">
                        Posted by <strong>{item.poster?.fullName}</strong> · {item.contactPreference}
                      </span>
                      <div className="flex items-center gap-2">
                        {!isPoster && !resolved && (
                          <button
                            onClick={() => setClaimTarget(item)}
                            className="rounded-xl bg-[#162238] px-3.5 py-1.5 text-xs font-bold text-white"
                          >
                            Verify & Contact
                          </button>
                        )}
                        {isPoster && !resolved && (
                          <button
                            onClick={() => handleResolveLf(item.id)}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#0E9F87] px-3.5 py-1.5 text-xs font-bold text-white"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Mark{' '}
                            {item.listingType === 'LOST' ? 'Recovered' : 'Returned'} (+5 Karma)
                          </button>
                        )}
                        <button
                          onClick={() => setReportTarget({ type: 'LOST_FOUND', id: item.id, title: item.itemName })}
                          className="rounded-lg p-1.5 text-[#51607A] hover:bg-[#FFE4DE] hover:text-[#C83D24]"
                        >
                          <Flag className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* COMMUNITY & POLLS TAB */}
      {tab === 'discussions' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Discussions Feed */}
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {DISCUSSION_SPACES.map((spName) => (
                  <button
                    key={spName}
                    onClick={() => setSpaceFilter(spName)}
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      spaceFilter === spName
                        ? 'bg-[#C026D3] text-white'
                        : 'border border-[#E6DEC9] bg-white text-[#51607A]'
                    }`}
                  >
                    {spName === 'ALL' ? 'All Spaces' : spName}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setNewPostOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#162238] px-4 py-2 text-xs font-extrabold text-white"
              >
                <Plus className="h-4 w-4" /> New Discussion
              </button>
            </div>

            {posts.length === 0 ? (
              <EmptyStateArt accent="#C026D3" label="No discussions in this space yet. Start a thread!" />
            ) : (
              posts.map((post) => (
                <article key={post.id} className="editorial-card p-5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="editorial-pill bg-[#FAE8FF] text-[#86198F]">{post.space}</span>
                      {post.isSolved && (
                        <span className="editorial-pill bg-[#CCFBF1] text-[#065F4F]">Solved ✓</span>
                      )}
                      {post.tags?.map((tg: string) => (
                        <span key={tg} className="font-code rounded-md bg-[#F4EDE2] px-2 py-0.5 text-[11px] font-bold text-[#51607A]">
                          #{tg}
                        </span>
                      ))}
                    </div>
                    <span className="text-xs text-[#51607A]">
                      {post.author?.fullName} · {post.author?.karmaLevel}
                    </span>
                  </div>

                  <h3 className="font-editorial text-lg font-bold text-[#162238]">{post.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#51607A]">{post.body}</p>

                  <div className="mt-4 flex items-center justify-between border-y border-[#F0E9DA] py-2.5">
                    <div className="flex items-center gap-3">
                      <button
                        disabled={post.authorId === user?.id}
                        onClick={() => handleUpvotePost(post.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-extrabold ${
                          post.hasUpvoted
                            ? 'bg-[#CCFBF1] text-[#065F4F]'
                            : 'bg-[#F4EDE2] text-[#162238]'
                        } disabled:opacity-50`}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" /> Upvote ({post.upvotesCount})
                      </button>
                      <span className="text-xs font-bold text-[#51607A]">
                        {post.comments?.length || 0} replies
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => toggleBookmark('POST', post.id)}
                        className={`rounded-lg p-1.5 ${
                          post.isBookmarked ? 'bg-[#FEF3C7] text-[#D97706]' : 'text-[#51607A]'
                        }`}
                      >
                        <Bookmark className="h-4 w-4" fill={post.isBookmarked ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        onClick={() => setReportTarget({ type: 'POST', id: post.id, title: post.title })}
                        className="rounded-lg p-1.5 text-[#51607A] hover:text-[#C83D24]"
                      >
                        <Flag className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Replies */}
                  <div className="mt-3 space-y-2.5">
                    {post.comments?.map((c: any) => (
                      <div
                        key={c.id}
                        className={`rounded-xl border p-3 text-sm ${
                          c.isAccepted
                            ? 'border-[#0E9F87] bg-[#F0FDFA]'
                            : 'border-[#E6DEC9] bg-[#FCF9F4]'
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-bold text-[#162238]">
                            {c.author?.fullName}{' '}
                            <span className="font-normal text-[#51607A]">({c.author?.karmaLevel})</span>
                          </span>
                          {c.isAccepted ? (
                            <span className="inline-flex items-center gap-1 font-extrabold text-[#0E9F87]">
                              <Sparkles className="h-3.5 w-3.5" /> Helpful Answer (+5 Karma)
                            </span>
                          ) : (
                            post.authorId === user?.id &&
                            c.authorId !== user?.id && (
                              <button
                                onClick={() => handleAcceptAnswer(c.id)}
                                className="text-xs font-bold text-[#0E9F87] hover:underline"
                              >
                                Mark Helpful (+5 Karma)
                              </button>
                            )
                          )}
                        </div>
                        <p className="text-xs leading-relaxed text-[#162238]">{c.body}</p>
                      </div>
                    ))}

                    <div className="flex gap-2 pt-1">
                      <input
                        value={replyText[post.id] || ''}
                        onChange={(e) => setReplyText((prev) => ({ ...prev, [post.id]: e.target.value }))}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddComment(post.id)}
                        placeholder="Write a helpful reply..."
                        className="flex-1 rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-xs"
                      />
                      <button
                        onClick={() => handleAddComment(post.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#0E9F87] px-3.5 py-2 text-xs font-bold text-white"
                      >
                        <Send className="h-3.5 w-3.5" /> Reply
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>

          {/* Campus Polls Column */}
          <div className="space-y-4 lg:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial flex items-center gap-2 text-lg font-bold text-[#162238]">
                <Vote className="h-5 w-5 text-[#C026D3]" /> Campus Polls
              </h2>
              <button
                onClick={() => setNewPollOpen(true)}
                className="rounded-xl bg-[#FAE8FF] px-3 py-1.5 text-xs font-extrabold text-[#86198F]"
              >
                + Create Poll
              </button>
            </div>

            {polls.map((poll) => (
              <div key={poll.id} className="editorial-card p-4">
                <p className="text-xs font-bold text-[#C026D3]">{poll.club?.name || 'Student Poll'}</p>
                <h3 className="mt-1 text-sm font-extrabold text-[#162238]">{poll.question}</h3>
                <div className="mt-3 space-y-2">
                  {poll.options.map((opt) => (
                    <button
                      key={opt.id}
                      disabled={Boolean(poll.myVote) || poll.isClosed}
                      onClick={() => handleVotePoll(poll.id, opt.id)}
                      className={`relative w-full overflow-hidden rounded-xl border px-3 py-2 text-left text-xs font-bold ${
                        poll.myVote === opt.id
                          ? 'border-[#C026D3] bg-[#FAE8FF]/60'
                          : 'border-[#E6DEC9] bg-[#FCF9F4] hover:border-[#C026D3]'
                      }`}
                    >
                      {poll.canSeeResults && opt.percentage !== null && (
                        <span
                          className="absolute inset-y-0 left-0 bg-[#FAE8FF]"
                          style={{ width: `${opt.percentage}%` }}
                        />
                      )}
                      <span className="relative z-10 flex justify-between gap-2">
                        <span>{opt.label}</span>
                        {poll.canSeeResults && opt.percentage !== null && <span>{opt.percentage}%</span>}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="mt-2.5 text-[11px] font-semibold text-[#51607A]">
                  {poll.totalVotes} votes · Closes {new Date(poll.closesAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Claim / Verify Lost & Found Modal */}
      {claimTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#162238]/50 p-4">
          <div className="editorial-card w-full max-w-md p-6">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-editorial text-lg font-bold text-[#162238]">Ownership Verification</h3>
              <button onClick={() => setClaimTarget(null)}>
                <X className="h-5 w-5 text-[#51607A]" />
              </button>
            </div>
            <p className="rounded-xl bg-[#FEF3C7] p-3 text-xs font-bold text-[#78350F]">
              Challenge from poster: "{claimTarget.verificationPrompt}"
            </p>
            <form onSubmit={handleSubmitClaim} className="mt-4 space-y-3">
              <input
                required
                value={claimAnswer}
                onChange={(e) => setClaimAnswer(e.target.value)}
                placeholder="Your verification answer..."
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
              <textarea
                required
                rows={3}
                value={claimMsg}
                onChange={(e) => setClaimMsg(e.target.value)}
                placeholder="Where and when can you meet on campus?"
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] p-2.5 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setClaimTarget(null)}
                  className="rounded-xl border border-[#DFD5C3] px-4 py-2 text-xs font-bold"
                >
                  Cancel
                </button>
                <button type="submit" className="rounded-xl bg-[#0E9F87] px-4 py-2 text-xs font-bold text-white">
                  Send Safe Message
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Lost & Found Modal */}
      {newLfOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#162238]/50 p-4">
          <div className="editorial-card w-full max-w-md p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-editorial text-lg font-bold text-[#162238]">Post Lost or Found Item</h3>
              <button onClick={() => setNewLfOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateLf} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={lfForm.listingType}
                  onChange={(e) => setLfForm({ ...lfForm, listingType: e.target.value as 'LOST' | 'FOUND' })}
                  className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm font-bold"
                >
                  <option value="LOST">Lost Item</option>
                  <option value="FOUND">Found Item</option>
                </select>
                <select
                  value={lfForm.category}
                  onChange={(e) => setLfForm({ ...lfForm, category: e.target.value })}
                  className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
                >
                  <option>Electronics</option>
                  <option>ID Card & Docs</option>
                  <option>Keys & Wallet</option>
                  <option>Books & Stationery</option>
                  <option>Accessories</option>
                  <option>Other</option>
                </select>
              </div>
              <input
                required
                value={lfForm.itemName}
                onChange={(e) => setLfForm({ ...lfForm, itemName: e.target.value })}
                placeholder="Item Name (e.g. Black Casio Calculator)"
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
              <input
                required
                value={lfForm.location}
                onChange={(e) => setLfForm({ ...lfForm, location: e.target.value })}
                placeholder="Approximate Location"
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
              <textarea
                required
                rows={2}
                value={lfForm.description}
                onChange={(e) => setLfForm({ ...lfForm, description: e.target.value })}
                placeholder="General description (keep secret mark out of public text)"
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] p-2.5 text-sm"
              />
              <input
                value={lfForm.verificationPrompt}
                onChange={(e) => setLfForm({ ...lfForm, verificationPrompt: e.target.value })}
                placeholder="Ownership check question (e.g. Sticker on back?)"
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
              <button type="submit" className="w-full rounded-xl bg-[#162238] py-2.5 text-sm font-bold text-white">
                Publish to Campus Lost & Found
              </button>
            </form>
          </div>
        </div>
      )}

      {/* New Discussion Modal */}
      {newPostOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#162238]/50 p-4">
          <div className="editorial-card w-full max-w-md p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-editorial text-lg font-bold text-[#162238]">Start Campus Discussion</h3>
              <button onClick={() => setNewPostOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreatePost} className="space-y-3">
              <select
                value={postForm.space}
                onChange={(e) => setPostForm({ ...postForm, space: e.target.value })}
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm font-bold"
              >
                {DISCUSSION_SPACES.filter((s) => s !== 'ALL').map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                required
                value={postForm.title}
                onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                placeholder="Question or topic title"
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
              <textarea
                required
                rows={4}
                value={postForm.body}
                onChange={(e) => setPostForm({ ...postForm, body: e.target.value })}
                placeholder="Provide clear context for peers..."
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] p-2.5 text-sm"
              />
              <input
                value={postForm.tagsText}
                onChange={(e) => setPostForm({ ...postForm, tagsText: e.target.value })}
                placeholder="Tags (comma separated, e.g. CS-404, Placement)"
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
              <button type="submit" className="w-full rounded-xl bg-[#C026D3] py-2.5 text-sm font-bold text-white">
                Publish Discussion
              </button>
            </form>
          </div>
        </div>
      )}

      {/* New Poll Modal */}
      {newPollOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#162238]/50 p-4">
          <div className="editorial-card w-full max-w-md p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-editorial text-lg font-bold text-[#162238]">Create Campus Poll</h3>
              <button onClick={() => setNewPollOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreatePoll} className="space-y-3">
              <input
                required
                value={pollForm.question}
                onChange={(e) => setPollForm({ ...pollForm, question: e.target.value })}
                placeholder="Ask a question..."
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
              <input
                required
                value={pollForm.opt1}
                onChange={(e) => setPollForm({ ...pollForm, opt1: e.target.value })}
                placeholder="Option 1"
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
              <input
                required
                value={pollForm.opt2}
                onChange={(e) => setPollForm({ ...pollForm, opt2: e.target.value })}
                placeholder="Option 2"
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
              <input
                value={pollForm.opt3}
                onChange={(e) => setPollForm({ ...pollForm, opt3: e.target.value })}
                placeholder="Option 3 (optional)"
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
              <button type="submit" className="w-full rounded-xl bg-[#C026D3] py-2.5 text-sm font-bold text-white">
                Launch Poll
              </button>
            </form>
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
