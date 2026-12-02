'use client';

import { usePathname } from 'next/navigation';
import { useMemo } from 'react';
import { useMenuItem } from '@gitroom/frontend/components/layout/top.menu';
export const Title = () => {
  const path = usePathname();
  const { all: menuItems } = useMenuItem();
  const currentTitle = useMemo(() => {
    return menuItems
      .filter((item) => path.indexOf(item.path) > -1)
      .sort((a, b) => b.path.length - a.path.length)[0]?.name;
  }, [path, menuItems]);

  return <h1 className="truncate">{currentTitle}</h1>;
};
