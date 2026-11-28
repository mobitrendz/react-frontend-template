import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { recoverPasswordApiV1LoginPasswordRecoveryPost } from "../../client/sdk.gen";
import { extractApiError } from "../../lib/error-handler";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Alert, AlertDescription } from "../ui/alert";
import AuthLayout, { BackToSignIn } from "./AuthLayout";

/**
 * Step 1 of password reset: ask the backend to email a reset link.
 * The backend answers the same way whether or not the email is registered,
 * so this page never reveals which addresses have accounts.
 */
const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      setIsSubmitting(true);
      const response = await recoverPasswordApiV1LoginPasswordRecoveryPost({
        body: { email },
      });
      if (response.error) {
        // e.g. 429 when the 3-per-minute rate limit is hit, or 422
        setError(extractApiError(response.error));
        return;
      }
      setSentMessage(
        response.data?.message ??
          "If that email is registered, we sent a password recovery link",
      );
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot password"
      description="We'll email you a link to choose a new password"
      footer={<BackToSignIn />}
    >
      {sentMessage ? (
        <Alert variant="success">
          <CheckCircle2 />
          <AlertDescription>
            {sentMessage.replace(/\.$/, "")}. Check your inbox; the link expires
            in 48 hours.
          </AlertDescription>
        </Alert>
      ) : (
        <form onSubmit={handleSubmit} className="grid gap-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-2">
            <Label htmlFor="recovery-email">Email Address</Label>
            <Input
              id="recovery-email"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
          <Button type="submit" disabled={isSubmitting} className="mt-2 w-full">
            {isSubmitting && <Loader2 className="animate-spin" />}
            Send Reset Link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};

export default ForgotPassword;
