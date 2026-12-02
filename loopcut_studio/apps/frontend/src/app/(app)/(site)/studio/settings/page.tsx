export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { StudioSettingsComponent } from '@gitroom/frontend/components/studio/studio-settings.component';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';

export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'LoopCut' : 'Gitroom'} Studio Settings`,
  description: 'Manage CLI worker diagnostics, topics library, media sync, and OAuth channels.',
};

export default async function StudioSettingsPage() {
  return <StudioSettingsComponent />;
}
