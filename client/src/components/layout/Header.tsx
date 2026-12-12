import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Menu, Plus, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useAuth } from '@/hooks/useAuth';
import { useWorkspaceSearch } from '@/hooks/useWorkspaceSearch';

interface HeaderProps {
  title: string;
  subtitle?: string;
  onMenuClick: () => void;
}

const sampleNotifications = [
  {
    id: 'notif-1',
    title: 'Guest Demo Workspace Active',
    detail: 'Sample projects and demo metrics are loaded for quick evaluation.',
    time: 'Demo',
    variant: 'default' as const,
  },
  {
    id: 'notif-2',
    title: 'Food Delivery Application',
    detail: '3 missing requirements flagged for client clarification.',
    time: 'Sample',
    variant: 'warning' as const,
  },
];

export function Header({ title, subtitle, onMenuClick }: HeaderProps) {
  const { isGuest, user } = useAuth();
  const { searchQuery, setSearchQuery } = useWorkspaceSearch();
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white/95 px-4 py-2.5 backdrop-blur-xs sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="rounded-lg p-2 text-[#64748B] transition-colors hover:bg-slate-100 hover:text-[#172033] lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-semibold text-[#172033] sm:text-lg">
                {title}
              </h1>
              {isGuest && (
                <Badge variant="default" className="hidden sm:inline-flex xl:hidden">
                  Guest Demo Mode
                </Badge>
              )}
            </div>
            {subtitle && (
              <p className="hidden truncate text-xs text-[#64748B] sm:block">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden w-52 md:block lg:w-64 xl:w-72">
            <Input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search projects..."
              aria-label="Search projects"
              leftIcon={<Search className="h-4 w-4" />}
              className="h-9 bg-[#F8FAFC]"
            />
          </div>

          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link to="/app/new">
              <Plus className="h-4 w-4" />
              New Brief
            </Link>
          </Button>

          <button
            type="button"
            onClick={() => setNotificationsOpen(true)}
            className="relative rounded-lg border border-[#E2E8F0] bg-white p-2 text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#172033] cursor-pointer"
            aria-label="View notifications"
          >
            <Bell className="h-4 w-4" />
            <span
              className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#635BFF]"
              aria-hidden="true"
            />
          </button>

          {isGuest && (
            <Badge variant="default" className="hidden xl:inline-flex">
              Guest Demo Mode
            </Badge>
          )}

          <Link
            to="/app/settings"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E2E8F0] bg-[#635BFF]/10 text-xs font-semibold text-[#5145E5] transition-colors hover:bg-[#635BFF]/15"
            aria-label="User profile and settings"
            title={`${user.name} · Settings`}
          >
            {user.initials}
          </Link>
        </div>
      </header>

      <Modal
        open={notificationsOpen}
        onOpenChange={setNotificationsOpen}
        title="Workspace Notifications"
        description="Sample notifications from your Guest Demo workspace."
        size="sm"
        footer={
          <Button
            variant="outline"
            size="sm"
            onClick={() => setNotificationsOpen(false)}
          >
            Close
          </Button>
        }
      >
        <ul className="space-y-3">
          {sampleNotifications.map((item) => (
            <li
              key={item.id}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#172033]">
                  {item.title}
                </p>
                <Badge variant={item.variant}>{item.time}</Badge>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                {item.detail}
              </p>
            </li>
          ))}
        </ul>
      </Modal>
    </>
  );
}
