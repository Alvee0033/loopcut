export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { StudioAutomationComponent } from '@gitroom/frontend/components/studio/studio-automation.component';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';

export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'LoopCut' : 'Gitroom'} Studio Automation`,
  description: 'Configure autonomous trend research and loop video posting.',
};

export default async function StudioAutomationPage() {
  return <StudioAutomationComponent />;
}
