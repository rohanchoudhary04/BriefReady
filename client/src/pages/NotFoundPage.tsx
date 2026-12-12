import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-12 text-center sm:px-6">
      <p className="text-sm font-semibold text-[#635BFF]">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#172033]">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#64748B]">
        The route you requested does not exist in this workspace.
      </p>
      <Button asChild className="mt-6">
        <Link to="/">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to BriefReady
        </Link>
      </Button>
    </div>
  );
}
