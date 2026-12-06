import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  Bookmark,
  BookOpen,
  Calendar,
  Compass,
  MapPin,
  Sparkles,
  ThumbsUp,
  Upload,
  Users,
  Vote,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';
import { EmptyStateArt } from '../../components/CampusIllustrations';
import type { PollItem } from '../../types';

export function StudentHome() {
  const { user, pushToast } = useAuth();
  const [data, setData] = useState<{
    announcements: any[];
    events: any[];
    resources: any[];
    polls: PollItem[];
    clubs: any[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const loadHome = async () => {
    try {
      const res = await apiRequest('/academics/home');
      setData(res);
    } catch (err: any) {
      pushToast(err.message || 'Failed to load student feed', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHome();
  }, [user?.studentProfile?.collegeId, user?.studentProfile?.branchCode, user?.studentProfile?.semester]);

  const handleVote = async (pollId: string, optionId: string) => {
    try {
      const res = await apiRequest<{ poll: PollItem }>(`/campus/polls/${pollId}/vote`, {
        method: 'POST',
        body: JSON.stringify({ optionId }),
      });
      setData((prev) =>
        prev ? { ...prev, polls: prev.polls.map((p) => (p.id === pollId ? res.poll : p)) } : prev
      );
      pushToast('Vote recorded!');
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const sp = user?.studentProfile;

  return (
    <div className="space-y-6">
      {/* Vibrant Editorial Personalized Hero */}
      <section className="dot-grid-bg relative overflow-hidden rounded-3xl border-2 border-[#162238] bg-white p-6 shadow-[4px_4px_0_#162238] sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="editorial-pill bg-[#CCFBF1] text-[#065F4F]">
                {sp?.college?.shortName || 'Campus'} · {sp?.branchCode || 'ALL'}
              </span>
              <span className="editorial-pill bg-[#FEF3C7] text-[#92400E]">
                Year {sp?.academicYear || 1} · Semester {sp?.semester || 1}
              </span>
              <span className="editorial-pill bg-[#FAE8FF] text-[#86198F]">
                <Sparkles className="h-3.5 w-3.5" /> {user?.karmaLevel} ({user?.karmaPoints} pts)
              </span>
            </div>
            <h1 className="font-editorial text-2xl font-extrabold tracking-tight text-[#162238] sm:text-4xl">
              Welcome back, {user?.fullName.split(' ')[0]}!
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#51607A] sm:text-base">
              Your personal campus brief for{' '}
              <span className="font-bold text-[#162238]">{sp?.college?.name || 'your college'}</span> — tailored semester notes, verified official notices, upcoming fests, and city-wide student offers.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/student/academics?upload=1"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0E9F87] px-4 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#0B8672]"
            >
              <Upload className="h-4 w-4" />
              <span>Share Notes (+10 Karma)</span>
            </Link>
            <Link
              to="/student/discover"
              className="inline-flex items-center gap-2 rounded-xl border-2 border-[#162238] bg-[#FEF3C7] px-4 py-2.5 text-sm font-extrabold text-[#162238] transition hover:bg-[#FDE68A]"
            >
              <Compass className="h-4 w-4" />
              <span>Student Offers</span>
            </Link>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl border border-[#E6DEC9] bg-white/70" />
          ))}
        </div>
      ) : (
        <>
          {/* Official Announcements & Active Polls */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Announcements Column */}
            <section className="space-y-3 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial flex items-center gap-2 text-xl font-bold text-[#162238]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFE4DE] text-[#F05D43]">
                    <BellRing className="h-4 w-4" />
                  </span>
                  Campus Notices
                </h2>
                <Link
                  to="/student/campus?tab=announcements"
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0E9F87] hover:underline"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {!data?.announcements.length ? (
                <EmptyStateArt accent="#F05D43" label="No active official notices right now." />
              ) : (
                <div className="space-y-3">
                  {data.announcements.map((a) => (
                    <div key={a.id} className="editorial-card p-4">
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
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
                          <span className="text-xs font-bold text-[#51607A]">{a.category}</span>
                        </div>
                        <span className="text-xs font-medium text-[#51607A]">
                          {a.club?.name || a.publisher?.fullName}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-[#162238] sm:text-base">{a.title}</h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#51607A]">
                        {a.description}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Live Polls Column */}
            <section className="space-y-3 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial flex items-center gap-2 text-xl font-bold text-[#162238]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FAE8FF] text-[#C026D3]">
                    <Vote className="h-4 w-4" />
                  </span>
                  Quick Campus Polls
                </h2>
                <Link
                  to="/student/campus?tab=discussions"
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-[#C026D3] hover:underline"
                >
                  All polls <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {!data?.polls.length ? (
                <EmptyStateArt accent="#C026D3" label="No active campus polls right now." />
              ) : (
                <div className="space-y-3">
                  {data.polls.map((poll) => (
                    <div key={poll.id} className="editorial-card p-4">
                      <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-[#51607A]">
                        <span>{poll.club?.name || 'Campus Poll'}</span>
                        <span>{poll.totalVotes} votes</span>
                      </div>
                      <p className="mb-3 text-sm font-extrabold text-[#162238]">{poll.question}</p>
                      <div className="space-y-2">
                        {poll.options.map((opt) => {
                          const voted = poll.myVote === opt.id;
                          return (
                            <button
                              key={opt.id}
                              disabled={Boolean(poll.myVote) || poll.isClosed}
                              onClick={() => handleVote(poll.id, opt.id)}
                              className={`relative w-full overflow-hidden rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                                voted
                                  ? 'border-[#C026D3] bg-[#FAE8FF]/60 text-[#701A75]'
                                  : 'border-[#E6DEC9] bg-[#FCF9F4] text-[#162238] hover:border-[#C026D3]'
                              }`}
                            >
                              {poll.canSeeResults && opt.percentage !== null && (
                                <span
                                  className="absolute inset-y-0 left-0 bg-[#FAE8FF] transition-all"
                                  style={{ width: `${opt.percentage}%` }}
                                />
                              )}
                              <span className="relative z-10 flex items-center justify-between gap-2">
                                <span>{opt.label}</span>
                                {poll.canSeeResults && opt.percentage !== null && (
                                  <span className="font-code text-[11px] font-bold">{opt.percentage}%</span>
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Personalized Semester Academic Resources */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial flex items-center gap-2 text-xl font-bold text-[#162238]">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#CCFBF1] text-[#0E9F87]">
                  <BookOpen className="h-4 w-4" />
                </span>
                Tailored for {sp?.branchCode} · Semester {sp?.semester}
              </h2>
              <Link
                to="/student/academics"
                className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0E9F87] hover:underline"
              >
                Open Academic Hub <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {!data?.resources.length ? (
              <EmptyStateArt
                accent="#0E9F87"
                label="No resources tagged for this semester yet — be the first to upload!"
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.resources.map((r) => (
                  <Link
                    key={r.id}
                    to={`/student/academics?q=${encodeURIComponent(r.subjectCode)}`}
                    className="editorial-card editorial-card-interactive flex flex-col justify-between p-4"
                  >
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="font-code rounded-lg bg-[#CCFBF1] px-2 py-0.5 text-xs font-bold text-[#065F4F]">
                          {r.subjectCode}
                        </span>
                        <span className="text-[11px] font-bold text-[#51607A]">{r.resourceType}</span>
                      </div>
                      <h3 className="line-clamp-2 text-sm font-extrabold text-[#162238]">{r.title}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-[#51607A]">{r.subjectName}</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[#F0E9DA] pt-3 text-xs font-semibold text-[#51607A]">
                      <span>by {r.uploader?.fullName}</span>
                      <span className="inline-flex items-center gap-1 text-[#0E9F87]">
                        <ThumbsUp className="h-3.5 w-3.5" /> {r.usefulCount}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Upcoming College Events & Active Clubs */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="space-y-3 lg:col-span-8">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial flex items-center gap-2 text-xl font-bold text-[#162238]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E0E7FF] text-[#4F46E5]">
                    <Calendar className="h-4 w-4" />
                  </span>
                  Upcoming Events at {sp?.college?.shortName}
                </h2>
                <Link
                  to="/student/campus?tab=events"
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-[#4F46E5] hover:underline"
                >
                  All events <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {!data?.events.length ? (
                <EmptyStateArt accent="#4F46E5" label="No upcoming events at this college yet." />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {data.events.map((ev) => (
                    <Link
                      key={ev.id}
                      to="/student/campus?tab=events"
                      className="editorial-card editorial-card-interactive overflow-hidden"
                    >
                      <div
                        className="flex items-center justify-between px-4 py-2.5 text-xs font-extrabold text-white"
                        style={{ backgroundColor: ev.bannerColor || '#F05D43' }}
                      >
                        <span>{ev.category}</span>
                        <span>{new Date(ev.eventDate).toLocaleDateString()}</span>
                      </div>
                      <div className="p-4">
                        <h3 className="text-sm font-extrabold text-[#162238]">{ev.title}</h3>
                        <p className="mt-1 flex items-center gap-1 text-xs text-[#51607A]">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{ev.venue}</span>
                        </p>
                        <div className="mt-3 flex items-center justify-between text-xs font-bold text-[#51607A]">
                          <span>{ev.club?.name || ev.organiserName}</span>
                          <span className="text-[#0E9F87]">{ev._count?.registrations || 0} going</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-3 lg:col-span-4">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial flex items-center gap-2 text-xl font-bold text-[#162238]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#D97706]">
                    <Users className="h-4 w-4" />
                  </span>
                  Campus Clubs
                </h2>
                <Link
                  to="/student/discover?tab=clubs"
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-[#D97706] hover:underline"
                >
                  Explore <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="space-y-2.5">
                {(data?.clubs || []).map((c) => (
                  <Link
                    key={c.id}
                    to="/student/discover?tab=clubs"
                    className="editorial-card flex items-center justify-between gap-3 p-3.5 hover:border-[#162238]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-white"
                        style={{ backgroundColor: c.bannerColor || '#F05D43' }}
                      >
                        {c.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-[#162238]">{c.name}</p>
                        <p className="text-xs text-[#51607A]">
                          {c.category} · {c._count?.members || 0} members
                        </p>
                      </div>
                    </div>
                    <Bookmark className="h-4 w-4 shrink-0 text-[#CFC3AC]" />
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
