import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  FilePlus2,
  HelpCircle,
  Save,
  Share2,
  Sparkles,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import {
  ClarificationProgressCard,
  QuestionCard,
  SharePortalModal,
} from '@/components/questions';
import { AiModeBanner } from '@/components/shared/AiModeBanner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Select } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { useProjectBrief } from '@/hooks/useProjectBrief';
import { cn } from '@/lib/utils';
import type { ProjectBriefFormData } from '@/types/brief';
import {
  QUESTION_CATEGORIES,
  isQuestionAnswered,
  type ClarificationAnswer,
  type QuestionCategory,
} from '@/types/clarification';

const GUEST_SAMPLE_BRIEF: ProjectBriefFormData = {
  projectName: 'NovaCart E-commerce Platform (Sample)',
  category: 'E-commerce',
  description:
    'We want a modern, easy to use e-commerce website where customers can browse products, filter by category, place orders, and receive updates.',
  targetAudience:
    'Online shoppers, store administrators, and fulfillment staff',
  mainObjectives:
    'Provide a fast, user-friendly online storefront to grow direct-to-consumer sales.',
  expectedFeatures: [
    'Product catalog with search and filtering',
    'Shopping cart and online checkout',
    'Order history and status tracking',
  ],
  timeline: '1–3 months',
  additionalInfo:
    'Should be a scalable application ready for seasonal sales traffic.',
};

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function QuestionsPage() {
  const navigate = useNavigate();
  const { isGuest, isAuthenticated } = useAuth();
  const {
    projects,
    activeProject,
    questionsLoadingIds,
    selectProject,
    submitBriefForAnalysis,
    ensureClarificationSession,
    regenerateClarificationQuestions,
    updateClarificationAnswer,
    saveClarificationProgress,
    completeClarificationSession,
    refreshProjects,
  } = useProjectBrief();

  const [selectedCategory, setSelectedCategory] = useState<
    'All' | QuestionCategory
  >('All');
  const [missingIds, setMissingIds] = useState<string[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);

  const activeProjectId = activeProject?.brief.id ?? null;

  useEffect(() => {
    if (activeProjectId && !activeProject?.clarification) {
      ensureClarificationSession(activeProjectId);
    }
  }, [activeProjectId, activeProject?.clarification, ensureClarificationSession]);

  useEffect(() => {
    if (!isAuthenticated || !activeProjectId) return;
    const handleFocus = () => {
      void refreshProjects();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [isAuthenticated, activeProjectId, refreshProjects]);

  const session = activeProject?.clarification ?? null;

  const groupedCategories = useMemo(() => {
    if (!session) return [];
    return QUESTION_CATEGORIES.map((category) => ({
      category,
      questions: session.questions.filter((q) => q.category === category),
    })).filter((group) => group.questions.length > 0);
  }, [session]);

  const visibleGroups = useMemo(() => {
    if (selectedCategory === 'All') return groupedCategories;
    return groupedCategories.filter(
      (group) => group.category === selectedCategory,
    );
  }, [groupedCategories, selectedCategory]);

  const answeredCount = useMemo(() => {
    if (!session) return 0;
    return session.questions.filter((q) =>
      isQuestionAnswered(q, session.answers[q.id]),
    ).length;
  }, [session]);

  if (!activeProject) {
    return (
      <PageContainer>
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs">
          <Link
            to="/app/dashboard"
            className="font-medium text-[#64748B] transition-colors hover:text-[#172033]"
          >
            Dashboard
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
          <Link
            to="/app/projects"
            className="font-medium text-[#64748B] transition-colors hover:text-[#172033]"
          >
            Projects
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
          <span className="font-medium text-[#172033]">
            Clarification Questions
          </span>
        </nav>

        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#172033] sm:text-[26px] sm:leading-tight">
            Let&apos;s Clarify Your Requirements
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
            Answer a few questions so we can create a complete and accurate
            project brief.
          </p>
        </div>

        <EmptyState
          icon={HelpCircle}
          title="No project analysis found yet"
          description={
            isGuest
              ? "Clarification questions are generated dynamically from your project's AI Requirement Analysis. Create a brief first, or load a sample E-commerce project to test the questionnaire."
              : "Clarification questions are generated dynamically from your project's AI Requirement Analysis. Create a brief first to start clarifying requirements."
          }
          action={
            <Button asChild>
              <Link to="/app/new">
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                Create a New Project Brief
              </Link>
            </Button>
          }
          secondaryAction={
            isGuest ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => submitBriefForAnalysis(GUEST_SAMPLE_BRIEF)}
              >
                <Sparkles
                  className="h-4 w-4 text-[#635BFF]"
                  aria-hidden="true"
                />
                Load Sample Project &amp; Questions (Guest Demo)
              </Button>
            ) : undefined
          }
        />
      </PageContainer>
    );
  }

  const { brief } = activeProject;
  const totalQuestions = session?.questions.length ?? 0;
  const isGenerating = Boolean(questionsLoadingIds[brief.id]);

  const handleAnswerChange = (answer: ClarificationAnswer) => {
    setSaveBanner(null);
    updateClarificationAnswer(brief.id, answer);
    if (missingIds.includes(answer.questionId)) {
      const nextMissing = missingIds.filter((id) => id !== answer.questionId);
      setMissingIds(nextMissing);
      if (nextMissing.length === 0) {
        setValidationError(null);
      }
    }
  };

  const handleSaveProgress = async () => {
    const savedAt = await saveClarificationProgress(brief.id);
    if (savedAt) {
      setSaveBanner(
        `Progress saved at ${formatTime(savedAt)}. You can leave and return anytime without losing your answers.`,
      );
    }
  };

  const handleGenerateBrief = () => {
    setSaveBanner(null);
    const result = completeClarificationSession(brief.id);

    if (!result.ok) {
      setMissingIds(result.missingQuestionIds);
      setSelectedCategory('All');
      setValidationError(
        `Please answer ${result.missingQuestionIds.length} required ${
          result.missingQuestionIds.length === 1 ? 'question' : 'questions'
        } highlighted below before generating your project brief.`,
      );

      const firstMissingId = result.missingQuestionIds[0];
      if (firstMissingId) {
        window.requestAnimationFrame(() => {
          document
            .getElementById(`question-${firstMissingId}`)
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      }
      return;
    }

    setMissingIds([]);
    setValidationError(null);
    navigate('/app/brief');
  };

  const questionNumberMap = new Map<string, number>();
  session?.questions.forEach((q, idx) => {
    questionNumberMap.set(q.id, idx);
  });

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
        <Link
          to="/app/projects"
          className="font-medium text-[#64748B] transition-colors hover:text-[#172033]"
        >
          Projects
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
        <span className="font-medium text-[#172033]">
          Clarification Questions
        </span>
      </nav>

      {/* Header + Project Switcher */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default">{brief.projectName}</Badge>
            <Badge variant="neutral">{brief.category}</Badge>
            <Badge
              variant={
                session?.engineLabel === 'Gemini AI' ? 'success' : 'neutral'
              }
            >
              {session?.engineLabel ?? 'Demo Rule-Based Engine'}
            </Badge>
          </div>

          <h2 className="mt-2.5 text-2xl font-semibold tracking-tight text-[#172033] sm:text-[26px] sm:leading-tight">
            Let&apos;s Clarify Your Requirements
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
            Answer a few questions so we can create a complete and accurate
            project brief.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-end">
          {projects.length > 1 && (
            <div className="w-full sm:w-72">
              <Select
                label="Active Project"
                value={brief.id}
                onChange={(event) => {
                  setSelectedCategory('All');
                  setMissingIds([]);
                  setValidationError(null);
                  setSaveBanner(null);
                  selectProject(event.target.value);
                }}
                options={projects.map((item) => ({
                  label: item.brief.projectName,
                  value: item.brief.id,
                }))}
              />
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => setShareModalOpen(true)}
            disabled={isGenerating || totalQuestions === 0}
            className="shrink-0"
          >
            <Share2 className="h-4 w-4 text-[#635BFF]" aria-hidden="true" />
            Share with Client
          </Button>
        </div>
      </div>

      {/* Active AI Mode Banner */}
      <AiModeBanner
        isLoading={isGenerating}
        loadingMessage="Generating contextual clarification questions with Google Gemini AI..."
        mode={session?.engineLabel}
        aiMode={session?.aiMode}
        aiModel={session?.aiModel}
        fallbackReason={session?.fallbackReason}
        onRetry={() => void regenerateClarificationQuestions(brief.id)}
      />

      {/* Progress Card */}
      <ClarificationProgressCard
        total={totalQuestions}
        answered={answeredCount}
        engineLabel={session?.engineLabel ?? 'Demo Rule-Based Engine'}
      />

      {/* Save / Validation Banners */}
      {saveBanner && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900"
        >
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-[#16A34A]"
            aria-hidden="true"
          />
          <span>{saveBanner}</span>
        </div>
      )}

      {validationError && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#DC2626]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Category Filter Pills (only showing categories with questions) */}
      {groupedCategories.length > 1 && (
        <div
          aria-label="Filter questions by category"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={cn(
              'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              selectedCategory === 'All'
                ? 'border-[#635BFF] bg-[#635BFF] text-white'
                : 'border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#172033]',
            )}
          >
            All Categories ({totalQuestions})
          </button>

          {groupedCategories.map((group) => (
            <button
              key={group.category}
              type="button"
              onClick={() => setSelectedCategory(group.category)}
              className={cn(
                'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                selectedCategory === group.category
                  ? 'border-[#635BFF] bg-[#635BFF] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#172033]',
              )}
            >
              {group.category} ({group.questions.length})
            </button>
          ))}
        </div>
      )}

      {/* Question Groups */}
      {totalQuestions === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No clarification questions needed"
          description="Your brief already covers all standard requirement checks. You can proceed straight to your project brief."
          action={
            <Button onClick={handleGenerateBrief}>
              Generate Project Brief
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          }
        />
      ) : (
        <div className="space-y-8">
          {visibleGroups.map((group) => (
            <section key={group.category} className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                <h3 className="text-sm font-semibold tracking-tight text-[#172033]">
                  {group.category}
                </h3>
                <span className="text-xs text-[#64748B]">
                  {group.questions.length}{' '}
                  {group.questions.length === 1 ? 'question' : 'questions'}
                </span>
              </div>

              <div className="space-y-4">
                {group.questions.map((question) => (
                  <QuestionCard
                    key={question.id}
                    index={questionNumberMap.get(question.id) ?? 0}
                    question={question}
                    answer={session?.answers[question.id]}
                    hasValidationError={missingIds.includes(question.id)}
                    onChange={handleAnswerChange}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Bottom Action Bar */}
      <div className="flex flex-col-reverse items-stretch justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:px-6">
        <Button asChild variant="outline">
          <Link to="/app/analysis">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Analysis
          </Link>
        </Button>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <Button
            type="button"
            variant="outline"
            onClick={() => setShareModalOpen(true)}
            disabled={isGenerating || totalQuestions === 0}
          >
            <Share2 className="h-4 w-4 text-[#635BFF]" aria-hidden="true" />
            Share with Client
          </Button>
          <Button type="button" variant="outline" onClick={handleSaveProgress}>
            <Save className="h-4 w-4" aria-hidden="true" />
            Save Progress
          </Button>
          <Button type="button" onClick={handleGenerateBrief}>
            Generate Project Brief
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <SharePortalModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        projectId={brief.id}
        projectName={brief.projectName}
        questionCount={totalQuestions}
        isGuest={isGuest}
        onEnsureSavedQuestions={() => saveClarificationProgress(brief.id)}
        onRefreshOwnerAnswers={refreshProjects}
      />
    </PageContainer>
  );
}
