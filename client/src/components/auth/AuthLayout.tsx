import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandMark } from '@/components/layout/BrandMark';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#F8FAFC] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between">
        <Link to="/" aria-label="BriefReady Home">
          <BrandMark theme="light" />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[#64748B] transition-colors hover:bg-white hover:text-[#172033]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Home
        </Link>
      </header>

      <main className="mx-auto my-8 w-full max-w-md sm:my-12">
        <Card className="border-[#E2E8F0] bg-white shadow-[var(--shadow-card)]">
          <CardHeader className="space-y-1.5 p-6 pb-4">
            <h1 className="text-2xl font-semibold tracking-tight text-[#172033]">
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-[#64748B]">
              {subtitle}
            </p>
          </CardHeader>
          <CardContent className="p-6 pt-0">{children}</CardContent>
        </Card>
      </main>

      <footer className="mx-auto w-full max-w-6xl text-center text-xs text-[#64748B]">
        BriefReady · AI Project Requirement Clarification Platform
      </footer>
    </div>
  );
}
