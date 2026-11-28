import { useState } from "react";
import { AlertCircle, TriangleAlert, Lock } from "lucide-react";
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
import { UserPublic } from "../../client/types.gen";
import { loginAccessTokenApiV1LoginAccessTokenPost } from "../../client/sdk.gen";

interface DeleteUserConfirmModalProps {
  userToDelete: UserPublic;
  currentUserEmail: string;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const DeleteUserConfirmModal = ({
  userToDelete,
  currentUserEmail,
  isDeleting,
  onClose,
  onConfirm,
}: DeleteUserConfirmModalProps) => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const handleVerifyAndConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsVerifying(true);

    try {
      // Verify current user's password by attempting to get a token
      const response = await loginAccessTokenApiV1LoginAccessTokenPost({
        body: {
          username: currentUserEmail,
          password: password,
        },
      });

      if (response.data?.access_token) {
        onConfirm();
      } else {
        setError("Incorrect password. Please try again.");
      }
    } catch (err) {
      setError("Invalid credentials. Password verification failed.");
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <TriangleAlert className="size-5" />
            Confirm Deletion
          </DialogTitle>
          <DialogDescription>
            You are about to permanently delete{" "}
            <span className="font-medium text-foreground">
              {userToDelete.email}
            </span>
            . This action cannot be undone. Please enter your password to
            confirm this sensitive operation.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleVerifyAndConfirm} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="delete-confirm-password">
              <Lock />
              Your Password
            </Label>
            <Input
              id="delete-confirm-password"
              type="password"
              placeholder="Enter your current password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              aria-invalid={error ? true : undefined}
              required
              autoFocus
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
            <Button
              type="submit"
              variant="destructive"
              disabled={isVerifying || isDeleting}
            >
              {isVerifying || isDeleting ? "Processing..." : "Confirm Delete"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default DeleteUserConfirmModal;
