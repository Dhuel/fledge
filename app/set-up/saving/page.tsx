import type { Metadata } from 'next';
import { NotBuilt } from '../../shell.tsx';

export const metadata: Metadata = { title: 'Add your first saving | Fledge' };

// The form behind step 2 is not built yet. Until it is, its link opens this short page (R48).
export default function AddYourFirstSaving() {
  return <NotBuilt title="Add your first saving" inView="home" />;
}
