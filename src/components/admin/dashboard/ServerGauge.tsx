import React from "react";
import { motion } from "framer-motion";
import { Skeleton } from "../../ui/skeleton";

interface ServerGaugeProps {
  label: string;
  value: number; // 0 to 100
  /** Any CSS color; use a chart token such as "var(--chart-1)". */
  color: string;
  loading?: boolean;
}

const ServerGauge: React.FC<ServerGaugeProps> = ({
  label,
  value,
  color,
  loading,
}) => {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  if (loading) {
    return (
      <div className="flex flex-col items-center p-4">
        <Skeleton className="size-24 rounded-full" />
        <Skeleton className="mt-4 h-4 w-16" />
      </div>
    );
  }

  return (
    <div
      className="flex flex-col items-center"
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
    >
      <div className="relative w-24 h-24">
        {/* Background track */}
        <svg className="size-full -rotate-90" aria-hidden="true">
          <circle
            cx="48"
            cy="48"
            r={radius}
            stroke="currentColor"
            strokeWidth="8"
            fill="transparent"
            className="text-muted"
          />
          {/* Progress circle */}
          <motion.circle
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1, ease: "easeOut" }}
            cx="48"
            cy="48"
            r={radius}
            stroke={color}
            strokeWidth="8"
            fill="transparent"
            strokeDasharray={circumference}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xl font-semibold text-foreground tabular-nums">
            {Math.round(value)}%
          </span>
        </div>
      </div>
      <span className="mt-4 text-sm text-muted-foreground">{label}</span>
    </div>
  );
};

export default React.memo(ServerGauge);
