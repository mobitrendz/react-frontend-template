import React from "react";
import {
  TrendingUp,
  TrendingDown,
  Users,
  Activity,
  UserPlus,
} from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "../../../lib/utils";
import { Card } from "../../ui/card";
import { Skeleton } from "../../ui/skeleton";

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: "users" | "active" | "new";
  trend?: number;
  loading?: boolean;
}

const icons = {
  users: { Icon: Users, tone: "bg-primary/10 text-primary" },
  active: { Icon: Activity, tone: "bg-success/10 text-success" },
  new: { Icon: UserPlus, tone: "bg-warning/10 text-warning" },
};

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  icon,
  trend,
  loading,
}) => {
  if (loading) {
    return (
      <Card className="gap-3 p-6">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-32" />
      </Card>
    );
  }

  const { Icon, tone } = icons[icon];

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="gap-4 p-6">
        <div className="flex items-center gap-3">
          <div className={cn("rounded-lg p-2.5", tone)}>
            <Icon className="size-5" />
          </div>
          <h3 className="text-sm text-muted-foreground">{title}</h3>
        </div>

        <div className="flex items-end justify-between">
          <div className="text-3xl font-semibold tracking-tight text-foreground tabular-nums">
            {typeof value === "number" ? value.toLocaleString() : (value ?? 0)}
          </div>
          {trend !== undefined && (
            <div
              className={cn(
                "flex items-center gap-1 text-sm font-medium",
                trend >= 0 ? "text-success" : "text-destructive",
              )}
            >
              {trend >= 0 ? (
                <TrendingUp className="size-4" />
              ) : (
                <TrendingDown className="size-4" />
              )}
              {Math.abs(trend)}%
            </div>
          )}
        </div>
      </Card>
    </motion.div>
  );
};

export default React.memo(MetricCard);
