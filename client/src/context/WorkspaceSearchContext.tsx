import { useCallback, useMemo, useState, type ReactNode } from 'react';
import {
  WorkspaceSearchContext,
  type WorkspaceSearchContextValue,
} from './workspace-search-context';

export function WorkspaceSearchProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [searchQuery, setSearchQuery] = useState('');

  const clearSearch = useCallback(() => setSearchQuery(''), []);

  const value = useMemo<WorkspaceSearchContextValue>(
    () => ({
      searchQuery,
      setSearchQuery,
      clearSearch,
    }),
    [searchQuery, clearSearch],
  );

  return (
    <WorkspaceSearchContext.Provider value={value}>
      {children}
    </WorkspaceSearchContext.Provider>
  );
}
