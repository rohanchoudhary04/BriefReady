import { Link } from 'react-router-dom';
import { Plus, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';

export function WelcomeBanner() {
  const { isGuest, isAuthenticated, user } = useAuth();

  return (
    <Card className="border-[#E2E8F0] bg-white">
      <CardContent className="flex flex-col justify-between gap-6 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="max-w-2xl space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {isGuest && (
              <Badge variant="default">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Guest Demo Mode
              </Badge>
            )}
            <span className="text-xs font-medium text-[#64748B]">
              {isAuthenticated
                ? `Signed in as ${user.name} · Local project workspace active`
                : 'Sample workspace metrics & projects loaded for demonstration'}
            </span>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight text-[#172033] sm:text-[28px]">
            Your Project Clarity Starts Here.
          </h2>

          <p className="text-sm leading-relaxed text-[#64748B] sm:text-base">
            Manage your project requirements, analyze ideas and create
            structured briefs with AI.
          </p>
        </div>

        <div className="shrink-0">
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link to="/app/new">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create New Brief
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
