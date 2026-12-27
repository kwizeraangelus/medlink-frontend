import type { Metadata } from 'next';
import '@fontsource-variable/lexend';
import './globals.css';

export const metadata: Metadata = { title: 'MedLink' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}