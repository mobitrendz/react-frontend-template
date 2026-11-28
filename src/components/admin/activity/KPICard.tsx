import React from "react";
import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";
import { cn } from "../../../lib/utils";
import { Card } from "../../ui/card";
import { Skeleton } from "../../ui/skeleton";

export type KPITone = "primary" | "success" | "warning" | "info";

const toneClasses: Record<KPITone, string> = {
  primary: "bg-primary/10 text-primary",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  info: "bg-info/10 text-info",
};

interface KPICardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  tone?: KPITone;
  loading?: boolean;
}

const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  icon: Icon,
  tone = "primary",
  loading,
}) => {
  if (loading) {
    return (
      <Card className="gap-3 p-6">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-9 w-32" />
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <Card className="flex-row items-center gap-4 p-6">
        <div className={cn("rounded-lg p-3", toneClasses[tone])}>
          <Icon className="size-6" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="text-3xl font-semibold tracking-tight text-foreground tabular-nums">
            {typeof value === "number" ? value.toLocaleString() : (value ?? 0)}
          </p>
        </div>
      </Card>
    </motion.div>
  );
};

export default React.memo(KPICard);
