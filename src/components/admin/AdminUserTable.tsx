import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  UserMinus,
  Mail,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  RefreshCw,
} from "lucide-react";
import { UserPublic } from "../../client/types.gen";
import { readUsersApiV1UsersGet } from "../../client/sdk.gen";
import { Role, useAuth } from "../../contexts/AuthContext";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";
import { NativeSelect } from "../ui/native-select";
import { RoleBadge } from "../ui/role-badge";
import { cn } from "../../lib/utils";

type SortField = "full_name" | "created_at" | "role" | "is_active";

interface AdminUserTableProps {
  currentUser: UserPublic | null;
  onToggleStatus: (user: UserPublic) => Promise<void>;
  onDeleteUser: (user: UserPublic) => Promise<void>;
}

/** Column header that sorts the table; announces the sort to screen readers. */
const SortableHead = ({
  field,
  sortField,
  sortDirection,
  onSort,
  children,
}: {
  field: SortField;
  sortField: SortField;
  sortDirection: "asc" | "desc";
  onSort: (field: SortField) => void;
  children: React.ReactNode;
}) => {
  const active = sortField === field;
  const Icon = !active
    ? ArrowUpDown
    : sortDirection === "asc"
      ? ArrowUp
      : ArrowDown;
  return (
    <TableHead
      aria-sort={
        active
          ? sortDirection === "asc"
            ? "ascending"
            : "descending"
          : undefined
      }
    >
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onSort(field)}
        className="-ml-3 text-xs text-muted-foreground"
      >
        {children}
        <Icon className={cn("size-3", active && "text-primary")} />
      </Button>
    </TableHead>
  );
};

const AdminUserTable = ({
  currentUser,
  onToggleStatus,
  onDeleteUser,
}: AdminUserTableProps) => {
  const { role: currentUserRole } = useAuth();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const {
    data: usersData,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["users", currentPage, pageSize],
    queryFn: async () => {
      const response = await readUsersApiV1UsersGet({
        query: { page: currentPage, size: pageSize },
      });
      if (response.error) throw response.error;
      return response.data;
    },
  });

  // GET /users/ returns a Page: { items, total, page, size, pages }
  const users: UserPublic[] = usersData?.items ?? [];
  const totalUsers = usersData?.total ?? 0;
  const totalPages = Math.max(usersData?.pages ?? 1, 1);

  // After a delete or refresh the list may have fewer pages than the one
  // being viewed (e.g. the last user on the last page was deleted).
  useEffect(() => {
    if (usersData && currentPage > totalPages) setCurrentPage(totalPages);
  }, [usersData, currentPage, totalPages]);

  // Mirrors the backend's can_manage(): SUPER manages everyone, ADMIN manages
  // only regular users. Nobody may delete themselves or change their own role
  // or active status from this table.
  const canManageUser = (targetUser: UserPublic) => {
    if (targetUser.id === currentUser?.id) return false;
    if (currentUserRole === Role.SUPER) return true;
    if (currentUserRole === Role.ADMIN) {
      return targetUser.role?.toUpperCase() === Role.USER;
    }
    return false;
  };

  const filteredUsers = users
    .filter((user: UserPublic) => {
      const matchesSearch =
        user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesRole = roleFilter === "all" || user.role === roleFilter;

      if (user.id === currentUser?.id) return false;

      if (currentUserRole === Role.ADMIN) {
        const targetRole = user.role?.toUpperCase();
        if (targetRole === Role.SUPER) return false;
      }

      return matchesSearch && matchesRole;
    })
    .sort((a: UserPublic, b: UserPublic) => {
      const direction = sortDirection === "asc" ? 1 : -1;

      if (sortField === "full_name") {
        const nameA = a.full_name || "";
        const nameB = b.full_name || "";
        return nameA.localeCompare(nameB) * direction;
      }

      if (sortField === "created_at") {
        const dateA = new Date(a.created_at || 0).getTime();
        const dateB = new Date(b.created_at || 0).getTime();
        return (dateA - dateB) * direction;
      }

      if (sortField === "role") {
        const roleA = a.role || "";
        const roleB = b.role || "";
        return roleA.localeCompare(roleB) * direction;
      }

      if (sortField === "is_active") {
        const statusA = a.is_active ? 1 : 0;
        const statusB = b.is_active ? 1 : 0;
        return (statusA - statusB) * direction;
      }

      return a.id.localeCompare(b.id);
    });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const sortProps = { sortField, sortDirection, onSort: handleSort };

  return (
    <Card className="gap-0 py-0">
      <div className="space-y-4 border-b p-6">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="grid gap-1">
            <h2 className="text-lg font-semibold text-foreground">
              User Directory
            </h2>
            <p className="text-sm text-muted-foreground">
              Manage platform access and security roles
            </p>
          </div>
          <div className="flex gap-2">
            <Badge variant="success">
              {filteredUsers.filter((u: UserPublic) => u.is_active).length}{" "}
              Active
            </Badge>
            <Badge variant="primary">{filteredUsers.length} Visible</Badge>
          </div>
        </div>

        <div className="flex flex-col gap-2 md:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search by name or email..."
              aria-label="Search users"
              className="pl-9"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <NativeSelect
            data-testid="role-filter"
            aria-label="Filter by role"
            wrapperClassName="md:w-44"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="all">All Roles</option>
            {currentUserRole === Role.SUPER && (
              <option value="super">Super Admins</option>
            )}
            <option value="admin">Admins</option>
            <option value="user">Users</option>
          </NativeSelect>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            disabled={isFetching}
            title="Refresh Users"
            aria-label="Refresh users"
          >
            <RefreshCw className={cn(isFetching && "animate-spin")} />
          </Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <SortableHead field="full_name" {...sortProps}>
              User Details
            </SortableHead>
            <SortableHead field="role" {...sortProps}>
              Security Role
            </SortableHead>
            <SortableHead field="is_active" {...sortProps}>
              System Status
            </SortableHead>
            <SortableHead field="created_at" {...sortProps}>
              Registration
            </SortableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={5} className="py-20 text-center">
                <div className="flex flex-col items-center gap-3 text-muted-foreground">
                  <Loader2 className="size-8 animate-spin text-primary" />
                  <p className="text-sm">Synchronizing User Data...</p>
                </div>
              </TableCell>
            </TableRow>
          ) : filteredUsers.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={5} className="py-20 text-center">
                <p className="font-medium text-foreground">No users found</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Try adjusting your search or filters
                </p>
              </TableCell>
            </TableRow>
          ) : (
            filteredUsers.map((user: UserPublic) => (
              <TableRow key={user.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {user.full_name?.charAt(0) ||
                        user.email.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex min-w-0 flex-col">
                      <span className="font-medium text-foreground">
                        {user.full_name || "Anonymous User"}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Mail className="size-3" />
                        {user.email}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <RoleBadge role={user.role} />
                </TableCell>
                <TableCell>
                  {canManageUser(user) ? (
                    <NativeSelect
                      aria-label={`Status for ${user.email}`}
                      wrapperClassName="w-32"
                      className={cn(
                        "h-8 font-medium",
                        user.is_active ? "text-success" : "text-destructive",
                      )}
                      value={user.is_active ? "active" : "inactive"}
                      onChange={(e) => {
                        const newValue = e.target.value === "active";
                        if (newValue !== user.is_active) {
                          onToggleStatus(user);
                        }
                      }}
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </NativeSelect>
                  ) : (
                    <Badge variant={user.is_active ? "success" : "danger"}>
                      <span className="size-1.5 rounded-full bg-current" />
                      {user.is_active ? "Active" : "Inactive"}
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="size-3.5" />
                    {user.created_at
                      ? new Date(user.created_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "N/A"}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onDeleteUser(user)}
                    disabled={!canManageUser(user)}
                    aria-label={`Delete ${user.email}`}
                    title="Delete User"
                    className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <UserMinus />
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {totalUsers > pageSize && (
        <div className="flex flex-col items-center justify-between gap-4 border-t px-6 py-4 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            Showing{" "}
            <span className="font-medium text-foreground">
              {(currentPage - 1) * pageSize + 1}
            </span>{" "}
            to{" "}
            <span className="font-medium text-foreground">
              {Math.min(currentPage * pageSize, totalUsers)}
            </span>{" "}
            of <span className="font-medium text-foreground">{totalUsers}</span>{" "}
            Records
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              aria-label="Previous page"
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() =>
                setCurrentPage((prev) => Math.min(totalPages, prev + 1))
              }
              disabled={currentPage === totalPages}
              aria-label="Next page"
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
};

export default AdminUserTable;
