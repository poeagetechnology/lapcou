import { useEffect, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { Sparkles } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const roleTitle: Record<string, string> = {
  superadmin: "Super Admin",
  admin: "Institution Admin",
  principal: "Institution Admin",
  hod: "Branch Admin",
  staff: "Instructor",
  student: "Student",
  parent: "Parent",
};

function greeting(date: Date) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function DashboardHero({ role }: { role: string }) {
  const { user } = useAuth();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const name = user?.name?.split(" ")[0] || roleTitle[role];

  return (
    <motion.section
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="relative mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-neutral-900 via-neutral-900 to-primary p-6 text-white shadow-lg sm:p-8"
    >
      <motion.div
        aria-hidden
        className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-primary/40 blur-2xl"
        animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.8, 0.5] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="absolute -bottom-16 right-32 h-40 w-40 rounded-full bg-secondary/40 blur-2xl"
        animate={{ y: [0, -14, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      />
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-secondary" />
            {roleTitle[role]} workspace
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
            {greeting(now)}, {name}
          </h2>
          <p className="mt-1 text-sm text-white/70">
            {now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <div className="text-right">
          <p className="text-4xl font-bold tabular-nums">
            {now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
          </p>
          <p className="text-xs uppercase tracking-widest text-white/60">Lapcou · Poeage Group</p>
        </div>
      </div>
    </motion.section>
  );
}

export function CountUp({ value }: { value: number }) {
  const motionValue = useMotionValue(0);
  const rounded = useTransform(motionValue, (latest) => Math.round(latest).toLocaleString());

  useEffect(() => {
    const controls = animate(motionValue, value, { duration: 1.1, ease: "easeOut" });
    return () => controls.stop();
  }, [motionValue, value]);

  return <motion.span>{rounded}</motion.span>;
}
