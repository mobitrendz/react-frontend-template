import React from "react";
import { TopUser } from "../../../types/dashboard";
import { Trophy, User } from "lucide-react";
import { cn } from "../../../lib/utils";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../ui/card";
import { Skeleton } from "../../ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../ui/table";

interface UserLeaderboardProps {
  users: TopUser[];
  loading?: boolean;
}

const UserLeaderboard: React.FC<UserLeaderboardProps> = ({
  users,
  loading,
}) => {
  if (loading) {
    return <Skeleton className="h-80 rounded-xl" />;
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg">User Power Rankings</CardTitle>
        <CardDescription>
          Top contributors based on platform interaction
        </CardDescription>
        <CardAction>
          <div className="rounded-lg bg-warning/10 p-2.5 text-warning">
            <Trophy className="size-5" />
          </div>
        </CardAction>
      </CardHeader>
      <CardContent className="flex-1">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-16 pl-0">Rank</TableHead>
              <TableHead>User</TableHead>
              <TableHead className="pr-0 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u, idx) => (
              <TableRow key={u.email}>
                <TableCell className="pl-0">
                  <span
                    className={cn(
                      "flex size-7 items-center justify-center rounded-md text-xs font-semibold tabular-nums",
                      idx === 0
                        ? "bg-warning text-warning-foreground"
                        : idx < 3
                          ? "bg-warning/10 text-warning"
                          : "bg-muted text-muted-foreground",
                    )}
                  >
                    {idx + 1}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <User className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {u.full_name || "Anonymous"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {u.email}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="pr-0 text-right font-semibold text-primary tabular-nums">
                  {u.count?.toLocaleString() ?? 0}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default React.memo(UserLeaderboard);
