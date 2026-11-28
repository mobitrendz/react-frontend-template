import { AlertCircle, Shield, Lock, User, Mail } from "lucide-react";
import { Alert, AlertDescription } from "../ui/alert";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

interface CreateAdminFormProps {
  email: string;
  fullName: string;
  isSubmitting: boolean;
  isSuper: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onEmailChange: (val: string) => void;
  onPasswordChange: (val: string) => void;
  onFullNameChange: (val: string) => void;
}

const CreateAdminForm = ({
  email,
  fullName,
  isSubmitting,
  isSuper,
  error,
  onClose,
  onSubmit,
  onEmailChange,
  onPasswordChange,
  onFullNameChange,
}: CreateAdminFormProps) => {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="size-5 text-primary" />
            {isSuper ? "New Admin User" : "New System User"}
          </DialogTitle>
          <DialogDescription>
            {isSuper
              ? "Create an account with administrator access."
              : "Create a regular user account."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="grid gap-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="full-name">
                <User />
                Full Name
              </Label>
              <Input
                id="full-name"
                type="text"
                placeholder="e.g. Sarah Connor"
                value={fullName}
                onChange={(e) => onFullNameChange(e.target.value)}
                autoComplete="off"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="admin-email">
                <Mail />
                Email Address
              </Label>
              <Input
                id="admin-email"
                type="email"
                placeholder="user@example.com"
                value={email}
                onChange={(e) => onEmailChange(e.target.value)}
                autoComplete="off"
                required
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="admin-password">
              <Lock />
              Temporary Password
            </Label>
            <Input
              id="admin-password"
              type="password"
              placeholder="Min. 8 characters"
              onChange={(e) => onPasswordChange(e.target.value)}
              autoComplete="new-password"
              required
            />
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? "Provisioning..."
                : isSuper
                  ? "Create Admin Account"
                  : "Create User Account"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateAdminForm;
