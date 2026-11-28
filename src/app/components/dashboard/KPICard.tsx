import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";
import { motion } from "motion/react";
import { CountUp } from "./DashboardHero";

interface KPICardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color?: "primary" | "secondary" | "accent" | "warning";
}

const colorConfig = {
  primary: { tile: "from-primary to-primary/70", bar: "bg-primary", glow: "bg-primary/10" },
  secondary: { tile: "from-secondary to-secondary/70", bar: "bg-secondary", glow: "bg-secondary/10" },
  accent: { tile: "from-accent to-accent/70", bar: "bg-accent", glow: "bg-accent/10" },
  warning: { tile: "from-amber-500 to-amber-400", bar: "bg-amber-500", glow: "bg-amber-500/10" },
};

export function KPICard({
  title,
  value,
  icon: Icon,
  trend,
  color = "primary",
}: KPICardProps) {
  const palette = colorConfig[color];
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-lg"
    >
      <div className={`absolute inset-x-0 top-0 h-1 ${palette.bar}`} />
      <div className={`absolute -right-8 -top-8 h-28 w-28 rounded-full ${palette.glow} transition-transform duration-500 group-hover:scale-125`} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="mb-2 text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-3xl font-bold tracking-tight tabular-nums">
            {typeof value === "number" ? <CountUp value={value} /> : value}
          </p>
          {trend && (
            <div className="mt-2 flex items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 text-xs font-medium ${
                  trend.isPositive ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"
                }`}
              >
                {trend.isPositive ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5" />
                )}
                {Math.abs(trend.value)}%
              </span>
              <span className="text-xs text-muted-foreground">vs last month</span>
            </div>
          )}
        </div>
        <div
          className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${palette.tile}`}
        >
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </motion.div>
  );
}
