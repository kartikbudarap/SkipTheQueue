import { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";
import { DashboardProvider } from "./providers/DashboardProvider";
import LoadingOverlay from "../shared/components/feedback/LoadingOverlay";
import LoadingScreen from "../shared/components/feedback/LoadingScreen";
import Toast from "../shared/components/feedback/Toast";
import useToast from "../shared/hooks/useToast";
import useAuthSession from "../features/auth/hooks/useAuthSession";

function AppContent() {
  const toast = useToast();
  const session = useAuthSession(toast.showToast);

  if (!session.authChecked)
    return <LoadingScreen message="Checking authentication..." />;

  return (
    <DashboardProvider authToken={session.authToken}>
      <Toast notification={toast.notification} onClose={toast.clearToast} />
      <LoadingOverlay visible={session.loading} />
      <Suspense fallback={<LoadingScreen message="Loading dashboard..." />}>
        <AppRoutes session={session} />
      </Suspense>
    </DashboardProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
