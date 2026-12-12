import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

export function FinalCtaSection() {
  const navigate = useNavigate();
  const { enterGuestDemo } = useAuth();

  return (
    <section
      id="about"
      className="scroll-mt-20 border-b border-[#E2E8F0] bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#172033] px-6 py-12 text-center text-white shadow-[var(--shadow-elevated)] sm:px-12 sm:py-16">
          <p className="text-xs font-semibold tracking-wider text-indigo-300 uppercase">
            About BriefReady
          </p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Build Better Projects. Start With Clear Requirements.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Give your ideas the clarity they deserve. Built to help founders,
            agencies, and developers transform vague concepts into shared
            technical understanding.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link to="/signup">
                Try BriefReady for Free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="border-slate-700 bg-transparent text-white hover:bg-slate-800 hover:text-white"
              onClick={() => {
                enterGuestDemo();
                navigate('/app/dashboard');
              }}
            >
              Explore Guest Demo
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
