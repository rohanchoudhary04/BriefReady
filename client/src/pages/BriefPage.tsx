import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronRight,
  Download,
  Edit3,
  FileCheck2,
  FilePlus2,
  Printer,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  BriefDeliverablesSection,
  BriefEditModal,
  BriefFeaturesSection,
  BriefOverviewSection,
  BriefRequirementsSection,
  BriefRolesAndTechSection,
  BriefScopeSection,
  BriefTimelineAndRisksSection,
  DeveloperHandoffSection,
} from '@/components/brief';
import { PageContainer } from '@/components/layout/PageContainer';
import { AiModeBanner } from '@/components/shared/AiModeBanner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Select } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { useProjectBrief } from '@/hooks/useProjectBrief';
import { downloadProjectBriefPdf } from '@/services/briefPdfExport';
import type { ProjectBriefFormData } from '@/types/brief';
import type {
  DeliverableChecklistItem,
  GeneratedProjectBrief,
} from '@/types/generatedBrief';

const GUEST_SAMPLE_BRIEF: ProjectBriefFormData = {
  projectName: 'ShopSwift E-commerce Storefront (Sample)',
  category: 'E-commerce',
  description:
    'A responsive online store where customers browse curated products, filter by category, check out with cards, and receive order updates.',
  targetAudience:
    'Retail shoppers, store administrators, and fulfillment staff',
  mainObjectives:
    'Launch a reliable direct-to-consumer storefront with clear order visibility.',
  expectedFeatures: [
    'Product catalog with search and category filters',
    'Shopping cart & online checkout',
    'Order confirmation and shipment status tracking',
  ],
  timeline: '1–3 months',
  additionalInfo:
    'Preferred React + Node.js stack hosted on managed cloud with PostgreSQL.',
};

export function BriefPage() {
  const { isGuest } = useAuth();
  const {
    projects,
    activeProject,
    briefLoadingIds,
    selectProject,
    submitBriefForAnalysis,
    ensureGeneratedBrief,
    regenerateGeneratedBrief,
    updateGeneratedBrief,
    toggleDeliverableStatus,
  } = useProjectBrief();

  const [editOpen, setEditOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [checklistSavedMsg, setChecklistSavedMsg] = useState<string | null>(
    null,
  );

  const activeProjectId = activeProject?.brief.id ?? null;

  useEffect(() => {
    if (activeProjectId && !activeProject?.generatedBrief) {
      ensureGeneratedBrief(activeProjectId);
    }
  }, [activeProjectId, activeProject?.generatedBrief, ensureGeneratedBrief]);

  if (!activeProject || !activeProject.generatedBrief) {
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
          <span className="font-medium text-[#172033]">Generated Brief</span>
        </nav>

        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#172033] sm:text-[26px] sm:leading-tight">
            Your Project Brief is Ready.
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
            Your project requirements are now organized into a clear development
            plan.
          </p>
        </div>

        <EmptyState
          icon={FileCheck2}
          title="No generated project brief yet"
          description={
            isGuest
              ? 'Submit a project in Create New Brief and complete the analysis or clarification steps to generate a structured brief—or load a sample brief for Guest Demo testing.'
              : 'Submit a project in Create New Brief and complete the analysis or clarification steps to generate a structured brief.'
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
                onClick={() => {
                  const created = submitBriefForAnalysis(GUEST_SAMPLE_BRIEF);
                  ensureGeneratedBrief(created.brief.id);
                }}
              >
                <Sparkles
                  className="h-4 w-4 text-[#635BFF]"
                  aria-hidden="true"
                />
                Generate Sample Brief (Guest Demo)
              </Button>
            ) : undefined
          }
        />
      </PageContainer>
    );
  }

  const briefDoc: GeneratedProjectBrief = activeProject.generatedBrief;
  const projectId = activeProject.brief.id;
  const isGeneratingBrief = Boolean(briefLoadingIds[projectId]);

  const handleDownloadPdf = () => {
    const fileName = downloadProjectBriefPdf(briefDoc);
    setStatusMessage(`Downloaded "${fileName}".`);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleRegenerate = async () => {
    setStatusMessage(null);
    const updated = await regenerateGeneratedBrief(projectId);
    if (updated) {
      setStatusMessage(
        `Brief recompiled using ${updated.generatorLabel}.`,
      );
    }
  };

  const handleSaveEditedBrief = (updated: GeneratedProjectBrief) => {
    updateGeneratedBrief(projectId, updated);
    setStatusMessage(
      'Saved your edits to this project brief. Clarification answers remain preserved.',
    );
  };

  const handleToggleFeature = (featureId: string) => {
    updateGeneratedBrief(projectId, {
      ...briefDoc,
      features: briefDoc.features.map((f) =>
        f.id === featureId ? { ...f, completed: !f.completed } : f,
      ),
    });
  };

  const handleAddDeliverable = (item: DeliverableChecklistItem) => {
    updateGeneratedBrief(projectId, {
      ...briefDoc,
      deliverables: [...briefDoc.deliverables, item],
    });
    setChecklistSavedMsg('Added new deliverable and saved to project brief.');
  };

  const handleSaveChecklistProgress = () => {
    updateGeneratedBrief(projectId, briefDoc);
    setChecklistSavedMsg(
      `Checklist progress saved at ${new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}.`,
    );
  };

  return (
    <PageContainer>
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="no-print flex items-center gap-1.5 text-xs"
      >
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
        <span className="font-medium text-[#172033]">Generated Brief</span>
      </nav>

      {/* Header & Action Buttons */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Brief Ready
            </Badge>
            <Badge variant="default">{briefDoc.overview.projectName}</Badge>
            <Badge
              variant={
                briefDoc.generatorLabel === 'Gemini AI' ? 'success' : 'neutral'
              }
            >
              {briefDoc.generatorLabel}
            </Badge>
          </div>

          <h2 className="mt-2.5 text-2xl font-semibold tracking-tight text-[#172033] sm:text-[26px] sm:leading-tight">
            Your Project Brief is Ready.
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
            Your project requirements are now organized into a clear development
            plan.
          </p>
        </div>

        <div className="no-print flex flex-col gap-3 sm:items-end">
          {projects.length > 1 && (
            <div className="w-full sm:w-72">
              <Select
                label="Active Project Brief"
                value={projectId}
                onChange={(event) => {
                  setStatusMessage(null);
                  setChecklistSavedMsg(null);
                  selectProject(event.target.value);
                }}
                options={projects.map((p) => ({
                  label: p.brief.projectName,
                  value: p.brief.id,
                }))}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              isLoading={isGeneratingBrief}
              onClick={() => void handleRegenerate()}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Sync Answers
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditOpen(true)}
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Edit Brief
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePrint}
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print Brief
            </Button>
            <Button type="button" size="sm" onClick={handleDownloadPdf}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download PDF
            </Button>
          </div>
        </div>
      </div>

      {/* Active AI Mode Banner */}
      <AiModeBanner
        isLoading={isGeneratingBrief}
        loadingMessage="Compiling structured project brief with Google Gemini AI..."
        mode={briefDoc.generatorLabel}
        aiMode={briefDoc.aiMode}
        aiModel={briefDoc.aiModel}
        fallbackReason={briefDoc.fallbackReason}
        onRetry={() => void handleRegenerate()}
      />

      {statusMessage && (
        <div
          role="status"
          className="no-print flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900"
        >
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-[#16A34A]"
            aria-hidden="true"
          />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Brief Document Sections */}
      <BriefOverviewSection overview={briefDoc.overview} />

      <BriefScopeSection
        inScope={briefDoc.inScope}
        outOfScope={briefDoc.outOfScope}
      />

      <BriefRequirementsSection
        functional={briefDoc.functionalRequirements}
        nonFunctional={briefDoc.nonFunctionalRequirements}
      />

      <BriefRolesAndTechSection
        targetAudience={briefDoc.userRoles.targetAudience}
        roles={briefDoc.userRoles.roles}
        technicalRequirements={briefDoc.technicalRequirements}
      />

      <BriefFeaturesSection
        features={briefDoc.features}
        onToggleFeature={handleToggleFeature}
      />

      <BriefTimelineAndRisksSection
        timelineSection={briefDoc.timelineSection}
        risksAndOpenQuestions={briefDoc.risksAndOpenQuestions}
      />

      <BriefDeliverablesSection
        deliverables={briefDoc.deliverables}
        onToggleDeliverable={(delId) =>
          toggleDeliverableStatus(projectId, delId)
        }
        onAddDeliverable={handleAddDeliverable}
        onSaveProgress={handleSaveChecklistProgress}
        savedMessage={checklistSavedMsg}
      />

      <DeveloperHandoffSection
        project={activeProject}
        briefDoc={briefDoc}
        onStatusMessage={setStatusMessage}
      />

      <BriefEditModal
        key={`${projectId}-${briefDoc.updatedAt}`}
        open={editOpen}
        onOpenChange={setEditOpen}
        brief={briefDoc}
        onSave={handleSaveEditedBrief}
      />
    </PageContainer>
  );
}
