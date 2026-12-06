import React, { useEffect, useState } from 'react';
import {
  Award,
  Bookmark,
  BookOpen,
  Calendar,
  CheckCircle2,
  Lock,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';

const KARMA_LEVELS = [
  { name: 'Newcomer', min: 0 },
  { name: 'Contributor', min: 25 },
  { name: 'Active Contributor', min: 75 },
  { name: 'Trusted Contributor', min: 150 },
  { name: 'Campus Champion', min: 300 },
];

export function StudentProfile() {
  const { user, colleges, refreshUser, logout, pushToast } = useAuth();
  const [profileData, setProfileData] = useState<any>(null);
  const [subTab, setSubTab] = useState<'karma' | 'bookmarks' | 'contributions' | 'settings'>('karma');

  // Academic form
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [collegeId, setCollegeId] = useState(user?.studentProfile?.collegeId || '');
  const [branchCode, setBranchCode] = useState(user?.studentProfile?.branchCode || 'CSE');
  const [branchName, setBranchName] = useState(
    user?.studentProfile?.branchName || 'Computer Science & Engineering'
  );
  const [academicYear, setAcademicYear] = useState(user?.studentProfile?.academicYear || 2);
  const [semester, setSemester] = useState(user?.studentProfile?.semester || 4);
  const [bio, setBio] = useState(user?.studentProfile?.bio || '');

  // Preferences
  const [privacyPrefs, setPrivacyPrefs] = useState<Record<string, boolean>>({
    showEmail: false,
    showBranch: true,
    showKarma: true,
    showOnLeaderboard: true,
  });
  const [notifPrefs, setNotifPrefs] = useState<Record<string, boolean>>({
    announcements: true,
    events: true,
    discussions: true,
    karma: true,
    clubs: true,
  });

  const loadProfile = async () => {
    try {
      const res = await apiRequest('/auth/me/profile');
      setProfileData(res);
      if (res.profile?.privacyPrefs) setPrivacyPrefs(res.profile.privacyPrefs);
      if (res.profile?.notificationPrefs) setNotifPrefs(res.profile.notificationPrefs);
    } catch {}
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSaveAcademic = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/auth/me/academic', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName,
          collegeId,
          branchCode,
          branchName,
          academicYear,
          semester,
          bio,
        }),
      });
      await refreshUser();
      await loadProfile();
      pushToast('Academic profile updated! Feed filters refreshed while keeping your bookmarks.');
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleSavePrefs = async () => {
    try {
      await apiRequest('/auth/me/preferences', {
        method: 'PATCH',
        body: JSON.stringify({ privacyPrefs, notificationPrefs: notifPrefs }),
      });
      await refreshUser();
      pushToast('Privacy & notification preferences saved');
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleDeleteAccount = async () => {
    if (!confirm('Are you sure you want to permanently remove your account?')) return;
    await apiRequest('/auth/me', { method: 'DELETE' });
    logout();
    pushToast('Account removed cleanly', 'info');
  };

  const pts = user?.karmaPoints || 0;
  const nextLevel = KARMA_LEVELS.find((l) => l.min > pts);
  const progressPct = nextLevel ? Math.min(100, Math.round((pts / nextLevel.min) * 100)) : 100;

  return (
    <div className="space-y-6">
      {/* Top Identity Banner */}
      <div className="editorial-card overflow-hidden">
        <div className="grid h-3 w-full grid-cols-3">
          <div className="bg-[#0E9F87]" />
          <div className="bg-[#F59E0B]" />
          <div className="bg-[#F05D43]" />
        </div>
        <div className="flex flex-col justify-between gap-6 p-6 md:flex-row md:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-[#162238] bg-[#CCFBF1] font-editorial text-2xl font-extrabold text-[#065F4F]">
              {user?.fullName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-editorial text-2xl font-extrabold text-[#162238]">{user?.fullName}</h1>
                <span className="editorial-pill bg-[#CCFBF1] text-[#065F4F]">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {user?.verificationStatus}
                </span>
              </div>
              <p className="text-sm font-semibold text-[#51607A]">
                {user?.studentProfile?.college?.name} · {user?.studentProfile?.branchCode} · Year{' '}
                {user?.studentProfile?.academicYear}, Sem {user?.studentProfile?.semester}
              </p>
              <p className="mt-1 text-xs text-[#51607A]">{user?.studentProfile?.bio}</p>
            </div>
          </div>

          {/* Karma Pill Box */}
          <div className="rounded-2xl border-2 border-[#F59E0B]/50 bg-[#FEF3C7]/60 p-4 sm:min-w-[260px]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase text-[#92400E]">{user?.karmaLevel}</span>
              <span className="inline-flex items-center gap-1 font-editorial text-xl font-extrabold text-[#B45309]">
                <Sparkles className="h-4 w-4" /> {pts}
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white">
              <div className="h-full rounded-full bg-[#F59E0B]" style={{ width: `${progressPct}%` }} />
            </div>
            <p className="mt-1.5 text-[11px] font-semibold text-[#92400E]">
              {nextLevel ? `${nextLevel.min - pts} Karma to ${nextLevel.name}` : 'Highest tier reached!'}
            </p>
          </div>
        </div>

        {/* Sub-Navigation */}
        <div className="flex flex-wrap gap-2 border-t border-[#F0E9DA] bg-[#FAF6EE] px-6 py-3">
          {[
            { id: 'karma' as const, label: 'Karma Ledger & Badges' },
            { id: 'bookmarks' as const, label: 'Saved Bookmarks' },
            { id: 'contributions' as const, label: 'My Uploads & Registrations' },
            { id: 'settings' as const, label: 'Edit Academic Profile & Privacy' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                subTab === t.id ? 'bg-[#162238] text-white' : 'bg-white text-[#51607A] hover:text-[#162238]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* KARMA & BADGES */}
      {subTab === 'karma' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="editorial-card p-6 lg:col-span-5">
            <h2 className="font-editorial mb-4 flex items-center gap-2 text-lg font-bold text-[#162238]">
              <Award className="h-5 w-5 text-[#F59E0B]" /> Earned Badges
            </h2>
            <div className="grid gap-3">
              {(profileData?.profile?.userBadges || []).length === 0 ? (
                <p className="text-sm text-[#51607A]">Upload notes or answer questions to unlock badges!</p>
              ) : (
                profileData.profile.userBadges.map((ub: any) => (
                  <div
                    key={ub.id}
                    className="flex items-center gap-3 rounded-2xl border border-[#E6DEC9] bg-[#FCF9F4] p-3.5"
                  >
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: ub.badge.color }}
                    >
                      <Award className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-[#162238]">{ub.badge.name}</p>
                      <p className="text-xs text-[#51607A]">{ub.badge.description}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="editorial-card p-6 lg:col-span-7">
            <h2 className="font-editorial mb-4 text-lg font-bold text-[#162238]">
              Transparent Karma Ledger
            </h2>
            <div className="divide-y divide-[#F0E9DA]">
              {(profileData?.profile?.karmaTransactions || []).map((tx: any) => (
                <div key={tx.id} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    <p className="text-sm font-bold text-[#162238]">{tx.reason}</p>
                    <p className="font-code text-[11px] text-[#51607A]">
                      {tx.sourceType} · {new Date(tx.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`font-code rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                      tx.delta >= 0 ? 'bg-[#CCFBF1] text-[#065F4F]' : 'bg-[#FFE4DE] text-[#C83D24]'
                    }`}
                  >
                    {tx.delta >= 0 ? `+${tx.delta}` : tx.delta}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BOOKMARKS */}
      {subTab === 'bookmarks' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="editorial-card p-5">
            <h3 className="font-editorial mb-3 flex items-center gap-2 text-base font-bold">
              <BookOpen className="h-4 w-4 text-[#0E9F87]" /> Saved Academic Resources
            </h3>
            <p className="mb-3 text-xs text-[#51607A]">
              Bookmarked materials remain accessible here even if you switch semesters or colleges.
            </p>
            <div className="space-y-2">
              {(profileData?.bookmarks?.resources || []).map((r: any) => (
                <div key={r.id} className="rounded-xl border border-[#E6DEC9] bg-[#FCF9F4] p-3">
                  <span className="font-code text-xs font-bold text-[#0E9F87]">{r.subjectCode}</span>
                  <p className="text-sm font-bold text-[#162238]">{r.title}</p>
                </div>
              ))}
              {!profileData?.bookmarks?.resources?.length && (
                <p className="text-xs text-[#51607A]">No bookmarked resources yet.</p>
              )}
            </div>
          </div>

          <div className="editorial-card p-5">
            <h3 className="font-editorial mb-3 flex items-center gap-2 text-base font-bold">
              <Bookmark className="h-4 w-4 text-[#F59E0B]" /> Saved Events, Posts & Businesses
            </h3>
            <div className="space-y-2">
              {(profileData?.bookmarks?.events || []).map((e: any) => (
                <div key={e.id} className="rounded-xl border border-[#E6DEC9] bg-[#FCF9F4] p-3 text-sm font-bold">
                  Event: {e.title}
                </div>
              ))}
              {(profileData?.bookmarks?.posts || []).map((p: any) => (
                <div key={p.id} className="rounded-xl border border-[#E6DEC9] bg-[#FCF9F4] p-3 text-sm font-bold">
                  Discussion: {p.title}
                </div>
              ))}
              {(profileData?.bookmarks?.businesses || []).map((b: any) => (
                <div key={b.id} className="rounded-xl border border-[#E6DEC9] bg-[#FCF9F4] p-3 text-sm font-bold">
                  Business: {b.businessName} ({b.locality})
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CONTRIBUTIONS */}
      {subTab === 'contributions' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="editorial-card p-5">
            <h3 className="font-editorial mb-3 text-base font-bold">My Academic Uploads</h3>
            <div className="space-y-2.5">
              {(profileData?.uploads || []).map((u: any) => (
                <div key={u.id} className="rounded-xl border border-[#E6DEC9] bg-[#FCF9F4] p-3">
                  <div className="flex justify-between text-xs font-bold text-[#0E9F87]">
                    <span>{u.subjectCode}</span>
                    <span>{u.usefulCount} useful · {u.downloadsCount} downloads</span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-[#162238]">{u.title}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="editorial-card p-5">
            <h3 className="font-editorial mb-3 flex items-center gap-2 text-base font-bold">
              <Calendar className="h-4 w-4 text-[#F05D43]" /> Event Registrations
            </h3>
            <div className="space-y-2.5">
              {(profileData?.registrations || []).map((reg: any) => (
                <div key={reg.id} className="rounded-xl border border-[#E6DEC9] bg-[#FCF9F4] p-3">
                  <p className="text-sm font-bold text-[#162238]">{reg.event.title}</p>
                  <p className="text-xs text-[#51607A]">
                    {reg.event.club?.name} · {new Date(reg.event.eventDate).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS & ACADEMIC EDIT */}
      {subTab === 'settings' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveAcademic} className="editorial-card space-y-4 p-6 lg:col-span-7">
            <h2 className="font-editorial text-lg font-bold text-[#162238]">
              Edit Academic Profile
            </h2>
            <p className="text-xs text-[#51607A]">
              Updating your college, branch, year, or semester immediately tailors your Home & Academics feed while keeping existing bookmarks.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#51607A]">Full Name</label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#51607A]">College</label>
                <select
                  value={collegeId}
                  onChange={(e) => setCollegeId(e.target.value)}
                  className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
                >
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.shortName} — {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#51607A]">Branch</label>
                <select
                  value={branchCode}
                  onChange={(e) => setBranchCode(e.target.value)}
                  className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
                >
                  <option value="CSE">CSE</option>
                  <option value="ECE">ECE</option>
                  <option value="ME">ME</option>
                  <option value="IT">IT</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#51607A]">Year</label>
                  <select
                    value={academicYear}
                    onChange={(e) => setAcademicYear(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
                  >
                    {[1, 2, 3, 4].map((y) => (
                      <option key={y} value={y}>
                        Year {y}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#51607A]">Semester</label>
                  <select
                    value={semester}
                    onChange={(e) => setSemester(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={s}>
                        Sem {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#51607A]">Bio / Introduction</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] p-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0E9F87] px-5 py-2.5 text-sm font-extrabold text-white"
            >
              <Save className="h-4 w-4" /> Save Academic Profile
            </button>
          </form>

          <div className="space-y-4 lg:col-span-5">
            <div className="editorial-card space-y-3 p-6">
              <h2 className="font-editorial flex items-center gap-2 text-lg font-bold text-[#162238]">
                <Lock className="h-4 w-4 text-[#4F46E5]" /> Privacy & Notification Controls
              </h2>
              {[
                { key: 'showOnLeaderboard', label: 'Appear on College Karma Leaderboard', target: 'privacy' },
                { key: 'showBranch', label: 'Show Branch & Semester on Profile', target: 'privacy' },
                { key: 'announcements', label: 'Official College Announcements Alerts', target: 'notif' },
                { key: 'karma', label: 'Karma & Badge Notifications', target: 'notif' },
                { key: 'discussions', label: 'Replies to My Discussions', target: 'notif' },
              ].map((item) => {
                const checked =
                  item.target === 'privacy' ? privacyPrefs[item.key] !== false : notifPrefs[item.key] !== false;
                return (
                  <label key={item.key} className="flex cursor-pointer items-center justify-between text-xs font-bold">
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        if (item.target === 'privacy') {
                          setPrivacyPrefs({ ...privacyPrefs, [item.key]: e.target.checked });
                        } else {
                          setNotifPrefs({ ...notifPrefs, [item.key]: e.target.checked });
                        }
                      }}
                      className="h-4 w-4 accent-[#0E9F87]"
                    />
                  </label>
                );
              })}
              <button
                onClick={handleSavePrefs}
                className="w-full rounded-xl bg-[#162238] py-2 text-xs font-bold text-white"
              >
                Save Preferences
              </button>
            </div>

            <div className="editorial-card border-[#F05D43]/40 bg-[#FFF5F2] p-5">
              <h3 className="text-sm font-extrabold text-[#9A2B17]">Account Removal</h3>
              <p className="mt-1 text-xs text-[#9A2B17]/80">
                Permanently remove personal identifiers from CampusHub (Section 10.5).
              </p>
              <button
                onClick={handleDeleteAccount}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-[#F05D43] bg-white px-3.5 py-2 text-xs font-extrabold text-[#C83D24]"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete My Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
