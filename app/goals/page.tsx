import type { Metadata } from 'next';
import { NotBuilt } from '../shell.tsx';

export const metadata: Metadata = { title: 'Goals | Fledge' };

// The Goals page is not built yet. Until it is, its link opens this short page.
// See R49 of 02_Specification/information-entry.md: once setup has ended, Goals in the navigation is a link.
export default function Goals() {
  return <NotBuilt title="Goals" inView="goals" />;
}
