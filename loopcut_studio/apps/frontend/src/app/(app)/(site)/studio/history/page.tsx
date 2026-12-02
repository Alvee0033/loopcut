export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { StudioHistoryComponent } from '@gitroom/frontend/components/studio/studio-history.component';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';

export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'LoopCut' : 'Gitroom'} Studio History`,
  description: 'Review studio render jobs and generated 9:16 videos.',
};

export default async function StudioHistoryPage() {
  return <StudioHistoryComponent />;
}
