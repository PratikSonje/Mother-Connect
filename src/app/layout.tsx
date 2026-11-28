import type { Metadata, Viewport } from 'next';
import { AuthProvider } from '@/components/providers/AuthProvider';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#8B1A4A',
};

export const metadata: Metadata = {
  title: "MOM'S CONNECT — Smart Child Safety & Daily Assistance Platform",
  description:
    "Even when a mother cannot be there, MOM'S CONNECT keeps her connected to her child's safety. Live Indian road bus tracking, trusted caregiver verification, and instant emergency pickup.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
