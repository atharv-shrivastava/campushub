import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  BookOpen,
  Download,
  Edit3,
  Eye,
  FileText,
  Flag,
  Plus,
  Search,
  Sparkles,
  ThumbsUp,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest, resolveApiUrl } from '../../lib/api';
import { EmptyStateArt } from '../../components/CampusIllustrations';
import { ReportModal } from '../../components/ReportModal';

const RESOURCE_TYPES = [
  'Subject notes',
  'Assignments',
  'Previous-year question papers',
  'Lab manuals and practical files',
  'Study guides and reference material',
  'Other academic documents',
];

export function StudentAcademics() {
  const { user, colleges, refreshUser, pushToast } = useAuth();
  const [searchParams] = useSearchParams();
  const sp = user?.studentProfile;

  const [resources, setResources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [branchCode, setBranchCode] = useState(sp?.branchCode || 'ALL');
  const [semester, setSemester] = useState<string>(sp?.semester ? String(sp.semester) : '');
  const [resourceType, setResourceType] = useState('ALL');
  const [sort, setSort] = useState<'newest' | 'useful'>('newest');

  // Modals
  const [previewItem, setPreviewItem] = useState<any | null>(null);
  const [uploadOpen, setUploadOpen] = useState(searchParams.get('upload') === '1');
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [reportTarget, setReportTarget] = useState<{ id: string; title: string } | null>(null);

  // Upload wizard state (PRD 4.1 6-step workflow)
  const [upStep, setUpStep] = useState(1);
  const [upType, setUpType] = useState(RESOURCE_TYPES[0]);
  const [upSubjectName, setUpSubjectName] = useState('');
  const [upSubjectCode, setUpSubjectCode] = useState('');
  const [upTitle, setUpTitle] = useState('');
  const [upDesc, setUpDesc] = useState('');
  const [upNotesText, setUpNotesText] = useState('');
  const [upFile, setUpFile] = useState<File | null>(null);
  const [upCollegeId, setUpCollegeId] = useState(sp?.collegeId || '');
  const [upBranch, setUpBranch] = useState(sp?.branchCode || 'CSE');
  const [upYear, setUpYear] = useState(sp?.academicYear || 2);
  const [upSem, setUpSem] = useState(sp?.semester || 4);
  const [uploading, setUploading] = useState(false);

  const loadResources = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (sp?.collegeId) params.set('collegeId', sp.collegeId);
      if (branchCode && branchCode !== 'ALL') params.set('branchCode', branchCode);
      if (semester) params.set('semester', semester);
      if (resourceType !== 'ALL') params.set('resourceType', resourceType);
      if (q.trim()) params.set('q', q.trim());
      params.set('sort', sort);

      const res = await apiRequest<{ resources: any[] }>(`/academics/resources?${params.toString()}`);
      setResources(res.resources);
    } catch (err: any) {
      pushToast(err.message || 'Failed to load academic resources', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sp) {
      setBranchCode(sp.branchCode);
      setSemester(String(sp.semester));
      setUpCollegeId(sp.collegeId);
      setUpBranch(sp.branchCode);
      setUpYear(sp.academicYear);
      setUpSem(sp.semester);
    }
  }, [sp?.collegeId, sp?.branchCode, sp?.semester]);

  useEffect(() => {
    loadResources();
  }, [sp?.collegeId, branchCode, semester, resourceType, sort]);

  const currentCollege = colleges.find((c) => c.id === (upCollegeId || sp?.collegeId));
  const availableSubjects =
    currentCollege?.departments.flatMap((d) => d.subjects) || [];

  const handleToggleUseful = async (r: any) => {
    try {
      const res = await apiRequest<{ markedUseful: boolean; usefulCount: number }>(
        `/academics/resources/${r.id}/useful`,
        { method: 'POST' }
      );
      setResources((prev) =>
        prev.map((item) =>
          item.id === r.id
            ? { ...item, markedUsefulByMe: res.markedUseful, usefulCount: res.usefulCount }
            : item
        )
      );
      pushToast(res.markedUseful ? 'Marked useful (+3 Karma to author)!' : 'Removed useful vote');
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleToggleBookmark = async (r: any) => {
    try {
      const res = await apiRequest<{ isBookmarked: boolean }>('/academics/bookmarks/toggle', {
        method: 'POST',
        body: JSON.stringify({ targetType: 'RESOURCE', targetId: r.id }),
      });
      setResources((prev) =>
        prev.map((item) => (item.id === r.id ? { ...item, isBookmarked: res.isBookmarked } : item))
      );
      pushToast(res.isBookmarked ? 'Saved to your bookmarks' : 'Removed from bookmarks', 'info');
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleDownload = async (r: any) => {
    try {
      const res = await apiRequest<{ downloadsCount: number }>(`/academics/resources/${r.id}/download`, {
        method: 'POST',
      });
      setResources((prev) =>
        prev.map((item) => (item.id === r.id ? { ...item, downloadsCount: res.downloadsCount } : item))
      );
      if (r.storageKey) {
        window.open(resolveApiUrl(r.storageKey), '_blank');
      } else {
        const blob = new Blob([r.previewText || `${r.title}\n\n${r.description}`], {
          type: 'text/markdown',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = r.fileName || `${r.subjectCode}-notes.md`;
        a.click();
        URL.revokeObjectURL(url);
      }
      pushToast(`Downloaded ${r.fileName}`);
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('collegeId', upCollegeId || sp?.collegeId || '');
      fd.append('branchCode', upBranch);
      fd.append('academicYear', String(upYear));
      fd.append('semester', String(upSem));
      fd.append('subjectName', upSubjectName);
      fd.append('subjectCode', upSubjectCode);
      fd.append('resourceType', upType);
      fd.append('title', upTitle);
      fd.append('description', upDesc);
      if (upNotesText.trim()) fd.append('previewText', upNotesText.trim());
      if (upFile) fd.append('file', upFile);

      await apiRequest('/academics/resources', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });

      pushToast('Resource published! +10 Karma earned.');
      setUploadOpen(false);
      setUpStep(1);
      setUpTitle('');
      setUpDesc('');
      setUpNotesText('');
      setUpFile(null);
      await refreshUser();
      await loadResources();
    } catch (err: any) {
      pushToast(err.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    try {
      await apiRequest(`/academics/resources/${editingItem.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editingItem.title,
          description: editingItem.description,
          subjectCode: editingItem.subjectCode,
          subjectName: editingItem.subjectName,
          resourceType: editingItem.resourceType,
        }),
      });
      pushToast('Resource metadata updated');
      setEditingItem(null);
      loadResources();
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this academic resource permanently?')) return;
    try {
      await apiRequest(`/academics/resources/${id}`, { method: 'DELETE' });
      setResources((prev) => prev.filter((r) => r.id !== id));
      pushToast('Upload deleted', 'info');
    } catch (err: any) {
      pushToast(err.message, 'error');
    }
  };

  const typeBadge = (t: string) => {
    if (t.includes('notes')) return 'bg-[#CCFBF1] text-[#065F4F]';
    if (t.includes('question')) return 'bg-[#FFE4DE] text-[#9A2B17]';
    if (t.includes('Lab')) return 'bg-[#E0E7FF] text-[#312E81]';
    if (t.includes('Assignments')) return 'bg-[#FEF3C7] text-[#92400E]';
    return 'bg-[#FAE8FF] text-[#86198F]';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border-2 border-[#E6DEC9] bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <span className="editorial-pill bg-[#CCFBF1] text-[#065F4F]">
            <BookOpen className="h-3.5 w-3.5" /> Scoped to {sp?.college?.shortName || 'Your College'}
          </span>
          <h1 className="font-editorial mt-2 text-2xl font-extrabold text-[#162238] sm:text-3xl">
            Academic Resource Hub
          </h1>
          <p className="mt-1 text-sm text-[#51607A]">
            Verified notes, previous-year papers, and lab manuals filtered to your branch and semester.
          </p>
        </div>
        <button
          onClick={() => setUploadOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0E9F87] px-5 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#065F4F] transition hover:bg-[#0B8672]"
        >
          <Plus className="h-4 w-4" />
          <span>Upload Resource (+10 Karma)</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="editorial-card space-y-3 p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#51607A]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadResources()}
              placeholder="Search by subject code (e.g. CS-402) or title..."
              className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] py-2.5 pl-10 pr-4 text-sm font-medium text-[#162238] focus:border-[#0E9F87] focus:outline-none"
            />
          </div>
          <select
            value={branchCode}
            onChange={(e) => setBranchCode(e.target.value)}
            className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm font-semibold md:col-span-2"
          >
            <option value="ALL">All Branches</option>
            <option value="CSE">CSE</option>
            <option value="ECE">ECE</option>
            <option value="ME">ME</option>
            <option value="IT">IT</option>
          </select>
          <select
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm font-semibold md:col-span-2"
          >
            <option value="">All Semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={String(s)}>
                Semester {s}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as 'newest' | 'useful')}
            className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm font-semibold md:col-span-2"
          >
            <option value="newest">Sort: Newest</option>
            <option value="useful">Sort: Most Useful</option>
          </select>
          <button
            onClick={loadResources}
            className="rounded-xl bg-[#162238] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#233454] md:col-span-1"
          >
            Go
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          {['ALL', ...RESOURCE_TYPES].map((t) => (
            <button
              key={t}
              onClick={() => setResourceType(t)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                resourceType === t
                  ? 'bg-[#162238] text-white'
                  : 'bg-[#F4EDE2] text-[#51607A] hover:bg-[#E7DEC9] hover:text-[#162238]'
              }`}
            >
              {t === 'ALL' ? 'All Categories' : t}
            </button>
          ))}
        </div>
      </div>

      {/* Resource Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-2xl border border-[#E6DEC9] bg-white/70" />
          ))}
        </div>
      ) : resources.length === 0 ? (
        <EmptyStateArt
          accent="#0E9F87"
          label="No matching academic resources in this scope yet. Try clearing filters or upload the first note!"
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {resources.map((r) => {
            const isOwner = r.uploaderId === user?.id;
            return (
              <article key={r.id} className="editorial-card editorial-card-interactive flex flex-col justify-between p-5">
                <div>
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-code rounded-lg border border-[#162238]/15 bg-[#162238] px-2.5 py-0.5 text-xs font-bold text-white">
                        {r.subjectCode}
                      </span>
                      <span className={`editorial-pill ${typeBadge(r.resourceType)}`}>{r.resourceType}</span>
                      {r.moderationState === 'UNDER_REVIEW' && (
                        <span className="editorial-pill bg-[#FEF3C7] text-[#92400E]">Under Review</span>
                      )}
                    </div>
                    <span className="font-code text-[11px] font-semibold text-[#51607A]">
                      {r.branchCode} · Sem {r.semester} · {r.fileType}
                    </span>
                  </div>

                  <h3 className="font-editorial text-lg font-bold text-[#162238]">{r.title}</h3>
                  <p className="mt-0.5 text-xs font-bold text-[#0E9F87]">{r.subjectName}</p>
                  {r.description && (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#51607A]">{r.description}</p>
                  )}
                </div>

                <div className="mt-4 space-y-3 border-t border-[#F0E9DA] pt-3.5">
                  <div className="flex items-center justify-between text-xs text-[#51607A]">
                    <span>
                      Uploaded by <strong className="text-[#162238]">{r.uploader?.fullName}</strong> ·{' '}
                      {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                    <span className="font-code">
                      {r.downloadsCount} dl · {Math.max(1, Math.round(r.fileSize / 1024))} KB
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => setPreviewItem(r)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#F4EDE2] px-3 py-1.5 text-xs font-bold text-[#162238] hover:bg-[#E6DEC9]"
                      >
                        <Eye className="h-3.5 w-3.5" /> Preview
                      </button>
                      <button
                        onClick={() => handleDownload(r)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E9F87] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0B8672]"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </button>
                      <button
                        onClick={() => handleToggleUseful(r)}
                        disabled={isOwner}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                          r.markedUsefulByMe
                            ? 'border-[#F59E0B] bg-[#FEF3C7] text-[#92400E]'
                            : 'border-[#DFD5C3] bg-white text-[#51607A] hover:border-[#F59E0B]'
                        } disabled:opacity-50`}
                        title={isOwner ? 'Cannot mark own upload useful' : 'Mark useful (+3 Karma)'}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" /> Useful ({r.usefulCount})
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleToggleBookmark(r)}
                        className={`rounded-lg p-1.5 transition ${
                          r.isBookmarked ? 'bg-[#FEF3C7] text-[#D97706]' : 'text-[#51607A] hover:bg-[#F4EDE2]'
                        }`}
                        aria-label="Bookmark resource"
                      >
                        <Bookmark className="h-4 w-4" fill={r.isBookmarked ? 'currentColor' : 'none'} />
                      </button>
                      {isOwner ? (
                        <>
                          <button
                            onClick={() => setEditingItem({ ...r })}
                            className="rounded-lg p-1.5 text-[#51607A] hover:bg-[#F4EDE2]"
                            aria-label="Edit upload"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(r.id)}
                            className="rounded-lg p-1.5 text-[#C83D24] hover:bg-[#FFE4DE]"
                            aria-label="Delete upload"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => setReportTarget({ id: r.id, title: r.title })}
                          className="rounded-lg p-1.5 text-[#51607A] hover:bg-[#FFE4DE] hover:text-[#C83D24]"
                          aria-label="Report resource"
                        >
                          <Flag className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#162238]/50 p-4">
          <div className="editorial-card flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#E6DEC9] bg-[#FAF6EE] px-6 py-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="h-5 w-5 shrink-0 text-[#0E9F87]" />
                <div className="min-w-0">
                  <h3 className="truncate font-editorial text-lg font-bold text-[#162238]">
                    {previewItem.title}
                  </h3>
                  <p className="font-code text-xs text-[#51607A]">
                    {previewItem.subjectCode} · {previewItem.fileName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPreviewItem(null)}
                className="rounded-lg p-1.5 text-[#51607A] hover:bg-[#E6DEC9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {previewItem.storageKey && /\.(png|jpg|jpeg|webp)$/i.test(previewItem.storageKey) ? (
                <img
                  src={resolveApiUrl(previewItem.storageKey)}
                  alt={previewItem.title}
                  className="mx-auto max-h-96 rounded-xl border border-[#E6DEC9]"
                />
              ) : (
                <pre className="whitespace-pre-wrap rounded-2xl border border-[#E6DEC9] bg-[#FCF9F4] p-5 font-sans text-sm leading-relaxed text-[#162238]">
                  {previewItem.previewText ||
                    previewItem.description ||
                    'File preview ready for download.'}
                </pre>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t border-[#E6DEC9] bg-white px-6 py-3.5">
              <button
                onClick={() => handleDownload(previewItem)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0E9F87] px-4 py-2 text-sm font-bold text-white"
              >
                <Download className="h-4 w-4" /> Download File
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6-Step Upload Wizard Modal (PRD 4.1) */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#162238]/50 p-4">
          <div className="editorial-card w-full max-w-lg p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <span className="editorial-pill bg-[#CCFBF1] text-[#065F4F]">
                  <Sparkles className="h-3.5 w-3.5" /> Step {upStep} of 3 · +10 Karma
                </span>
                <h3 className="font-editorial mt-1.5 text-xl font-bold text-[#162238]">
                  Upload Academic Resource
                </h3>
              </div>
              <button onClick={() => setUploadOpen(false)} className="rounded-lg p-1.5 hover:bg-[#F4EDE2]">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              {upStep === 1 && (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase text-[#51607A]">
                      1. Resource Category
                    </label>
                    <select
                      value={upType}
                      onChange={(e) => setUpType(e.target.value)}
                      className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm font-semibold"
                    >
                      {RESOURCE_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase text-[#51607A]">
                      2. Quick Select Subject (or enter below)
                    </label>
                    <select
                      onChange={(e) => {
                        const sub = availableSubjects.find((s) => s.code === e.target.value);
                        if (sub) {
                          setUpSubjectCode(sub.code);
                          setUpSubjectName(sub.name);
                          setUpSem(sub.semester);
                          setUpYear(sub.year);
                        }
                      }}
                      className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm"
                      defaultValue=""
                    >
                      <option value="">-- Choose from college subjects --</option>
                      {availableSubjects.map((s) => (
                        <option key={s.id} value={s.code}>
                          {s.code} — {s.name} (Sem {s.semester})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      required
                      value={upSubjectCode}
                      onChange={(e) => setUpSubjectCode(e.target.value)}
                      placeholder="Code (CS-402)"
                      className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm font-mono"
                    />
                    <input
                      required
                      value={upSubjectName}
                      onChange={(e) => setUpSubjectName(e.target.value)}
                      placeholder="Subject Name"
                      className="col-span-2 rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (!upSubjectCode || !upSubjectName) {
                          pushToast('Enter subject code and name first', 'error');
                          return;
                        }
                        setUpStep(2);
                      }}
                      className="rounded-xl bg-[#162238] px-5 py-2.5 text-sm font-bold text-white"
                    >
                      Next: Details & File
                    </button>
                  </div>
                </>
              )}

              {upStep === 2 && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase text-[#51607A]">
                      3. Resource Title
                    </label>
                    <input
                      required
                      value={upTitle}
                      onChange={(e) => setUpTitle(e.target.value)}
                      placeholder="e.g. Unit 4 Graph Algorithms Visual Notes"
                      className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase text-[#51607A]">
                      Description (optional)
                    </label>
                    <textarea
                      rows={2}
                      value={upDesc}
                      onChange={(e) => setUpDesc(e.target.value)}
                      placeholder="Topics covered, professor/exam year..."
                      className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] p-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase text-[#51607A]">
                      4. Attach Document (PDF, MD, TXT, Image, DOCX) or Paste Study Note
                    </label>
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#0E9F87]/50 bg-[#F0FDFA] px-4 py-3 text-xs font-bold text-[#065F4F] hover:bg-[#CCFBF1]/50">
                      <Upload className="h-4 w-4" />
                      <span>{upFile ? upFile.name : 'Choose a file (optional if typing notes below)'}</span>
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => setUpFile(e.target.files?.[0] || null)}
                      />
                    </label>
                    <textarea
                      rows={3}
                      value={upNotesText}
                      onChange={(e) => setUpNotesText(e.target.value)}
                      placeholder="Or paste markdown / cheat-sheet notes directly for instant in-app preview..."
                      className="mt-2 w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] p-2.5 text-xs"
                    />
                  </div>
                  <div className="flex justify-between">
                    <button
                      type="button"
                      onClick={() => setUpStep(1)}
                      className="rounded-xl border border-[#DFD5C3] px-4 py-2 text-sm font-bold text-[#51607A]"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!upTitle.trim()) {
                          pushToast('Please enter a title', 'error');
                          return;
                        }
                        setUpStep(3);
                      }}
                      className="rounded-xl bg-[#162238] px-5 py-2.5 text-sm font-bold text-white"
                    >
                      Next: Confirm Scope
                    </button>
                  </div>
                </>
              )}

              {upStep === 3 && (
                <>
                  <p className="rounded-xl bg-[#FAF6EE] p-3 text-xs text-[#51607A]">
                    5. Confirm college, branch, year, and semester scope. Resources stay discoverable within this academic scope.
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#51607A]">College</label>
                      <select
                        value={upCollegeId}
                        onChange={(e) => setUpCollegeId(e.target.value)}
                        className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-2.5 py-2 text-sm"
                      >
                        {colleges.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.shortName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#51607A]">Branch</label>
                      <input
                        value={upBranch}
                        onChange={(e) => setUpBranch(e.target.value)}
                        className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-2.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#51607A]">Year</label>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={upYear}
                        onChange={(e) => setUpYear(Number(e.target.value))}
                        className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-2.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#51607A]">Semester</label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={upSem}
                        onChange={(e) => setUpSem(Number(e.target.value))}
                        className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-2.5 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setUpStep(2)}
                      className="rounded-xl border border-[#DFD5C3] px-4 py-2 text-sm font-bold text-[#51607A]"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={uploading}
                      className="rounded-xl bg-[#0E9F87] px-5 py-2.5 text-sm font-extrabold text-white"
                    >
                      {uploading ? 'Publishing...' : '6. Publish Resource'}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Edit Metadata Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#162238]/50 p-4">
          <div className="editorial-card w-full max-w-md p-6">
            <h3 className="font-editorial mb-4 text-lg font-bold text-[#162238]">Edit Resource Metadata</h3>
            <form onSubmit={handleSaveEdit} className="space-y-3">
              <input
                required
                value={editingItem.title}
                onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  value={editingItem.subjectCode}
                  onChange={(e) => setEditingItem({ ...editingItem, subjectCode: e.target.value })}
                  className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
                />
                <input
                  required
                  value={editingItem.subjectName}
                  onChange={(e) => setEditingItem({ ...editingItem, subjectName: e.target.value })}
                  className="rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2 text-sm"
                />
              </div>
              <textarea
                rows={3}
                value={editingItem.description}
                onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] p-2.5 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="rounded-xl border border-[#DFD5C3] px-4 py-2 text-sm font-bold"
                >
                  Cancel
                </button>
                <button type="submit" className="rounded-xl bg-[#0E9F87] px-4 py-2 text-sm font-bold text-white">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {reportTarget && (
        <ReportModal
          targetType="RESOURCE"
          targetId={reportTarget.id}
          targetTitle={reportTarget.title}
          onClose={() => setReportTarget(null)}
        />
      )}
    </div>
  );
}
