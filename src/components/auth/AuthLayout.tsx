import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../ui/card";

interface AuthLayoutProps {
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/** Centered card shared by the sign-in, forgot-password and reset pages. */
const AuthLayout = ({
  title,
  description,
  children,
  footer,
}: AuthLayoutProps) => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-muted/40 p-6">
    <div className="flex items-center gap-2 font-semibold text-foreground">
      <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <ShieldCheck className="size-4" />
      </span>
      MobiTrendz
    </div>
    <Card className="w-full max-w-sm">
      <CardHeader className="text-center">
        <CardTitle className="text-xl">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
      {footer && (
        <CardFooter className="flex-col gap-2 justify-center">
          {footer}
        </CardFooter>
      )}
    </Card>
  </div>
);

export const BackToSignIn = () => (
  <Link
    to="/login"
    className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
  >
    Back to sign in
  </Link>
);

export default AuthLayout;
