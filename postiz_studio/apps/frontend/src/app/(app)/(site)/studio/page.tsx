export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { StudioComponent } from '@gitroom/frontend/components/studio/studio.component';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';

export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'LoopCut — Autonomous Video Studio' : 'Gitroom Video Studio'}`,
  description: 'Generate 2D/3D explainer videos and auto-publish to social channels.',
};

export default async function StudioPage() {
  return <StudioComponent />;
}
