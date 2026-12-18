import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  RefreshCw,
  ShieldOff,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import {
  fetchProjectShareLinks,
  generateProjectShareLink,
  PortalApiError,
  revokeProjectShareLinks,
  type PortalShareLinkMetadata,
} from '@/services/portalApiService';

interface SharePortalModalProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  projectName: string;
  questionCount: number;
  isGuest: boolean;
  onEnsureSavedQuestions: () => Promise<string | null>;
  onRefreshOwnerAnswers: () => Promise<void>;
}

const EXPIRATION_OPTIONS = [
  { label: '3 days', value: '3' },
  { label: '7 days (Recommended)', value: '7' },
  { label: '14 days', value: '14' },
  { label: '30 days', value: '30' },
];

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getLinkState(link: PortalShareLinkMetadata | null): {
  label: 'Active' | 'Revoked' | 'Expired' | 'None';
  variant: 'success' | 'danger' | 'warning' | 'neutral';
} {
  if (!link) return { label: 'None', variant: 'neutral' };
  if (link.revokedAt) return { label: 'Revoked', variant: 'danger' };
  if (new Date(link.expiresAt).getTime() <= Date.now()) {
    return { label: 'Expired', variant: 'warning' };
  }
  return { label: 'Active', variant: 'success' };
}

export function SharePortalModal({
  open,
  onClose,
  projectId,
  projectName,
  questionCount,
  isGuest,
  onEnsureSavedQuestions,
  onRefreshOwnerAnswers,
}: SharePortalModalProps) {
  const [links, setLinks] = useState<PortalShareLinkMetadata[]>([]);
  const [loading, setLoading] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [refreshingAnswers, setRefreshingAnswers] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [expiresInDays, setExpiresInDays] = useState('7');
  const [issuedToken, setIssuedToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadLinks = useCallback(async () => {
    if (isGuest || !projectId) return;
    setLoading(true);
    setError(null);
    try {
      const items = await fetchProjectShareLinks(projectId);
      setLinks(items);
    } catch (err) {
      setError(
        err instanceof PortalApiError
          ? err.message
          : 'Unable to load share link status right now.',
      );
    } finally {
      setLoading(false);
    }
  }, [isGuest, projectId]);

  useEffect(() => {
    if (open && !isGuest) {
      setIssuedToken(null);
      setCopied(false);
      setStatusNote(null);
      void loadLinks();
    }
  }, [open, isGuest, loadLinks]);

  const latestLink = links[0] ?? null;
  const linkState = getLinkState(latestLink);
  const shareUrl = useMemo(() => {
    if (!issuedToken) return '';
    return `${window.location.origin}/portal/${issuedToken}`;
  }, [issuedToken]);

  const handleGenerateOrRegenerate = async () => {
    if (questionCount === 0) {
      setError('Generate clarification questions before sharing with a client.');
      return;
    }

    setMutating(true);
    setError(null);
    setStatusNote(null);
    setCopied(false);

    try {
      // Ensure latest clarification questions exist in Supabase first
      await onEnsureSavedQuestions();
      const result = await generateProjectShareLink(
        projectId,
        Number(expiresInDays) || 7,
      );
      setIssuedToken(result.rawToken);
      setLinks((prev) => [
        result.link,
        ...prev.map((item) =>
          item.revokedAt ? item : { ...item, revokedAt: new Date().toISOString() },
        ),
      ]);
      setStatusNote(
        linkState.label === 'Active'
          ? 'Generated a new share link and revoked the previous link.'
          : 'Client share link generated. Copy and send it to your client.',
      );
    } catch (err) {
      setError(
        err instanceof PortalApiError
          ? err.message
          : 'Failed to generate client share link.',
      );
    } finally {
      setMutating(false);
    }
  };

  const handleRevoke = async () => {
    setMutating(true);
    setError(null);
    setStatusNote(null);
    try {
      await revokeProjectShareLinks(projectId);
      setIssuedToken(null);
      setLinks((prev) =>
        prev.map((item) =>
          item.revokedAt ? item : { ...item, revokedAt: new Date().toISOString() },
        ),
      );
      setStatusNote('Share link revoked. Clients can no longer access it.');
    } catch (err) {
      setError(
        err instanceof PortalApiError
          ? err.message
          : 'Failed to revoke share link.',
      );
    } finally {
      setMutating(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy automatically. Please copy the link manually.');
    }
  };

  const handleRefreshResponses = async () => {
    setRefreshingAnswers(true);
    setError(null);
    try {
      await onRefreshOwnerAnswers();
      await loadLinks();
      setStatusNote('Synced latest client responses into your project.');
    } catch {
      setError('Failed to refresh project responses.');
    } finally {
      setRefreshingAnswers(false);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      title="Share with Client"
      description={`Send a secure, read-and-answer clarification link for "${projectName}".`}
      className="max-w-lg"
    >
      {isGuest ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs leading-relaxed text-[#64748B]">
            <p className="font-semibold text-[#172033]">
              Account Required for Live Client Portal Links
            </p>
            <p className="mt-1.5">
              Guest Demo projects stay strictly inside your browser&apos;s
              localStorage and are never uploaded to Supabase. Sign in or create
              an account to generate token-protected client sharing links that
              sync submitted answers back to your dashboard.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button asChild>
              <Link to="/signup">Create Account</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          {statusNote && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]"
                aria-hidden="true"
              />
              <span>{statusNote}</span>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#64748B]">
              <LoadingSpinner size="sm" />
              <span>Checking active share link...</span>
            </div>
          ) : (
            <>
              {/* Current Link Metadata Summary */}
              {latestLink && (
                <div className="space-y-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#172033]">
                      <Link2 className="h-3.5 w-3.5 text-[#635BFF]" aria-hidden="true" />
                      Portal Link ••••{latestLink.tokenHint || '****'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={linkState.variant}>
                        {linkState.label}
                      </Badge>
                      {latestLink.submittedAt && (
                        <Badge variant="success">
                          Client Submitted ({latestLink.submissionCount}x)
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-1.5 text-[11px] text-[#64748B] sm:grid-cols-2">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      Expires: {formatDateTime(latestLink.expiresAt)}
                    </span>
                    <span>
                      Last submitted: {formatDateTime(latestLink.submittedAt)}
                    </span>
                  </div>

                  {linkState.label === 'Active' && !shareUrl && (
                    <p className="text-[11px] text-[#64748B]">
                      For security, only a cryptographic hash of this link is
                      stored in the database. Click{' '}
                      <strong className="font-medium text-[#172033]">
                        Regenerate Link
                      </strong>{' '}
                      below if you need a fresh copyable URL.
                    </p>
                  )}
                </div>
              )}

              {/* Newly Generated Copyable URL */}
              {shareUrl && (
                <div className="space-y-2 rounded-xl border border-[#635BFF]/30 bg-[#635BFF]/[0.04] p-4">
                  <p className="text-xs font-semibold text-[#172033]">
                    Shareable Client Link (copied safely once)
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      readOnly
                      value={shareUrl}
                      aria-label="Client portal URL"
                      className="h-9 bg-white font-mono text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => void handleCopy()}
                      className="h-9 shrink-0"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Copy Link
                        </>
                      )}
                    </Button>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                    <span>
                      Clients only see the clarification questions and project
                      title/category/timeline.
                    </span>
                    <a
                      href={shareUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 font-medium text-[#635BFF] hover:underline"
                    >
                      Open
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              )}

              {/* Controls: Expiration + Generate/Regenerate + Revoke + Sync */}
              <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
                <Select
                  label="Link Expiration Window"
                  value={expiresInDays}
                  onChange={(e) => setExpiresInDays(e.target.value)}
                  options={EXPIRATION_OPTIONS}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      isLoading={mutating}
                      disabled={questionCount === 0}
                      onClick={() => void handleGenerateOrRegenerate()}
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      {linkState.label === 'Active'
                        ? 'Regenerate Link'
                        : 'Generate Share Link'}
                    </Button>

                    {linkState.label === 'Active' && (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={mutating}
                        onClick={() => void handleRevoke()}
                        className="border-red-200 text-[#DC2626] hover:bg-red-50 hover:text-[#DC2626]"
                      >
                        <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                        Revoke Link
                      </Button>
                    )}
                  </div>

                  {latestLink && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      isLoading={refreshingAnswers}
                      onClick={() => void handleRefreshResponses()}
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Sync Answers
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
