import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { ProjectBriefProvider } from '@/context/ProjectBriefContext';
import { WorkspaceSearchProvider } from '@/context/WorkspaceSearchContext';
import { AppRoutes } from '@/routes/AppRoutes';

export function App() {
  return (
    <AuthProvider>
      <WorkspaceSearchProvider>
        <ProjectBriefProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </ProjectBriefProvider>
      </WorkspaceSearchProvider>
    </AuthProvider>
  );
}

export default App;
