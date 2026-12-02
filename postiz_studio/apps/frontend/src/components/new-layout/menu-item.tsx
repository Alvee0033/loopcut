'use client';
import { FC, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import Link from 'next/link';

export const MenuItem: FC<{ label: string; icon: ReactNode; path: string; onClick?: () => void }> = ({
  label,
  icon,
  path,
  onClick,
}) => {
  const currentPath = usePathname();
  const isActive =
    path === '/studio'
      ? currentPath === '/studio'
      : currentPath.indexOf(path) === 0;

  const className = clsx(
    'group relative w-full min-w-0 minCustom:h-[54px] custom:h-[44px] minCustom:py-[8px] custom:py-[4px] px-0 minCustom:gap-[4px] custom:gap-[2px] flex flex-col font-[600] items-center justify-center transition-all duration-150',
    isActive
      ? 'text-white'
      : 'text-textItemBlur hover:text-white'
  );

  const inner = (
    <>
      <div className={clsx('custom:scale-90 transition-transform', isActive && 'text-white')}>{icon}</div>
      {/* one line, a long label (a translation) ends with … rather than
          widening the menu, the full name is in the title. shrink-0: the
          truncate overflow would otherwise let flex squash it on short screens */}
      <div className="w-full shrink-0 truncate custom:text-[9px] minCustom:text-[10px] leading-[1.1] text-center">
        {label}
      </div>
      {isActive && (
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[28px] h-[2px] rounded-full bg-gradient-to-r from-[#612bd3] to-[#fc69ff]"
        />
      )}
    </>
  );

  if (onClick) {
    return (
      <button onClick={onClick} title={label} className={className}>
        {inner}
      </button>
    );
  }

  return (
    <Link
      prefetch={true}
      href={path}
      title={label}
      {...path.indexOf('http') === 0 && { target: '_blank' }}
      className={className}
    >
      {inner}
    </Link>
  );
};
