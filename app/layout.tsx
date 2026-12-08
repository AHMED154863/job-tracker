import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'Job Tracker',
  description: 'A small job application tracker built with Next.js, React, TypeScript and Postgres.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="wrap header-inner">
            <Link href="/" className="brand">
              Job Tracker
            </Link>
            <nav>
              <Link href="/">Dashboard</Link>
              <Link href="/applications/new" className="btn btn-primary">
                Add application
              </Link>
            </nav>
          </div>
        </header>
        <main className="wrap">{children}</main>
        <footer className="wrap footer">
          Sample data only. Next.js, React, TypeScript and Postgres, with server actions and server-side validation.
        </footer>
      </body>
    </html>
  );
}
