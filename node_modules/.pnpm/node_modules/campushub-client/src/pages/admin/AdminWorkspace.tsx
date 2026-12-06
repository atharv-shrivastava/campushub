import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';

export function AdminWorkspace({ section }: { section: 'moderation' | 'verification' | 'colleges' }) {
  const { pushToast } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [collegeForm, setCollegeForm] = useState({
    name: '',
    shortName: '',
    city: '',
    state: '',
    domain: '',
  });
  const [notes, setNotes] = useState<Record<string, string>>({});

  const loadAdmin = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/admin/overview');
      setData(res);
    } catch (err: any) {
      pushToast(err.message || 'Failed to load admin console', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdmin();
  }, [section]);

  if (loading || !data) {
    return <div className="h-64 animate-pulse rounded-3xl bg-white/70" />;
  }

  const resolveReport = async (
    reportId: string,
    status: 'ACTION_TAKEN' | 'DISMISSED' | 'CLOSED',
    actionType: string,
    karmaDelta = 0
  ) => {
    try {
      await apiRequest(`/admin/reports/${reportId}/resolve`, {
        method: 'POST',
        body: JSON.stringify({
          status,
          actionType,
          notes: notes[reportId] || 'Reviewed by platform moderator',
          karmaDelta,
        }),
      });
      pushToast(`Report resolved (${actionType})`);
      loadAdmin();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const verifyEntity = async (targetType: 'club' | 'business', id: string, status: string) => {
    try {
      await apiRequest(`/admin/verify/${targetType}/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      pushToast(`${targetType} status updated to ${status}`);
      loadAdmin();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleAddCollege = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/colleges', { method: 'POST', body: JSON.stringify(collegeForm) });
      pushToast(`College ${collegeForm.shortName} added dynamically!`);
      setCollegeForm({ name: '', shortName: '', city: '', state: '', domain: '' });
      loadAdmin();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Admin Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Accounts', value: data.metrics.totalUsers, bg: 'bg-[#CCFBF1] text-[#065F4F]' },
          { label: 'Academic Uploads', value: data.metrics.totalResources, bg: 'bg-[#E0E7FF] text-[#312E81]' },
          { label: 'Campus Events', value: data.metrics.totalEvents, bg: 'bg-[#FEF3C7] text-[#92400E]' },
          { label: 'Open Reports', value: data.metrics.openReports, bg: 'bg-[#FFE4DE] text-[#9A2B17]' },
        ].map((m) => (
          <div key={m.label} className="editorial-card p-5">
            <span className={`editorial-pill ${m.bg}`}>{m.label}</span>
            <p className="font-editorial mt-3 text-3xl font-extrabold text-[#162238]">{m.value}</p>
          </div>
        ))}
      </div>

      {/* MODERATION QUEUE */}
      {section === 'moderation' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <h2 className="font-editorial flex items-center gap-2 text-xl font-bold text-[#162238]">
              <ShieldAlert className="h-5 w-5 text-[#F05D43]" /> Content Reports Queue
            </h2>
            {data.reports.map((r: any) => (
              <div key={r.id} className="editorial-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="editorial-pill bg-[#FFE4DE] text-[#9A2B17]">{r.category}</span>
                    <span className="font-code text-xs font-bold text-[#51607A]">
                      {r.targetType} · {r.status}
                    </span>
                  </div>
                  <span className="text-xs text-[#51607A]">
                    Reporter (moderator-only): <strong>{r.reporter?.fullName}</strong>
                  </span>
                </div>
                <p className="mt-2 text-sm text-[#162238]">{r.explanation || 'No extra explanation provided.'}</p>

                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    value={notes[r.id] || ''}
                    onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                    placeholder="Moderator decision notes..."
                    className="flex-1 rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-1.5 text-xs"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => resolveReport(r.id, 'DISMISSED', 'NO_ACTION')}
                      className="rounded-xl bg-[#F4EDE2] px-3 py-1.5 text-xs font-bold text-[#162238]"
                    >
                      Dismiss
                    </button>
                    <button
                      onClick={() => resolveReport(r.id, 'ACTION_TAKEN', 'REMOVE_CONTENT')}
                      className="rounded-xl bg-[#F05D43] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Remove Content
                    </button>
                    <button
                      onClick={() => resolveReport(r.id, 'CLOSED', 'DEDUCT_KARMA', -15)}
                      className="rounded-xl bg-[#162238] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Deduct -15 Karma
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="editorial-card p-5 lg:col-span-4">
            <h3 className="font-editorial mb-3 text-lg font-bold text-[#162238]">Moderation Audit Trail</h3>
            <div className="space-y-2.5">
              {data.auditLogs.map((l: any) => (
                <div key={l.id} className="rounded-xl border border-[#E6DEC9] bg-[#FCF9F4] p-3 text-xs">
                  <p className="font-bold text-[#162238]">{l.action}</p>
                  <p className="text-[#51607A]">
                    by {l.actor?.fullName} · {new Date(l.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VERIFICATION QUEUE */}
      {section === 'verification' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="editorial-card p-5 space-y-3">
            <h2 className="font-editorial flex items-center gap-2 text-lg font-bold text-[#162238]">
              <ShieldCheck className="h-5 w-5 text-[#F05D43]" /> Club Verification Queue
            </h2>
            {data.clubs.map((c: any) => (
              <div key={c.id} className="rounded-xl border border-[#E6DEC9] bg-[#FCF9F4] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-[#162238]">{c.name}</p>
                    <p className="text-xs text-[#51607A]">
                      {c.college?.shortName} · {c.category} · Status: <strong>{c.verificationStatus}</strong>
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => verifyEntity('club', c.id, 'VERIFIED')}
                      className="rounded-lg bg-[#0E9F87] px-2.5 py-1 text-xs font-bold text-white"
                    >
                      Verify
                    </button>
                    <button
                      onClick={() => verifyEntity('club', c.id, 'SUSPENDED')}
                      className="rounded-lg bg-[#FFE4DE] px-2.5 py-1 text-xs font-bold text-[#C83D24]"
                    >
                      Suspend
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="editorial-card p-5 space-y-3">
            <h2 className="font-editorial flex items-center gap-2 text-lg font-bold text-[#162238]">
              <CheckCircle2 className="h-5 w-5 text-[#4F46E5]" /> Business Verification Queue
            </h2>
            {data.businesses.map((b: any) => (
              <div key={b.id} className="rounded-xl border border-[#E6DEC9] bg-[#FCF9F4] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-[#162238]">{b.businessName}</p>
                    <p className="text-xs text-[#51607A]">
                      {b.city} · {b.subscription?.planTier || 'FREE'} · Status: <strong>{b.verificationStatus}</strong>
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => verifyEntity('business', b.id, 'VERIFIED')}
                      className="rounded-lg bg-[#4F46E5] px-2.5 py-1 text-xs font-bold text-white"
                    >
                      Verify
                    </button>
                    <button
                      onClick={() => verifyEntity('business', b.id, 'RESTRICTED')}
                      className="rounded-lg bg-[#FFE4DE] px-2.5 py-1 text-xs font-bold text-[#C83D24]"
                    >
                      Restrict
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* COLLEGES SCALING */}
      {section === 'colleges' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleAddCollege} className="editorial-card space-y-3 p-6 lg:col-span-5">
            <h2 className="font-editorial flex items-center gap-2 text-lg font-bold text-[#162238]">
              <Plus className="h-5 w-5 text-[#0E9F87]" /> Register Institution
            </h2>
            <p className="text-xs text-[#51607A]">
              Add new colleges dynamically without hardcoding (PRD Section 11.2).
            </p>
            <input
              required
              value={collegeForm.name}
              onChange={(e) => setCollegeForm({ ...collegeForm, name: e.target.value })}
              placeholder="Full Institution Name"
              className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                value={collegeForm.shortName}
                onChange={(e) => setCollegeForm({ ...collegeForm, shortName: e.target.value.toUpperCase() })}
                placeholder="Short Code (e.g. RGPV)"
                className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
              <input
                value={collegeForm.domain}
                onChange={(e) => setCollegeForm({ ...collegeForm, domain: e.target.value })}
                placeholder="Domain (e.g. rgpv.ac.in)"
                className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                value={collegeForm.city}
                onChange={(e) => setCollegeForm({ ...collegeForm, city: e.target.value })}
                placeholder="City"
                className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
              <input
                required
                value={collegeForm.state}
                onChange={(e) => setCollegeForm({ ...collegeForm, state: e.target.value })}
                placeholder="State"
                className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
            </div>
            <button type="submit" className="w-full rounded-xl bg-[#162238] py-2.5 text-sm font-extrabold text-white">
              Add College to Directory
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-editorial flex items-center gap-2 text-lg font-bold text-[#162238]">
              <Building2 className="h-5 w-5 text-[#162238]" /> Registered Institutions
            </h2>
            {data.colleges.map((c: any) => (
              <div key={c.id} className="editorial-card flex items-center justify-between gap-4 p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-code rounded bg-[#162238] px-2 py-0.5 text-xs font-bold text-white">
                      {c.shortName}
                    </span>
                    <h3 className="font-bold text-[#162238]">{c.name}</h3>
                  </div>
                  <p className="mt-1 text-xs text-[#51607A]">
                    {c.city}, {c.state} {c.domain ? `· @${c.domain}` : ''}
                  </p>
                </div>
                <div className="text-right text-xs font-bold text-[#51607A]">
                  <p>{c._count?.studentProfiles || 0} students</p>
                  <p>{c._count?.resources || 0} notes · {c._count?.events || 0} events</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
