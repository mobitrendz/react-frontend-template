import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Clock, RefreshCw, AlertCircle, ShieldX } from "lucide-react";
import { cn } from "../../../lib/utils";
import { Alert, AlertDescription } from "../../ui/alert";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../../ui/empty";
import { PageHeader } from "../../ui/page-header";
import { DashboardReport } from "../../../types/dashboard";
import { useAuth, Role } from "../../../contexts/AuthContext";
import { readDashboardStatsApiV1DashboardStatsGet } from "../../../client/sdk.gen";
import MetricCard from "./MetricCard";
import ServerGauge from "./ServerGauge";
import ActivityTable from "./ActivityTable";

const SuperAdminDashboard: React.FC = () => {
  const { role, token } = useAuth();
  const [data, setData] = useState<DashboardReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());

  const isSuper = role === Role.SUPER;

  const fetchStats = useCallback(async () => {
    if (!isSuper || !token) return;

    try {
      setError(null);
      const response = await readDashboardStatsApiV1DashboardStatsGet();

      if (response.error) {
        if ((response.error as any).status === 403) {
          throw new Error("Access Denied: Super User permission required.");
        }
        throw new Error("Failed to fetch dashboard metrics.");
      }

      const result = response.data;
      if (!result) throw new Error("No data received from server.");

      setData(result as any);
      setLastRefreshed(new Date());
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [isSuper, token]);

  useEffect(() => {
    fetchStats();
    // 30 seconds polling
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / (3600 * 24));
    const hours = Math.floor((seconds % (3600 * 24)) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    const parts = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);

    return parts.length > 0 ? parts.join(" ") : `${seconds}s`;
  };

  if (!isSuper) {
    return (
      <Empty className="h-96 border">
        <EmptyHeader>
          <EmptyMedia variant="destructive">
            <ShieldX />
          </EmptyMedia>
          <EmptyTitle>Access Denied</EmptyTitle>
          <EmptyDescription>
            This secure console is reserved for Super User administrative
            actions. Your account does not have sufficient permissions to view
            this data.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        as="h2"
        title="System Intelligence"
        actions={
          <>
            <div className="hidden text-right sm:block">
              <div className="text-xs text-muted-foreground">Last Sync</div>
              <div className="flex items-center justify-end gap-1.5 text-sm font-medium text-foreground tabular-nums">
                <Clock className="size-3.5" />
                {lastRefreshed.toLocaleTimeString()}
              </div>
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={fetchStats}
              title="Force Refresh"
              aria-label="Refresh dashboard"
            >
              <RefreshCw className={cn(isLoading && "animate-spin")} />
            </Button>
          </>
        }
      >
        <div className="flex items-center gap-2 text-sm text-success">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-75 motion-reduce:hidden"></span>
            <span className="relative inline-flex size-2 rounded-full bg-success"></span>
          </span>
          Live Console Monitoring Active
        </div>
      </PageHeader>

      {error && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          title="Total Users"
          value={data?.users?.total_users || 0}
          icon="users"
          loading={isLoading && !data}
        />
        <MetricCard
          title="Active (24h)"
          value={data?.users?.active_users_24h || 0}
          icon="active"
          trend={12.5}
          loading={isLoading && !data}
        />
        <MetricCard
          title="New Registrations"
          value={data?.users?.new_registrations_24h || 0}
          icon="new"
          loading={isLoading && !data}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Server Fleet Health</CardTitle>
          <CardDescription>
            Real-time resource utilization metrics
          </CardDescription>
          {data?.server && (
            <CardAction>
              <Badge variant="primary">
                Uptime: {formatUptime(data.server.uptime_seconds)}
              </Badge>
            </CardAction>
          )}
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-3">
            <ServerGauge
              label="CPU Load"
              value={data?.server?.cpu_usage || 0}
              color="var(--chart-1)"
              loading={isLoading && !data}
            />
            <ServerGauge
              label="Memory Usage"
              value={data?.server?.memory_usage || 0}
              color="var(--chart-2)"
              loading={isLoading && !data}
            />
            <ServerGauge
              label="Disk Storage"
              value={data?.server?.disk_usage || 0}
              color="var(--chart-3)"
              loading={isLoading && !data}
            />
          </div>
        </CardContent>
      </Card>

      <ActivityTable
        endpoints={data?.activity?.top_endpoints || []}
        successRate={data?.activity?.success_rate || 0}
        failureRate={data?.activity?.failure_rate || 0}
        loading={isLoading && !data}
      />
    </div>
  );
};

export default SuperAdminDashboard;
