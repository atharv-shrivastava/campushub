import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Compass,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { CampusLogo, HeroCampusIllustration } from '../components/CampusIllustrations';
import type { UserRole } from '../types';

interface DemoAccount {
  email: string;
  fullName: string;
  role: UserRole;
  subtitle: string;
}

export function WelcomePage() {
  const { user, colleges, collegesLoading, collegesError, refreshColleges, login, register, pushToast } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [selectedRole, setSelectedRole] = useState<'STUDENT' | 'CLUB' | 'BUSINESS'>('STUDENT');
  const [demos, setDemos] = useState<DemoAccount[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Login fields
  const [email, setEmail] = useState('aarav@lnct.ac.in');
  const [password, setPassword] = useState('Campus@2026');

  // Shared registration fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [collegeId, setCollegeId] = useState('');

  // Student-specific fields
  const [branchCode, setBranchCode] = useState('CSE');
  const [branchName, setBranchName] = useState('Computer Science & Engineering');
  const [academicYear, setAcademicYear] = useState(2);
  const [semester, setSemester] = useState(4);

  // Club-specific fields
  const [clubName, setClubName] = useState('');
  const [clubCategory, setClubCategory] = useState('Technical');
  const [clubDesc, setClubDesc] = useState('');
  const [clubOfficialEmail, setClubOfficialEmail] = useState('');
  const [clubRep, setClubRep] = useState('');

  // Business-specific fields
  const [bizName, setBizName] = useState('');
  const [bizCategory, setBizCategory] = useState('Cafes & Restaurants');
  const [bizDesc, setBizDesc] = useState('');
  const [bizAddress, setBizAddress] = useState('');
  const [bizCity, setBizCity] = useState('Bhopal');
  const [bizLocality, setBizLocality] = useState('');
  const [bizPhone, setBizPhone] = useState('');
  const [bizEmail, setBizEmail] = useState('');
  const [bizWebsite, setBizWebsite] = useState('');
  const [bizRep, setBizRep] = useState('');

  useEffect(() => {
    if (user) {
      if (user.role === 'STUDENT') navigate('/student/home');
      else if (user.role === 'CLUB') navigate('/club/overview');
      else if (user.role === 'BUSINESS') navigate('/business/overview');
      else navigate('/admin/moderation');
    }
  }, [user, navigate]);

  useEffect(() => {
    if (colleges.length > 0 && !collegeId) {
      setCollegeId(colleges[0].id);
    }
  }, [colleges, collegeId]);

  useEffect(() => {
    apiRequest<{ demos: DemoAccount[] }>('/auth/demo-accounts')
      .then((d) => setDemos(d.demos))
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const signed = await login(email, password);
      pushToast(`Welcome back, ${signed.fullName}!`);
    } catch (err: any) {
      pushToast(err.message || 'Sign in failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (demoEmail: string) => {
    setSubmitting(true);
    try {
      const signed = await login(demoEmail, 'Campus@2026');
      pushToast(`Signed in as ${signed.fullName} (${signed.role})`);
    } catch (err: any) {
      pushToast(err.message || 'Demo login failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let payload: Record<string, any>;
      if (selectedRole === 'STUDENT') {
        payload = {
          role: 'STUDENT',
          fullName: regName,
          email: regEmail,
          password: regPassword,
          collegeId,
          branchCode,
          branchName,
          academicYear,
          semester,
        };
      } else if (selectedRole === 'CLUB') {
        payload = {
          role: 'CLUB',
          fullName: regName,
          email: regEmail,
          password: regPassword,
          collegeId,
          clubName,
          category: clubCategory,
          description: clubDesc,
          officialEmail: clubOfficialEmail || regEmail,
          representativeInfo: clubRep || regName,
        };
      } else {
        payload = {
          role: 'BUSINESS',
          fullName: regName,
          email: regEmail,
          password: regPassword,
          businessName: bizName,
          category: bizCategory,
          description: bizDesc,
          address: bizAddress,
          city: bizCity,
          locality: bizLocality,
          contactPhone: bizPhone,
          contactEmail: bizEmail || regEmail,
          websiteUrl: bizWebsite,
          representativeInfo: bizRep || regName,
        };
      }
      const created = await register(payload);
      pushToast(`Welcome to CampusHub, ${created.fullName}!`);
    } catch (err: any) {
      pushToast(err.message || 'Registration failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const roleBadgeStyle = (r: UserRole) => {
    if (r === 'STUDENT') return 'bg-[#CCFBF1] text-[#065F4F] border-[#0E9F87]/30';
    if (r === 'CLUB') return 'bg-[#FFE4DE] text-[#9A2B17] border-[#F05D43]/30';
    if (r === 'BUSINESS') return 'bg-[#E0E7FF] text-[#312E81] border-[#4F46E5]/30';
    return 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/40';
  };

  const selectedCollegeObj = colleges.find((c) => c.id === collegeId);

  return (
    <div className="min-h-screen bg-[#FCF9F4]">
      {/* Signature 4-Color Editorial Banner */}
      <div className="grid h-2 w-full grid-cols-4">
        <div className="bg-[#0E9F87]" />
        <div className="bg-[#F05D43]" />
        <div className="bg-[#F59E0B]" />
        <div className="bg-[#4F46E5]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <CampusLogo size={38} />
          <div className="flex flex-wrap items-center gap-2">
            <span className="editorial-pill bg-[#CCFBF1] text-[#065F4F]">
              <GraduationCap className="h-3.5 w-3.5" /> Multi-College Scoped
            </span>
            <span className="editorial-pill bg-[#E0E7FF] text-[#312E81]">
              <Store className="h-3.5 w-3.5" /> Shared Local Business Directory
            </span>
          </div>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-12">
          {/* Left Editorial Showcase */}
          <div className="space-y-6 lg:col-span-7">
            <div className="dot-grid-bg rounded-3xl border-2 border-[#E6DEC9] bg-white p-6 sm:p-8">
              <div className="grid items-center gap-6 md:grid-cols-12">
                <div className="space-y-4 md:col-span-7">
                  <span className="editorial-pill bg-[#FEF3C7] text-[#92400E]">
                    <Sparkles className="h-3.5 w-3.5" /> One Platform · Three Distinct Workspaces
                  </span>
                  <h1 className="font-editorial text-3xl font-extrabold leading-[1.1] tracking-tight text-[#162238] sm:text-5xl">
                    A connected ecosystem for <span className="text-[#0E9F87]">campus life.</span>
                  </h1>
                  <p className="text-base leading-relaxed text-[#51607A]">
                    Personalized semester notes & PYQs, college-scoped events, Lost & Found, clubs, Karma reputation, and a shared city-wide student business directory.
                  </p>
                </div>
                <div className="flex justify-center md:col-span-5">
                  <HeroCampusIllustration />
                </div>
              </div>
            </div>

            {/* 3 Role Pillars */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="editorial-card border-t-4 border-t-[#0E9F87] p-5">
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#CCFBF1] text-[#0E9F87]">
                  <BookOpen className="h-5 w-5" />
                </div>
                <h3 className="font-editorial text-lg font-bold text-[#162238]">Students</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#51607A]">
                  Notes filtered by college, branch & semester, plus campus events, Lost & Found, polls, and Karma badges.
                </p>
              </div>
              <div className="editorial-card border-t-4 border-t-[#F05D43] p-5">
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFE4DE] text-[#F05D43]">
                  <Users className="h-5 w-5" />
                </div>
                <h3 className="font-editorial text-lg font-bold text-[#162238]">College Clubs</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#51607A]">
                  Dedicated event builder, verified notices, role-based officer permissions, and member management.
                </p>
              </div>
              <div className="editorial-card border-t-4 border-t-[#4F46E5] p-5">
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E0E7FF] text-[#4F46E5]">
                  <Compass className="h-5 w-5" />
                </div>
                <h3 className="font-editorial text-lg font-bold text-[#162238]">Local Businesses</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#51607A]">
                  One platform-wide listing discovered across every campus, with student coupons and engagement insights.
                </p>
              </div>
            </div>

            {/* One-Click Demo Switcher */}
            {demos.length > 0 && (
              <div className="editorial-card bg-[#FAF6EE] p-5">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="font-editorial text-base font-bold text-[#162238]">
                      Explore Live Workspaces Instantly
                    </h2>
                    <p className="text-xs text-[#51607A]">
                      Click any persona below to jump directly into its dedicated interface.
                    </p>
                  </div>
                  <span className="font-code hidden rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#51607A] sm:inline">
                    pw: Campus@2026
                  </span>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {demos.map((d) => (
                    <button
                      key={d.email}
                      disabled={submitting}
                      onClick={() => handleQuickDemo(d.email)}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#E6DEC9] bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-[#162238] hover:shadow-sm"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-bold text-[#162238]">{d.fullName}</span>
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${roleBadgeStyle(d.role)}`}>
                            {d.role}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#51607A]">{d.subtitle}</p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#51607A]" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Auth & Role-Specific Onboarding Panel */}
          <div className="editorial-card p-6 sm:p-7 lg:col-span-5">
            <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-2xl bg-[#F4EDE2] p-1.5">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`rounded-xl py-2.5 text-sm font-bold transition ${
                  mode === 'login' ? 'bg-white text-[#162238] shadow-sm' : 'text-[#51607A] hover:text-[#162238]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`rounded-xl py-2.5 text-sm font-bold transition ${
                  mode === 'register' ? 'bg-white text-[#162238] shadow-sm' : 'text-[#51607A] hover:text-[#162238]'
                }`}
              >
                Create Account
              </button>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#51607A]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3.5 py-2.5 text-sm font-medium text-[#162238] focus:border-[#0E9F87] focus:outline-none"
                    placeholder="you@college.edu"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#51607A]">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3.5 py-2.5 text-sm font-medium text-[#162238] focus:border-[#0E9F87] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#162238] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#233454] disabled:opacity-60"
                >
                  <span>{submitting ? 'Signing in...' : 'Enter CampusHub'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <div className="rounded-xl border border-[#CCFBF1] bg-[#F0FDFA] p-3.5 text-xs text-[#065F4F]">
                  <div className="flex items-center gap-2 font-bold">
                    <ShieldCheck className="h-4 w-4 text-[#0E9F87]" />
                    Role-Based Workspaces Enforced
                  </div>
                  <p className="mt-1 text-[#0F766E]">
                    Student, Club, Business, and Admin accounts launch dedicated workspaces with backend permission enforcement.
                  </p>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                {/* Step 1: Account Type Selection (Section 2.1) */}
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#51607A]">
                    1. Choose Your Account Type
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'STUDENT' as const, label: 'Student', color: 'border-[#0E9F87] bg-[#CCFBF1]/60 text-[#065F4F]' },
                      { id: 'CLUB' as const, label: 'Club', color: 'border-[#F05D43] bg-[#FFE4DE]/70 text-[#9A2B17]' },
                      { id: 'BUSINESS' as const, label: 'Business', color: 'border-[#4F46E5] bg-[#E0E7FF]/70 text-[#312E81]' },
                    ].map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setSelectedRole(r.id)}
                        className={`rounded-xl border-2 py-2.5 text-xs font-extrabold transition ${
                          selectedRole === r.id
                            ? r.color
                            : 'border-[#E6DEC9] bg-[#FCF9F4] text-[#51607A] hover:border-[#CFC3AC]'
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Common Identity Fields */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#51607A]">
                      {selectedRole === 'STUDENT' ? 'Full Name' : 'Representative Name'}
                    </label>
                    <input
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="e.g. Kabir Sharma"
                      className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#51607A]">Account Email</label>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder={selectedRole === 'STUDENT' ? 'you@lnct.ac.in' : 'contact@domain.com'}
                      className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#51607A]">Password (min 6 chars)</label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
                  />
                </div>

                {/* Role-Specific Onboarding Fields */}
                {selectedRole === 'STUDENT' && (
                  <div className="space-y-3 rounded-2xl border border-[#0E9F87]/30 bg-[#F0FDFA] p-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#065F4F]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Academic Personalisation
                    </p>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#51607A]">College</label>
                      <select
                        value={collegeId}
                        required
                        disabled={collegesLoading || colleges.length === 0}
                        onChange={(e) => setCollegeId(e.target.value)}
                        className="w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-[#F4EDE2] disabled:text-[#8A8A8A]"
                      >
                        <option value="" disabled>
                          {collegesLoading ? 'Loading colleges…' : colleges.length ? 'Select your college' : 'No colleges available'}
                        </option>
                        {colleges.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.shortName} — {c.name}
                          </option>
                        ))}
                      </select>
                      {collegesError && (
                        <div className="mt-2 flex items-center justify-between gap-3 rounded-lg bg-[#FFF1EE] px-3 py-2 text-xs text-[#9A2B17]">
                          <span>{collegesError}</span>
                          <button type="button" onClick={() => void refreshColleges()} className="shrink-0 font-bold underline">
                            Retry
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-[#51607A]">Branch</label>
                        <select
                          value={branchCode}
                          onChange={(e) => {
                            const code = e.target.value;
                            setBranchCode(code);
                            const dept = selectedCollegeObj?.departments.find((d) => d.code === code);
                            if (dept) setBranchName(dept.name);
                          }}
                          className="w-full rounded-xl border border-[#DFD5C3] bg-white px-2.5 py-2 text-sm"
                        >
                          {(selectedCollegeObj?.departments.length
                            ? selectedCollegeObj.departments
                            : [
                                { code: 'CSE', name: 'Computer Science & Engineering' },
                                { code: 'ECE', name: 'Electronics & Communication' },
                                { code: 'ME', name: 'Mechanical Engineering' },
                              ]
                          ).map((d) => (
                            <option key={d.code} value={d.code}>
                              {d.code}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-[#51607A]">Year</label>
                        <select
                          value={academicYear}
                          onChange={(e) => setAcademicYear(Number(e.target.value))}
                          className="w-full rounded-xl border border-[#DFD5C3] bg-white px-2.5 py-2 text-sm"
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
                          className="w-full rounded-xl border border-[#DFD5C3] bg-white px-2.5 py-2 text-sm"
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
                )}

                {selectedRole === 'CLUB' && (
                  <div className="space-y-3 rounded-2xl border border-[#F05D43]/30 bg-[#FFF5F2] p-3.5">
                    <p className="text-xs font-extrabold text-[#9A2B17]">
                      Club Identity & Verification Setup
                    </p>
                    <select
                      value={collegeId}
                      onChange={(e) => setCollegeId(e.target.value)}
                      className="w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-sm"
                    >
                      {colleges.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.shortName} — {c.name}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        value={clubName}
                        onChange={(e) => setClubName(e.target.value)}
                        placeholder="Club Name"
                        className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-sm"
                      />
                      <select
                        value={clubCategory}
                        onChange={(e) => setClubCategory(e.target.value)}
                        className="rounded-xl border border-[#DFD5C3] bg-white px-2.5 py-2 text-sm"
                      >
                        <option>Technical</option>
                        <option>Cultural</option>
                        <option>Sports</option>
                        <option>Entrepreneurship</option>
                        <option>Design</option>
                        <option>Literary</option>
                      </select>
                    </div>
                    <input
                      type="email"
                      value={clubOfficialEmail}
                      onChange={(e) => setClubOfficialEmail(e.target.value)}
                      placeholder="Official Club Email"
                      className="w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-sm"
                    />
                    <input
                      value={clubRep}
                      onChange={(e) => setClubRep(e.target.value)}
                      placeholder="Representative Role (e.g. President, CSE 3rd Yr)"
                      className="w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-sm"
                    />
                    <textarea
                      required
                      minLength={10}
                      rows={2}
                      value={clubDesc}
                      onChange={(e) => setClubDesc(e.target.value)}
                      placeholder="Club mission & activities..."
                      className="w-full rounded-xl border border-[#DFD5C3] bg-white p-2.5 text-sm"
                    />
                  </div>
                )}

                {selectedRole === 'BUSINESS' && (
                  <div className="space-y-2.5 rounded-2xl border border-[#4F46E5]/30 bg-[#EEF2FF] p-3.5">
                    <p className="text-xs font-extrabold text-[#312E81]">
                      Platform-Wide Business Profile (Visible Across All Colleges)
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        value={bizName}
                        onChange={(e) => setBizName(e.target.value)}
                        placeholder="Business Name"
                        className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-sm"
                      />
                      <select
                        value={bizCategory}
                        onChange={(e) => setBizCategory(e.target.value)}
                        className="rounded-xl border border-[#DFD5C3] bg-white px-2 py-2 text-sm"
                      >
                        <option>Cafes & Restaurants</option>
                        <option>Stationery & Printing</option>
                        <option>Bookstores</option>
                        <option>Coaching & Education</option>
                        <option>Hostels & Accommodation</option>
                        <option>Electronics & Accessories</option>
                        <option>Gyms & Fitness</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        value={bizCity}
                        onChange={(e) => setBizCity(e.target.value)}
                        placeholder="City"
                        className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-sm"
                      />
                      <input
                        required
                        value={bizLocality}
                        onChange={(e) => setBizLocality(e.target.value)}
                        placeholder="Locality (e.g. MP Nagar)"
                        className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <input
                      required
                      value={bizAddress}
                      onChange={(e) => setBizAddress(e.target.value)}
                      placeholder="Street Address"
                      className="w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-sm"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        value={bizPhone}
                        onChange={(e) => setBizPhone(e.target.value)}
                        placeholder="Phone"
                        className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-sm"
                      />
                      <input
                        value={bizWebsite}
                        onChange={(e) => setBizWebsite(e.target.value)}
                        placeholder="Website (optional)"
                        className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <textarea
                      required
                      minLength={10}
                      rows={2}
                      value={bizDesc}
                      onChange={(e) => setBizDesc(e.target.value)}
                      placeholder="What products, student services or discounts do you offer?"
                      className="w-full rounded-xl border border-[#DFD5C3] bg-white p-2.5 text-sm"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0E9F87] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#0B8672] disabled:opacity-60"
                >
                  <Building2 className="h-4 w-4" />
                  <span>{submitting ? 'Creating workspace...' : `Create ${selectedRole} Account`}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
