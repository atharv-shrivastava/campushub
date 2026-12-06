import React, { useState } from 'react';
import { Flag, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const REPORT_CATEGORIES = [
  'Spam',
  'Fake or misleading information',
  'Inappropriate content',
  'Harassment',
  'Copyright infringement',
  'Fraud or scam',
  'Duplicate content',
  'Wrong college or academic category',
  'Other',
] as const;

interface ReportModalProps {
  targetType:
    | 'RESOURCE'
    | 'EVENT'
    | 'ANNOUNCEMENT'
    | 'LOST_FOUND'
    | 'POST'
    | 'COMMENT'
    | 'CLUB'
    | 'BUSINESS'
    | 'PROMOTION';
  targetId: string;
  targetTitle: string;
  onClose: () => void;
}

export function ReportModal({ targetType, targetId, targetTitle, onClose }: ReportModalProps) {
  const { pushToast } = useAuth();
  const [category, setCategory] = useState<string>(REPORT_CATEGORIES[0]);
  const [explanation, setExplanation] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/reports', {
        method: 'POST',
        body: JSON.stringify({ targetType, targetId, category, explanation }),
      });
      pushToast(res.message || 'Report submitted for moderation review.', 'info');
      onClose();
    } catch (err: any) {
      pushToast(err.message || 'Failed to submit report', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#162238]/45 p-4">
      <div className="editorial-card w-full max-w-md p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFE4DE] text-[#C83D24]">
              <Flag className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-editorial text-lg font-bold text-[#162238]">Report Content</h3>
              <p className="text-xs text-[#51607A] line-clamp-1">{targetTitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#51607A] hover:bg-[#F4EDE2]"
            aria-label="Close report dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#51607A]">
              Reason
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] px-3 py-2.5 text-sm font-medium text-[#162238] focus:border-[#0E9F87] focus:outline-none"
            >
              {REPORT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#51607A]">
              Optional Context for Moderators
            </label>
            <textarea
              rows={3}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Explain what looks wrong or misleading..."
              className="w-full rounded-xl border border-[#DFD5C3] bg-[#FCF9F4] p-3 text-sm text-[#162238] focus:border-[#0E9F87] focus:outline-none"
            />
          </div>

          <p className="rounded-xl bg-[#F4EDE2] p-3 text-xs text-[#51607A]">
            Your identity is never exposed to the reported user. A single report never automatically deletes Karma or content without moderator review.
          </p>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#DFD5C3] px-4 py-2 text-sm font-semibold text-[#51607A] hover:bg-[#F4EDE2]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#F05D43] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#DC4B32] disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
