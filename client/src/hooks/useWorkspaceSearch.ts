import { useContext } from 'react';
import { WorkspaceSearchContext } from '@/context/workspace-search-context';

export function useWorkspaceSearch() {
  const context = useContext(WorkspaceSearchContext);
  if (!context) {
    throw new Error(
      'useWorkspaceSearch must be used within a WorkspaceSearchProvider',
    );
  }
  return context;
}
