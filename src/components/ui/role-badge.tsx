import { Shield } from "lucide-react";
import type { UserRole } from "../../client/types.gen";
import { Badge } from "./badge";

const roleVariant = {
  super: "warning",
  admin: "primary",
  user: "secondary",
} as const;

/** The user's role as a badge: super (amber), admin (primary), user (grey). */
function RoleBadge({ role }: { role?: UserRole | string | null }) {
  const key = (role ?? "user").toLowerCase() as keyof typeof roleVariant;
  return (
    <Badge variant={roleVariant[key] ?? "secondary"} className="capitalize">
      <Shield />
      {role}
    </Badge>
  );
}

export { RoleBadge };
