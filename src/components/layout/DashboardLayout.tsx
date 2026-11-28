import { ReactNode, useState } from "react";
import Sidebar from "./Sidebar";
import { UserPublic } from "../../client/types.gen";
import { Menu } from "lucide-react";
import { Button } from "../ui/button";

interface DashboardLayoutProps {
  children: ReactNode;
  currentUser: UserPublic | null;
  onLogout: () => void;
  activeView: "admin" | "user";
  onViewChange: (view: "admin" | "user") => void;
}

const DashboardLayout = ({
  children,
  currentUser,
  onLogout,
  activeView,
  onViewChange,
}: DashboardLayoutProps) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen overflow-hidden bg-background">
      <Sidebar
        userRole={currentUser?.role as any}
        userName={currentUser?.full_name || currentUser?.email}
        onLogout={onLogout}
        activeView={activeView}
        onViewChange={onViewChange}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Mobile Header */}
        <header className="flex h-[var(--header-height)] shrink-0 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur lg:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Open navigation"
            className="-ml-2"
          >
            <Menu className="size-5" />
          </Button>
          <div className="font-semibold text-foreground">MobiTrendz</div>
        </header>

        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8 md:py-8">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
