import { Check, CheckCircle2, SkipForward } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { PriorityLevel } from '@/types/brief';
import {
  isQuestionAnswered,
  type ClarificationAnswer,
  type ClarificationQuestion,
} from '@/types/clarification';

interface QuestionCardProps {
  index: number;
  question: ClarificationQuestion;
  answer: ClarificationAnswer | undefined;
  hasValidationError?: boolean;
  onChange: (answer: ClarificationAnswer) => void;
}

const priorityVariant: Record<PriorityLevel, 'danger' | 'warning' | 'neutral'> =
  {
    High: 'danger',
    Medium: 'warning',
    Low: 'neutral',
  };

export function QuestionCard({
  index,
  question,
  answer,
  hasValidationError = false,
  onChange,
}: QuestionCardProps) {
  const selectedValues = answer?.selectedValues ?? [];
  const customText = answer?.customText ?? '';
  const isSkipped = Boolean(answer?.skipped && !question.required);
  const answered = isQuestionAnswered(question, answer);

  const emitAnswer = (
    partial: Partial<Omit<ClarificationAnswer, 'questionId' | 'updatedAt'>>,
  ) => {
    onChange({
      questionId: question.id,
      selectedValues: partial.selectedValues ?? selectedValues,
      customText: partial.customText ?? customText,
      skipped: partial.skipped ?? false,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleToggleMulti = (value: string) => {
    const exists = selectedValues.includes(value);
    const next = exists
      ? selectedValues.filter((item) => item !== value)
      : [...selectedValues, value];
    emitAnswer({ selectedValues: next, skipped: false });
  };

  const handleSingleChoice = (value: string) => {
    emitAnswer({ selectedValues: value ? [value] : [], skipped: false });
  };

  const handleToggleSkip = () => {
    if (question.required) return;
    if (isSkipped) {
      emitAnswer({ skipped: false });
    } else {
      emitAnswer({ selectedValues: [], customText: '', skipped: true });
    }
  };

  return (
    <Card
      id={`question-${question.id}`}
      className={cn(
        'transition-all duration-150',
        hasValidationError
          ? 'border-[#DC2626] ring-2 ring-[#DC2626]/15'
          : answered
            ? 'border-[#635BFF]/30'
            : 'border-[#E2E8F0]',
      )}
    >
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-6 items-center rounded-md bg-[#172033] px-2 font-mono text-xs font-semibold text-white">
              Q{index + 1}
            </span>
            <Badge variant={priorityVariant[question.priority]}>
              {question.priority} Priority
            </Badge>
            <Badge variant={question.required ? 'default' : 'neutral'}>
              {question.required ? 'Required' : 'Optional'}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            {isSkipped ? (
              <Badge variant="neutral">Skipped</Badge>
            ) : answered ? (
              <Badge variant="success">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Answered
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[#64748B]">
                Unanswered
              </Badge>
            )}

            {!question.required && (
              <button
                type="button"
                onClick={handleToggleSkip}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer',
                  isSkipped
                    ? 'bg-slate-200 text-[#172033]'
                    : 'text-[#64748B] hover:bg-slate-100 hover:text-[#172033]',
                )}
              >
                <SkipForward className="h-3 w-3" aria-hidden="true" />
                {isSkipped ? 'Unskip' : 'Skip'}
              </button>
            )}
          </div>
        </div>

        <h4 className="mt-3 text-base font-semibold leading-snug text-[#172033]">
          {question.title}
        </h4>
        <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
          {question.whyItMatters}
        </p>
      </CardHeader>

      <CardContent className="space-y-4 pt-0">
        {isSkipped ? (
          <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs text-[#64748B]">
            Marked as skipped (optional). Click &ldquo;Unskip&rdquo; anytime if
            you want to add an answer.
          </div>
        ) : (
          <>
            {/* A. Multiple Choice (Radio cards) */}
            {question.answerType === 'multiple_choice' && question.options && (
              <div
                role="radiogroup"
                aria-label={question.title}
                className="grid gap-2.5 sm:grid-cols-2"
              >
                {question.options.map((option) => {
                  const isSelected = selectedValues[0] === option.value;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => handleSingleChoice(option.value)}
                      className={cn(
                        'flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-all cursor-pointer',
                        isSelected
                          ? 'border-[#635BFF] bg-[#635BFF]/[0.06] font-medium text-[#172033]'
                          : 'border-[#E2E8F0] bg-white text-[#172033] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]',
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors',
                          isSelected
                            ? 'border-[#635BFF] bg-[#635BFF]'
                            : 'border-[#CBD5E1] bg-white',
                        )}
                      >
                        {isSelected && (
                          <span className="h-1.5 w-1.5 rounded-full bg-white" />
                        )}
                      </span>
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* B. Single Select (Dropdown) */}
            {question.answerType === 'single_select' && question.options && (
              <Select
                aria-label={question.title}
                value={selectedValues[0] ?? ''}
                onChange={(event) => handleSingleChoice(event.target.value)}
                placeholder="Select the best option..."
                options={question.options.map((opt) => ({
                  label: opt.label,
                  value: opt.value,
                }))}
              />
            )}

            {/* C. Multiple Select (Checkboxes) */}
            {question.answerType === 'multiple_select' && question.options && (
              <div
                role="group"
                aria-label={question.title}
                className="grid gap-2.5 sm:grid-cols-2"
              >
                {question.options.map((option) => {
                  const checked = selectedValues.includes(option.value);
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => handleToggleMulti(option.value)}
                      className={cn(
                        'flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-all cursor-pointer',
                        checked
                          ? 'border-[#635BFF] bg-[#635BFF]/[0.06] font-medium text-[#172033]'
                          : 'border-[#E2E8F0] bg-white text-[#172033] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]',
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
                          checked
                            ? 'border-[#635BFF] bg-[#635BFF] text-white'
                            : 'border-[#CBD5E1] bg-white',
                        )}
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </span>
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* D. Text Answer */}
            {question.answerType === 'text' && (
              <Textarea
                aria-label={question.title}
                value={customText}
                onChange={(event) =>
                  emitAnswer({ customText: event.target.value, skipped: false })
                }
                placeholder={
                  question.placeholder ?? 'Write your detailed answer here...'
                }
                className="min-h-[100px]"
              />
            )}

            {/* E. Yes / No */}
            {question.answerType === 'yes_no' && (
              <div
                role="radiogroup"
                aria-label={question.title}
                className="flex flex-wrap gap-3"
              >
                {(['Yes', 'No'] as const).map((choice) => {
                  const isSelected = selectedValues[0] === choice;
                  return (
                    <button
                      key={choice}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => handleSingleChoice(choice)}
                      className={cn(
                        'min-w-[110px] rounded-lg border px-4 py-2 text-sm font-medium transition-all cursor-pointer',
                        isSelected
                          ? 'border-[#635BFF] bg-[#635BFF] text-white shadow-[var(--shadow-xs)]'
                          : 'border-[#E2E8F0] bg-white text-[#172033] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]',
                      )}
                    >
                      {choice}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Optional Custom Answer / Note */}
            {question.allowCustomAnswer && question.answerType !== 'text' && (
              <Input
                label="Custom Answer or Note (Optional)"
                type="text"
                value={customText}
                onChange={(event) =>
                  emitAnswer({ customText: event.target.value, skipped: false })
                }
                placeholder="Add custom details or specify an alternative option..."
                className="h-9 bg-[#F8FAFC]"
              />
            )}
          </>
        )}

        {hasValidationError && (
          <p className="text-xs font-medium text-[#DC2626]" role="alert">
            This question is required. Select an option or enter a custom
            answer before generating the brief.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
