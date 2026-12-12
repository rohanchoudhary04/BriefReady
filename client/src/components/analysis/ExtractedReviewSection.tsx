import { useState } from 'react';
import {
  Check,
  Edit3,
  MessageSquareQuote,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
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
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type {
  ClientMessageExtraction,
  ExtractedField,
  ExtractedRequirementItem,
  ExtractionStatus,
} from '@/types/extraction';

interface ExtractedReviewSectionProps {
  extraction: ClientMessageExtraction;
  onSaveExtraction: (updated: ClientMessageExtraction) => void;
}

const statusBadgeVariant: Record<
  ExtractionStatus,
  'success' | 'default' | 'warning' | 'danger'
> = {
  confirmed: 'success',
  inferred: 'default',
  unclear: 'warning',
  missing: 'danger',
};

const statusLabel: Record<ExtractionStatus, string> = {
  confirmed: 'Confirmed',
  inferred: 'Inferred',
  unclear: 'Unclear',
  missing: 'Missing',
};

const STATUS_OPTIONS = [
  { label: 'Confirmed', value: 'confirmed' },
  { label: 'Inferred', value: 'inferred' },
  { label: 'Unclear', value: 'unclear' },
  { label: 'Missing', value: 'missing' },
];

interface EditableFieldRowProps {
  field: ExtractedField;
  multiline?: boolean;
  onSave: (next: ExtractedField) => void;
}

function EditableFieldRow({
  field,
  multiline = false,
  onSave,
}: EditableFieldRowProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(field.value);
  const [status, setStatus] = useState<ExtractionStatus>(field.status);

  const handleSave = () => {
    onSave({
      ...field,
      value: value.trim() || 'Not specified',
      status,
      userEdited: true,
    });
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="space-y-2.5 rounded-xl border border-[#635BFF]/40 bg-[#F8FAFC] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#172033]">
            {field.label}
          </span>
          <Select
            aria-label={`${field.label} status`}
            value={status}
            options={STATUS_OPTIONS}
            onChange={(e) => setStatus(e.target.value as ExtractionStatus)}
            className="h-8 w-36 text-xs"
          />
        </div>
        {multiline ? (
          <Textarea
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-[84px] bg-white text-xs"
          />
        ) : (
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="h-9 bg-white text-xs"
          />
        )}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setValue(field.value);
              setStatus(field.status);
              setEditing(false);
            }}
          >
            <X className="h-3.5 w-3.5" />
            Cancel
          </Button>
          <Button type="button" size="sm" onClick={handleSave}>
            <Check className="h-3.5 w-3.5" />
            Save
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#64748B]">
              {field.label}
            </span>
            <Badge variant={statusBadgeVariant[field.status]}>
              {statusLabel[field.status]}
            </Badge>
            <span className="text-[11px] text-[#64748B]">
              Confidence: {field.confidence}
            </span>
            {field.userEdited && (
              <Badge variant="outline">Edited</Badge>
            )}
          </div>
          <p className="mt-1.5 break-words text-sm font-medium text-[#172033]">
            {field.value}
          </p>
          {field.sourceQuote && (
            <p className="mt-1.5 break-words text-[11px] italic text-[#64748B]">
              Source: &ldquo;{field.sourceQuote}&rdquo;
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setValue(field.value);
            setStatus(field.status);
            setEditing(true);
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#64748B] transition-colors hover:text-[#172033] cursor-pointer"
        >
          <Edit3 className="h-3 w-3" aria-hidden="true" />
          Edit
        </button>
      </div>
    </div>
  );
}

export function ExtractedReviewSection({
  extraction,
  onSaveExtraction,
}: ExtractedReviewSectionProps) {
  const [newFeatureTitle, setNewFeatureTitle] = useState('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemTitle, setEditItemTitle] = useState('');
  const [editItemDesc, setEditItemDesc] = useState('');
  const [editItemStatus, setEditItemStatus] =
    useState<ExtractionStatus>('confirmed');

  const startEditItem = (item: ExtractedRequirementItem) => {
    setEditingItemId(item.id);
    setEditItemTitle(item.title);
    setEditItemDesc(item.description);
    setEditItemStatus(item.status);
  };

  const saveEditItem = (id: string) => {
    onSaveExtraction({
      ...extraction,
      featuresAndRequirements: extraction.featuresAndRequirements.map((item) =>
        item.id === id
          ? {
              ...item,
              title: editItemTitle.trim() || item.title,
              description: editItemDesc.trim() || item.description,
              status: editItemStatus,
              userEdited: true,
            }
          : item,
      ),
    });
    setEditingItemId(null);
  };

  const addFeatureItem = () => {
    const clean = newFeatureTitle.trim();
    if (!clean) return;
    onSaveExtraction({
      ...extraction,
      featuresAndRequirements: [
        ...extraction.featuresAndRequirements,
        {
          id: `ext-req-user-${Date.now()}`,
          title: clean,
          description: 'Added by user during extracted information review.',
          status: 'confirmed',
          confidence: 'High',
          kind: 'feature',
          userEdited: true,
        },
      ],
    });
    setNewFeatureTitle('');
  };

  const removeFeatureItem = (id: string) => {
    onSaveExtraction({
      ...extraction,
      featuresAndRequirements: extraction.featuresAndRequirements.filter(
        (item) => item.id !== id,
      ),
    });
  };

  return (
    <div className="space-y-6">
      {/* Original Client Message Source Card */}
      <Card>
        <CardHeader className="border-b border-[#E2E8F0]">
          <div className="flex items-center gap-2">
            <MessageSquareQuote
              className="h-4.5 w-4.5 text-[#635BFF]"
              aria-hidden="true"
            />
            <CardTitle>Original Client Message</CardTitle>
          </div>
          <CardDescription>
            Source text used for extraction. AI inferences remain separated from
            explicitly confirmed statements.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          <blockquote className="break-words rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm leading-relaxed whitespace-pre-wrap text-[#172033]">
            {extraction.rawMessage}
          </blockquote>
        </CardContent>
      </Card>

      {/* 8 Extracted Information Sections */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Project Overview */}
        <Card>
          <CardHeader className="border-b border-[#E2E8F0]">
            <CardTitle>Project Overview</CardTitle>
            <CardDescription>
              Extracted name, category, and core description.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-5">
            <EditableFieldRow
              field={extraction.overview.projectName}
              onSave={(next) =>
                onSaveExtraction({
                  ...extraction,
                  overview: { ...extraction.overview, projectName: next },
                })
              }
            />
            <EditableFieldRow
              field={extraction.overview.projectCategory}
              onSave={(next) =>
                onSaveExtraction({
                  ...extraction,
                  overview: { ...extraction.overview, projectCategory: next },
                })
              }
            />
            <EditableFieldRow
              field={extraction.overview.projectDescription}
              multiline
              onSave={(next) =>
                onSaveExtraction({
                  ...extraction,
                  overview: {
                    ...extraction.overview,
                    projectDescription: next,
                  },
                })
              }
            />
          </CardContent>
        </Card>

        {/* 2. Objectives & 3. Target Audience */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="border-b border-[#E2E8F0]">
              <CardTitle>Objectives</CardTitle>
              <CardDescription>
                Client&apos;s goals and problem statement.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-5">
              <EditableFieldRow
                field={extraction.objectives}
                multiline
                onSave={(next) =>
                  onSaveExtraction({ ...extraction, objectives: next })
                }
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-[#E2E8F0]">
              <CardTitle>Target Audience</CardTitle>
              <CardDescription>
                Who will use the application (confirmed vs. implied).
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-5">
              <EditableFieldRow
                field={extraction.targetAudience}
                onSave={(next) =>
                  onSaveExtraction({ ...extraction, targetAudience: next })
                }
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 4. Features and Requirements */}
      <Card>
        <CardHeader className="border-b border-[#E2E8F0]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Features &amp; Requirements</CardTitle>
              <CardDescription className="mt-1">
                Review extracted capabilities, verify sources, or edit/add
                requirements before generating questions.
              </CardDescription>
            </div>
            <Badge variant="default">
              {extraction.featuresAndRequirements.length} extracted
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 pt-5">
          {extraction.featuresAndRequirements.map((item) =>
            editingItemId === item.id ? (
              <div
                key={item.id}
                className="space-y-2.5 rounded-xl border border-[#635BFF]/40 bg-[#F8FAFC] p-4"
              >
                <div className="grid gap-2 sm:grid-cols-12">
                  <div className="sm:col-span-8">
                    <Input
                      value={editItemTitle}
                      onChange={(e) => setEditItemTitle(e.target.value)}
                      className="h-9 bg-white text-xs"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <Select
                      value={editItemStatus}
                      options={STATUS_OPTIONS}
                      onChange={(e) =>
                        setEditItemStatus(e.target.value as ExtractionStatus)
                      }
                      className="h-9 text-xs"
                    />
                  </div>
                </div>
                <Textarea
                  value={editItemDesc}
                  onChange={(e) => setEditItemDesc(e.target.value)}
                  className="min-h-[72px] bg-white text-xs"
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingItemId(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => saveEditItem(item.id)}
                  >
                    Save Item
                  </Button>
                </div>
              </div>
            ) : (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-4 sm:flex-row sm:items-start"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#172033]">
                      {item.title}
                    </span>
                    <Badge variant={statusBadgeVariant[item.status]}>
                      {statusLabel[item.status]}
                    </Badge>
                    <Badge variant="neutral">{item.kind}</Badge>
                    <span className="text-[11px] text-[#64748B]">
                      Confidence: {item.confidence}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    {item.description}
                  </p>
                  {item.sourceQuote && (
                    <p className="mt-1.5 text-[11px] italic text-[#64748B]">
                      Source: &ldquo;{item.sourceQuote}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEditItem(item)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#64748B] hover:text-[#172033] cursor-pointer"
                  >
                    <Edit3 className="h-3 w-3" />
                    Edit
                  </button>
                  {extraction.featuresAndRequirements.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeFeatureItem(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="rounded-md p-1.5 text-[#64748B] hover:bg-red-50 hover:text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ),
          )}

          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            <Input
              value={newFeatureTitle}
              onChange={(e) => setNewFeatureTitle(e.target.value)}
              placeholder="Add another confirmed feature or requirement..."
              className="h-9"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 shrink-0"
              onClick={addFeatureItem}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Requirement
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 5. Timeline & Budget + 6. Technical Preferences + 7. Design + 8. Constraints */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="flex h-full flex-col">
          <CardHeader className="border-b border-[#E2E8F0]">
            <CardTitle>Timeline &amp; Budget</CardTitle>
            <CardDescription>
              Marked Missing if not mentioned in the client message.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-5">
            <EditableFieldRow
              field={extraction.timelineAndBudget.timeline}
              onSave={(next) =>
                onSaveExtraction({
                  ...extraction,
                  timelineAndBudget: {
                    ...extraction.timelineAndBudget,
                    timeline: next,
                  },
                })
              }
            />
            <EditableFieldRow
              field={extraction.timelineAndBudget.budget}
              onSave={(next) =>
                onSaveExtraction({
                  ...extraction,
                  timelineAndBudget: {
                    ...extraction.timelineAndBudget,
                    budget: next,
                  },
                })
              }
            />
          </CardContent>
        </Card>

        <Card className="flex h-full flex-col">
          <CardHeader className="border-b border-[#E2E8F0]">
            <CardTitle>Design Preferences &amp; Constraints</CardTitle>
            <CardDescription>
              Visual expectations, special rules, and constraints.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-5">
            <EditableFieldRow
              field={extraction.designPreferences}
              onSave={(next) =>
                onSaveExtraction({ ...extraction, designPreferences: next })
              }
            />
            <EditableFieldRow
              field={extraction.constraints}
              multiline
              onSave={(next) =>
                onSaveExtraction({ ...extraction, constraints: next })
              }
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b border-[#E2E8F0]">
          <CardTitle>Technical Preferences</CardTitle>
          <CardDescription>
            Technologies, integrations, user roles, and security/performance
            cues.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 pt-5 md:grid-cols-2">
          <EditableFieldRow
            field={extraction.technicalPreferences.technologies}
            onSave={(next) =>
              onSaveExtraction({
                ...extraction,
                technicalPreferences: {
                  ...extraction.technicalPreferences,
                  technologies: next,
                },
              })
            }
          />
          <EditableFieldRow
            field={extraction.technicalPreferences.integrations}
            onSave={(next) =>
              onSaveExtraction({
                ...extraction,
                technicalPreferences: {
                  ...extraction.technicalPreferences,
                  integrations: next,
                },
              })
            }
          />
          <EditableFieldRow
            field={extraction.technicalPreferences.userRoles}
            onSave={(next) =>
              onSaveExtraction({
                ...extraction,
                technicalPreferences: {
                  ...extraction.technicalPreferences,
                  userRoles: next,
                },
              })
            }
          />
          <EditableFieldRow
            field={extraction.technicalPreferences.securityAndPerformance}
            onSave={(next) =>
              onSaveExtraction({
                ...extraction,
                technicalPreferences: {
                  ...extraction.technicalPreferences,
                  securityAndPerformance: next,
                },
              })
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
