import React from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export function NotificationDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { notifications, unreadCount, markNotificationRead } = useAuth();
  const navigate = useNavigate();

  if (!open) return null;

  const badgeColor = (cat: string) => {
    switch (cat) {
      case 'karma':
        return 'bg-[#FEF3C7] text-[#B45309]';
      case 'events':
        return 'bg-[#FFE4DE] text-[#C83D24]';
      case 'announcements':
        return 'bg-[#CCFBF1] text-[#0F766E]';
      case 'moderation':
        return 'bg-[#FAE8FF] text-[#86198F]';
      default:
        return 'bg-[#E0E7FF] text-[#3730A3]';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#162238]/35">
      <div className="flex h-full w-full max-w-md flex-col border-l-2 border-[#E6DEC9] bg-[#FCF9F4] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E6DEC9] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
              <Bell className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-editorial text-lg font-bold text-[#162238]">Notifications</h2>
              <p className="text-xs text-[#51607A]">{unreadCount} unread updates</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                onClick={() => markNotificationRead()}
                className="inline-flex items-center gap-1 rounded-lg bg-[#F4EDE2] px-2.5 py-1.5 text-xs font-bold text-[#162238] hover:bg-[#E7DEC9]"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Read all
              </button>
            )}
            <button onClick={onClose} className="rounded-lg p-1.5 text-[#51607A] hover:bg-[#F4EDE2]">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {notifications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DFD5C3] bg-white p-8 text-center text-sm text-[#51607A]">
              You are all caught up! Activity notifications appear here.
            </div>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                onClick={async () => {
                  if (!n.isRead) await markNotificationRead(n.id);
                  if (n.link) {
                    navigate(n.link);
                    onClose();
                  }
                }}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  n.isRead
                    ? 'border-[#E6DEC9] bg-white/70 opacity-80'
                    : 'border-[#0E9F87]/50 bg-white shadow-sm'
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className={`editorial-pill ${badgeColor(n.category)}`}>{n.category}</span>
                  <span className="text-[11px] font-medium text-[#51607A]">
                    {new Date(n.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm font-bold text-[#162238]">{n.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#51607A]">{n.body}</p>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
