import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  ChevronRight,
  Eraser,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useProjectBrief } from '@/hooks/useProjectBrief';
import { cn } from '@/lib/utils';
import { checkBackendHealth } from '@/services/aiService';

const MIN_MESSAGE_CHARS = 10;

const SAMPLE_CLIENT_MESSAGES = [
  {
    id: 'sample-a',
    label: 'Restaurant Website',
    projectName: '',
    message:
      'I need a website for my restaurant where customers can see the menu and book tables.',
  },
  {
    id: 'sample-b',
    label: 'College Student App',
    projectName: '',
    message:
      'Build a mobile app for college students to view attendance, results and notices.',
  },
  {
    id: 'sample-c',
    label: 'Business Website',
    projectName: '',
    message:
      'I want a modern business website. It should be fast and user-friendly.',
  },
  {
    id: 'sample-d',
    label: 'E-commerce Platform',
    projectName: '',
    message:
      'We need an e-commerce platform with product listings, cart and online payments. Delivery should be completed in two months.',
  },
];

const WORKFLOW_STEPS = [
  { step: 1, label: 'Paste Client Message', active: true },
  { step: 2, label: 'Review Extracted Info', active: false },
  { step: 3, label: 'Answer Questions', active: false },
  { step: 4, label: 'Generated Brief', active: false },
];

export function NewProjectPage() {
  const navigate = useNavigate();
  const {
    draft,
    editingProjectId,
    clearDraft,
    submitRawClientMessage,
  } = useProjectBrief();

  const [rawMessage, setRawMessage] = useState(
    () => draft?.description ?? '',
  );
  const [optionalProjectName, setOptionalProjectName] = useState(
    () => draft?.projectName ?? '',
  );
  const [error, setError] = useState<string | null>(null);

  // Warm up deployed Render backend quietly before user submits a message
  useEffect(() => {
    void checkBackendHealth();
  }, []);

  const charCount = rawMessage.trim().length;
  const isReady = charCount >= MIN_MESSAGE_CHARS;

  const handleClear = () => {
    setRawMessage('');
    setOptionalProjectName('');
    setError(null);
    clearDraft();
  };

  const handleLoadSample = (sample: (typeof SAMPLE_CLIENT_MESSAGES)[number]) => {
    setRawMessage(sample.message);
    setOptionalProjectName(sample.projectName);
    setError(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = rawMessage.trim();
    if (cleaned.length < MIN_MESSAGE_CHARS) {
      setError(
        `Please paste or enter a client message of at least ${MIN_MESSAGE_CHARS} characters.`,
      );
      return;
    }

    setError(null);
    submitRawClientMessage(cleaned, optionalProjectName, editingProjectId);
    clearDraft();
    navigate('/app/analysis');
  };

  return (
    <PageContainer>
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs">
        <Link
          to="/app/dashboard"
          className="font-medium text-[#64748B] transition-colors hover:text-[#172033]"
        >
          Dashboard
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
        <span className="font-medium text-[#172033]">Create New Brief</span>
      </nav>

      {/* Workflow Stepper */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {WORKFLOW_STEPS.map((item) => (
          <div
            key={item.step}
            className={cn(
              'flex items-center gap-2 rounded-lg border px-3 py-2 text-xs',
              item.active
                ? 'border-[#635BFF] bg-[#635BFF]/[0.06] font-semibold text-[#172033]'
                : 'border-[#E2E8F0] bg-white text-[#64748B]',
            )}
          >
            <span
              className={cn(
                'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold',
                item.active
                  ? 'bg-[#635BFF] text-white'
                  : 'bg-slate-100 text-[#64748B]',
              )}
            >
              {item.step}
            </span>
            <span className="truncate">{item.label}</span>
          </div>
        ))}
      </div>

      {/* Main Heading */}
      <div className="max-w-3xl">
        <Badge variant="default" className="mb-3">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          AI Client Message Analyzer
        </Badge>
        <h2 className="text-2xl font-semibold tracking-tight text-[#172033] sm:text-[26px] sm:leading-tight">
          Turn Client Messages Into Clear Project Requirements.
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
          Paste your client&apos;s message. Let AI extract requirements,
          identify missing information and generate the right questions.
        </p>
      </div>

      {/* Sample Messages for Instant Demo */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[#64748B]">
          Try a sample client message:
        </span>
        {SAMPLE_CLIENT_MESSAGES.map((sample) => (
          <button
            key={sample.id}
            type="button"
            onClick={() => handleLoadSample(sample)}
            className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#172033] transition-colors hover:border-[#635BFF] hover:bg-[#635BFF]/[0.04] hover:text-[#5145E5] cursor-pointer"
          >
            {sample.label}
          </button>
        ))}
      </div>

      {editingProjectId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#635BFF]/30 bg-[#635BFF]/[0.06] px-4 py-3 text-xs text-[#172033]">
          <span>
            <strong>Editing project</strong> — updating this message and
            clicking Analyze Message will save changes to your existing project.
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClear}
          >
            Cancel Edit
          </Button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Primary Message Input Form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Card>
          <CardHeader className="border-b border-[#E2E8F0]">
            <div className="flex items-center gap-2">
              <MessageSquareText
                className="h-4.5 w-4.5 text-[#635BFF]"
                aria-hidden="true"
              />
              <CardTitle>Client Message</CardTitle>
            </div>
            <CardDescription>
              Paste an email, Slack/WhatsApp message, meeting note, or rough
              idea. No manual forms required upfront.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 pt-5 sm:pt-6">
            <Input
              label="Project Name (Optional)"
              value={optionalProjectName}
              onChange={(event) => setOptionalProjectName(event.target.value)}
              placeholder="Optional — leave blank to auto-detect from the client message"
            />

            <Textarea
              label="Paste Client Message"
              value={rawMessage}
              onChange={(event) => {
                setRawMessage(event.target.value);
                if (error) setError(null);
              }}
              placeholder={`Example: "Hi! I need an e-commerce website for my clothing business where customers can browse collections, add items to a cart, and pay online. We'd like to launch in about two months and keep the design clean and mobile-friendly."`}
              className="min-h-[220px] text-sm leading-relaxed"
              labelRight={
                <span
                  className={cn(
                    'text-xs font-medium',
                    isReady ? 'text-[#16A34A]' : 'text-[#64748B]',
                  )}
                >
                  {charCount} characters
                </span>
              }
              hint="Supports informal chat messages, client emails, or detailed project descriptions."
              required
            />
          </CardContent>
        </Card>

        <div className="flex flex-col-reverse items-stretch justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:p-6">
          <p className="text-xs text-[#64748B]">
            AI extracts confirmed facts separately from inferences and missing
            details so you can review everything before generating questions.
          </p>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={handleClear}
              disabled={!rawMessage && !optionalProjectName}
            >
              <Eraser className="h-4 w-4" aria-hidden="true" />
              Clear
            </Button>

            <Button type="submit" size="lg">
              Analyze Message
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </form>
    </PageContainer>
  );
}
