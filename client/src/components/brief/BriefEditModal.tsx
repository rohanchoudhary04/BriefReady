import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  PROJECT_CATEGORIES,
  PROJECT_TIMELINES,
  type PriorityLevel,
  type ProjectCategory,
  type ProjectTimeline,
} from '@/types/brief';
import type { GeneratedProjectBrief } from '@/types/generatedBrief';

interface BriefEditModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  brief: GeneratedProjectBrief;
  onSave: (updated: GeneratedProjectBrief) => void;
}

export function BriefEditModal({
  open,
  onOpenChange,
  brief,
  onSave,
}: BriefEditModalProps) {
  const [draftBrief, setDraftBrief] = useState<GeneratedProjectBrief>(brief);
  const [newFeatureName, setNewFeatureName] = useState('');

  const handleSave = () => {
    onSave({
      ...draftBrief,
      timelineSection: {
        ...draftBrief.timelineSection,
        expectedDuration: draftBrief.overview.timeline,
      },
    });
    onOpenChange(false);
  };

  const handleAddFeature = () => {
    const trimmed = newFeatureName.trim();
    if (!trimmed) return;
    setDraftBrief((prev) => ({
      ...prev,
      features: [
        ...prev.features,
        {
          id: `feat-edit-${Date.now()}`,
          name: trimmed,
          description: `Client-requested feature for ${prev.overview.projectName}.`,
          priority: 'Medium',
          completed: false,
        },
      ],
    }));
    setNewFeatureName('');
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Edit Generated Project Brief"
      description="Update overview, features, or requirement priorities. Saved clarification answers remain preserved."
      size="lg"
      footer={
        <div className="flex w-full items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="button" size="sm" onClick={handleSave}>
            Save Changes
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <section className="space-y-3">
          <h4 className="text-xs font-semibold tracking-wider text-[#64748B] uppercase">
            Project Overview
          </h4>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Project Name"
              value={draftBrief.overview.projectName}
              onChange={(e) =>
                setDraftBrief((prev) => ({
                  ...prev,
                  overview: { ...prev.overview, projectName: e.target.value },
                }))
              }
            />
            <Select
              label="Category"
              value={draftBrief.overview.category}
              options={PROJECT_CATEGORIES}
              onChange={(e) =>
                setDraftBrief((prev) => ({
                  ...prev,
                  overview: {
                    ...prev.overview,
                    category: e.target.value as ProjectCategory,
                  },
                }))
              }
            />
          </div>

          <Textarea
            label="Project Description"
            value={draftBrief.overview.description}
            onChange={(e) =>
              setDraftBrief((prev) => ({
                ...prev,
                overview: { ...prev.overview, description: e.target.value },
              }))
            }
            className="min-h-[90px]"
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Target Audience"
              value={draftBrief.overview.targetAudience}
              onChange={(e) =>
                setDraftBrief((prev) => ({
                  ...prev,
                  overview: {
                    ...prev.overview,
                    targetAudience: e.target.value,
                  },
                  userRoles: {
                    ...prev.userRoles,
                    targetAudience: e.target.value,
                  },
                }))
              }
            />
            <Select
              label="Timeline"
              value={draftBrief.overview.timeline}
              options={PROJECT_TIMELINES}
              onChange={(e) =>
                setDraftBrief((prev) => ({
                  ...prev,
                  overview: {
                    ...prev.overview,
                    timeline: e.target.value as ProjectTimeline,
                  },
                }))
              }
            />
          </div>

          <Textarea
            label="Main Objectives"
            value={draftBrief.overview.mainObjectives}
            onChange={(e) =>
              setDraftBrief((prev) => ({
                ...prev,
                overview: {
                  ...prev.overview,
                  mainObjectives: e.target.value,
                },
              }))
            }
            className="min-h-[80px]"
          />
        </section>

        <section className="space-y-3 border-t border-[#E2E8F0] pt-4">
          <h4 className="text-xs font-semibold tracking-wider text-[#64748B] uppercase">
            Project Features &amp; Priorities
          </h4>
          <div className="space-y-2">
            {draftBrief.features.map((feat, idx) => (
              <div
                key={feat.id}
                className="flex flex-col gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 sm:flex-row sm:items-center"
              >
                <Input
                  value={feat.name}
                  onChange={(e) =>
                    setDraftBrief((prev) => ({
                      ...prev,
                      features: prev.features.map((item, i) =>
                        i === idx ? { ...item, name: e.target.value } : item,
                      ),
                    }))
                  }
                  className="h-8 bg-white"
                />
                <div className="flex items-center gap-2">
                  <Select
                    value={feat.priority}
                    options={['High', 'Medium', 'Low']}
                    onChange={(e) =>
                      setDraftBrief((prev) => ({
                        ...prev,
                        features: prev.features.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                priority: e.target.value as PriorityLevel,
                              }
                            : item,
                        ),
                      }))
                    }
                    className="h-8 w-28"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraftBrief((prev) => ({
                        ...prev,
                        features: prev.features.filter((_, i) => i !== idx),
                      }))
                    }
                    aria-label={`Remove ${feat.name}`}
                    className="rounded p-1.5 text-[#64748B] hover:bg-red-50 hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <Input
              value={newFeatureName}
              onChange={(e) => setNewFeatureName(e.target.value)}
              placeholder="Add another feature..."
              className="h-9"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddFeature}
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </div>
        </section>

        <section className="space-y-3 border-t border-[#E2E8F0] pt-4">
          <h4 className="text-xs font-semibold tracking-wider text-[#64748B] uppercase">
            Functional Requirements
          </h4>
          <div className="space-y-2.5">
            {draftBrief.functionalRequirements.map((fr, idx) => (
              <div
                key={fr.id}
                className="space-y-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
              >
                <div className="grid gap-2 sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <Input
                      value={fr.name}
                      onChange={(e) =>
                        setDraftBrief((prev) => ({
                          ...prev,
                          functionalRequirements:
                            prev.functionalRequirements.map((item, i) =>
                              i === idx
                                ? { ...item, name: e.target.value }
                                : item,
                            ),
                        }))
                      }
                      className="h-8 bg-white"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <Select
                      value={fr.priority}
                      options={['High', 'Medium', 'Low']}
                      onChange={(e) =>
                        setDraftBrief((prev) => ({
                          ...prev,
                          functionalRequirements:
                            prev.functionalRequirements.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    priority: e.target.value as PriorityLevel,
                                  }
                                : item,
                            ),
                        }))
                      }
                      className="h-8"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <Select
                      value={fr.status}
                      options={[
                        'Confirmed',
                        'To be confirmed',
                        'Needs Clarification',
                      ]}
                      onChange={(e) =>
                        setDraftBrief((prev) => ({
                          ...prev,
                          functionalRequirements:
                            prev.functionalRequirements.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    status: e.target.value as
                                      | 'Confirmed'
                                      | 'To be confirmed'
                                      | 'Needs Clarification',
                                  }
                                : item,
                            ),
                        }))
                      }
                      className="h-8"
                    />
                  </div>
                </div>
                <Textarea
                  value={fr.description}
                  onChange={(e) =>
                    setDraftBrief((prev) => ({
                      ...prev,
                      functionalRequirements: prev.functionalRequirements.map(
                        (item, i) =>
                          i === idx
                            ? { ...item, description: e.target.value }
                            : item,
                      ),
                    }))
                  }
                  className="min-h-[64px] bg-white text-xs"
                />
              </div>
            ))}
          </div>
        </section>
      </div>
    </Modal>
  );
}
