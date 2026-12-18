import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  FilePlus2,
  Lightbulb,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  AnalysisOverviewCards,
  CompletenessScoreCard,
  ConfirmedRequirementsSection,
  ExtractedReviewSection,
  type EvidenceSelectionTarget,
  MissingInformationSection,
  PotentialRisksSection,
  UnclearRequirementsSection,
} from '@/components/analysis';
import { PageContainer } from '@/components/layout/PageContainer';
import { AiModeBanner } from '@/components/shared/AiModeBanner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Select } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { useProjectBrief } from '@/hooks/useProjectBrief';

function formatAnalysisTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function AnalysisPage() {
  const navigate = useNavigate();
  const { isGuest } = useAuth();
  const {
    projects,
    activeProject,
    analyzingProjectIds,
    selectProject,
    startEditingProject,
    reanalyzeProject,
    updateProjectExtraction,
    submitRawClientMessage,
  } = useProjectBrief();

  const [reanalysisBanner, setReanalysisBanner] = useState<string | null>(null);
  const [selectedEvidence, setSelectedEvidence] =
    useState<EvidenceSelectionTarget | null>(null);

  if (!activeProject) {
    return (
      <PageContainer>
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs"
        >
          <Link
            to="/app/dashboard"
            className="font-medium text-[#64748B] transition-colors hover:text-[#172033]"
          >
            Dashboard
          </Link>
          <ChevronRight
            className="h-3.5 w-3.5 text-[#94A3B8]"
            aria-hidden="true"
          />
          <Link
            to="/app/projects"
            className="font-medium text-[#64748B] transition-colors hover:text-[#172033]"
          >
            Projects
          </Link>
          <ChevronRight
            className="h-3.5 w-3.5 text-[#94A3B8]"
            aria-hidden="true"
          />
          <span className="font-medium text-[#172033]">AI Analysis</span>
        </nav>

        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#172033] sm:text-[26px] sm:leading-tight">
            AI Requirement Analysis
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
            Understand what&apos;s clear, what&apos;s missing, and what needs
            attention.
          </p>
        </div>

        <EmptyState
          icon={Sparkles}
          title="No project brief analyzed yet"
          description={
            isGuest
              ? 'Submit a project in Create New Brief to inspect confirmed requirements, missing information, vague phrasing, and risks—or load a sample brief for Guest Demo testing.'
              : 'Submit a client message in Create New Brief to inspect confirmed requirements, missing information, vague phrasing, and risks.'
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
                onClick={() =>
                  submitRawClientMessage(
                    'We need an e-commerce platform with product listings, cart and online payments. Delivery should be completed in two months.',
                    'LocalBite E-commerce Sample',
                  )
                }
              >
                <Sparkles
                  className="h-4 w-4 text-[#635BFF]"
                  aria-hidden="true"
                />
                Analyze Sample Message (Guest Demo)
              </Button>
            ) : undefined
          }
        />
      </PageContainer>
    );
  }

  const { brief, analysis } = activeProject;
  const isAnalyzing = Boolean(analyzingProjectIds[brief.id]);
  const assumptions = analysis.importantAssumptions ?? [];
  const suggestions = analysis.descriptionSuggestions ?? [];

  const rawMessageText =
    activeProject.extraction?.rawMessage ?? activeProject.rawClientMessage;

  const handleSelectEvidence = (target: EvidenceSelectionTarget) => {
    setSelectedEvidence((prev) => (prev?.id === target.id ? null : target));
    window.requestAnimationFrame(() => {
      document
        .getElementById('original-client-message')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  const handleReanalyze = async () => {
    setReanalysisBanner(null);
    setSelectedEvidence(null);
    const updated = await reanalyzeProject(brief.id);
    if (updated) {
      setReanalysisBanner(
        `Analysis refreshed at ${formatAnalysisTime(updated.analysis.analyzedAt)} (${updated.analysis.engineLabel}).`,
      );
    }
  };

  const handleBackToEdit = () => {
    startEditingProject(brief.id);
    navigate('/app/new');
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
        <Link
          to="/app/projects"
          className="font-medium text-[#64748B] transition-colors hover:text-[#172033]"
        >
          Projects
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
        <span className="font-medium text-[#172033]">AI Analysis</span>
      </nav>

      {/* Page Title & Active Project Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Analysis Ready
            </Badge>
            <Badge
              variant={
                analysis.engineLabel === 'Gemini AI' ? 'default' : 'neutral'
              }
            >
              {analysis.engineLabel}
            </Badge>
            <span className="text-xs text-[#64748B]">
              Analyzed {formatAnalysisTime(analysis.analyzedAt)}
            </span>
          </div>

          <h2 className="mt-2.5 text-2xl font-semibold tracking-tight text-[#172033] sm:text-[26px] sm:leading-tight">
            AI Requirement Analysis
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
            Understand what&apos;s clear, what&apos;s missing, and what needs
            attention.
          </p>
        </div>

        {projects.length > 1 && (
          <div className="w-full sm:w-72">
            <Select
              label="Active Project"
              value={brief.id}
              onChange={(event) => {
                setReanalysisBanner(null);
                selectProject(event.target.value);
              }}
              options={projects.map((item) => ({
                label: `${item.brief.projectName} (${item.analysis.completenessScore}%)`,
                value: item.brief.id,
              }))}
            />
          </div>
        )}
      </div>

      {/* Active AI Mode Banner (Non-blocking Loading, Gemini AI or Demo Fallback + Retry) */}
      <AiModeBanner
        isLoading={isAnalyzing}
        loadingMessage={`Analyzing "${brief.projectName}" with Google Gemini AI...`}
        mode={analysis.engineLabel}
        aiMode={analysis.aiMode}
        aiModel={analysis.aiModel}
        fallbackReason={analysis.fallbackReason}
        onRetry={() => void handleReanalyze()}
      />

      {/* Project Identity Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[var(--shadow-xs)] sm:flex-row sm:items-center sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-[#172033]">
              {brief.projectName}
            </span>
            <Badge variant="neutral">{brief.category}</Badge>
            <Badge variant="neutral">Timeline: {brief.timeline}</Badge>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleBackToEdit}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Edit Brief
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={isAnalyzing}
            onClick={() => void handleReanalyze()}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Re-analyze Project
          </Button>
          <Button asChild size="sm">
            <Link to="/app/questions">
              Generate Clarification Questions
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>

      {reanalysisBanner && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900"
        >
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-[#16A34A]"
            aria-hidden="true"
          />
          <span>{reanalysisBanner}</span>
        </div>
      )}

      {/* Overview Metric Cards */}
      <AnalysisOverviewCards analysis={analysis} />

      {/* Completeness Score */}
      <CompletenessScoreCard analysis={analysis} />

      {/* Extracted Information Review (Editable) */}
      {activeProject.extraction && (
        <ExtractedReviewSection
          key={activeProject.extraction.extractedAt}
          extraction={activeProject.extraction}
          selectedEvidence={selectedEvidence}
          onSelectEvidence={handleSelectEvidence}
          onClearEvidence={() => setSelectedEvidence(null)}
          onSaveExtraction={(updated) => {
            updateProjectExtraction(brief.id, updated);
            setReanalysisBanner(
              'Saved your corrections to extracted requirements. Clarification questions and scores have been updated.',
            );
          }}
        />
      )}

      {/* Detailed Analysis Sections */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ConfirmedRequirementsSection
          items={analysis.confirmedRequirements}
          rawMessage={rawMessageText}
          selectedEvidenceId={selectedEvidence?.id}
          onSelectEvidence={rawMessageText ? handleSelectEvidence : undefined}
        />
        <MissingInformationSection items={analysis.missingInformation} />
      </div>

      <UnclearRequirementsSection
        items={analysis.unclearRequirements}
        rawMessage={rawMessageText}
        selectedEvidenceId={selectedEvidence?.id}
        onSelectEvidence={rawMessageText ? handleSelectEvidence : undefined}
      />

      <PotentialRisksSection items={analysis.potentialRisks} />

      {(assumptions.length > 0 || suggestions.length > 0) && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="flex h-full flex-col">
            <CardHeader className="border-b border-[#E2E8F0]">
              <CardTitle>Important Assumptions</CardTitle>
              <CardDescription>
                Implicit assumptions identified from your project context that
                should be confirmed.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-5">
              {assumptions.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  No implicit assumptions flagged.
                </p>
              ) : (
                <ul className="space-y-2.5 text-xs leading-relaxed text-[#172033]">
                  {assumptions.map((item) => (
                    <li
                      key={item}
                      className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="flex h-full flex-col">
            <CardHeader className="border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <Lightbulb
                  className="h-4 w-4 text-[#635BFF]"
                  aria-hidden="true"
                />
                <CardTitle>Description Improvement Suggestions</CardTitle>
              </div>
              <CardDescription>
                Practical ways to strengthen your initial project description.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-5">
              {suggestions.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  Your project description already covers key details cleanly.
                </p>
              ) : (
                <ul className="space-y-2.5 text-xs leading-relaxed text-[#172033]">
                  {suggestions.map((item) => (
                    <li
                      key={item}
                      className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Bottom Action Bar */}
      <div className="flex flex-col-reverse items-stretch justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:px-6">
        <Button type="button" variant="outline" onClick={handleBackToEdit}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Edit Brief
        </Button>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <Button
            type="button"
            variant="outline"
            isLoading={isAnalyzing}
            onClick={() => void handleReanalyze()}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Re-analyze Project
          </Button>
          <Button asChild>
            <Link to="/app/questions">
              Generate Clarification Questions
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </PageContainer>
  );
}
