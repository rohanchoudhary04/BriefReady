import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Play,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';

export function HeroSection() {
  const navigate = useNavigate();
  const { enterGuestDemo } = useAuth();

  return (
    <section className="border-b border-[#E2E8F0] bg-white">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-12 lg:px-8">
        <div className="lg:col-span-6">
          <Badge variant="default" className="mb-4 px-3 py-1">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            AI Requirement Clarification Platform
          </Badge>

          <h1 className="text-3xl font-semibold tracking-tight text-[#172033] sm:text-5xl sm:leading-[1.12]">
            Turn Unclear Ideas Into{' '}
            <span className="text-[#635BFF]">Crystal-Clear</span> Project
            Briefs.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#64748B] sm:text-lg">
            Stop guessing what your clients want. Let AI identify missing
            requirements, ask the right questions, and generate structured
            project briefs ready for development.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link to="/signup">
                Start for Free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => {
                enterGuestDemo();
                navigate('/app/dashboard');
              }}
            >
              <Play className="h-4 w-4 text-[#635BFF]" aria-hidden="true" />
              Explore Demo
            </Button>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#64748B]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2
                className="h-4 w-4 text-[#16A34A]"
                aria-hidden="true"
              />
              Guest demo ready without signup
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2
                className="h-4 w-4 text-[#16A34A]"
                aria-hidden="true"
              />
              Structured brief + deliverables export
            </span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <Card className="overflow-hidden border-[#E2E8F0] shadow-[var(--shadow-elevated)]">
            <CardHeader className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full bg-[#E2E8F0]"
                    aria-hidden="true"
                  />
                  <span
                    className="h-2.5 w-2.5 rounded-full bg-[#E2E8F0]"
                    aria-hidden="true"
                  />
                  <span className="ml-1 text-xs font-semibold text-[#172033]">
                    Requirement Audit · Sample Preview
                  </span>
                </div>
                <Badge variant="default">Clarity 84%</Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 p-5">
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  Client Request Input
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#172033]">
                  &ldquo;We need a fast client portal where customers can track
                  invoices, upload files, and get notifications before launch
                  next month.&rdquo;
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-[#E2E8F0] bg-white p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#16A34A]">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Confirmed (3)
                  </div>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#64748B]">
                    <li>• Customer invoice tracking view</li>
                    <li>• Document upload workflow</li>
                    <li>• Automated alert notifications</li>
                  </ul>
                </div>

                <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    Unclear / Missing (2)
                  </div>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#172033]">
                    <li>• Accounting source (Stripe vs Xero)</li>
                    <li>• Max file size &amp; retention rules</li>
                  </ul>
                </div>
              </div>

              <div className="rounded-lg border border-[#635BFF]/20 bg-[#635BFF]/5 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5145E5]">
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    AI Clarification Question
                  </span>
                  <span className="text-[11px] font-medium text-[#64748B]">
                    High Priority
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#172033]">
                  Which payment or accounting system should sync invoice
                  statuses into the portal?
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
