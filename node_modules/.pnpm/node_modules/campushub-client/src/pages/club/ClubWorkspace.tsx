import React, { useEffect, useState } from 'react';
import {
  CalendarPlus,
  Check,
  Clock,
  Megaphone,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';

export function ClubWorkspace({ section }: { section: 'overview' | 'events' | 'posts' | 'members' | 'profile' }) {
  const { pushToast, refreshUser } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Event form
  const [evModal, setEvModal] = useState(false);
  const [evForm, setEvForm] = useState({
    title: '',
    description: '',
    category: 'Workshop',
    eventDate: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString().slice(0, 16),
    venue: '',
    directions: '',
    bannerColor: '#F05D43',
  });

  // Announcement form
  const [annForm, setAnnForm] = useState({
    title: '',
    description: '',
    category: 'Competitions',
    priority: 'IMPORTANT' as 'URGENT' | 'IMPORTANT' | 'NORMAL',
  });

  // Profile form
  const [profForm, setProfForm] = useState<any>({});

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/club/workspace');
      setData(res);
      setProfForm({
        name: res.club.name,
        category: res.club.category,
        description: res.club.description,
        officialEmail: res.club.officialEmail,
        bannerColor: res.club.bannerColor,
        allowJoinRequests: res.club.allowJoinRequests,
      });
    } catch (err: any) {
      pushToast(err.message || 'Failed to load club workspace', 'error');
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

  const { club, stats, auditLogs } = data;
  const isVerified = club.verificationStatus === 'VERIFIED';

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/club/events', { method: 'POST', body: JSON.stringify(evForm) });
      pushToast('Event published to college calendar!');
      setEvModal(false);
      setEvForm({
        title: '',
        description: '',
        category: 'Workshop',
        eventDate: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString().slice(0, 16),
        venue: '',
        directions: '',
        bannerColor: club.bannerColor || '#F05D43',
      });
      loadWorkspace();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleEventStatus = async (eventId: string, status: string) => {
    try {
      await apiRequest(`/club/events/${eventId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      pushToast(`Event status updated to ${status}`);
      loadWorkspace();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/club/announcements', { method: 'POST', body: JSON.stringify(annForm) });
      pushToast('Official club announcement published!');
      setAnnForm({ title: '', description: '', category: 'Competitions', priority: 'IMPORTANT' });
      loadWorkspace();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleMemberAction = async (memberId: string, payload: { status?: string; clubRole?: string }) => {
    try {
      await apiRequest(`/club/members/${memberId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      pushToast('Club member permissions updated & logged');
      loadWorkspace();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/club/profile', { method: 'PATCH', body: JSON.stringify(profForm) });
      await refreshUser();
      pushToast('Club identity updated');
      loadWorkspace();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Club Identity Header */}
      <div className="editorial-card overflow-hidden">
        <div className="h-3 w-full" style={{ backgroundColor: club.bannerColor || '#F05D43' }} />
        <div className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="editorial-pill bg-[#FFE4DE] text-[#9A2B17]">
                Club Operations · {club.college?.shortName}
              </span>
              <span
                className={`editorial-pill ${
                  isVerified ? 'bg-[#CCFBF1] text-[#065F4F]' : 'bg-[#FEF3C7] text-[#92400E]'
                }`}
              >
                {isVerified ? <ShieldCheck className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                {club.verificationStatus}
              </span>
            </div>
            <h1 className="font-editorial mt-2 text-2xl font-extrabold text-[#162238] sm:text-3xl">
              {club.name}
            </h1>
            <p className="mt-1 text-sm text-[#51607A]">{club.description}</p>
          </div>
          {isVerified && (
            <button
              onClick={() => setEvModal(true)}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#F05D43] px-5 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#9A2B17] hover:bg-[#DC4B32]"
            >
              <CalendarPlus className="h-4 w-4" /> Create Event
            </button>
          )}
        </div>

        {!isVerified && (
          <div className="flex items-center gap-2 border-t border-[#F59E0B]/40 bg-[#FEF3C7] px-6 py-3 text-xs font-bold text-[#92400E]">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            Verification status is {club.verificationStatus}. Official event & announcement publishing unlocks once approved by Platform Admin.
          </div>
        )}
      </div>

      {/* OVERVIEW SECTION */}
      {section === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Active Members', value: stats.activeMembers, bg: 'bg-[#CCFBF1] text-[#065F4F]' },
              { label: 'Followers', value: stats.followers, bg: 'bg-[#E0E7FF] text-[#312E81]' },
              { label: 'Pending Requests', value: stats.pendingRequests, bg: 'bg-[#FEF3C7] text-[#92400E]' },
              { label: 'Event Registrations', value: stats.totalRegistrations, bg: 'bg-[#FFE4DE] text-[#9A2B17]' },
            ].map((card) => (
              <div key={card.label} className="editorial-card p-5">
                <span className={`editorial-pill ${card.bg}`}>{card.label}</span>
                <p className="font-editorial mt-3 text-3xl font-extrabold text-[#162238]">{card.value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="editorial-card p-6 lg:col-span-7">
              <h2 className="font-editorial mb-4 text-lg font-bold text-[#162238]">Recent Events & Turnout</h2>
              <div className="space-y-3">
                {club.events.map((e: any) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E6DEC9] bg-[#FCF9F4] p-3.5"
                  >
                    <div>
                      <p className="text-sm font-extrabold text-[#162238]">{e.title}</p>
                      <p className="text-xs text-[#51607A]">
                        {new Date(e.eventDate).toLocaleDateString()} · {e.venue}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="editorial-pill bg-[#CCFBF1] text-[#065F4F]">
                        {e._count?.registrations || 0} RSVPs
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="editorial-card p-6 lg:col-span-5">
              <h2 className="font-editorial mb-4 text-lg font-bold text-[#162238]">Club Audit Trail</h2>
              <div className="space-y-2.5">
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-[#51607A]">Administrative actions will appear here.</p>
                ) : (
                  auditLogs.map((log: any) => (
                    <div key={log.id} className="rounded-xl border border-[#E6DEC9] bg-[#FCF9F4] p-3 text-xs">
                      <p className="font-extrabold text-[#162238]">{log.action}</p>
                      <p className="text-[#51607A]">
                        by {log.actor?.fullName} · {new Date(log.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EVENTS SECTION */}
      {section === 'events' && (
        <div className="space-y-4">
          {club.events.map((ev: any) => (
            <div key={ev.id} className="editorial-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="editorial-pill bg-[#FFE4DE] text-[#9A2B17]">{ev.category}</span>
                    <span className="editorial-pill bg-[#F4EDE2] text-[#162238]">{ev.status}</span>
                  </div>
                  <h3 className="font-editorial mt-2 text-xl font-bold text-[#162238]">{ev.title}</h3>
                  <p className="mt-1 text-sm text-[#51607A]">{ev.description}</p>
                  <p className="mt-2 text-xs font-bold text-[#162238]">
                    {new Date(ev.eventDate).toLocaleString()} · {ev.venue}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {ev.status === 'PUBLISHED' && (
                    <>
                      <button
                        onClick={() => handleEventStatus(ev.id, 'COMPLETED')}
                        className="rounded-xl bg-[#CCFBF1] px-3 py-1.5 text-xs font-bold text-[#065F4F]"
                      >
                        Mark Completed
                      </button>
                      <button
                        onClick={() => handleEventStatus(ev.id, 'CANCELLED')}
                        className="rounded-xl bg-[#FFE4DE] px-3 py-1.5 text-xs font-bold text-[#C83D24]"
                      >
                        Cancel Event
                      </button>
                    </>
                  )}
                </div>
              </div>

              {ev.registrations?.length > 0 && (
                <div className="mt-4 rounded-xl border border-[#E6DEC9] bg-[#FCF9F4] p-3.5">
                  <p className="mb-2 text-xs font-extrabold uppercase text-[#51607A]">
                    Registered Students ({ev.registrations.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {ev.registrations.map((r: any) => (
                      <span
                        key={r.id}
                        className="rounded-lg border border-[#E6DEC9] bg-white px-2.5 py-1 text-xs font-semibold text-[#162238]"
                      >
                        {r.user.fullName}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* POSTS & ANNOUNCEMENTS SECTION */}
      {section === 'posts' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handlePostAnnouncement} className="editorial-card space-y-3 p-6 lg:col-span-5">
            <h2 className="font-editorial flex items-center gap-2 text-lg font-bold text-[#162238]">
              <Megaphone className="h-5 w-5 text-[#F05D43]" /> Publish Club Announcement
            </h2>
            <input
              required
              value={annForm.title}
              onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
              placeholder="Announcement Headline"
              className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={annForm.category}
                onChange={(e) => setAnnForm({ ...annForm, category: e.target.value })}
                className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              >
                <option>Competitions</option>
                <option>Academic notices</option>
                <option>General campus information</option>
              </select>
              <select
                value={annForm.priority}
                onChange={(e) => setAnnForm({ ...annForm, priority: e.target.value as any })}
                className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              >
                <option value="NORMAL">Normal</option>
                <option value="IMPORTANT">Important</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
            <textarea
              required
              rows={4}
              value={annForm.description}
              onChange={(e) => setAnnForm({ ...annForm, description: e.target.value })}
              placeholder="Write official update for students at your college..."
              className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] p-3 text-sm"
            />
            <button
              disabled={!isVerified}
              type="submit"
              className="w-full rounded-xl bg-[#F05D43] py-2.5 text-sm font-extrabold text-white disabled:opacity-50"
            >
              Publish Official Notice
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-editorial text-lg font-bold text-[#162238]">Published Announcements</h2>
            {club.announcements.map((a: any) => (
              <div key={a.id} className="editorial-card p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="editorial-pill bg-[#FEF3C7] text-[#92400E]">{a.priority}</span>
                  <span className="text-[#51607A]">{new Date(a.publishedAt).toLocaleDateString()}</span>
                </div>
                <h3 className="mt-2 font-bold text-[#162238]">{a.title}</h3>
                <p className="mt-1 text-xs text-[#51607A]">{a.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MEMBERS & RBAC SECTION */}
      {section === 'members' && (
        <div className="editorial-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E6DEC9] bg-[#FAF6EE] px-6 py-4">
            <div>
              <h2 className="font-editorial flex items-center gap-2 text-lg font-bold text-[#162238]">
                <Users className="h-5 w-5 text-[#F05D43]" /> Members & Club Role Permissions
              </h2>
              <p className="text-xs text-[#51607A]">
                Approve join requests and assign Owner / Administrator / Event Manager / Content Manager permissions.
              </p>
            </div>
          </div>
          <div className="divide-y divide-[#F0E9DA]">
            {club.members.map((m: any) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                <div>
                  <p className="text-sm font-extrabold text-[#162238]">{m.user.fullName}</p>
                  <p className="text-xs text-[#51607A]">
                    {m.user.email} · Status: <strong>{m.status}</strong> · Role: <strong>{m.clubRole}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {m.status === 'PENDING' && (
                    <>
                      <button
                        onClick={() => handleMemberAction(m.id, { status: 'ACTIVE', clubRole: 'MEMBER' })}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#0E9F87] px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <Check className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => handleMemberAction(m.id, { status: 'REJECTED' })}
                        className="rounded-xl bg-[#FFE4DE] px-3 py-1.5 text-xs font-bold text-[#C83D24]"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {m.clubRole !== 'OWNER' && m.status === 'ACTIVE' && (
                    <select
                      value={m.clubRole}
                      onChange={(e) => handleMemberAction(m.id, { clubRole: e.target.value })}
                      className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-1.5 text-xs font-bold"
                    >
                      <option value="MEMBER">Member</option>
                      <option value="CONTENT_MANAGER">Content Manager</option>
                      <option value="EVENT_MANAGER">Event Manager</option>
                      <option value="ADMINISTRATOR">Administrator</option>
                    </select>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PROFILE SECTION */}
      {section === 'profile' && (
        <form onSubmit={handleSaveProfile} className="editorial-card max-w-2xl space-y-4 p-6">
          <h2 className="font-editorial text-xl font-bold text-[#162238]">Club Identity & Brand</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={profForm.name || ''}
              onChange={(e) => setProfForm({ ...profForm, name: e.target.value })}
              placeholder="Club Name"
              className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm"
            />
            <select
              value={profForm.category || 'Technical'}
              onChange={(e) => setProfForm({ ...profForm, category: e.target.value })}
              className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm"
            >
              <option>Technical</option>
              <option>Cultural</option>
              <option>Sports</option>
              <option>Entrepreneurship</option>
              <option>Design</option>
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={profForm.officialEmail || ''}
              onChange={(e) => setProfForm({ ...profForm, officialEmail: e.target.value })}
              placeholder="Official Contact Email"
              className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm"
            />
            <div className="flex items-center gap-3 rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2">
              <span className="text-xs font-bold text-[#51607A]">Banner Color</span>
              <input
                type="color"
                value={profForm.bannerColor || '#F05D43'}
                onChange={(e) => setProfForm({ ...profForm, bannerColor: e.target.value })}
              />
            </div>
          </div>
          <textarea
            rows={4}
            value={profForm.description || ''}
            onChange={(e) => setProfForm({ ...profForm, description: e.target.value })}
            className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] p-3 text-sm"
          />
          <label className="flex items-center gap-2 text-xs font-bold text-[#162238]">
            <input
              type="checkbox"
              checked={profForm.allowJoinRequests ?? true}
              onChange={(e) => setProfForm({ ...profForm, allowJoinRequests: e.target.checked })}
              className="h-4 w-4 accent-[#F05D43]"
            />
            Allow students at {club.college?.shortName} to submit membership requests
          </label>
          <button type="submit" className="rounded-xl bg-[#162238] px-5 py-2.5 text-sm font-extrabold text-white">
            Save Club Identity
          </button>
        </form>
      )}

      {/* Create Event Modal */}
      {evModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#162238]/50 p-4">
          <div className="editorial-card w-full max-w-lg p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-editorial text-lg font-bold text-[#162238]">Create College Event</h3>
              <button onClick={() => setEvModal(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateEvent} className="space-y-3">
              <input
                required
                value={evForm.title}
                onChange={(e) => setEvForm({ ...evForm, title: e.target.value })}
                placeholder="Event Title"
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={evForm.category}
                  onChange={(e) => setEvForm({ ...evForm, category: e.target.value })}
                  className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
                >
                  <option>Hackathon</option>
                  <option>Workshop</option>
                  <option>Cultural</option>
                  <option>Sports</option>
                  <option>Seminar</option>
                </select>
                <input
                  type="datetime-local"
                  required
                  value={evForm.eventDate}
                  onChange={(e) => setEvForm({ ...evForm, eventDate: e.target.value })}
                  className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
                />
              </div>
              <input
                required
                value={evForm.venue}
                onChange={(e) => setEvForm({ ...evForm, venue: e.target.value })}
                placeholder="Venue (e.g. Auditorium Block A)"
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
              <textarea
                required
                rows={3}
                value={evForm.description}
                onChange={(e) => setEvForm({ ...evForm, description: e.target.value })}
                placeholder="Event agenda, prizes, prerequisites..."
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] p-2.5 text-sm"
              />
              <button type="submit" className="w-full rounded-xl bg-[#F05D43] py-2.5 text-sm font-extrabold text-white">
                Publish Event
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
