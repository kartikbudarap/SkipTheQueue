import { lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AuthLayout from "../../shared/components/layout/AuthLayout";
import StatusPage from "../../shared/components/feedback/StatusPage";
import LandingPage from "../../features/home/components/LandingPage";
import Login from "../../features/auth/components/Login";
import RegisterWithOTP from "../../features/auth/components/RegisterWithOTP";
import ForgotPassword from "../../features/auth/components/ForgotPassword";
import VerifyEmail from "../../features/auth/components/VerifyEmail";
import { getDashboardPath } from "../../features/auth/hooks/useAuthSession";

const UserDashboard = lazy(() => import("../../features/user/UserDashboard"));
const AdminDashboard = lazy(
  () => import("../../features/admin/AdminDashboard"),
);
const SellerDashboard = lazy(
  () => import("../../features/seller/SellerDashboard"),
);

function ProtectedRoute({ currentUser, allowedRoles, children }) {
  if (!currentUser) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(currentUser.role))
    return <Navigate to="/unauthorized" replace />;
  return children;
}

function PublicRoute({ currentUser, children }) {
  return currentUser ? (
    <Navigate to={getDashboardPath(currentUser.role)} replace />
  ) : (
    children
  );
}

function PublicAuthRoute({ currentUser, children }) {
  return (
    <PublicRoute currentUser={currentUser}>
      <AuthLayout>{children}</AuthLayout>
    </PublicRoute>
  );
}

export default function AppRoutes({ session }) {
  const {
    currentUser,
    pendingVerification,
    handleLogin,
    handleRegister,
    handleResendVerification,
    handleVerificationComplete,
    handleLogout,
  } = session;

  return (
    <Routes>
      <Route
        path="/"
        element={
          <PublicRoute currentUser={currentUser}>
            <LandingPage />
          </PublicRoute>
        }
      />
      <Route
        path="/login"
        element={
          <PublicAuthRoute currentUser={currentUser}>
            <Login onLogin={handleLogin} />
          </PublicAuthRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicAuthRoute currentUser={currentUser}>
            <RegisterWithOTP onRegister={handleRegister} />
          </PublicAuthRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicAuthRoute currentUser={currentUser}>
            <ForgotPassword />
          </PublicAuthRoute>
        }
      />
      <Route
        path="/verify-email"
        element={
          <PublicAuthRoute currentUser={currentUser}>
            <VerifyEmail
              userEmail={pendingVerification?.email}
              onVerificationComplete={handleVerificationComplete}
              onResendEmail={handleResendVerification}
            />
          </PublicAuthRoute>
        }
      />
      <Route
        path="/admin/*"
        element={
          <ProtectedRoute currentUser={currentUser} allowedRoles={["admin"]}>
            <AdminDashboard onLogout={handleLogout} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/seller/*"
        element={
          <ProtectedRoute currentUser={currentUser} allowedRoles={["seller"]}>
            <SellerDashboard onLogout={handleLogout} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/*"
        element={
          <ProtectedRoute currentUser={currentUser} allowedRoles={["user"]}>
            <UserDashboard onLogout={handleLogout} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/unauthorized"
        element={
          <StatusPage
            title="Access Denied"
            message="You don't have permission to view this page."
            tone="error"
          />
        }
      />
      <Route
        path="*"
        element={
          <StatusPage
            code="404"
            title="Page not found"
            message="The page you're looking for doesn't exist or has been moved."
          />
        }
      />
    </Routes>
  );
}
