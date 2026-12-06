import React from 'react';

export function CampusLogo({ size = 34 }: { size?: number }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#162238" />
        <rect x="6" y="7" width="12" height="12" rx="4" fill="#0E9F87" />
        <rect x="22" y="7" width="12" height="12" rx="6" fill="#F05D43" />
        <rect x="6" y="22" width="12" height="11" rx="4" fill="#F59E0B" />
        <path
          d="M23 23.5C23 22.67 23.67 22 24.5 22H32.5C33.33 22 34 22.67 34 23.5V31.5C34 32.33 33.33 33 32.5 33H24.5C23.67 33 23 32.33 23 31.5V23.5Z"
          fill="#818CF8"
        />
        <circle cx="28.5" cy="27.5" r="2.2" fill="#FCF9F4" />
      </svg>
      <div className="leading-none">
        <span className="font-editorial text-xl font-extrabold tracking-tight text-[#162238]">
          Campus<span className="text-[#0E9F87]">Hub</span>
        </span>
      </div>
    </div>
  );
}

export function HeroCampusIllustration() {
  return (
    <svg viewBox="0 0 420 260" className="w-full max-w-md animate-float-slow" fill="none" aria-hidden="true">
      {/* Warm sunlit circle */}
      <circle cx="295" cy="92" r="76" fill="#FEF3C7" />
      <circle cx="122" cy="166" r="56" fill="#CCFBF1" />
      <circle cx="240" cy="182" r="46" fill="#FFE4DE" />

      {/* Editorial notebook card */}
      <rect x="46" y="42" width="164" height="134" rx="16" fill="#FFFFFF" stroke="#162238" strokeWidth="2.5" />
      <rect x="46" y="42" width="164" height="28" rx="14" fill="#0E9F87" />
      <circle cx="64" cy="56" r="4" fill="#FCF9F4" />
      <circle cx="78" cy="56" r="4" fill="#FEF3C7" />
      <rect x="62" y="84" width="92" height="10" rx="5" fill="#162238" />
      <rect x="62" y="104" width="128" height="8" rx="4" fill="#D5CCBA" />
      <rect x="62" y="120" width="110" height="8" rx="4" fill="#D5CCBA" />
      <rect x="62" y="142" width="62" height="20" rx="10" fill="#CCFBF1" stroke="#0E9F87" strokeWidth="1.5" />
      <rect x="132" y="142" width="58" height="20" rx="10" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1.5" />

      {/* Club event ticket overlapping */}
      <rect x="206" y="34" width="170" height="108" rx="16" fill="#FFF7F5" stroke="#162238" strokeWidth="2.5" />
      <rect x="220" y="50" width="56" height="18" rx="9" fill="#F05D43" />
      <rect x="220" y="78" width="134" height="11" rx="5" fill="#162238" />
      <rect x="220" y="96" width="98" height="8" rx="4" fill="#E3B3A8" />
      <circle cx="344" cy="112" r="14" fill="#F59E0B" stroke="#162238" strokeWidth="2" />
      <path d="M339 112L343 116L350 108" stroke="#162238" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Shared business storefront card */}
      <rect x="150" y="138" width="194" height="96" rx="16" fill="#FFFFFF" stroke="#162238" strokeWidth="2.5" />
      <path d="M150 164H344" stroke="#162238" strokeWidth="2" />
      <rect x="164" y="146" width="76" height="12" rx="6" fill="#4F46E5" />
      <rect x="252" y="146" width="76" height="12" rx="6" fill="#E0E7FF" />
      <rect x="166" y="178" width="110" height="10" rx="5" fill="#162238" />
      <rect x="166" y="196" width="146" height="8" rx="4" fill="#CBD5E1" />
      <rect x="166" y="212" width="68" height="12" rx="6" fill="#FAE8FF" stroke="#C026D3" strokeWidth="1.2" />
    </svg>
  );
}

export function EmptyStateArt({ accent = '#0E9F87', label }: { accent?: string; label: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#DFD5C3] bg-[#FAF6EE] px-6 py-10 text-center">
      <svg width="84" height="72" viewBox="0 0 84 72" fill="none" aria-hidden="true" className="mb-3">
        <rect x="10" y="12" width="64" height="48" rx="12" fill="#FFFFFF" stroke="#162238" strokeWidth="2" />
        <rect x="18" y="22" width="28" height="7" rx="3.5" fill={accent} />
        <rect x="18" y="34" width="46" height="5" rx="2.5" fill="#D6CCBA" />
        <rect x="18" y="43" width="34" height="5" rx="2.5" fill="#E5DEC9" />
        <circle cx="62" cy="16" r="9" fill="#FEF3C7" stroke="#162238" strokeWidth="2" />
        <path d="M62 12V20M58 16H66" stroke="#162238" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <p className="text-sm font-semibold text-[#51607A]">{label}</p>
    </div>
  );
}
