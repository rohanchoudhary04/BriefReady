import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  HelpCircle,
  ListChecks,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const sampleConfirmed = [
  'iOS & Android mobile expense capture with receipt photo upload',
  'Role-based approval flow for employees and finance managers',
  'Monthly CSV and PDF summary export for bookkeeping',
];

const sampleMissing = [
  'Single sign-on (SSO) requirement for enterprise teams',
  'Multi-currency conversion rules and tax rate source',
  'Offline receipt queue sync behavior on poor connectivity',
];

const sampleQuestions = [
  {
    category: 'Integrations',
    question:
      'Which accounting tool should approved expenses export to automatically?',
    options: ['QuickBooks Online', 'Xero', 'Manual CSV only'],
  },
  {
    category: 'Security',
    question:
      'Do finance reviewers require two-factor authentication or corporate SSO?',
    options: ['Email + 2FA', 'Google / Microsoft SSO', 'Standard login'],
  },
];

const initialDeliverables = [
  { id: 'del-1', task: 'Authentication & role permissions schema', phase: 'Foundation', done: true },
  { id: 'del-2', task: 'Receipt capture & OCR extraction endpoint', phase: 'Core Build', done: true },
  { id: 'del-3', task: 'Manager approval queue & audit log', phase: 'Core Build', done: false },
  { id: 'del-4', task: 'Monthly PDF/CSV export & QA sign-off', phase: 'Launch', done: false },
];

type PreviewTab = 'audit' | 'questions' | 'deliverables';

export function ProductPreviewSection() {
  const [activeTab, setActiveTab] = useState<PreviewTab>('audit');
  const [deliverables, setDeliverables] = useState(initialDeliverables);

  const completedCount = deliverables.filter((item) => item.done).length;
  const completenessPercent = 84;

  const toggleDeliverable = (id: string) => {
    setDeliverables((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item,
      ),
    );
  };

  return (
    <section
      id="product-preview"
      className="scroll-mt-20 border-b border-[#E2E8F0] bg-[#F8FAFC] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="neutral" className="mb-3">
            Interactive Demo Preview
          </Badge>
          <h2 className="text-2xl font-semibold tracking-tight text-[#172033] sm:text-3xl">
            See how BriefReady structures a messy request
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#64748B] sm:text-base">
            Explore sample demo output below—switch tabs to inspect requirement
            clarity, AI questions, and actionable deliverables.
          </p>
        </div>

        <Card className="mt-12 overflow-hidden shadow-[var(--shadow-elevated)]">
          <CardHeader className="border-b border-[#E2E8F0] bg-white px-5 py-4 sm:px-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-[#172033] sm:text-lg">
                    FinTrack Mobile Expense App
                  </h3>
                  <Badge variant="default">Sample Demo Data</Badge>
                </div>
                <p className="mt-1 text-xs text-[#64748B]">
                  Client Brief Workspace · Last analyzed using AI clarification
                </p>
              </div>

              <div className="w-full sm:w-64">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-[#64748B]">Requirement Completeness</span>
                  <span className="font-semibold text-[#172033]">
                    {completenessPercent}%
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#635BFF] transition-all duration-300"
                    style={{ width: `${completenessPercent}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E2E8F0] pt-4">
              <button
                type="button"
                onClick={() => setActiveTab('audit')}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  activeTab === 'audit'
                    ? 'bg-[#635BFF] text-white'
                    : 'bg-[#F8FAFC] text-[#64748B] hover:text-[#172033]',
                )}
              >
                Requirements Audit
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('questions')}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  activeTab === 'questions'
                    ? 'bg-[#635BFF] text-white'
                    : 'bg-[#F8FAFC] text-[#64748B] hover:text-[#172033]',
                )}
              >
                Clarification Questions ({sampleQuestions.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('deliverables')}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  activeTab === 'deliverables'
                    ? 'bg-[#635BFF] text-white'
                    : 'bg-[#F8FAFC] text-[#64748B] hover:text-[#172033]',
                )}
              >
                Deliverables ({completedCount}/{deliverables.length})
              </button>
            </div>
          </CardHeader>

          <CardContent className="bg-[#F8FAFC]/60 p-5 sm:p-6">
            {activeTab === 'audit' && (
              <div className="grid gap-5 md:grid-cols-2">
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#172033]">
                      <CheckCircle2
                        className="h-4 w-4 text-[#16A34A]"
                        aria-hidden="true"
                      />
                      Confirmed Requirements
                    </span>
                    <Badge variant="success">3 verified</Badge>
                  </div>
                  <ul className="mt-4 space-y-2.5">
                    {sampleConfirmed.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-[#172033]"
                      >
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#16A34A]"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#172033]">
                      <AlertCircle
                        className="h-4 w-4 text-[#F59E0B]"
                        aria-hidden="true"
                      />
                      Missing Information
                    </span>
                    <Badge variant="warning">3 gaps flagged</Badge>
                  </div>
                  <ul className="mt-4 space-y-2.5">
                    {sampleMissing.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-[#64748B]"
                      >
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F59E0B]"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'questions' && (
              <div className="grid gap-4 md:grid-cols-2">
                {sampleQuestions.map((item) => (
                  <div
                    key={item.question}
                    className="rounded-xl border border-[#E2E8F0] bg-white p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="default">{item.category}</Badge>
                      <HelpCircle
                        className="h-4 w-4 text-[#635BFF]"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-3 text-sm font-medium text-[#172033]">
                      {item.question}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {item.options.map((opt) => (
                        <span
                          key={opt}
                          className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#64748B]"
                        >
                          {opt}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'deliverables' && (
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#172033]">
                    <ListChecks
                      className="h-4 w-4 text-[#635BFF]"
                      aria-hidden="true"
                    />
                    Project Deliverables Checklist (Click to toggle)
                  </span>
                  <span className="text-xs text-[#64748B]">
                    {completedCount} of {deliverables.length} completed
                  </span>
                </div>
                <ul className="mt-3 divide-y divide-[#E2E8F0]">
                  {deliverables.map((item) => (
                    <li key={item.id} className="py-2.5">
                      <button
                        type="button"
                        onClick={() => toggleDeliverable(item.id)}
                        className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
                      >
                        <span className="flex items-center gap-3">
                          <span
                            className={cn(
                              'flex h-4.5 w-4.5 items-center justify-center rounded border transition-colors',
                              item.done
                                ? 'border-[#16A34A] bg-[#16A34A] text-white'
                                : 'border-[#CBD5E1] bg-white',
                            )}
                          >
                            {item.done && <Check className="h-3 w-3" />}
                          </span>
                          <span
                            className={cn(
                              'text-sm transition-colors',
                              item.done
                                ? 'text-[#64748B] line-through'
                                : 'text-[#172033]',
                            )}
                          >
                            {item.task}
                          </span>
                        </span>
                        <Badge variant="neutral">{item.phase}</Badge>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3.5">
              <p className="text-xs text-[#64748B]">
                Want to explore the full workspace with sample projects?
              </p>
              <Button asChild size="sm">
                <Link to="/app/dashboard">
                  Open Guest Demo Workspace
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
