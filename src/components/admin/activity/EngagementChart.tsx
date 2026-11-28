import React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { DailyTrend } from "../../../types/dashboard";
import { TrendingUp } from "lucide-react";
import { chartAxisTick, chartTooltipStyle } from "../../../lib/chart";
import {
  Card,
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
import { Skeleton } from "../../ui/skeleton";

interface EngagementChartProps {
  data: DailyTrend[];
  loading?: boolean;
}

const EngagementChart: React.FC<EngagementChartProps> = ({ data, loading }) => {
  if (loading) {
    return <Skeleton className="h-80 rounded-xl" />;
  }

  if (data.length === 0) {
    return (
      <Empty className="h-80 border">
        <EmptyHeader>
          <EmptyMedia>
            <TrendingUp />
          </EmptyMedia>
          <EmptyTitle>No Recent Activity</EmptyTitle>
          <EmptyDescription>
            There hasn't been enough activity in the last 7 days to generate a
            trend report.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Engagement Velocity</CardTitle>
        <CardDescription>
          Daily user interactions over the last 7 days
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--chart-1)"
                    stopOpacity={0.3}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--chart-1)"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--border)"
              />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tick={chartAxisTick}
                dy={10}
              />
              <YAxis axisLine={false} tickLine={false} tick={chartAxisTick} />
              <Tooltip
                contentStyle={chartTooltipStyle}
                itemStyle={{ color: "var(--chart-1)", fontWeight: 600 }}
                labelStyle={{
                  color: "var(--popover-foreground)",
                  marginBottom: "4px",
                  fontWeight: 600,
                }}
              />
              <Area
                type="monotone"
                dataKey="count"
                stroke="var(--chart-1)"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorCount)"
                animationDuration={1500}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};

export default React.memo(EngagementChart);
