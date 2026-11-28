import { useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { motion } from "motion/react";
import { DashboardHero } from "./dashboard/DashboardHero";
import { Sidebar } from "./Sidebar";
import { Navbar } from "./Navbar";
import { ThemeProvider } from "./ThemeProvider";
import { useAuth } from "../context/AuthContext";

interface LayoutProps {
  role: "superadmin" | "admin" | "principal" | "hod" | "staff" | "student" | "parent";
}

export function Layout({ role }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center text-sm text-muted-foreground">Loading your account...</div>;
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user && role === "superadmin" && !user.platformAdmin) return <Navigate to={`/${user.role}`} replace />;
  if (user && role !== "superadmin" && user.platformAdmin) return <Navigate to="/superadmin" replace />;
  if (user && role !== "superadmin" && user.role !== role) return <Navigate to={`/${user.role}`} replace />;

  return (
    <ThemeProvider>
      <div className="flex h-screen overflow-hidden bg-background">
        <Sidebar
          role={role}
          isOpen={sidebarOpen}
          onToggle={() => setSidebarOpen(!sidebarOpen)}
        />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Navbar
            role={role}
            onMenuClick={() => setSidebarOpen(!sidebarOpen)}
          />
          <main className="flex-1 overflow-y-auto bg-background">
            <div className="mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-8">
              {location.pathname.replace(/\/$/, "") === `/${role}` && <DashboardHero role={role} />}
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
              >
                <Outlet />
              </motion.div>
            </div>
          </main>
        </div>
      </div>
    </ThemeProvider>
  );
}
