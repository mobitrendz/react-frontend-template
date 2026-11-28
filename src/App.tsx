import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import Profile from "./components/Profile";
import { AuthProvider, Role, useAuth } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import ForgotPassword from "./components/auth/ForgotPassword";
import ResetPassword from "./components/auth/ResetPassword";
import DashboardLayout from "./components/layout/DashboardLayout";
import ErrorBoundary from "./components/ErrorBoundary";
import { Toaster } from "./components/ui/sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./components/ui/alert-dialog";
import { ShieldX } from "lucide-react";

/** Shown when the API answers 403 (AuthContext sets accessDenied). */
const AccessDeniedOverlay = () => {
  const { setAccessDenied } = useAuth();
  return (
    <AlertDialog open onOpenChange={(open) => !open && setAccessDenied(false)}>
      <AlertDialogContent>
        <AlertDialogHeader className="items-center sm:items-start">
          <div className="mb-2 flex size-12 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <ShieldX className="size-6" />
          </div>
          <AlertDialogTitle>Access Forbidden</AlertDialogTitle>
          <AlertDialogDescription>
            The server refused this request because you don't have enough
            permissions.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction>Dismiss</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

const ProtectedLayout = ({ children }: { children: React.ReactNode }) => {
  const { user, role, logout } = useAuth();
  const [activeView, setActiveView] = useState<"admin" | "user">("user");

  return (
    <DashboardLayout
      currentUser={user}
      onLogout={() => logout("signed_out")}
      activeView={activeView}
      onViewChange={setActiveView}
    >
      {children}
    </DashboardLayout>
  );
};

const AppContent = () => {
  const { accessDenied } = useAuth();
  return (
    <BrowserRouter>
      <>
        {accessDenied && <AccessDeniedOverlay />}
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          {/* Linked from the recovery email: ${FRONTEND_HOST}/reset-password?token=… */}
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProtectedLayout>
                  <Profile />
                </ProtectedLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/users"
            element={
              <ProtectedRoute requiredRole={Role.ADMIN}>
                <Dashboard defaultView="admin" initialTab="users" />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </>
    </BrowserRouter>
  );
};

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="system" storageKey="MobiTrendz-theme">
        <AuthProvider>
          <AppContent />
        </AuthProvider>
        <Toaster />
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
