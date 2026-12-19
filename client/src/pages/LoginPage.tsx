import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { z } from 'zod';
import {
  AuthLayout,
  GuestDemoButton,
  JudgeDemoCredentialsCard,
  PasswordInput,
} from '@/components/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/hooks/useAuth';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid work email address.'),
  password: z.string().min(1, 'Please enter your password.'),
});

type LoginErrors = Partial<Record<'email' | 'password', string>>;

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signInWithEmail, sendPasswordReset, enterGuestDemo } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isJudgeSubmitting, setIsJudgeSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSending, setResetSending] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const fromState = (location.state as { from?: { pathname?: string } } | null)
    ?.from?.pathname;
  const redirectTarget =
    fromState && fromState.startsWith('/app') ? fromState : '/app/dashboard';

  const submitCredentials = async (
    rawEmail: string,
    rawPassword: string,
    viaJudgeButton = false,
  ) => {
    setAuthError(null);

    const parsed = loginSchema.safeParse({
      email: rawEmail,
      password: rawPassword,
    });
    if (!parsed.success) {
      const fieldErrors: LoginErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof LoginErrors | undefined;
        if (key && !fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    if (viaJudgeButton) {
      setIsJudgeSubmitting(true);
    }
    const result = await signInWithEmail({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    setIsSubmitting(false);
    setIsJudgeSubmitting(false);

    if (!result.ok) {
      setAuthError(result.error ?? 'Unable to sign in. Please try again.');
      return;
    }

    navigate(redirectTarget, { replace: true });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await submitCredentials(email, password);
  };

  const handleJudgeLogin = async (judgeEmail: string, judgePassword: string) => {
    setEmail(judgeEmail);
    setPassword(judgePassword);
    await submitCredentials(judgeEmail, judgePassword, true);
  };

  const handleResetPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setResetFeedback(null);
    const parsedEmail = z
      .string()
      .trim()
      .email('Please enter a valid email address.')
      .safeParse(resetEmail);

    if (!parsedEmail.success) {
      setResetFeedback({
        type: 'error',
        text: parsedEmail.error.issues[0]?.message ?? 'Invalid email address.',
      });
      return;
    }

    setResetSending(true);
    const result = await sendPasswordReset(parsedEmail.data);
    setResetSending(false);

    if (!result.ok) {
      setResetFeedback({
        type: 'error',
        text: result.error ?? 'Unable to send password reset email.',
      });
      return;
    }

    setResetFeedback({
      type: 'success',
      text:
        result.message ??
        'Check your inbox for a password reset link.',
    });
  };

  return (
    <>
      <AuthLayout
        title="Welcome Back"
        subtitle="Continue turning unclear ideas into clear project briefs."
      >
        <div className="space-y-5">
          <JudgeDemoCredentialsCard
            onLoginAsJudge={handleJudgeLogin}
            isLoggingIn={isJudgeSubmitting}
            disabled={isSubmitting}
          />

          <GuestDemoButton />

          <div className="relative flex items-center py-1">
            <Separator className="flex-1" />
            <span className="px-3 text-xs font-medium text-[#64748B] uppercase">
              or sign in with email
            </span>
            <Separator className="flex-1" />
          </div>

          {authError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-[#DC2626]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit} noValidate>
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                if (authError) setAuthError(null);
              }}
              error={errors.email}
              placeholder="you@company.com"
              autoComplete="email"
            />

            <PasswordInput
              label="Password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (errors.password)
                  setErrors((prev) => ({ ...prev, password: undefined }));
                if (authError) setAuthError(null);
              }}
              error={errors.password}
              placeholder="Enter your password"
              autoComplete="current-password"
            />

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <label className="inline-flex items-center gap-2 text-xs text-[#64748B] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  className="h-4 w-4 rounded border-[#E2E8F0] accent-[#635BFF]"
                />
                Remember me
              </label>

              <button
                type="button"
                onClick={() => {
                  setResetEmail(email);
                  setResetFeedback(null);
                  setForgotOpen(true);
                }}
                className="text-xs font-medium text-[#635BFF] transition-colors hover:text-[#5145E5] cursor-pointer"
              >
                Forgot password?
              </button>
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              isLoading={isSubmitting && !isJudgeSubmitting}
              disabled={isSubmitting}
            >
              Sign In
            </Button>
          </form>

          <p className="text-center text-sm text-[#64748B]">
            New to BriefReady?{' '}
            <Link
              to="/signup"
              className="font-medium text-[#635BFF] transition-colors hover:text-[#5145E5]"
            >
              Create an Account
            </Link>
          </p>
        </div>
      </AuthLayout>

      <Modal
        open={forgotOpen}
        onOpenChange={setForgotOpen}
        title="Reset Password"
        description="Enter your account email to receive a password recovery link."
        size="sm"
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setForgotOpen(false);
                enterGuestDemo();
                navigate('/app/dashboard');
              }}
            >
              Continue as Guest
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setForgotOpen(false)}
            >
              Close
            </Button>
          </div>
        }
      >
        <form onSubmit={handleResetPassword} className="space-y-4" noValidate>
          <Input
            label="Account Email"
            type="email"
            value={resetEmail}
            onChange={(event) => setResetEmail(event.target.value)}
            placeholder="you@company.com"
            autoComplete="email"
          />

          {resetFeedback && (
            <div
              role={resetFeedback.type === 'error' ? 'alert' : 'status'}
              className={
                resetFeedback.type === 'error'
                  ? 'flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]'
                  : 'flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900'
              }
            >
              {resetFeedback.type === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
              )}
              <span>{resetFeedback.text}</span>
            </div>
          )}

          <Button
            type="submit"
            size="sm"
            className="w-full"
            isLoading={resetSending}
          >
            Send Reset Link
          </Button>
        </form>
      </Modal>
    </>
  );
}
