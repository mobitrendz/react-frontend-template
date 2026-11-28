import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, Loader2 } from "lucide-react";
import { resetPasswordApiV1LoginResetPasswordPost } from "../../client/sdk.gen";
import { useAuth } from "../../contexts/AuthContext";
import { extractApiError } from "../../lib/error-handler";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Alert, AlertDescription } from "../ui/alert";
import AuthLayout, { BackToSignIn } from "./AuthLayout";

// Matches the backend's NewPassword.new_password constraints.
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

/**
 * Step 2 of password reset: the page the recovery email links to
 * (`${FRONTEND_HOST}/reset-password?token=…`). Sets a new password with the
 * single-use token.
 */
const ResetPassword: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  // Read the token once, then remove it from the address bar so it doesn't
  // stay in the browser history or leak through the Referer header.
  const [token] = useState(
    () => new URLSearchParams(location.search).get("token") ?? "",
  );
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (new URLSearchParams(location.search).has("token")) {
      navigate("/reset-password", { replace: true });
    }
    // Only on mount: the token has already been captured in state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`,
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await resetPasswordApiV1LoginResetPasswordPost({
        body: { token, new_password: newPassword },
      });
      if (response.error) {
        // e.g. "Invalid or expired password reset token", a reused password,
        // or 429 when the rate limit is hit
        setError(extractApiError(response.error));
        return;
      }
      // A reset signs out every session, including one in this browser;
      // this clears local state and shows "Password changed" on the login page.
      await logout("password_changed");
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const requestNewLink = (
    <>
      {" "}
      <Link
        to="/forgot-password"
        className="font-medium underline underline-offset-4"
      >
        Request a new link
      </Link>
      .
    </>
  );

  return (
    <AuthLayout
      title="Choose a new password"
      description="This signs you out on every device"
      footer={<BackToSignIn />}
    >
      {!token ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>
            <span>
              This reset link is incomplete.
              {requestNewLink}
            </span>
          </AlertDescription>
        </Alert>
      ) : (
        <form onSubmit={handleSubmit} className="grid gap-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>
                <span>
                  {error}
                  {error.toLowerCase().includes("token") && requestNewLink}
                </span>
              </AlertDescription>
            </Alert>
          )}
          <div className="grid gap-2">
            <Label htmlFor="reset-new-password">New Password</Label>
            <Input
              id="reset-new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              maxLength={MAX_PASSWORD_LENGTH}
              autoComplete="new-password"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="reset-confirm-password">Confirm New Password</Label>
            <Input
              id="reset-confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              maxLength={MAX_PASSWORD_LENGTH}
              autoComplete="new-password"
            />
          </div>
          <Button type="submit" disabled={isSubmitting} className="mt-2 w-full">
            {isSubmitting && <Loader2 className="animate-spin" />}
            Set New Password
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};

export default ResetPassword;
