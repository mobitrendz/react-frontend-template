import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import {
  loginAccessTokenApiV1LoginAccessTokenPost,
  registerUserApiV1LoginSignupPost,
} from "../client";
import { useAuth } from "../contexts/AuthContext";
import { extractApiError } from "../lib/error-handler";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Alert, AlertDescription } from "./ui/alert";
import AuthLayout from "./auth/AuthLayout";
import { AlertCircle, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { toast } from "sonner";

/** Error bodies are RFC 9457 Problem Details, which carry the HTTP status. */
const errorStatus = (error: unknown): number | undefined =>
  typeof error === "object" && error !== null && "status" in error
    ? Number((error as { status: unknown }).status)
    : undefined;

/** A friendlier message for the login and signup errors users actually hit. */
const loginErrorMessage = (error: unknown): string => {
  const status = errorStatus(error);
  if (status === 429) {
    return "Too many attempts. Please wait a minute and try again.";
  }
  const message = extractApiError(error);
  if (message.toLowerCase().includes("inactive user")) {
    return "Your account is currently inactive. Please contact your system administrator.";
  }
  // 423: locked after repeated failed logins; the backend's text says why.
  return message;
};

const Login: React.FC = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || "/";
  const isExpired =
    new URLSearchParams(location.search).get("expired") === "true";
  const isPasswordChanged =
    new URLSearchParams(location.search).get("password_changed") === "true";

  const loginMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await loginAccessTokenApiV1LoginAccessTokenPost({
        body: { username, password },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      if (data?.access_token) {
        login(data.access_token, data.refresh_token);
        navigate(from, { replace: true });
      }
    },
  });

  const signupMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await registerUserApiV1LoginSignupPost({
        body: { email: username, password },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("Account created. Please sign in.");
      setIsSignUp(false);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSignUp) {
      signupMutation.mutate();
    } else {
      loginMutation.mutate();
    }
  };

  const error = loginMutation.error || signupMutation.error;
  const isLoading = loginMutation.isPending || signupMutation.isPending;

  return (
    <AuthLayout
      title={isSignUp ? "Join MobiTrendz" : "Welcome back"}
      description={
        isSignUp
          ? "Create your account to get started"
          : "Sign in to access your dashboard"
      }
      footer={
        <Button
          variant="link"
          onClick={() => setIsSignUp(!isSignUp)}
          className="text-muted-foreground hover:text-foreground"
        >
          {isSignUp
            ? "Already have an account? Sign in"
            : "Don't have an account? Sign up"}
        </Button>
      }
    >
      <form onSubmit={handleSubmit} className="grid gap-4">
        {isExpired && !error && (
          <Alert variant="warning">
            <Clock />
            <AlertDescription>
              Token Expired, please login again.
            </AlertDescription>
          </Alert>
        )}
        {isPasswordChanged && !error && (
          <Alert variant="success">
            <CheckCircle2 />
            <AlertDescription>
              Password changed. Please sign in with your new password.
            </AlertDescription>
          </Alert>
        )}
        {error && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>
              <span>
                {loginErrorMessage(error)}
                {errorStatus(error) === 423 && (
                  <>
                    {" "}
                    <Link
                      to="/forgot-password"
                      className="font-medium underline underline-offset-4"
                    >
                      Reset your password
                    </Link>
                  </>
                )}
              </span>
            </AlertDescription>
          </Alert>
        )}
        <div className="grid gap-2">
          <Label htmlFor="email">Email Address</Label>
          <Input
            id="email"
            type="email"
            placeholder="name@example.com"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="email"
            required
          />
        </div>
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            {!isSignUp && (
              <Link
                to="/forgot-password"
                className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Forgot password?
              </Link>
            )}
          </div>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isSignUp ? "new-password" : "current-password"}
            required
          />
        </div>
        <Button type="submit" disabled={isLoading} className="mt-2 w-full">
          {isLoading && <Loader2 className="animate-spin" />}
          {isSignUp ? "Create Account" : "Sign In"}
        </Button>
      </form>
    </AuthLayout>
  );
};

export default Login;
