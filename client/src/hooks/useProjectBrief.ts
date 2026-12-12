import { useContext } from 'react';
import { ProjectBriefContext } from '@/context/project-brief-context';

export function useProjectBrief() {
  const context = useContext(ProjectBriefContext);
  if (!context) {
    throw new Error(
      'useProjectBrief must be used within a ProjectBriefProvider',
    );
  }
  return context;
}
