import type { Metadata } from 'next';
import { NotBuilt } from '../../shell.tsx';

export const metadata: Metadata = { title: 'Set your first goal | Fledge' };

// The form behind step 3 is not built yet. Until it is, its link opens this short page (R48).
export default function SetYourFirstGoal() {
  return <NotBuilt title="Set your first goal" inView="home" />;
}
