import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Copy, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import type { SampleProjectItem } from '@/data/sampleProjects';
import { cn } from '@/lib/utils';

interface ProjectActionMenuProps {
  project: SampleProjectItem;
  onEdit: (project: SampleProjectItem) => void;
  onDuplicate: (project: SampleProjectItem) => void;
  onDelete: (project: SampleProjectItem) => void;
}

export function ProjectActionMenu({
  project,
  onEdit,
  onDuplicate,
  onDelete,
}: ProjectActionMenuProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className={cn(
            'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[#64748B] transition-colors cursor-pointer',
            'hover:border-[#E2E8F0] hover:bg-[#F8FAFC] hover:text-[#172033]',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF] focus-visible:ring-offset-1',
            'data-[state=open]:border-[#E2E8F0] data-[state=open]:bg-[#F8FAFC] data-[state=open]:text-[#172033]',
          )}
          aria-label={`More actions for ${project.name}`}
        >
          <MoreVertical className="h-4 w-4" aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-[180px] rounded-xl border border-[#E2E8F0] bg-white p-1.5 shadow-[var(--shadow-elevated)] focus:outline-none"
        >
          <DropdownMenu.Item
            onSelect={() => onEdit(project)}
            className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#172033] outline-none transition-colors focus:bg-[#F8FAFC] focus:text-[#635BFF]"
          >
            <Pencil className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
            Edit Project
          </DropdownMenu.Item>

          <DropdownMenu.Item
            onSelect={() => onDuplicate(project)}
            className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#172033] outline-none transition-colors focus:bg-[#F8FAFC] focus:text-[#635BFF]"
          >
            <Copy className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
            Duplicate Project
          </DropdownMenu.Item>

          <DropdownMenu.Separator className="my-1 h-px bg-[#E2E8F0]" />

          <DropdownMenu.Item
            onSelect={() => onDelete(project)}
            className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#DC2626] outline-none transition-colors focus:bg-red-50 focus:text-[#DC2626]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete Project
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
