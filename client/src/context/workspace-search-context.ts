import { createContext } from 'react';

export interface WorkspaceSearchContextValue {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  clearSearch: () => void;
}

export const WorkspaceSearchContext = createContext<
  WorkspaceSearchContextValue | undefined
>(undefined);
