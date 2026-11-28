import React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { EndpointStats } from "../../../types/dashboard";
import { chartTooltipStyle } from "../../../lib/chart";
import { Badge } from "../../ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card";
import { Skeleton } from "../../ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../ui/table";

interface ActivityTableProps {
  endpoints: EndpointStats[];
  successRate: number;
  failureRate: number;
  loading?: boolean;
}

const ActivityTable: React.FC<ActivityTableProps> = ({
  endpoints,
  successRate,
  failureRate,
  loading,
}) => {
  const chartData = [
    { name: "Success", value: successRate, color: "var(--success)" },
    { name: "Failure", value: failureRate, color: "var(--destructive)" },
  ];

  if (loading) {
    return <Skeleton className="h-64 rounded-xl" />;
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle>Request Success Ratio</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center">
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  itemStyle={{ color: "var(--popover-foreground)" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 flex gap-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-success" />
              Success {successRate}%
            </div>
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-destructive" />
              Failure {failureRate}%
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Hot Endpoints</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-0">Method</TableHead>
                <TableHead>Path</TableHead>
                <TableHead className="pr-0 text-right">Hit Count</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {endpoints.map((ep, idx) => (
                <TableRow key={idx}>
                  <TableCell className="pl-0">
                    <Badge
                      variant={
                        ep.method === "GET"
                          ? "success"
                          : ep.method === "POST"
                            ? "info"
                            : "warning"
                      }
                    >
                      {ep.method}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-foreground">
                    {ep.path}
                  </TableCell>
                  <TableCell className="pr-0 text-right font-medium tabular-nums">
                    {ep.count?.toLocaleString() ?? 0}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default React.memo(ActivityTable);
