import { useMemo, useState } from 'react';
import {
  Braces,
  Check,
  CheckSquare,
  Code2,
  Copy,
  Download,
  FileText,
  ListChecks,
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
import { cn } from '@/lib/utils';
import {
  buildDeveloperHandoffJson,
  buildDeveloperHandoffMarkdown,
  downloadDeveloperHandoffJson,
  downloadDeveloperHandoffMarkdown,
  formatTasksForClipboardMarkdown,
} from '@/services/developerHandoffService';
import type { AnalyzedProjectRecord, PriorityLevel } from '@/types/brief';
import type { GeneratedProjectBrief } from '@/types/generatedBrief';

interface DeveloperHandoffSectionProps {
  project: AnalyzedProjectRecord;
  briefDoc: GeneratedProjectBrief;
  onStatusMessage?: (message: string) => void;
}

type HandoffTab = 'tasks' | 'markdown' | 'json';

const priorityVariant: Record<PriorityLevel, 'danger' | 'warning' | 'neutral'> =
  {
    High: 'danger',
    Medium: 'warning',
    Low: 'neutral',
  };

export function DeveloperHandoffSection({
  project,
  briefDoc,
  onStatusMessage,
}: DeveloperHandoffSectionProps) {
  const [activeTab, setActiveTab] = useState<HandoffTab>('tasks');
  const [copiedMode, setCopiedMode] = useState<'tasks' | 'markdown' | 'json' | null>(
    null,
  );

  const handoffJson = useMemo(
    () => buildDeveloperHandoffJson(project, briefDoc),
    [project, briefDoc],
  );
  const handoffMarkdown = useMemo(
    () => buildDeveloperHandoffMarkdown(project, briefDoc),
    [project, briefDoc],
  );
  const tasksMarkdown = useMemo(
    () => formatTasksForClipboardMarkdown(handoffJson.mvpTasks),
    [handoffJson.mvpTasks],
  );
  const formattedJsonString = useMemo(
    () => `${JSON.stringify(handoffJson, null, 2)}\n`,
    [handoffJson],
  );

  const handleCopy = async (mode: 'tasks' | 'markdown' | 'json') => {
    const payload =
      mode === 'tasks'
        ? tasksMarkdown
        : mode === 'markdown'
          ? handoffMarkdown
          : formattedJsonString;
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedMode(mode);
      window.setTimeout(() => setCopiedMode(null), 2000);
      onStatusMessage?.(
        mode === 'tasks'
          ? 'Copied MVP task breakdown to clipboard.'
          : mode === 'markdown'
            ? 'Copied Markdown developer handoff to clipboard.'
            : 'Copied JSON developer handoff to clipboard.',
      );
    } catch {
      onStatusMessage?.('Unable to access clipboard automatically.');
    }
  };

  const handleDownloadMd = () => {
    const fileName = downloadDeveloperHandoffMarkdown(project, briefDoc);
    onStatusMessage?.(`Downloaded "${fileName}".`);
  };

  const handleDownloadJson = () => {
    const fileName = downloadDeveloperHandoffJson(project, briefDoc);
    onStatusMessage?.(`Downloaded "${fileName}".`);
  };

  const confirmedTaskCount = handoffJson.mvpTasks.filter(
    (t) => t.origin === 'Client-Confirmed Requirement',
  ).length;
  const aiSuggestedCount = handoffJson.mvpTasks.length - confirmedTaskCount;

  return (
    <Card className="no-print">
      <CardHeader className="border-b border-[#E2E8F0]">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Code2 className="h-4.5 w-4.5 text-[#635BFF]" aria-hidden="true" />
              <CardTitle>Developer Handoff &amp; Scope Export</CardTitle>
              <Badge variant="default">
                {handoffJson.mvpTasks.length} MVP tasks
              </Badge>
              <Badge variant="success">
                {confirmedTaskCount} client-confirmed
              </Badge>
              <Badge variant="neutral">
                {aiSuggestedCount} AI-suggested
              </Badge>
            </div>
            <CardDescription className="mt-1.5">
              Export structured engineering specs and acceptance criteria
              compatible with GitHub Issues, Jira, and Linear. Unresolved items
              remain explicitly marked &ldquo;To be confirmed&rdquo;.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleCopy('tasks')}
            >
              {copiedMode === 'tasks' ? (
                <Check className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copiedMode === 'tasks' ? 'Copied Tasks' : 'Copy Task Breakdown'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadMd}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download Markdown
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleDownloadJson}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download JSON
            </Button>
          </div>
        </div>

        {/* Export Preview Tabs */}
        <div
          role="tablist"
          aria-label="Developer handoff formats"
          className="mt-4 flex flex-wrap gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'tasks'}
            onClick={() => setActiveTab('tasks')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              activeTab === 'tasks'
                ? 'border-[#635BFF] bg-[#635BFF] text-white'
                : 'border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#172033]',
            )}
          >
            <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
            MVP Task Breakdown ({handoffJson.mvpTasks.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'markdown'}
            onClick={() => setActiveTab('markdown')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              activeTab === 'markdown'
                ? 'border-[#635BFF] bg-[#635BFF] text-white'
                : 'border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#172033]',
            )}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Markdown Preview
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'json'}
            onClick={() => setActiveTab('json')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              activeTab === 'json'
                ? 'border-[#635BFF] bg-[#635BFF] text-white'
                : 'border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#172033]',
            )}
          >
            <Braces className="h-3.5 w-3.5" aria-hidden="true" />
            JSON Preview
          </button>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {activeTab === 'tasks' && (
          <div className="space-y-3">
            {handoffJson.mvpTasks.map((task) => (
              <div
                key={task.id}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#5145E5]">
                      {task.id}
                    </span>
                    <h4 className="text-sm font-semibold text-[#172033]">
                      {task.title}
                    </h4>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={priorityVariant[task.priority]}>
                      {task.priority}
                    </Badge>
                    <Badge
                      variant={
                        task.origin === 'Client-Confirmed Requirement'
                          ? 'success'
                          : 'default'
                      }
                    >
                      {task.origin}
                    </Badge>
                    <Badge
                      variant={
                        task.confirmationStatus === 'Confirmed'
                          ? 'success'
                          : 'warning'
                      }
                    >
                      {task.confirmationStatus}
                    </Badge>
                  </div>
                </div>

                <p className="mt-1.5 text-xs text-[#64748B]">
                  <strong className="font-medium text-[#172033]">
                    Related Requirement:
                  </strong>{' '}
                  {task.relatedRequirement}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                  {task.description}
                </p>

                <div className="mt-3 rounded-lg border border-[#E2E8F0] bg-white p-3">
                  <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                    Acceptance Criteria
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-[#172033]">
                    {task.acceptanceCriteria.map((ac) => (
                      <li key={ac} className="flex items-start gap-2">
                        <CheckSquare
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#635BFF]"
                          aria-hidden="true"
                        />
                        <span>{ac}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'markdown' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#64748B]">
                Portable Markdown brief ready for GitHub, Notion, or Jira.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopy('markdown')}
              >
                {copiedMode === 'markdown' ? (
                  <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedMode === 'markdown' ? 'Copied' : 'Copy Markdown'}
              </Button>
            </div>
            <pre className="max-h-[420px] overflow-auto rounded-xl border border-[#E2E8F0] bg-[#172033] p-4 font-mono text-xs leading-relaxed text-slate-100">
              {handoffMarkdown}
            </pre>
          </div>
        )}

        {activeTab === 'json' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#64748B]">
                Structured JSON payload with evidence quotes, clarification
                answers, MVP tasks, and acceptance criteria.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopy('json')}
              >
                {copiedMode === 'json' ? (
                  <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedMode === 'json' ? 'Copied' : 'Copy JSON'}
              </Button>
            </div>
            <pre className="max-h-[420px] overflow-auto rounded-xl border border-[#E2E8F0] bg-[#172033] p-4 font-mono text-xs leading-relaxed text-slate-100">
              {formattedJsonString}
            </pre>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
