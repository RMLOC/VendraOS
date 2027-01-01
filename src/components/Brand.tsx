import React from 'react';
export function BrandMark({size=38}: {size?:number}) {
  return <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="brand-mark">
    <rect width="40" height="40" rx="12" fill="#365cff"/>
    <path d="M6 11h7l7 16 7-16h7L24 33h-8zM28 5h7l-3 4h-7z" fill="white"/>
  </svg>;
}
const icons = {
  dashboard:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  pos:'M3 4h3l2 11h11l2-8H7 M9 20h.1 M18 20h.1',
  sales:'M6 3h12v18l-3-2-3 2-3-2-3 2z M9 8h6 M9 12h6',
  cash:'M3 6h18v13H3z M3 10h18 M7 15h3',
  stock:'M3 8l9-5 9 5-9 5z M3 8v8l9 5 9-5V8 M12 13v8',
  orders:'M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7 M9 16h7',
  customers:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21v-2a8 8 0 0 1 16 0v2',
  reports:'M4 20h17 M7 17v-5 M12 17V8 M17 17V4',
  finance:'M3 8l9-5 9 5z M5 10v7 M10 10v7 M14 10v7 M19 10v7 M3 21h18',
  logout:'M10 4H5v16h5 M14 8l4 4-4 4 M9 12h9',
  settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M10 3h4l1 3 3 1 3 3-2 3 1 4-4 1-2 3h-4l-2-3-4-1 1-4-2-3 3-3 3-1z',
  menu:'M3 6h18 M3 12h18 M3 18h18',
  shop:'M4 10v11h16V10 M3 8l2-5h14l2 5v2H3z M9 21v-7h6v7',
} as const;
export type BrandIconName = keyof typeof icons;
export function BrandIcon({name,size=20}: {name:BrandIconName;size?:number}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]}/></svg>;
}
