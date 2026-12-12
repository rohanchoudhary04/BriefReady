import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckSquare, FilePlus2 } from 'lucide-react';
import { BriefDeliverablesSection } from '@/components/brief';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useProjectBrief } from '@/hooks/useProjectBrief';
import type { DeliverableChecklistItem } from '@/types/generatedBrief';

export function DeliverablesPage() {
  const {
    activeProject,
    ensureGeneratedBrief,
    updateGeneratedBrief,
    toggleDeliverableStatus,
  } = useProjectBrief();

  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const projectId = activeProject?.brief.id ?? null;

  useEffect(() => {
    if (projectId && !activeProject?.generatedBrief) {
      ensureGeneratedBrief(projectId);
    }
  }, [projectId, activeProject?.generatedBrief, ensureGeneratedBrief]);

  if (!activeProject || !activeProject.generatedBrief) {
    return (
      <PageContainer
        title="Deliverables Checklist"
        description="Actionable milestone and deliverable tracker grouped by project phase."
      >
        <EmptyState
          icon={CheckSquare}
          title="No active project deliverables yet"
          description="Create and clarify a project brief first to generate a live deliverables checklist synced with your project requirements."
          action={
            <Button asChild>
              <Link to="/app/new">
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                Create a New Project Brief
              </Link>
            </Button>
          }
          secondaryAction={
            <Button asChild variant="outline">
              <Link to="/app/brief">Go to Generated Brief</Link>
            </Button>
          }
        />
      </PageContainer>
    );
  }

  const briefDoc = activeProject.generatedBrief;

  const handleAddDeliverable = (item: DeliverableChecklistItem) => {
    updateGeneratedBrief(activeProject.brief.id, {
      ...briefDoc,
      deliverables: [...briefDoc.deliverables, item],
    });
    setSavedMessage('Added deliverable and saved to project.');
  };

  const handleSave = () => {
    updateGeneratedBrief(activeProject.brief.id, briefDoc);
    setSavedMessage(
      `Saved deliverables checklist at ${new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}.`,
    );
  };

  return (
    <PageContainer
      title={`Deliverables · ${briefDoc.overview.projectName}`}
      description="Synced directly with your Generated Project Brief checklist."
      actions={
        <Button asChild variant="outline" size="sm">
          <Link to="/app/brief">
            Open Full Project Brief
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      }
    >
      <BriefDeliverablesSection
        deliverables={briefDoc.deliverables}
        onToggleDeliverable={(id) =>
          toggleDeliverableStatus(activeProject.brief.id, id)
        }
        onAddDeliverable={handleAddDeliverable}
        onSaveProgress={handleSave}
        savedMessage={savedMessage}
      />
    </PageContainer>
  );
}
