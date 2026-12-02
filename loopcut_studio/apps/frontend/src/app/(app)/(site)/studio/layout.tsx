import React from 'react';
import { StudioNav } from '@gitroom/frontend/components/studio/studio-nav.component';
import { AgentStatusDrawer } from '@gitroom/frontend/components/studio/agent-status-drawer.component';

export default function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col min-w-0 bg-newBgColorInner">
      <StudioNav />
      <div className="flex flex-1 flex-col min-w-0">{children}</div>
      <AgentStatusDrawer />
    </div>
  );
}
