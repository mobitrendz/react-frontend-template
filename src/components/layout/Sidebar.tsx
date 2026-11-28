import {
  LayoutDashboard,
  User,
  Users,
  CheckSquare,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import { Role, useAuth } from "../../contexts/AuthContext";
import { ThemeToggle, ThemeToggleCompact } from "../ThemeToggle";
import { cn } from "../../lib/utils";

interface SidebarProps {
  userRole?: string;
  userName?: string;
  onLogout: () => void;
  activeView?: "admin" | "user";
  onViewChange?: (view: "admin" | "user") => void;
  isOpen?: boolean;
  onClose?: () => void;
}

const Sidebar = ({
  userRole,
  userName,
  onLogout,
  activeView,
  onViewChange,
  isOpen,
  onClose,
}: SidebarProps) => {
  const location = useLocation();
  const { hasPermission } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const navItems = [
    {
      name:
        userRole?.toUpperCase() === Role.SUPER
          ? "Super User Control Center"
          : "Dashboard",
      icon: LayoutDashboard,
      path: "/",
      view: (userRole?.toUpperCase() === Role.SUPER ||
      userRole?.toUpperCase() === Role.ADMIN
        ? "admin"
        : "user") as "admin" | "user",
      roles: [Role.USER, Role.ADMIN, Role.SUPER],
    },
    {
      name: "Identity & Access",
      icon: Users,
      path: "/users",
      view: "admin" as const,
      roles: [Role.ADMIN, Role.SUPER],
    },
    {
      name: "My Profile",
      icon: User,
      path: "/profile",
      roles: [Role.USER, Role.ADMIN, Role.SUPER],
    },
  ];

  const filteredItems = navItems.filter((item) =>
    item.roles.some((role) => hasPermission(role)),
  );

  const showLabels = !isCollapsed || isOpen;
  const sidebarClasses = cn(
    "fixed inset-y-0 left-0 z-50 flex w-[var(--sidebar-width)] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all duration-300 ease-in-out lg:relative lg:translate-x-0",
    isOpen ? "translate-x-0" : "-translate-x-full",
    isCollapsed ? "lg:w-20" : "lg:w-[var(--sidebar-width)]",
  );
  const itemClasses =
    "flex h-9 w-full items-center gap-3 rounded-md px-3 text-sm transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-4 [&_svg]:shrink-0";

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
          aria-hidden="true"
          onClick={onClose}
        />
      )}

      <aside className={sidebarClasses} aria-label="Main navigation">
        {/* Logo Area */}
        <div className="flex h-[var(--header-height)] items-center border-b border-sidebar-border px-5">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary">
              <ShieldCheck className="size-4 text-primary-foreground" />
            </div>
            {showLabels && (
              <span className="font-semibold whitespace-nowrap text-foreground">
                MobiTrendz
              </span>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
          {filteredItems.map((item) => {
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => {
                  if (item.view && onViewChange) {
                    onViewChange(item.view);
                  }
                  if (onClose) onClose();
                }}
                aria-current={isActive ? "page" : undefined}
                title={showLabels ? undefined : item.name}
                className={cn(
                  itemClasses,
                  isActive
                    ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground [&_svg]:text-primary"
                    : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )}
              >
                <item.icon aria-hidden="true" />
                {showLabels ? (
                  <span>{item.name}</span>
                ) : (
                  <span className="sr-only">{item.name}</span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Info & Actions */}
        <div className="space-y-0.5 border-t border-sidebar-border p-3">
          <div className="px-3 py-2">
            {isCollapsed && !isOpen ? <ThemeToggleCompact /> : <ThemeToggle />}
          </div>

          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            aria-label={isCollapsed ? "Expand sidebar" : undefined}
            className={cn(
              itemClasses,
              "hidden text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground lg:flex",
            )}
          >
            {isCollapsed ? (
              <ChevronRight aria-hidden="true" />
            ) : (
              <ChevronLeft aria-hidden="true" />
            )}
            {!isCollapsed && <span>Collapse Sidebar</span>}
          </button>

          <button
            onClick={onLogout}
            aria-label={showLabels ? undefined : "Sign Out"}
            className={cn(
              itemClasses,
              "text-muted-foreground hover:bg-destructive/10 hover:text-destructive",
            )}
          >
            <LogOut aria-hidden="true" />
            {showLabels && <span>Sign Out</span>}
          </button>

          {showLabels && (
            <div className="mt-3 flex items-center gap-3 rounded-lg border border-sidebar-border bg-background/60 p-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                {userName?.charAt(0).toUpperCase() || "U"}
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium text-foreground">
                  {userName}
                </span>
                <span className="text-xs text-muted-foreground capitalize">
                  {userRole}
                </span>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
