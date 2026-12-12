import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

export function GuestDemoButton() {
  const navigate = useNavigate();
  const { enterGuestDemo } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleGuestAccess = () => {
    setLoading(true);
    enterGuestDemo();
    navigate('/app/dashboard');
  };

  return (
    <div className="rounded-xl border border-[#635BFF]/25 bg-[#635BFF]/[0.04] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5145E5]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Hackathon Judge &amp; Guest Access
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
            Explore BriefReady immediately with pre-loaded sample projects—no
            account or API key required.
          </p>
        </div>
      </div>

      <Button
        type="button"
        variant="secondary"
        className="mt-3 w-full"
        isLoading={loading}
        onClick={handleGuestAccess}
      >
        Continue as Guest
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Button>
    </div>
  );
}
