import { useState, useEffect } from "react";
import {
  readMeApiV1UsersMeGet,
  updateMeApiV1UsersMePatch,
  updatePasswordApiV1UsersPasswordPatch,
} from "../client/sdk.gen";
import { type UserPublic } from "../client/types.gen";
import { useAuth } from "../contexts/AuthContext";
import { extractApiError } from "../lib/error-handler";
import {
  User,
  Mail,
  Shield,
  Lock,
  AlertCircle,
  UserCircle,
  Key,
  Activity,
  Loader2,
  Pencil,
  type LucideIcon,
} from "lucide-react";
import { Alert, AlertDescription } from "./ui/alert";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { PageHeader } from "./ui/page-header";
import { RoleBadge } from "./ui/role-badge";

const Profile = () => {
  const { logout } = useAuth();
  const [currentUser, setCurrentUser] = useState<UserPublic | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // User Profile Edit State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editFullName, setEditFullName] = useState("");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Password Change State
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    fetchUser();
  }, []);

  const fetchUser = async () => {
    try {
      setIsLoading(true);
      const response = await readMeApiV1UsersMeGet();
      if (response.data) {
        setCurrentUser(response.data);
        setEditFullName(response.data.full_name || "");
      }
    } catch (error) {
      console.error("Failed to fetch user:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setProfileError(null);

    try {
      setIsUpdatingProfile(true);
      const response = await updateMeApiV1UsersMePatch({
        body: { full_name: editFullName },
      });
      if (response.error) {
        setProfileError(extractApiError(response.error));
      } else if (response.data) {
        setCurrentUser(response.data);
        setIsEditingProfile(false);
      }
    } catch (error) {
      console.error("Failed to update profile:", error);
      setProfileError(extractApiError(error));
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match");
      return;
    }

    try {
      setIsUpdatingPassword(true);
      const response = await updatePasswordApiV1UsersPasswordPatch({
        body: {
          current_password: currentPassword,
          new_password: newPassword,
        },
      });
      if (response.error) {
        setPasswordError(extractApiError(response.error));
        return;
      }
      // The backend revokes every session when the password changes, so the
      // current token is no longer valid: sign out and ask for a fresh login.
      logout("password_changed");
    } catch (error) {
      console.error("Failed to update password:", error);
      setPasswordError(
        extractApiError(error) ||
          "Failed to update password. Please check your current password.",
      );
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2
          className="size-8 animate-spin text-primary"
          aria-label="Loading"
        />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <PageHeader
        title="Account Settings"
        description="Manage your personal information and security preferences"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader className="border-b">
              <CardTitle className="flex items-center gap-2 text-lg">
                <UserCircle className="size-5 text-primary" />
                Personal Profile
              </CardTitle>
              <CardDescription>Your name and account details</CardDescription>
              {!isEditingProfile && (
                <CardAction>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditingProfile(true)}
                  >
                    <Pencil />
                    Edit Profile
                  </Button>
                </CardAction>
              )}
            </CardHeader>

            <CardContent>
              {isEditingProfile ? (
                <form onSubmit={handleUpdateProfile} className="grid gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="full_name">
                      <User />
                      Full Name
                    </Label>
                    <Input
                      id="full_name"
                      type="text"
                      value={editFullName}
                      onChange={(e) => setEditFullName(e.target.value)}
                      autoComplete="name"
                      required
                    />
                  </div>
                  {profileError && (
                    <Alert variant="destructive">
                      <AlertCircle />
                      <AlertDescription>{profileError}</AlertDescription>
                    </Alert>
                  )}
                  <div className="flex gap-2">
                    <Button type="submit" disabled={isUpdatingProfile}>
                      {isUpdatingProfile ? "Saving..." : "Save Changes"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setIsEditingProfile(false);
                        setProfileError(null);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <dl className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <ProfileField icon={Mail} label="Email Address">
                    {currentUser?.email}
                  </ProfileField>
                  <ProfileField icon={User} label="Full Name">
                    {currentUser?.full_name || "Not set"}
                  </ProfileField>
                  <ProfileField icon={Shield} label="Account Role">
                    <RoleBadge role={currentUser?.role} />
                  </ProfileField>
                  <ProfileField icon={Activity} label="System Status">
                    <Badge variant="success">
                      <span className="size-1.5 rounded-full bg-current" />
                      Active Session
                    </Badge>
                  </ProfileField>
                </dl>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Key className="size-5 text-primary" />
                Security Credentials
              </CardTitle>
              <CardDescription>
                Changing your password signs you out on every device
              </CardDescription>
            </CardHeader>

            <CardContent>
              {isChangingPassword ? (
                <form onSubmit={handleUpdatePassword} className="grid gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="current_password">Current Password</Label>
                    <Input
                      id="current_password"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      autoComplete="current-password"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="grid gap-2">
                      <Label htmlFor="new_password">New Password</Label>
                      <Input
                        id="new_password"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        autoComplete="new-password"
                        required
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="confirm_password">
                        Confirm New Password
                      </Label>
                      <Input
                        id="confirm_password"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                        required
                      />
                    </div>
                  </div>

                  {passwordError && (
                    <Alert variant="destructive">
                      <AlertCircle />
                      <AlertDescription>{passwordError}</AlertDescription>
                    </Alert>
                  )}
                  <div className="flex gap-2">
                    <Button type="submit" disabled={isUpdatingPassword}>
                      {isUpdatingPassword ? "Updating..." : "Update Password"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsChangingPassword(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
                  <div className="max-w-md">
                    <p className="font-medium text-foreground">
                      Account Password
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Protect your account by ensuring your password is complex
                      and updated regularly.
                    </p>
                  </div>
                  <Button onClick={() => setIsChangingPassword(true)}>
                    <Lock />
                    Change Password
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit bg-muted/40 shadow-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Shield className="size-5 text-muted-foreground" />
              Account Removal
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Accounts cannot be deleted by their owner. To remove your account,
              ask an administrator. Deleting an account also permanently removes
              all of its tasks.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const ProfileField = ({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: React.ReactNode;
}) => (
  <div className="grid gap-1.5">
    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
      <Icon className="size-4" />
      {label}
    </dt>
    <dd className="font-medium text-foreground">{children}</dd>
  </div>
);

export default Profile;
