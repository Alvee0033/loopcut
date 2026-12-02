'use client';

import React, { FC } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';

interface StudioNavItem {
  label: string;
  href: string;
  matchExact?: boolean;
  icon: React.ReactNode;
}

const NAV_ITEMS: StudioNavItem[] = [
  {
    label: 'Create',
    href: '/studio',
    matchExact: true,
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
    ),
  },
  {
    label: 'Automation',
    href: '/studio/automation',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
      </svg>
    ),
  },
  {
    label: 'History',
    href: '/studio/history',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="9" />
        <polyline points="12 7 12 12 15 14" />
      </svg>
    ),
  },
  {
    label: 'Settings',
    href: '/studio/settings',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
];

export const StudioNav: FC = () => {
  const pathname = usePathname() || '/studio';

  return (
    <nav
      aria-label="Video Studio navigation"
      className="bg-[#0e0e13] border-b border-white/10 px-5 mobile:px-3 flex items-center justify-between gap-3 overflow-x-auto shrink-0"
    >
      <div className="flex items-center gap-1.5 pt-2.5">
        <span className="text-[13px] font-bold text-white mr-3 pb-2.5 whitespace-nowrap mobile:hidden flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-gradient-to-r from-[#612bd3] to-[#fc69ff]" />
          Video Studio
        </span>

        {NAV_ITEMS.map((item) => {
          const isActive = item.matchExact
            ? pathname === item.href || pathname === `${item.href}/`
            : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={clsx(
                'relative h-9 px-3.5 rounded-t-lg inline-flex items-center gap-2 text-[12px] font-semibold transition-colors whitespace-nowrap pb-2.5',
                isActive
                  ? 'text-white bg-[#612bd3]/15'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              )}
            >
              <span className={clsx(isActive ? 'text-[#fc69ff]' : 'text-current')}>
                {item.icon}
              </span>
              <span>{item.label}</span>
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#612bd3] to-[#fc69ff] rounded-full" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
