import { useState } from "react";
import { useNavigate, Link } from "react-router";
import {
  GraduationCap,
  Lock,
  Mail,
  ArrowRight,
  Zap,
  Shield,
  Users,
  BookOpen,
  Building2,
  Sparkles,
  House,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { FirebaseError } from "firebase/app";
import { useAuth } from "../../context/AuthContext";
import type { UserRole } from "../../context/AuthContext";
import { isFirebaseConfigured } from "../../lib/firebase";
import logoFull from "../../../logo/1.png";
import logoDark from "../../../logo/2.png";

interface RoleConfig {
  value: string;
  label: string;
  icon: LucideIcon;
  path: string;
}

const roles: RoleConfig[] = [
  { value: "admin", label: "Super Admin", icon: Shield, path: "/superadmin" },
  { value: "principal", label: "Institution Admin", icon: GraduationCap, path: "/principal" },
  { value: "hod", label: "Branch Admin", icon: Building2, path: "/hod" },
  { value: "staff", label: "Instructor", icon: Users, path: "/staff" },
  { value: "student", label: "Student", icon: BookOpen, path: "/student" },
  { value: "parent", label: "Parent", icon: House, path: "/parent" },
];

const features = [
  { icon: Shield, label: "Role-based, tenant-isolated access" },
  { icon: Users, label: "Learner, instructor, and admin portals" },
  { icon: Sparkles, label: "Course delivery and progress tracking" },
];

export function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const selectedRoleData = roles.find((r) => r.value === selectedRole)!;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    try {
      const role = roles.find((r) => r.value === selectedRole);
      if (role) {
        await login(
          email.trim(),
          password,
          selectedRole,
        );
        navigate(role.path);
      }
    } catch (error) {
      if (
        error instanceof FirebaseError &&
        ["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found"].includes(error.code)
      ) {
        setError("Email or password is incorrect. Check your details or use Forgot password.");
      } else {
        setError(error instanceof Error ? error.message : "Unable to sign in.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-background overflow-hidden">
      <div className="hidden lg:flex flex-col justify-between w-[45%] relative p-12 overflow-hidden bg-sidebar">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:48px_48px]" />

        <div className="relative z-10">
          <img src={logoDark} alt="Lapcou e-learning" className="h-16 w-auto" />
        </div>

        <div className="relative z-10 space-y-8 max-w-md">
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedRole}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
            >
              <div className="w-12 h-12 rounded-lg bg-white/10 flex items-center justify-center mb-6 ring-1 ring-white/15">
                <selectedRoleData.icon className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-3xl font-semibold text-white leading-tight mb-3">
                {selectedRoleData.label} portal
              </h2>
              <p className="text-slate-300 text-base leading-relaxed">
                Sign in to manage courses, learners, and institution operations
                from a single secure workspace.
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="space-y-3 border-t border-white/10 pt-6">
            {features.map((f) => (
              <div key={f.label} className="flex items-center gap-3 text-slate-300">
                <f.icon className="w-4 h-4 text-indigo-400" />
                <span className="text-sm">{f.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10">
          <p className="text-slate-400 text-xs">
            &copy; 2026 Lapcou. All rights reserved.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 bg-background">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-md bg-card border border-border rounded-xl shadow-sm p-8"
        >
          <div className="lg:hidden mb-6">
            <img src={logoFull} alt="Lapcou e-learning" className="h-12 w-auto" />
          </div>

          <div className="mb-6">
            <h2 className="text-2xl font-semibold text-foreground">Sign in</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Select your role and enter your credentials to continue.
            </p>
          </div>

          <div className="mb-6">
            <p className="text-sm font-medium text-foreground mb-2">Role</p>
            <div className="grid grid-cols-3 gap-2">
              {roles.map((role) => {
                const RoleIcon = role.icon;
                const isSelected = selectedRole === role.value;
                return (
                  <button
                    key={role.value}
                    type="button"
                    onClick={() => setSelectedRole(role.value as UserRole)}
                    disabled={isLoading}
                    aria-pressed={isSelected}
                    className={`flex flex-col items-center gap-1.5 px-2 py-3 rounded-md border transition-colors ${
                      isSelected
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <RoleIcon className="w-5 h-5" />
                    <span className="text-xs font-medium leading-tight text-center">
                      {role.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
              >
                {error}
              </div>
            )}
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="text-sm font-medium">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  disabled={isLoading}
                  required
                  className="w-full pl-9 pr-3 py-2.5 rounded-md border border-input bg-input-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary disabled:opacity-50 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="text-sm font-medium">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  disabled={isLoading}
                  required
                  className="w-full pl-9 pr-3 py-2.5 rounded-md border border-input bg-input-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary disabled:opacity-50 transition-all"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input type="checkbox" className="rounded accent-primary" />
                <span className="text-muted-foreground text-sm font-normal">Remember me</span>
              </label>
              <Link
                to="/forgot-password"
                className="text-primary hover:underline font-medium text-sm"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-md font-medium text-primary-foreground bg-primary hover:bg-primary/90 disabled:opacity-60 transition-colors"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Sign in as {selectedRoleData.label}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {!isFirebaseConfigured && (
            <p className="mt-6 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
              Sign-in is unavailable until Firebase is configured.
            </p>
          )}

          <p className="text-center text-sm text-muted-foreground mt-6">
            Don&apos;t have an account?{" "}
            <Link to="/register" className="text-primary hover:underline font-semibold">
              Register here
            </Link>
          </p>
          <p className="text-center text-sm text-muted-foreground mt-2">
            Want to join an institution?{" "}
            <Link to="/apply" className="text-primary hover:underline font-semibold">
              Apply for admission
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
