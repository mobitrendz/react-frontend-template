import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Users, Zap, ShieldAlert, AlertCircle, Loader2 } from "lucide-react";
import { AdminDashboardReport } from "../../../types/dashboard";
import { useAuth, Role } from "../../../contexts/AuthContext";
import { readAdminDashboardStatsApiV1AdminDashboardStatsGet } from "../../../client/sdk.gen";
import { extractApiError } from "../../../lib/error-handler";
import KPICard from "./KPICard";
import { Alert, AlertDescription } from "../../ui/alert";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../../ui/empty";
import { PageHeader } from "../../ui/page-header";
import EngagementChart from "./EngagementChart";
import UserLeaderboard from "./UserLeaderboard";

const AdminActivityDashboard: React.FC = () => {
  const { token, hasPermission } = useAuth();
  const isAdmin = hasPermission(Role.ADMIN);

  const {
    data: stats,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const response =
        await readAdminDashboardStatsApiV1AdminDashboardStatsGet();
      if (response.error) throw response.error;
      return response.data as AdminDashboardReport;
    },
    enabled: isAdmin && !!token,
  });

  if (!isAdmin) {
    return (
      <Empty className="h-[60vh] border">
        <EmptyHeader>
          <EmptyMedia variant="destructive">
            <ShieldAlert />
          </EmptyMedia>
          <EmptyTitle>Access Restricted</EmptyTitle>
          <EmptyDescription>
            The User Engagement Console is restricted to administrative
            personnel only.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <PageHeader
        as="h2"
        title="Platform Pulse"
        description="Growth & engagement analytics across the user base"
        actions={
          isLoading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-primary" />
              Live Syncing...
            </div>
          )
        }
      />

      {error && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{extractApiError(error)}</AlertDescription>
        </Alert>
      )}

      {/* KPI Section */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <KPICard
          title="User Base"
          value={stats?.total_regular_users || 0}
          icon={Users}
          tone="primary"
          loading={isLoading && !stats}
        />
        <KPICard
          title="Daily Velocity"
          value={stats?.total_activities_24h || 0}
          icon={Zap}
          tone="success"
          loading={isLoading && !stats}
        />
      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <EngagementChart
          data={stats?.daily_trends || []}
          loading={isLoading && !stats}
        />
        <UserLeaderboard
          users={stats?.top_active_users || []}
          loading={isLoading && !stats}
        />
      </div>
    </div>
  );
};

export default AdminActivityDashboard;
