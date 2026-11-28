import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus, ShieldAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { Button } from "../ui/button";
import { PageHeader } from "../ui/page-header";
import { cn } from "../../lib/utils";
import AdminUserTable from "./AdminUserTable";
import CreateAdminForm from "./CreateAdminForm";
import DeleteUserConfirmModal from "./DeleteUserConfirmModal";
import { UserPublic, UserRole } from "../../client/types.gen";
import SuperAdminDashboard from "./dashboard/SuperAdminDashboard";
import AdminActivityDashboard from "./activity/AdminActivityDashboard";
import SystemErrorLogs from "./dashboard/SystemErrorLogs";
import {
  updateUserApiV1UsersIdPatch,
  deleteUserApiV1UsersIdDelete,
  createUserApiV1UsersPost,
} from "../../client/sdk.gen";
import { Role, useAuth } from "../../contexts/AuthContext";
import { extractApiError } from "../../lib/error-handler";
import { toast } from "sonner";

interface AdminDashboardViewProps {
  currentUser: UserPublic | null;
  initialTab?: "intelligence" | "activity" | "users" | "logs";
}

const AdminDashboardView = ({
  currentUser,
  initialTab,
}: AdminDashboardViewProps) => {
  const queryClient = useQueryClient();
  const { role: currentUserRole, user: authUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isCreatingAdmin, setIsCreatingAdmin] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserPublic | null>(null);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [newAdminFullName, setNewAdminFullName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Mark every cached users page as stale so the table refetches it. Needed
  // because queries stay fresh for 5 minutes (staleTime in main.tsx), so a
  // remount alone would keep showing the old list.
  const refreshUsers = () =>
    queryClient.invalidateQueries({ queryKey: ["users"] });
  const [activeTab, setActiveTab] = useState<
    "intelligence" | "activity" | "users" | "logs"
  >(
    initialTab ||
      (currentUserRole === Role.SUPER ? "intelligence" : "activity"),
  );

  // Sync tab with initialTab prop when it changes (route navigation)
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    } else if (currentUserRole && !location.state?.fromTabClick) {
      // Reset to default when initialTab is missing (e.g. navigating back to root Dashboard from Sidebar)
      setActiveTab(
        currentUserRole === Role.SUPER ? "intelligence" : "activity",
      );
    }
  }, [initialTab, currentUserRole, location.state]);

  const handleToggleStatus = async (user: UserPublic) => {
    try {
      const response = await updateUserApiV1UsersIdPatch({
        path: { id: user.id },
        body: { is_active: !user.is_active },
      });
      if (response.error) {
        toast.error(extractApiError(response.error));
        return;
      }
      refreshUsers();
    } catch (err) {
      console.error("Failed to toggle status:", err);
    }
  };

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;
    try {
      setIsSubmitting(true);
      const response = await deleteUserApiV1UsersIdDelete({
        path: { id: userToDelete.id },
      });
      if (response.error) {
        toast.error(extractApiError(response.error));
        return;
      }
      setUserToDelete(null);
      refreshUsers();
    } catch (err) {
      console.error("Failed to delete user:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteUser = async (user: UserPublic) => {
    setUserToDelete(user);
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      setIsSubmitting(true);
      // Only SUPER may create admins; ADMIN may only create regular users.
      const targetRole: UserRole =
        currentUserRole === Role.SUPER ? "admin" : "user";
      const response = await createUserApiV1UsersPost({
        body: {
          email: newAdminEmail,
          password: newAdminPassword,
          full_name: newAdminFullName,
          role: targetRole,
          is_active: true,
        },
      });
      if (response.error) {
        // e.g. 409 "User with this email already exists", 403, 422
        setError(extractApiError(response.error));
        return;
      }
      setIsCreatingAdmin(false);
      setNewAdminEmail("");
      setNewAdminPassword("");
      setNewAdminFullName("");
      refreshUsers();
    } catch (err) {
      setError(extractApiError(err) || "Failed to create user.");
    } finally {
      setIsSubmitting(false);
    }
  };

  type Tab = typeof activeTab;
  const tabs: { id: Tab; label: string; path: string }[] = [
    ...(currentUserRole === Role.SUPER
      ? [
          { id: "intelligence" as const, label: "Intelligence", path: "/" },
          { id: "logs" as const, label: "System Logs", path: "/" },
        ]
      : []),
    { id: "activity", label: "Activity", path: "/" },
    { id: "users", label: "Users", path: "/users" },
  ];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <PageHeader
        title={
          currentUserRole === Role.SUPER
            ? "Super User Control Center"
            : "Identity & Access"
        }
        actions={
          <Button onClick={() => setIsCreatingAdmin(true)}>
            <UserPlus />
            {currentUserRole === Role.SUPER
              ? "Provision Admin"
              : "Provision User"}
          </Button>
        }
      >
        <nav
          aria-label="Admin sections"
          className="mt-2 flex items-center gap-1 border-b"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-current={activeTab === tab.id ? "page" : undefined}
              onClick={() => {
                setActiveTab(tab.id);
                navigate(tab.path, { state: { fromTabClick: true } });
              }}
              className={cn(
                "-mb-px border-b-2 px-3 pb-2 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 rounded-t-md",
                activeTab === tab.id
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </PageHeader>

      {isCreatingAdmin && (
        <CreateAdminForm
          email={newAdminEmail}
          fullName={newAdminFullName}
          isSubmitting={isSubmitting}
          isSuper={currentUserRole === Role.SUPER}
          error={error}
          onClose={() => setIsCreatingAdmin(false)}
          onSubmit={handleCreateAdmin}
          onEmailChange={setNewAdminEmail}
          onPasswordChange={setNewAdminPassword}
          onFullNameChange={setNewAdminFullName}
        />
      )}

      {userToDelete && (
        <DeleteUserConfirmModal
          userToDelete={userToDelete}
          currentUserEmail={authUser?.email || ""}
          isDeleting={isSubmitting}
          onClose={() => setUserToDelete(null)}
          onConfirm={confirmDeleteUser}
        />
      )}

      {activeTab === "intelligence" ? (
        <SuperAdminDashboard />
      ) : activeTab === "logs" ? (
        <SystemErrorLogs />
      ) : activeTab === "activity" ? (
        <AdminActivityDashboard />
      ) : (
        <AdminUserTable
          currentUser={currentUser}
          onToggleStatus={handleToggleStatus}
          onDeleteUser={handleDeleteUser}
        />
      )}

      <Alert variant="warning">
        <ShieldAlert />
        <AlertTitle>Security Notice</AlertTitle>
        <AlertDescription>
          Administrative actions are logged. Changes to user status or role take
          effect upon their next session. Ensure you follow internal security
          protocols before provisioning new admin accounts.
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default AdminDashboardView;
