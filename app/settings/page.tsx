import type { Metadata } from 'next';
import { NotBuilt } from '../shell.tsx';

export const metadata: Metadata = { title: 'Settings | Fledge' };

// The Settings page is not built yet. Until it is, its link opens this short page (R48).
export default function Settings() {
  return <NotBuilt title="Settings" inView="settings" />;
}
