import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Lock,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { BrandMark } from '@/components/layout/BrandMark';
import {
  ClarificationProgressCard,
  QuestionCard,
} from '@/components/questions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import {
  fetchPublicPortal,
  PortalApiError,
  submitPublicPortalAnswers,
  type PublicPortalData,
} from '@/services/portalApiService';
import {
  QUESTION_CATEGORIES,
  isQuestionAnswered,
  type ClarificationAnswer,
  type ClarificationQuestion,
  type QuestionCategory,
} from '@/types/clarification';

function formatExpiration(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ClientPortalPage() {
  const { token = '' } = useParams();

  const [portal, setPortal] = useState<PublicPortalData | null>(null);
  const [answers, setAnswers] = useState<Record<string, ClarificationAnswer>>(
    {},
  );
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<{
    code: string;
    message: string;
  } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [missingIds, setMissingIds] = useState<string[]>([]);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);

  const loadPortal = useCallback(async () => {
    if (!token) {
      setLoadError({
        code: 'PORTAL_TOKEN_INVALID',
        message: 'Missing clarification portal token.',
      });
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchPublicPortal(token);
      setPortal(data);
      setAnswers(data.answers ?? {});
      setSubmittedAt(data.submittedAt ?? null);
    } catch (err) {
      setLoadError({
        code: err instanceof PortalApiError ? err.code : 'PORTAL_ERROR',
        message:
          err instanceof PortalApiError
            ? err.message
            : 'Unable to load clarification portal right now.',
      });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadPortal();
  }, [loadPortal]);

  const groupedCategories = useMemo(() => {
    if (!portal) return [];
    const map = new Map<QuestionCategory, ClarificationQuestion[]>();
    for (const q of portal.questions) {
      const list = map.get(q.category) ?? [];
      list.push(q);
      map.set(q.category, list);
    }
    const ordered: Array<{
      category: QuestionCategory;
      questions: ClarificationQuestion[];
    }> = [];
    for (const cat of QUESTION_CATEGORIES) {
      const list = map.get(cat);
      if (list && list.length > 0) {
        ordered.push({ category: cat, questions: list });
      }
    }
    return ordered;
  }, [portal]);

  const questionNumberMap = useMemo(() => {
    const map = new Map<string, number>();
    portal?.questions.forEach((q, idx) => map.set(q.id, idx));
    return map;
  }, [portal]);

  const answeredCount = useMemo(() => {
    if (!portal) return 0;
    return portal.questions.filter((q) => isQuestionAnswered(q, answers[q.id]))
      .length;
  }, [portal, answers]);

  const handleAnswerChange = (answer: ClarificationAnswer) => {
    setSubmitError(null);
    setAnswers((prev) => ({
      ...prev,
      [answer.questionId]: answer,
    }));
    if (missingIds.includes(answer.questionId)) {
      setMissingIds((prev) => prev.filter((id) => id !== answer.questionId));
    }
  };

  const handleSubmit = async () => {
    if (!portal || !token) return;
    setSubmitError(null);

    const missing = portal.questions
      .filter((q) => q.required && !isQuestionAnswered(q, answers[q.id]))
      .map((q) => q.id);

    if (missing.length > 0) {
      setMissingIds(missing);
      setSubmitError(
        `Please answer ${missing.length} required ${
          missing.length === 1 ? 'question' : 'questions'
        } highlighted below before submitting.`,
      );
      window.requestAnimationFrame(() => {
        document
          .getElementById(`question-${missing[0]}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      return;
    }

    const answerPayload: ClarificationAnswer[] = portal.questions.map((q) => {
      const existing = answers[q.id];
      return (
        existing ?? {
          questionId: q.id,
          selectedValues: [],
          customText: '',
          skipped: false,
          updatedAt: new Date().toISOString(),
        }
      );
    });

    setSubmitting(true);
    try {
      const result = await submitPublicPortalAnswers(token, answerPayload);
      setMissingIds([]);
      setSubmittedAt(result.submittedAt);
    } catch (err) {
      setSubmitError(
        err instanceof PortalApiError
          ? err.message
          : 'Failed to submit answers. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#172033]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandMark />
            <span className="text-base font-semibold tracking-tight text-[#172033]">
              BriefReady
            </span>
          </div>
          <Badge variant="default">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Client Clarification Portal
          </Badge>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        {loading ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <LoadingSpinner size="lg" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-[#172033]">
                  Loading clarification questions...
                </p>
                <p className="text-xs text-[#64748B]">
                  Verifying your secure client portal link.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : loadError ? (
          <Card>
            <CardHeader className="border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2 text-[#DC2626]">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                <CardTitle>
                  {loadError.code === 'PORTAL_TOKEN_EXPIRED'
                    ? 'This Clarification Link Has Expired'
                    : loadError.code === 'PORTAL_TOKEN_REVOKED'
                      ? 'This Clarification Link Was Revoked'
                      : 'Invalid or Unavailable Share Link'}
                </CardTitle>
              </div>
              <CardDescription>{loadError.message}</CardDescription>
            </CardHeader>
            <CardContent className="pt-5 text-xs leading-relaxed text-[#64748B]">
              Please contact the project owner to request a new client
              clarification link. No account is required once you receive a valid
              link.
            </CardContent>
          </Card>
        ) : portal ? (
          <>
            {/* Minimal Safe Project Context */}
            <Card>
              <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="default">{portal.category}</Badge>
                    <Badge variant="neutral">Timeline: {portal.timeline}</Badge>
                  </div>
                  <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#172033]">
                    {portal.projectName}
                  </h1>
                  <p className="mt-1 text-sm text-[#64748B]">
                    Please answer the clarification questions below so the team
                    can finalize accurate requirements. No account is needed.
                  </p>
                </div>

                <div className="shrink-0 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#64748B]">
                  <div className="flex items-center gap-1.5 font-medium text-[#172033]">
                    <Clock className="h-3.5 w-3.5 text-[#635BFF]" aria-hidden="true" />
                    Link Valid Until
                  </div>
                  <p className="mt-0.5">{formatExpiration(portal.expiresAt)}</p>
                </div>
              </CardContent>
            </Card>

            {submittedAt && (
              <div
                role="status"
                className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950"
              >
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold">
                    Responses Submitted &amp; Synced Successfully
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-900">
                    Your answers were saved on {formatExpiration(submittedAt)}{' '}
                    and synced with the project owner&apos;s BriefReady
                    dashboard. You may update your answers anytime before the
                    link expires.
                  </p>
                </div>
              </div>
            )}

            <ClarificationProgressCard
              total={portal.questions.length}
              answered={answeredCount}
              engineLabel="Shared Client Portal"
            />

            {submitError && (
              <div
                role="alert"
                className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#DC2626]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="space-y-8">
              {groupedCategories.map((group) => (
                <section key={group.category} className="space-y-4">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                    <h2 className="text-sm font-semibold tracking-tight text-[#172033]">
                      {group.category}
                    </h2>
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
                        answer={answers[question.id]}
                        hasValidationError={missingIds.includes(question.id)}
                        onChange={handleAnswerChange}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:px-6">
              <p className="text-xs text-[#64748B]">
                Answered {answeredCount} of {portal.questions.length} questions
              </p>
              <Button
                type="button"
                isLoading={submitting}
                onClick={() => void handleSubmit()}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {submittedAt ? 'Update Submitted Answers' : 'Submit Answers'}
              </Button>
            </div>
          </>
        ) : null}
      </main>
    </div>
  );
}
