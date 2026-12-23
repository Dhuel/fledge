import type { Metadata } from 'next';
import { NotBuilt } from '../shell.tsx';

export const metadata: Metadata = { title: 'Savings | Fledge' };

// The Savings page is not built yet. Until it is, its link opens this short page (R48).
export default function Savings() {
  return <NotBuilt title="Savings" inView="savings" />;
}
