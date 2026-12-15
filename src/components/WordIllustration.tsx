import React from 'react';
import type { VocabularyRecord } from '../types/vocabulary.ts';

interface WordIllustrationProps {
  word: VocabularyRecord;
  size?: 'sm' | 'lg';
}

interface SceneSpec {
  keywords: string[];
  bgClass: string;
  render: () => React.ReactNode;
}

const SCENES: SceneSpec[] = [
  {
    keywords: ['madra', 'dog', 'hound'],
    bgClass: 'bg-gradient-to-b from-sky-100 via-amber-50 to-emerald-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <ellipse cx="60" cy="100" rx="44" ry="10" fill="#86EFAC" />
        {/* Tail */}
        <path d="M88 76 C102 68, 105 56, 98 50" stroke="#B45309" strokeWidth="7" strokeLinecap="round" fill="none" />
        {/* Body */}
        <ellipse cx="64" cy="76" rx="26" ry="18" fill="#D97706" />
        {/* Legs */}
        <rect x="44" y="84" width="8" height="16" rx="4" fill="#B45309" />
        <rect x="74" y="84" width="8" height="16" rx="4" fill="#B45309" />
        <rect x="54" y="86" width="7" height="14" rx="3.5" fill="#92400E" />
        {/* Collar */}
        <path d="M40 62 Q50 68 58 60" stroke="#DC2626" strokeWidth="5" strokeLinecap="round" fill="none" />
        <circle cx="48" cy="67" r="3" fill="#FACC15" />
        {/* Head */}
        <circle cx="42" cy="48" r="18" fill="#F59E0B" />
        {/* Floppy Ears */}
        <ellipse cx="26" cy="50" rx="6" ry="13" transform="rotate(14 26 50)" fill="#92400E" />
        <ellipse cx="56" cy="48" rx="5" ry="11" transform="rotate(-12 56 48)" fill="#92400E" />
        {/* Snout */}
        <ellipse cx="38" cy="54" rx="10" ry="7" fill="#FEF3C7" />
        <ellipse cx="35" cy="51" rx="4" ry="3" fill="#1E293B" />
        <path d="M35 55 Q38 59 42 55" stroke="#78350F" strokeWidth="2" fill="none" strokeLinecap="round" />
        {/* Eyes */}
        <circle cx="35" cy="43" r="2.6" fill="#1E293B" />
        <circle cx="46" cy="43" r="2.6" fill="#1E293B" />
        <circle cx="34.2" cy="42.2" r="0.9" fill="#FFFFFF" />
        <circle cx="45.2" cy="42.2" r="0.9" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    keywords: ['cat'],
    bgClass: 'bg-gradient-to-b from-amber-50 via-orange-50 to-rose-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <ellipse cx="60" cy="100" rx="42" ry="9" fill="#FDA4AF" fillOpacity="0.45" />
        {/* Curled Tail */}
        <path d="M82 86 C100 84, 102 64, 90 58" stroke="#EA580C" strokeWidth="7" strokeLinecap="round" fill="none" />
        {/* Body */}
        <ellipse cx="60" cy="78" rx="22" ry="20" fill="#FB923C" />
        <ellipse cx="58" cy="82" rx="11" ry="12" fill="#FFEDD5" />
        {/* Ears */}
        <polygon points="38,44 43,22 55,36" fill="#EA580C" />
        <polygon points="65,36 77,22 82,44" fill="#EA580C" />
        <polygon points="42,41 45,27 52,36" fill="#FDA4AF" />
        <polygon points="68,36 75,27 78,41" fill="#FDA4AF" />
        {/* Head */}
        <circle cx="60" cy="48" r="19" fill="#FB923C" />
        {/* Stripes */}
        <path d="M56 31 V37 M60 30 V37 M64 31 V37" stroke="#9A3412" strokeWidth="2.2" strokeLinecap="round" />
        {/* Eyes */}
        <ellipse cx="52" cy="47" rx="3" ry="3.5" fill="#065F46" />
        <ellipse cx="68" cy="47" rx="3" ry="3.5" fill="#065F46" />
        <circle cx="51" cy="46" r="1" fill="#FFFFFF" />
        <circle cx="67" cy="46" r="1" fill="#FFFFFF" />
        {/* Nose & Whiskers */}
        <polygon points="57,52 63,52 60,55" fill="#F43F5E" />
        <path d="M46 53 H32 M46 56 H33 M74 53 H88 M74 56 H87" stroke="#7C2D12" strokeWidth="1.6" strokeLinecap="round" />
        {/* Paws */}
        <ellipse cx="49" cy="96" rx="6" ry="4" fill="#FFEDD5" />
        <ellipse cx="71" cy="96" rx="6" ry="4" fill="#FFEDD5" />
      </svg>
    ),
  },
  {
    keywords: ['capall', 'horse'],
    bgClass: 'bg-gradient-to-b from-sky-100 via-sky-50 to-emerald-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <rect x="0" y="88" width="120" height="32" fill="#86EFAC" />
        {/* Tail */}
        <path d="M90 66 C102 68, 104 82, 98 92" stroke="#451A03" strokeWidth="6" strokeLinecap="round" fill="none" />
        {/* Legs */}
        <rect x="38" y="78" width="7" height="22" rx="3" fill="#78350F" />
        <rect x="49" y="78" width="7" height="22" rx="3" fill="#92400E" />
        <rect x="74" y="78" width="7" height="22" rx="3" fill="#78350F" />
        <rect x="83" y="78" width="7" height="22" rx="3" fill="#92400E" />
        {/* Body */}
        <ellipse cx="64" cy="68" rx="28" ry="16" fill="#92400E" />
        {/* Neck & Head */}
        <path d="M42 64 L32 34 L46 30 L56 58 Z" fill="#92400E" />
        <path d="M32 34 L18 42 L22 51 L38 46 Z" fill="#B45309" />
        {/* Mane */}
        <path d="M44 30 C50 36, 52 46, 54 56" stroke="#451A03" strokeWidth="6" strokeLinecap="round" fill="none" />
        {/* Ears & Eye */}
        <polygon points="34,32 38,21 43,31" fill="#78350F" />
        <circle cx="32" cy="39" r="2.2" fill="#1E293B" />
        <circle cx="21" cy="45" r="1.5" fill="#451A03" />
      </svg>
    ),
  },
  {
    keywords: ['bó', 'cow'],
    bgClass: 'bg-gradient-to-b from-sky-100 to-emerald-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <rect x="0" y="86" width="120" height="34" fill="#4ADE80" fillOpacity="0.45" />
        {/* Body */}
        <rect x="28" y="48" width="64" height="40" rx="18" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
        {/* Spots */}
        <ellipse cx="72" cy="62" rx="11" ry="9" fill="#1E293B" />
        <ellipse cx="44" cy="74" rx="8" ry="6" fill="#1E293B" />
        {/* Legs */}
        <rect x="36" y="84" width="8" height="16" rx="3" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
        <rect x="76" y="84" width="8" height="16" rx="3" fill="#1E293B" />
        {/* Horns & Ears */}
        <path d="M26 36 Q18 28 24 22" stroke="#FDE68A" strokeWidth="4.5" strokeLinecap="round" fill="none" />
        <path d="M54 36 Q62 28 56 22" stroke="#FDE68A" strokeWidth="4.5" strokeLinecap="round" fill="none" />
        <ellipse cx="22" cy="42" rx="7" ry="4" fill="#1E293B" />
        <ellipse cx="58" cy="42" rx="7" ry="4" fill="#1E293B" />
        {/* Head */}
        <rect x="24" y="34" width="32" height="34" rx="12" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
        <circle cx="33" cy="46" r="2.5" fill="#1E293B" />
        <circle cx="47" cy="46" r="2.5" fill="#1E293B" />
        {/* Pink Muzzle */}
        <ellipse cx="40" cy="60" rx="13" ry="8" fill="#FBCFE8" stroke="#F472B6" strokeWidth="1.5" />
        <circle cx="35" cy="59" r="1.8" fill="#9D174D" />
        <circle cx="45" cy="59" r="1.8" fill="#9D174D" />
      </svg>
    ),
  },
  {
    keywords: ['caora', 'sheep'],
    bgClass: 'bg-gradient-to-b from-sky-100 via-emerald-50 to-emerald-200',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <rect x="0" y="88" width="120" height="32" fill="#86EFAC" />
        {/* Legs */}
        <rect x="42" y="80" width="7" height="18" rx="3" fill="#1E293B" />
        <rect x="70" y="80" width="7" height="18" rx="3" fill="#1E293B" />
        {/* Wool Cloud */}
        <circle cx="48" cy="62" r="16" fill="#FFFBEB" stroke="#E2E8F0" strokeWidth="2" />
        <circle cx="68" cy="58" r="18" fill="#FFFBEB" stroke="#E2E8F0" strokeWidth="2" />
        <circle cx="80" cy="68" r="14" fill="#FFFBEB" stroke="#E2E8F0" strokeWidth="2" />
        <circle cx="58" cy="72" r="16" fill="#FFFBEB" />
        <circle cx="42" cy="70" r="13" fill="#FFFBEB" />
        {/* Dark Face */}
        <ellipse cx="36" cy="58" rx="12" ry="14" fill="#1E293B" />
        <ellipse cx="24" cy="54" rx="6" ry="3.5" transform="rotate(-20 24 54)" fill="#1E293B" />
        <ellipse cx="48" cy="54" rx="6" ry="3.5" transform="rotate(20 48 54)" fill="#1E293B" />
        <circle cx="36" cy="45" r="7" fill="#FFFBEB" />
        <circle cx="31" cy="56" r="2.2" fill="#FFFFFF" />
        <circle cx="41" cy="56" r="2.2" fill="#FFFFFF" />
        <circle cx="31" cy="56" r="1" fill="#0F172A" />
        <circle cx="41" cy="56" r="1" fill="#0F172A" />
      </svg>
    ),
  },
  {
    keywords: ['muc', 'pig'],
    bgClass: 'bg-gradient-to-b from-amber-50 via-rose-50 to-emerald-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <ellipse cx="60" cy="100" rx="44" ry="9" fill="#86EFAC" />
        {/* Curly Tail */}
        <path d="M90 68 C99 64, 100 54, 94 54 C90 54, 92 61, 98 60" stroke="#F472B6" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        {/* Legs */}
        <rect x="40" y="82" width="8" height="16" rx="3" fill="#F472B6" />
        <rect x="72" y="82" width="8" height="16" rx="3" fill="#F472B6" />
        {/* Body */}
        <ellipse cx="62" cy="70" rx="28" ry="20" fill="#F9A8D4" />
        {/* Ears */}
        <polygon points="30,44 26,28 40,36" fill="#F472B6" />
        <polygon points="54,36 62,24 64,42" fill="#F472B6" />
        {/* Head */}
        <circle cx="44" cy="54" r="19" fill="#F9A8D4" />
        {/* Snout */}
        <ellipse cx="38" cy="59" rx="10" ry="7" fill="#F472B6" />
        <circle cx="35" cy="59" r="1.8" fill="#831843" />
        <circle cx="41" cy="59" r="1.8" fill="#831843" />
        {/* Eyes */}
        <circle cx="37" cy="47" r="2.3" fill="#1E293B" />
        <circle cx="51" cy="47" r="2.3" fill="#1E293B" />
      </svg>
    ),
  },
  {
    keywords: ['éan', 'bird'],
    bgClass: 'bg-gradient-to-b from-sky-100 to-cyan-50',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        {/* Branch */}
        <path d="M16 90 Q62 82 104 88" stroke="#78350F" strokeWidth="6" strokeLinecap="round" fill="none" />
        <ellipse cx="94" cy="80" rx="9" ry="5" transform="rotate(-25 94 80)" fill="#22C55E" />
        {/* Legs */}
        <path d="M54 78 L52 86 M64 78 L64 86" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
        {/* Tail */}
        <polygon points="74,64 102,52 96,68" fill="#1D4ED8" />
        {/* Body */}
        <ellipse cx="58" cy="64" rx="22" ry="17" fill="#2563EB" />
        {/* Red Robin Breast */}
        <path d="M38 62 C38 76, 54 81, 64 74 C60 62, 48 56, 38 62 Z" fill="#EF4444" />
        {/* Wing */}
        <ellipse cx="64" cy="64" rx="13" ry="8" transform="rotate(-12 64 64)" fill="#1E40AF" />
        {/* Head & Beak */}
        <circle cx="44" cy="46" r="13" fill="#2563EB" />
        <polygon points="32,45 20,49 32,52" fill="#F59E0B" />
        <circle cx="40" cy="44" r="2.3" fill="#0F172A" />
        <circle cx="39.3" cy="43.3" r="0.8" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    keywords: ['iasc', 'fish'],
    bgClass: 'bg-gradient-to-b from-cyan-100 via-sky-100 to-teal-200',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        {/* Bubbles */}
        <circle cx="24" cy="42" r="4" fill="#FFFFFF" fillOpacity="0.8" stroke="#0284C7" strokeWidth="1.5" />
        <circle cx="30" cy="28" r="2.8" fill="#FFFFFF" fillOpacity="0.8" stroke="#0284C7" strokeWidth="1.5" />
        {/* Tail Fin */}
        <polygon points="82,60 104,40 100,60 104,80" fill="#F97316" />
        {/* Top & Bottom Fins */}
        <polygon points="50,42 66,28 70,44" fill="#FB923C" />
        <polygon points="52,78 66,90 68,76" fill="#FB923C" />
        {/* Body */}
        <ellipse cx="56" cy="60" rx="30" ry="19" fill="#0EA5E9" />
        {/* Stripes */}
        <path d="M54 42 Q59 60 54 78" stroke="#FACC15" strokeWidth="5" fill="none" />
        <path d="M68 44 Q72 60 68 76" stroke="#FACC15" strokeWidth="5" fill="none" />
        {/* Eye & Smile */}
        <circle cx="38" cy="56" r="3.8" fill="#FFFFFF" />
        <circle cx="37" cy="56" r="2" fill="#0F172A" />
        <path d="M29 63 Q33 67 37 64" stroke="#0F172A" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    keywords: ['scoil', 'school'],
    bgClass: 'bg-gradient-to-b from-sky-100 via-sky-50 to-emerald-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <rect x="0" y="92" width="120" height="28" fill="#4ADE80" fillOpacity="0.5" />
        {/* Bell Tower */}
        <rect x="52" y="18" width="16" height="18" fill="#E2E8F0" stroke="#475569" strokeWidth="1.5" />
        <polygon points="48,20 60,8 72,20" fill="#334155" />
        <circle cx="60" cy="27" r="4" fill="#F59E0B" />
        {/* Main Schoolhouse */}
        <rect x="22" y="48" width="76" height="46" rx="2" fill="#F8FAFC" stroke="#475569" strokeWidth="2" />
        <polygon points="16,50 60,28 104,50" fill="#475569" />
        {/* Emerald Door */}
        <rect x="51" y="64" width="18" height="30" rx="2" fill="#059669" />
        <circle cx="65" cy="80" r="1.8" fill="#FACC15" />
        {/* Sunlit Windows */}
        <rect x="29" y="60" width="15" height="16" rx="1.5" fill="#BAE6FD" stroke="#475569" strokeWidth="1.5" />
        <rect x="76" y="60" width="15" height="16" rx="1.5" fill="#BAE6FD" stroke="#475569" strokeWidth="1.5" />
        {/* Flag */}
        <line x1="94" y1="30" x2="94" y2="48" stroke="#334155" strokeWidth="2" />
        <rect x="94" y="30" width="14" height="9" fill="#10B981" />
      </svg>
    ),
  },
  {
    keywords: ['leabhar', 'book', 'copybook'],
    bgClass: 'bg-gradient-to-b from-indigo-50 via-sky-50 to-blue-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        {/* Hardcover Base */}
        <rect x="18" y="34" width="84" height="58" rx="5" fill="#059669" />
        {/* Left & Right Pages */}
        <path d="M23 36 C36 32, 52 34, 60 40 L60 88 C50 82, 35 82, 23 86 Z" fill="#FFFBEB" stroke="#CBD5E1" strokeWidth="1.5" />
        <path d="M97 36 C84 32, 68 34, 60 40 L60 88 C70 82, 85 82, 97 86 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
        {/* Text Lines */}
        <path d="M30 48 H52 M30 56 H52 M30 64 H48 M68 48 H90 M68 56 H90 M68 64 H85" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
        {/* Red Bookmark Ribbon */}
        <polygon points="75,36 83,36 83,74 79,68 75,74" fill="#EF4444" />
      </svg>
    ),
  },
  {
    keywords: ['peann', 'pen', 'pencil'],
    bgClass: 'bg-gradient-to-b from-teal-50 to-sky-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        {/* Paper Sheet */}
        <rect x="24" y="24" width="64" height="74" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
        <path d="M34 42 H74 M34 54 H70 M34 66 H62" stroke="#E2E8F0" strokeWidth="3" strokeLinecap="round" />
        <path d="M34 78 Q46 72 58 78" stroke="#0284C7" strokeWidth="3" fill="none" strokeLinecap="round" />
        {/* Pen */}
        <g transform="rotate(-38 72 56)">
          <rect x="64" y="22" width="14" height="56" rx="3" fill="#1D4ED8" />
          <rect x="64" y="34" width="14" height="6" fill="#FACC15" />
          <polygon points="64,78 78,78 71,94" fill="#FDE68A" />
          <polygon points="69,89 73,89 71,94" fill="#0F172A" />
        </g>
      </svg>
    ),
  },
  {
    keywords: ['múinteoir', 'teacher'],
    bgClass: 'bg-gradient-to-b from-emerald-50 to-amber-50',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        {/* Chalkboard */}
        <rect x="16" y="20" width="88" height="54" rx="4" fill="#065F46" stroke="#92400E" strokeWidth="4" />
        <text x="64" y="45" textAnchor="middle" fill="#ECFDF5" fontSize="12" fontWeight="bold" fontFamily="sans-serif">
          A B C
        </text>
        <path d="M50 56 H86" stroke="#6EE7B7" strokeWidth="2.5" strokeLinecap="round" />
        {/* Teacher Portrait */}
        <circle cx="38" cy="64" r="12" fill="#FDBA74" />
        <path d="M26 61 C26 50, 50 50, 50 61" fill="#451A03" />
        <path d="M20 102 C20 82, 56 82, 56 102 Z" fill="#0284C7" />
        {/* Pointer Stick */}
        <line x1="50" y1="86" x2="80" y2="54" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    keywords: ['dalta', 'student', 'pupil'],
    bgClass: 'bg-gradient-to-b from-sky-50 to-indigo-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        {/* Desk */}
        <rect x="20" y="78" width="80" height="10" rx="3" fill="#B45309" />
        <rect x="28" y="88" width="8" height="18" fill="#78350F" />
        <rect x="84" y="88" width="8" height="18" fill="#78350F" />
        {/* Student */}
        <circle cx="60" cy="40" r="14" fill="#FDBA74" />
        <path d="M46 37 C46 24, 74 24, 74 37" fill="#78350F" />
        <circle cx="55" cy="39" r="1.8" fill="#1E293B" />
        <circle cx="65" cy="39" r="1.8" fill="#1E293B" />
        <path d="M56 46 Q60 49 64 46" stroke="#7C2D12" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        {/* Green School Jumper */}
        <path d="M38 78 C38 56, 82 56, 82 78 Z" fill="#059669" />
        {/* Open Notebook */}
        <polygon points="44,78 76,78 82,70 50,70" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    keywords: ['bord', 'table', 'desk'],
    bgClass: 'bg-gradient-to-b from-amber-50 to-orange-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <ellipse cx="60" cy="96" rx="44" ry="8" fill="#CBD5E1" fillOpacity="0.5" />
        <rect x="24" y="54" width="8" height="42" rx="2" fill="#78350F" />
        <rect x="88" y="54" width="8" height="42" rx="2" fill="#78350F" />
        <rect x="34" y="54" width="6" height="32" rx="2" fill="#92400E" />
        <rect x="80" y="54" width="6" height="32" rx="2" fill="#92400E" />
        {/* Tabletop */}
        <polygon points="14,50 106,50 96,38 24,38" fill="#D97706" />
        <rect x="14" y="50" width="92" height="8" rx="2" fill="#B45309" />
      </svg>
    ),
  },
  {
    keywords: ['cathaoir', 'chair', 'seat'],
    bgClass: 'bg-gradient-to-b from-orange-50 to-amber-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <ellipse cx="60" cy="100" rx="34" ry="7" fill="#CBD5E1" fillOpacity="0.5" />
        {/* Backrest */}
        <rect x="38" y="22" width="7" height="44" rx="2" fill="#92400E" />
        <rect x="75" y="22" width="7" height="44" rx="2" fill="#92400E" />
        <rect x="38" y="24" width="44" height="16" rx="3" fill="#D97706" />
        {/* Legs */}
        <rect x="36" y="66" width="7" height="34" rx="2" fill="#78350F" />
        <rect x="77" y="66" width="7" height="34" rx="2" fill="#78350F" />
        {/* Cushion & Seat */}
        <rect x="32" y="56" width="56" height="8" rx="4" fill="#059669" />
        <rect x="32" y="62" width="56" height="7" rx="2" fill="#B45309" />
      </svg>
    ),
  },
  {
    keywords: ['mála', 'bag', 'schoolbag'],
    bgClass: 'bg-gradient-to-b from-emerald-50 to-teal-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        {/* Handle */}
        <path d="M50 26 C50 16, 70 16, 70 26" stroke="#78350F" strokeWidth="5" fill="none" strokeLinecap="round" />
        {/* Main Backpack */}
        <rect x="30" y="26" width="60" height="70" rx="14" fill="#059669" />
        {/* Top Flap */}
        <path d="M30 42 C30 28, 90 28, 90 42 L90 54 C90 60, 30 60, 30 54 Z" fill="#047857" />
        {/* Front Pocket */}
        <rect x="38" y="64" width="44" height="24" rx="6" fill="#D97706" />
        <rect x="44" y="48" width="6" height="14" rx="2" fill="#FACC15" />
        <rect x="70" y="48" width="6" height="14" rx="2" fill="#FACC15" />
      </svg>
    ),
  },
  {
    keywords: ['teach', 'house', 'home'],
    bgClass: 'bg-gradient-to-b from-sky-100 via-sky-50 to-emerald-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <rect x="0" y="90" width="120" height="30" fill="#4ADE80" fillOpacity="0.5" />
        {/* Chimney & Smoke */}
        <rect x="76" y="24" width="12" height="24" fill="#94A3B8" />
        <circle cx="82" cy="17" r="4.5" fill="#E2E8F0" />
        <circle cx="88" cy="11" r="3.5" fill="#F1F5F9" />
        {/* Cottage Walls */}
        <rect x="24" y="54" width="72" height="40" rx="2" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
        {/* Warm Thatch/Slate Roof */}
        <polygon points="16,56 60,24 104,56" fill="#D97706" />
        {/* Red Cottage Door */}
        <rect x="52" y="66" width="16" height="28" rx="2" fill="#DC2626" />
        <circle cx="64" cy="80" r="1.8" fill="#FACC15" />
        {/* Windows */}
        <rect x="31" y="64" width="14" height="14" rx="1.5" fill="#BAE6FD" stroke="#64748B" strokeWidth="1.5" />
        <rect x="75" y="64" width="14" height="14" rx="1.5" fill="#BAE6FD" stroke="#64748B" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    keywords: ['doras', 'door'],
    bgClass: 'bg-gradient-to-b from-stone-100 to-amber-50',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <rect x="30" y="18" width="60" height="86" rx="4" fill="#CBD5E1" />
        <rect x="36" y="24" width="48" height="80" rx="2" fill="#059669" />
        <rect x="44" y="34" width="32" height="22" rx="2" fill="#047857" />
        <rect x="44" y="64" width="32" height="28" rx="2" fill="#047857" />
        {/* Brass Handle & Knocker */}
        <circle cx="75" cy="60" r="3.5" fill="#FACC15" />
        <circle cx="60" cy="45" r="4" fill="none" stroke="#FACC15" strokeWidth="2.5" />
      </svg>
    ),
  },
  {
    keywords: ['fuinneog', 'window'],
    bgClass: 'bg-gradient-to-b from-amber-50 to-sky-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <rect x="24" y="22" width="72" height="72" rx="4" fill="#78350F" />
        <rect x="30" y="28" width="60" height="60" fill="#7DD3FC" />
        {/* Sun & Cloud Outside */}
        <circle cx="44" cy="42" r="7" fill="#FACC15" />
        <ellipse cx="72" cy="48" rx="11" ry="6" fill="#FFFFFF" />
        {/* Window Panes */}
        <line x1="60" y1="28" x2="60" y2="88" stroke="#78350F" strokeWidth="4" />
        <line x1="30" y1="58" x2="90" y2="58" stroke="#78350F" strokeWidth="4" />
        {/* Sill */}
        <rect x="18" y="92" width="84" height="8" rx="3" fill="#92400E" />
      </svg>
    ),
  },
  {
    keywords: ['máthair', 'mother', 'mum', 'mom'],
    bgClass: 'bg-gradient-to-b from-rose-50 to-teal-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <circle cx="60" cy="42" r="16" fill="#FDBA74" />
        <path d="M40 44 C38 22, 82 22, 80 44 L82 64 C74 60, 46 60, 38 64 Z" fill="#78350F" />
        <circle cx="60" cy="44" r="14" fill="#FDBA74" />
        <circle cx="55" cy="42" r="2" fill="#1E293B" />
        <circle cx="65" cy="42" r="2" fill="#1E293B" />
        <path d="M55 49 Q60 53 65 49" stroke="#9A3412" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M32 98 C34 72, 86 72, 88 98 Z" fill="#0F766E" />
        {/* Flower */}
        <circle cx="82" cy="78" r="6" fill="#F43F5E" />
        <circle cx="82" cy="78" r="2.2" fill="#FACC15" />
      </svg>
    ),
  },
  {
    keywords: ['athair', 'father', 'dad'],
    bgClass: 'bg-gradient-to-b from-sky-50 to-emerald-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <circle cx="60" cy="42" r="16" fill="#FDBA74" />
        <path d="M44 38 C44 24, 76 24, 76 38" fill="#334155" />
        <circle cx="54" cy="41" r="2" fill="#1E293B" />
        <circle cx="66" cy="41" r="2" fill="#1E293B" />
        <path d="M55 49 Q60 53 65 49" stroke="#7C2D12" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M30 98 C32 70, 88 70, 90 98 Z" fill="#047857" />
        <polygon points="54,66 66,66 60,78" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    keywords: ['deartháir', 'brother'],
    bgClass: 'bg-gradient-to-b from-sky-50 to-indigo-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <circle cx="60" cy="44" r="15" fill="#FDBA74" />
        <path d="M45 38 C47 25, 73 25, 75 38 L70 34 L50 34 Z" fill="#B45309" />
        <circle cx="55" cy="44" r="2" fill="#1E293B" />
        <circle cx="65" cy="44" r="2" fill="#1E293B" />
        <path d="M55 50 Q60 54 65 50" stroke="#7C2D12" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M34 98 C36 74, 84 74, 86 98 Z" fill="#2563EB" />
        <rect x="44" y="82" width="32" height="5" fill="#FACC15" />
      </svg>
    ),
  },
  {
    keywords: ['deirfiúr', 'sister'],
    bgClass: 'bg-gradient-to-b from-amber-50 to-rose-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <path d="M42 40 C40 24, 80 24, 78 40 L84 62 L36 62 Z" fill="#D97706" />
        <circle cx="60" cy="46" r="15" fill="#FDBA74" />
        <path d="M46 37 Q60 28 74 37" stroke="#EF4444" strokeWidth="4" fill="none" strokeLinecap="round" />
        <circle cx="55" cy="45" r="2" fill="#1E293B" />
        <circle cx="65" cy="45" r="2" fill="#1E293B" />
        <path d="M55 52 Q60 56 65 52" stroke="#9A3412" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M34 98 C36 74, 84 74, 86 98 Z" fill="#F59E0B" />
      </svg>
    ),
  },
  {
    keywords: ['clann', 'family'],
    bgClass: 'bg-gradient-to-b from-amber-50 to-emerald-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        {/* Adult 1 */}
        <circle cx="38" cy="44" r="11" fill="#FDBA74" />
        <path d="M22 88 C22 66, 54 66, 54 88 Z" fill="#059669" />
        {/* Adult 2 */}
        <circle cx="82" cy="44" r="11" fill="#FDBA74" />
        <path d="M66 88 C66 66, 98 66, 98 88 Z" fill="#0284C7" />
        {/* Child */}
        <circle cx="60" cy="60" r="9" fill="#FDBA74" />
        <path d="M46 96 C46 78, 74 78, 74 96 Z" fill="#F59E0B" />
      </svg>
    ),
  },
  {
    keywords: ['cara', 'friend'],
    bgClass: 'bg-gradient-to-b from-teal-50 to-amber-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <circle cx="42" cy="46" r="13" fill="#FDBA74" />
        <path d="M26 94 C26 70, 58 70, 58 94 Z" fill="#059669" />
        <circle cx="78" cy="46" r="13" fill="#FDE68A" />
        <path d="M62 94 C62 70, 94 70, 94 94 Z" fill="#F97316" />
        {/* Heart/Connection */}
        <path d="M60 32 C56 26, 48 28, 52 35 L60 43 L68 35 C72 28, 64 26, 60 32 Z" fill="#EF4444" />
      </svg>
    ),
  },
  {
    keywords: ['uisce', 'water'],
    bgClass: 'bg-gradient-to-b from-sky-100 to-cyan-200',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        {/* Glass */}
        <polygon points="36,30 84,30 76,96 44,96" fill="#E0F2FE" stroke="#0284C7" strokeWidth="3" />
        {/* Water Fill */}
        <polygon points="39,50 81,50 75,93 45,93" fill="#38BDF8" />
        {/* Wave Top */}
        <path d="M39 50 Q50 45 60 50 T81 50" fill="#7DD3FC" />
        {/* Droplet */}
        <path d="M60 14 C60 14, 70 25, 65 31 C62 34, 58 34, 55 31 C50 25, 60 14, 60 14 Z" fill="#0284C7" />
      </svg>
    ),
  },
  {
    keywords: ['bainne', 'milk'],
    bgClass: 'bg-gradient-to-b from-sky-50 to-slate-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        {/* Milk Bottle */}
        <path d="M46 24 H66 L70 40 V94 H42 V40 Z" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2.5" />
        <rect x="45" y="18" width="22" height="7" rx="2" fill="#0284C7" />
        <rect x="42" y="54" width="28" height="22" fill="#DBEAFE" />
        {/* Glass of Milk */}
        <polygon points="74,56 96,56 92,94 78,94" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
      </svg>
    ),
  },
  {
    keywords: ['arán', 'bread', 'loaf'],
    bgClass: 'bg-gradient-to-b from-amber-50 to-orange-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        {/* Loaf */}
        <path d="M22 72 C22 44, 98 44, 98 72 L94 86 H26 Z" fill="#D97706" stroke="#92400E" strokeWidth="2.5" />
        {/* Crust Slashes */}
        <path d="M42 54 L50 64 M58 52 L66 64 M74 54 L82 64" stroke="#FDE68A" strokeWidth="3.5" strokeLinecap="round" />
        {/* Slice in Front */}
        <path d="M36 86 V68 C36 58, 66 58, 66 68 V86 Z" fill="#FEF3C7" stroke="#B45309" strokeWidth="2.5" />
      </svg>
    ),
  },
  {
    keywords: ['úll', 'apple'],
    bgClass: 'bg-gradient-to-b from-rose-50 to-amber-50',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        {/* Stem & Leaf */}
        <path d="M60 36 Q62 24 68 20" stroke="#78350F" strokeWidth="4" strokeLinecap="round" fill="none" />
        <ellipse cx="73" cy="27" rx="10" ry="5.5" transform="rotate(-20 73 27)" fill="#16A34A" />
        {/* Apple Body */}
        <path d="M60 38 C42 32, 26 48, 30 70 C34 90, 50 96, 60 90 C70 96, 86 90, 90 70 C94 48, 78 32, 60 38 Z" fill="#DC2626" />
        {/* Gloss Highlight */}
        <ellipse cx="44" cy="54" rx="5" ry="10" transform="rotate(-18 44 54)" fill="#FCA5A5" fillOpacity="0.65" />
      </svg>
    ),
  },
  {
    keywords: ['im', 'butter'],
    bgClass: 'bg-gradient-to-b from-yellow-50 to-amber-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        {/* Dish */}
        <ellipse cx="60" cy="82" rx="44" ry="12" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
        {/* Golden Butter Block */}
        <polygon points="30,60 76,60 90,48 44,48" fill="#FDE047" />
        <rect x="30" y="60" width="46" height="20" fill="#FACC15" />
        <polygon points="76,60 90,48 90,68 76,80" fill="#EAB308" />
      </svg>
    ),
  },
  {
    keywords: ['tae', 'tea'],
    bgClass: 'bg-gradient-to-b from-emerald-50 to-amber-50',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        {/* Steam */}
        <path d="M50 32 Q46 24 52 18 M64 32 Q60 24 66 18" stroke="#94A3B8" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        {/* Saucer */}
        <ellipse cx="58" cy="88" rx="34" ry="8" fill="#CBD5E1" />
        {/* Cup */}
        <path d="M34 46 H82 L76 82 C74 88, 42 88, 40 82 Z" fill="#059669" />
        <ellipse cx="58" cy="46" rx="24" ry="6" fill="#92400E" />
        {/* Handle */}
        <path d="M81 52 C94 52, 94 74, 78 74" stroke="#059669" strokeWidth="5" fill="none" />
        {/* Tea Tag */}
        <line x1="68" y1="46" x2="72" y2="66" stroke="#FFFFFF" strokeWidth="1.5" />
        <rect x="68" y="64" width="8" height="10" rx="1" fill="#FEF3C7" />
      </svg>
    ),
  },
  {
    keywords: ['caife', 'coffee'],
    bgClass: 'bg-gradient-to-b from-amber-50 to-stone-200',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <path d="M48 32 Q44 22 52 16 M64 30 Q60 20 68 14" stroke="#78350F" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.5" />
        <ellipse cx="58" cy="90" rx="34" ry="7" fill="#94A3B8" />
        <rect x="34" y="44" width="48" height="42" rx="8" fill="#FFFFFF" stroke="#78350F" strokeWidth="2.5" />
        <ellipse cx="58" cy="46" rx="22" ry="6" fill="#451A03" />
        <path d="M82 52 C95 52, 95 74, 82 74" stroke="#78350F" strokeWidth="5" fill="none" />
      </svg>
    ),
  },
  {
    keywords: ['grian', 'sun'],
    bgClass: 'bg-gradient-to-b from-sky-200 via-sky-100 to-amber-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <g stroke="#F59E0B" strokeWidth="5" strokeLinecap="round">
          <line x1="60" y1="14" x2="60" y2="26" />
          <line x1="60" y1="94" x2="60" y2="106" />
          <line x1="14" y1="60" x2="26" y2="60" />
          <line x1="94" y1="60" x2="106" y2="60" />
          <line x1="27" y1="27" x2="36" y2="36" />
          <line x1="84" y1="84" x2="93" y2="93" />
          <line x1="93" y1="27" x2="84" y2="36" />
          <line x1="36" y1="84" x2="27" y2="93" />
        </g>
        <circle cx="60" cy="60" r="24" fill="#FACC15" stroke="#F59E0B" strokeWidth="3" />
      </svg>
    ),
  },
  {
    keywords: ['báisteach', 'rain'],
    bgClass: 'bg-gradient-to-b from-slate-200 via-sky-100 to-cyan-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <path d="M34 62 C22 62, 20 44, 34 42 C38 26, 62 24, 70 36 C86 34, 96 48, 86 62 Z" fill="#64748B" />
        <g fill="#0284C7">
          <path d="M38 72 L34 86 Q32 90 36 90 Q40 90 40 85 Z" />
          <path d="M58 72 L54 88 Q52 92 56 92 Q60 92 60 87 Z" />
          <path d="M78 72 L74 86 Q72 90 76 90 Q80 90 80 85 Z" />
        </g>
      </svg>
    ),
  },
  {
    keywords: ['gaoth', 'wind'],
    bgClass: 'bg-gradient-to-b from-teal-50 via-sky-100 to-emerald-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <path d="M18 46 H74 C86 46, 86 30, 74 30 C67 30, 64 35, 65 39" stroke="#0284C7" strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M14 64 H92 C104 64, 104 80, 92 80 C84 80, 82 75, 84 71" stroke="#0EA5E9" strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M26 82 H64 C72 82, 72 94, 64 94" stroke="#14B8A6" strokeWidth="4.5" strokeLinecap="round" fill="none" />
        <ellipse cx="92" cy="36" rx="8" ry="4" transform="rotate(-25 92 36)" fill="#22C55E" />
      </svg>
    ),
  },
  {
    keywords: ['sneachta', 'snow'],
    bgClass: 'bg-gradient-to-b from-sky-900 via-sky-800 to-sky-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <path d="M0 96 Q30 78 60 90 T120 88 V120 H0 Z" fill="#FFFFFF" />
        <g stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round">
          <line x1="60" y1="24" x2="60" y2="72" />
          <line x1="36" y1="48" x2="84" y2="48" />
          <line x1="43" y1="31" x2="77" y2="65" />
          <line x1="77" y1="31" x2="43" y2="65" />
        </g>
        <circle cx="28" cy="30" r="3" fill="#E0F2FE" />
        <circle cx="94" cy="36" r="3.5" fill="#E0F2FE" />
        <circle cx="88" cy="70" r="2.5" fill="#E0F2FE" />
      </svg>
    ),
  },
  {
    keywords: ['crann', 'tree'],
    bgClass: 'bg-gradient-to-b from-sky-100 to-emerald-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <rect x="0" y="92" width="120" height="28" fill="#86EFAC" />
        <rect x="52" y="62" width="16" height="36" rx="3" fill="#78350F" />
        <circle cx="60" cy="44" r="24" fill="#16A34A" />
        <circle cx="42" cy="54" r="18" fill="#22C55E" />
        <circle cx="78" cy="54" r="18" fill="#15803D" />
      </svg>
    ),
  },
  {
    keywords: ['bláth', 'flower'],
    bgClass: 'bg-gradient-to-b from-sky-50 to-emerald-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <path d="M60 54 V100" stroke="#16A34A" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="46" cy="80" rx="11" ry="5.5" transform="rotate(-25 46 80)" fill="#22C55E" />
        <ellipse cx="74" cy="74" rx="11" ry="5.5" transform="rotate(25 74 74)" fill="#22C55E" />
        <circle cx="60" cy="30" r="11" fill="#F43F5E" />
        <circle cx="77" cy="42" r="11" fill="#FB7185" />
        <circle cx="70" cy="60" r="11" fill="#F43F5E" />
        <circle cx="50" cy="60" r="11" fill="#FB7185" />
        <circle cx="43" cy="42" r="11" fill="#F43F5E" />
        <circle cx="60" cy="46" r="10" fill="#FACC15" />
      </svg>
    ),
  },
  {
    keywords: ['carr', 'car'],
    bgClass: 'bg-gradient-to-b from-sky-100 to-slate-200',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <rect x="0" y="84" width="120" height="36" fill="#64748B" />
        <path d="M22 64 L34 40 H78 L92 64 Z" fill="#059669" />
        <polygon points="38,44 56,44 56,60 30,60" fill="#BAE6FD" />
        <polygon points="62,44 76,44 85,60 62,60" fill="#BAE6FD" />
        <rect x="14" y="60" width="92" height="22" rx="8" fill="#10B981" />
        <circle cx="34" cy="84" r="11" fill="#1E293B" />
        <circle cx="34" cy="84" r="5" fill="#CBD5E1" />
        <circle cx="86" cy="84" r="11" fill="#1E293B" />
        <circle cx="86" cy="84" r="5" fill="#CBD5E1" />
      </svg>
    ),
  },
  {
    keywords: ['bus'],
    bgClass: 'bg-gradient-to-b from-sky-100 to-slate-200',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <rect x="0" y="86" width="120" height="34" fill="#64748B" />
        <rect x="16" y="34" width="88" height="48" rx="8" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
        <rect x="24" y="42" width="18" height="18" rx="2" fill="#BAE6FD" />
        <rect x="48" y="42" width="18" height="18" rx="2" fill="#BAE6FD" />
        <rect x="72" y="42" width="22" height="18" rx="2" fill="#BAE6FD" />
        <rect x="16" y="66" width="88" height="6" fill="#059669" />
        <circle cx="36" cy="84" r="10" fill="#1E293B" />
        <circle cx="36" cy="84" r="4.5" fill="#CBD5E1" />
        <circle cx="84" cy="84" r="10" fill="#1E293B" />
        <circle cx="84" cy="84" r="4.5" fill="#CBD5E1" />
      </svg>
    ),
  },
  {
    keywords: ['leaba', 'bed'],
    bgClass: 'bg-gradient-to-b from-indigo-50 to-amber-50',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <rect x="16" y="40" width="8" height="52" rx="2" fill="#78350F" />
        <rect x="96" y="58" width="8" height="34" rx="2" fill="#78350F" />
        <rect x="24" y="68" width="72" height="14" fill="#92400E" />
        <rect x="26" y="56" width="22" height="12" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
        <rect x="46" y="54" width="50" height="16" rx="4" fill="#059669" />
      </svg>
    ),
  },
  {
    keywords: ['peil', 'football'],
    bgClass: 'bg-gradient-to-b from-sky-100 to-emerald-200',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <rect x="0" y="84" width="120" height="36" fill="#22C55E" />
        <circle cx="60" cy="60" r="28" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3" />
        <polygon points="60,46 72,55 67,69 53,69 48,55" fill="#1E293B" />
        <path d="M60 46 V32 M72 55 L85 48 M67 69 L76 82 M53 69 L44 82 M48 55 L35 48" stroke="#1E293B" strokeWidth="2.5" />
      </svg>
    ),
  },
  {
    keywords: ['ceol', 'music'],
    bgClass: 'bg-gradient-to-b from-amber-50 via-teal-50 to-emerald-100',
    render: () => (
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <path d="M48 76 V30 L86 22 V68" stroke="#047857" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <line x1="48" y1="42" x2="86" y2="34" stroke="#047857" strokeWidth="4" />
        <ellipse cx="39" cy="78" rx="11" ry="8" transform="rotate(-18 39 78)" fill="#059669" />
        <ellipse cx="77" cy="70" rx="11" ry="8" transform="rotate(-18 77 70)" fill="#059669" />
        <circle cx="28" cy="40" r="4" fill="#F59E0B" />
        <circle cx="94" cy="48" r="3" fill="#0284C7" />
      </svg>
    ),
  },
];

export function hasDistinctPicture(word: VocabularyRecord): boolean {
  const haystack = `${word.visualKey || ''} ${word.irishWord} ${word.englishTranslation}`.toLowerCase();
  return SCENES.some((s) => s.keywords.some((kw) => haystack.includes(kw)));
}

export const WordIllustration: React.FC<WordIllustrationProps> = ({ word, size = 'lg' }) => {
  const haystack = `${word.visualKey || ''} ${word.irishWord} ${word.englishTranslation}`.toLowerCase();
  const matched = SCENES.find((s) => s.keywords.some((kw) => haystack.includes(kw)));

  const dims = size === 'lg' ? 'w-44 h-44' : 'w-16 h-16';

  if (matched) {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-2xl border border-slate-200 overflow-hidden shadow-xs ${dims} ${matched.bgClass}`}
        role="img"
        aria-label={`Pictiúr: ${word.englishTranslation}`}
      >
        {matched.render()}
      </div>
    );
  }

  return (
    <div
      className={`inline-flex flex-col items-center justify-center rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-100 text-emerald-950 px-4 text-center ${
        size === 'lg' ? 'w-48 h-44' : 'w-16 h-16'
      }`}
    >
      <span className="text-xs font-medium text-emerald-800">{word.topic || 'Focal'}</span>
      <span className="font-display text-xl font-semibold mt-1">{word.englishTranslation}</span>
    </div>
  );
};
