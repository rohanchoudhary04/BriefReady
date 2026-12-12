import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Check, CheckCircle2 } from 'lucide-react';
import { z } from 'zod';
import {
  AuthLayout,
  GuestDemoButton,
  PasswordInput,
} from '@/components/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

const signupSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters.'),
    email: z.string().trim().email('Please enter a valid email address.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Za-z]/, 'Password must include at least one letter.')
      .regex(/[0-9]/, 'Password must include at least one number.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

type SignupField = 'fullName' | 'email' | 'password' | 'confirmPassword';
type SignupErrors = Partial<Record<SignupField, string>>;

export function SignupPage() {
  const navigate = useNavigate();
  const { signUpWithEmail } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<SignupErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signupSuccess, setSignupSuccess] = useState<string | null>(null);

  const passwordRules = useMemo(
    () => [
      { label: '8+ characters', met: password.length >= 8 },
      { label: 'One letter', met: /[A-Za-z]/.test(password) },
      { label: 'One number', met: /[0-9]/.test(password) },
    ],
    [password],
  );

  const clearFieldError = (field: SignupField) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (authError) setAuthError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError(null);
    setSignupSuccess(null);

    const parsed = signupSchema.safeParse({
      fullName,
      email,
      password,
      confirmPassword,
    });

    if (!parsed.success) {
      const fieldErrors: SignupErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as SignupField | undefined;
        if (key && !fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    const result = await signUpWithEmail({
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      password: parsed.data.password,
    });
    setIsSubmitting(false);

    if (!result.ok) {
      setAuthError(
        result.error ?? 'Unable to create your account. Please try again.',
      );
      return;
    }

    if (result.requiresEmailConfirmation) {
      setSignupSuccess(
        result.message ??
          'Account created! Please check your email inbox to confirm your account before signing in.',
      );
      setPassword('');
      setConfirmPassword('');
      return;
    }

    navigate('/app/dashboard', { replace: true });
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start turning unclear client requests into structured, engineering-ready briefs."
    >
      <div className="space-y-5">
        <GuestDemoButton />

        <div className="relative flex items-center py-1">
          <Separator className="flex-1" />
          <span className="px-3 text-xs font-medium text-[#64748B] uppercase">
            or register with email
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

        {signupSuccess && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-relaxed text-emerald-900"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
            <div className="space-y-1">
              <p className="font-semibold text-[#172033]">
                Confirm your email address
              </p>
              <p>{signupSuccess}</p>
            </div>
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <Input
            label="Full Name"
            type="text"
            value={fullName}
            onChange={(event) => {
              setFullName(event.target.value);
              clearFieldError('fullName');
            }}
            error={errors.fullName}
            placeholder="Alex Morgan"
            autoComplete="name"
          />

          <Input
            label="Email Address"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              clearFieldError('email');
            }}
            error={errors.email}
            placeholder="alex@company.com"
            autoComplete="email"
          />

          <div>
            <PasswordInput
              label="Password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                clearFieldError('password');
              }}
              error={errors.password}
              placeholder="Create a strong password"
              autoComplete="new-password"
            />
            <div className="mt-2 flex flex-wrap gap-3">
              {passwordRules.map((rule) => (
                <span
                  key={rule.label}
                  className={cn(
                    'inline-flex items-center gap-1 text-[11px] font-medium transition-colors',
                    rule.met ? 'text-[#16A34A]' : 'text-[#64748B]',
                  )}
                >
                  <Check className="h-3 w-3" aria-hidden="true" />
                  {rule.label}
                </span>
              ))}
            </div>
          </div>

          <PasswordInput
            label="Confirm Password"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              clearFieldError('confirmPassword');
            }}
            error={errors.confirmPassword}
            placeholder="Re-enter your password"
            autoComplete="new-password"
          />

          <Button
            type="submit"
            className="w-full"
            size="lg"
            isLoading={isSubmitting}
          >
            Create Account
          </Button>
        </form>

        <p className="text-center text-sm text-[#64748B]">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-[#635BFF] transition-colors hover:text-[#5145E5]"
          >
            Log in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
