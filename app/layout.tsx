import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

// Inter is fetched when the app is built and served with it, so a visit sends nothing to a font service.
const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'Fledge',
  description: 'Household savings and goals in one place. Fledge is open by invitation.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
