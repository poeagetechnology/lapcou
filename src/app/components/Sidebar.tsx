import { Link, useLocation, useNavigate } from "react-router";
import { cn } from "../utils/cn";
import { useAuth } from "../context/AuthContext";
import logoIcon from "../../logo/2.png";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Building2,
  BookOpen,
  Calendar,
  ClipboardCheck,
  FileText,
  DollarSign,
  Settings,
  UserCircle,
  UserPlus,
  ChevronLeft,
  ChevronRight,
  Zap,
  LogOut,
} from "lucide-react";

type NavItem = { name: string; path: string; icon: React.ElementType };
type NavSection = { label: string; items: NavItem[] };

const navigationByRole: Record<string, NavSection[]> = {
  superadmin: [
    {
      label: "PLATFORM",
      items: [
        { name: "Dashboard", path: "/superadmin", icon: LayoutDashboard },
        { name: "Institutions", path: "/superadmin/institutions", icon: Building2 },
        { name: "Users", path: "/superadmin/users", icon: Users },
        { name: "Courses", path: "/superadmin/courses", icon: BookOpen },
      ],
    },
    {
      label: "ACCOUNT",
      items: [{ name: "Settings", path: "/superadmin/settings", icon: Settings }],
    },
  ],
  admin: [
    {
      label: "OVERVIEW",
      items: [{ name: "Dashboard", path: "/admin", icon: LayoutDashboard }],
    },
    {
      label: "MANAGEMENT",
      items: [
        { name: "Students", path: "/admin/students", icon: GraduationCap },
        { name: "Staff", path: "/admin/staff", icon: Users },
        { name: "Departments", path: "/admin/departments", icon: Building2 },
        { name: "Admissions", path: "/admin/admissions", icon: UserPlus },
        { name: "Courses", path: "/admin/courses", icon: BookOpen },
      ],
    },
    {
      label: "ACADEMIC",
      items: [
        { name: "Timetable", path: "/admin/timetable", icon: Calendar },
        { name: "Attendance", path: "/admin/attendance", icon: ClipboardCheck },
        { name: "Assignments", path: "/admin/assignments", icon: FileText },
        { name: "Practice & Tests", path: "/admin/practice", icon: ClipboardCheck },
        { name: "Exams", path: "/admin/exams", icon: FileText },
        { name: "Fees", path: "/admin/fees", icon: DollarSign },
      ],
    },
    {
      label: "SYSTEM",
      items: [{ name: "Settings", path: "/admin/settings", icon: Settings }],
    },
  ],
  principal: [
    {
      label: "OVERVIEW",
      items: [{ name: "Dashboard", path: "/principal", icon: LayoutDashboard }],
    },
    {
      label: "MANAGEMENT",
      items: [
        { name: "Students", path: "/principal/students", icon: GraduationCap },
        { name: "Staff", path: "/principal/staff", icon: Users },
        { name: "Departments", path: "/principal/departments", icon: Building2 },
        { name: "Admissions", path: "/principal/admissions", icon: UserPlus },
        { name: "Courses", path: "/principal/courses", icon: BookOpen },
      ],
    },
    {
      label: "ACADEMIC",
      items: [
        { name: "Timetable", path: "/principal/timetable", icon: Calendar },
        { name: "Attendance", path: "/principal/attendance", icon: ClipboardCheck },
        { name: "Assignments", path: "/principal/assignments", icon: FileText },
        { name: "Practice & Tests", path: "/principal/practice", icon: ClipboardCheck },
        { name: "Exams", path: "/principal/exams", icon: FileText },
        { name: "Fees", path: "/principal/fees", icon: DollarSign },
      ],
    },
    {
      label: "ACCOUNT",
      items: [
        { name: "Profile", path: "/principal/profile", icon: UserCircle },
        { name: "Settings", path: "/principal/settings", icon: Settings },
      ],
    },
  ],
  hod: [
    {
      label: "OVERVIEW",
      items: [{ name: "Dashboard", path: "/hod", icon: LayoutDashboard }],
    },
    {
      label: "DEPARTMENT",
      items: [
        { name: "Students", path: "/hod/students", icon: GraduationCap },
        { name: "Dept. Staff", path: "/hod/staff", icon: Users },
        { name: "Departments", path: "/hod/departments", icon: Building2 },
        { name: "Admissions", path: "/hod/admissions", icon: UserPlus },
        { name: "Courses", path: "/hod/courses", icon: BookOpen },
      ],
    },
    {
      label: "ACADEMIC",
      items: [
        { name: "Timetable", path: "/hod/timetable", icon: Calendar },
        { name: "Attendance", path: "/hod/attendance", icon: ClipboardCheck },
        { name: "Assignments", path: "/hod/assignments", icon: FileText },
        { name: "Practice & Tests", path: "/hod/practice", icon: ClipboardCheck },
        { name: "Exams", path: "/hod/exams", icon: FileText },
        { name: "Fees", path: "/hod/fees", icon: DollarSign },
      ],
    },
    {
      label: "ACCOUNT",
      items: [
        { name: "Profile", path: "/hod/profile", icon: UserCircle },
        { name: "Settings", path: "/hod/settings", icon: Settings },
      ],
    },
  ],
  staff: [
    {
      label: "OVERVIEW",
      items: [{ name: "Dashboard", path: "/staff", icon: LayoutDashboard }],
    },
    {
      label: "TEACHING",
      items: [
        { name: "Students", path: "/staff/students", icon: GraduationCap },
        { name: "Departments", path: "/staff/departments", icon: Building2 },
        { name: "Admissions", path: "/staff/admissions", icon: UserPlus },
        { name: "Attendance", path: "/staff/attendance", icon: ClipboardCheck },
        { name: "Assignments", path: "/staff/assignments", icon: FileText },
        { name: "Practice & Tests", path: "/staff/practice", icon: ClipboardCheck },
        { name: "Exams", path: "/staff/exams", icon: FileText },
        { name: "Courses", path: "/staff/courses", icon: BookOpen },
      ],
    },
    {
      label: "SCHEDULE",
      items: [
        { name: "Timetable", path: "/staff/timetable", icon: Calendar },
        { name: "Fees", path: "/staff/fees", icon: DollarSign },
      ],
    },
    {
      label: "ACCOUNT",
      items: [
        { name: "Profile", path: "/staff/profile", icon: UserCircle },
        { name: "Settings", path: "/staff/settings", icon: Settings },
      ],
    },
  ],
  student: [
    {
      label: "OVERVIEW",
      items: [{ name: "Dashboard", path: "/student", icon: LayoutDashboard }],
    },
    {
      label: "ACADEMIC",
      items: [
        { name: "My Courses", path: "/student/courses", icon: BookOpen },
        { name: "Attendance", path: "/student/attendance", icon: ClipboardCheck },
        { name: "Assignments", path: "/student/assignments", icon: FileText },
        { name: "Practice & Tests", path: "/student/practice", icon: ClipboardCheck },
        { name: "Exams", path: "/student/exams", icon: FileText },
        { name: "Timetable", path: "/student/timetable", icon: Calendar },
      ],
    },
    {
      label: "ACCOUNT",
      items: [
        { name: "Fees", path: "/student/fees", icon: DollarSign },
        { name: "Profile", path: "/student/profile", icon: UserCircle },
      ],
    },
  ],
  parent: [
    {
      label: "OVERVIEW",
      items: [{ name: "Dashboard", path: "/parent", icon: LayoutDashboard }],
    },
    {
      label: "LEARNING",
      items: [
        { name: "My Child", path: "/parent", icon: GraduationCap },
        { name: "Progress", path: "/parent", icon: BookOpen },
        { name: "Assignments", path: "/parent", icon: FileText },
      ],
    },
    {
      label: "ACCOUNT",
      items: [
        { name: "Payments", path: "/parent", icon: DollarSign },
        { name: "Profile", path: "/parent/profile", icon: UserCircle },
        { name: "Settings", path: "/parent/settings", icon: Settings },
      ],
    },
  ],
};

const roleConfig = {
  superadmin: { label: "Super Admin" },
  admin: { label: "Institution Admin" },
  principal: { label: "Institution Admin" },
  hod: { label: "Branch Admin" },
  staff: { label: "Instructor" },
  student: { label: "Student" },
  parent: { label: "Parent" },
};

interface SidebarProps {
  role: "superadmin" | "admin" | "principal" | "hod" | "staff" | "student" | "parent";
  isOpen: boolean;
  onToggle: () => void;
}

export function Sidebar({ role, isOpen, onToggle }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const sections = navigationByRole[role];
  const config = roleConfig[role];

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const userInitials = user?.name
    ? user.name
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : role.slice(0, 2).toUpperCase();

  return (
    <aside
      className={cn(
        "relative flex flex-col h-full transition-all duration-300 ease-in-out",
        "bg-sidebar border-r border-sidebar-border",
        isOpen ? "w-64" : "w-[72px]",
      )}
    >
      {/* Brand header */}
      <div
        className={cn(
          "flex items-center border-b border-sidebar-border transition-all duration-300 flex-shrink-0 h-16",
          isOpen ? "px-4 gap-3" : "justify-center",
        )}
      >
        <div className="flex-shrink-0 flex items-center justify-center rounded-lg bg-white w-9 h-9 overflow-hidden">
          <img src={logoIcon} alt="Lapcou" className="h-12 max-w-none flex-none" style={{ width: 160, marginLeft: -12 }} />
        </div>
        {isOpen && (
          <div className="flex-1 overflow-hidden">
            <p className="text-white font-semibold text-sm leading-tight tracking-tight">
              Lapcou
            </p>
            <p className="text-sidebar-muted text-[11px] font-medium truncate">
              {config.label}
            </p>
          </div>
        )}
        {isOpen && (
          <button
            onClick={onToggle}
            aria-label="Collapse sidebar"
            className="p-1.5 rounded-md text-sidebar-muted hover:text-white hover:bg-sidebar-accent transition-colors flex-shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Collapsed expand button */}
      {!isOpen && (
        <button
          onClick={onToggle}
          aria-label="Expand sidebar"
          className="mx-auto mt-3 p-1.5 rounded-md text-sidebar-muted hover:text-white hover:bg-sidebar-accent transition-colors flex-shrink-0"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}

      {/* Navigation sections */}
      <nav className="flex-1 py-4 px-3 overflow-y-auto scrollbar-none">
        {sections.map((section, sIdx) => (
          <div key={sIdx} className={sIdx > 0 ? "mt-5" : ""}>
            {isOpen ? (
              <p className="text-[11px] font-semibold text-sidebar-muted tracking-wider px-3 pb-2 uppercase">
                {section.label}
              </p>
            ) : (
              sIdx > 0 && <div className="h-px bg-sidebar-border mx-3 mb-3" />
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const isActive =
                  location.pathname === item.path ||
                  (item.path !== "/" + role &&
                    location.pathname.startsWith(item.path));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    title={!isOpen ? item.name : undefined}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "relative flex items-center gap-3 rounded-md transition-colors duration-150",
                      "px-3 py-2",
                      isActive
                        ? "bg-sidebar-accent text-white"
                        : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-white",
                      !isOpen && "justify-center px-0",
                    )}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-sidebar-primary" />
                    )}
                    <Icon
                      className="flex-shrink-0"
                      style={{ width: 17, height: 17 }}
                    />
                    {isOpen && (
                      <span className="text-sm font-medium flex-1 truncate">
                        {item.name}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User profile card */}
      <div className="p-3 border-t border-sidebar-border flex-shrink-0">
        {isOpen ? (
          <div className="flex items-center gap-3 rounded-md p-2">
            <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-semibold text-xs flex-shrink-0 bg-sidebar-primary">
              {userInitials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium leading-tight truncate">
                {user?.name || config.label}
              </p>
              <p className="text-sidebar-muted text-xs truncate">
                {user?.email}
              </p>
            </div>
            <button
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="p-1.5 rounded-md text-sidebar-muted hover:text-white hover:bg-sidebar-accent transition-colors flex-shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="w-full flex justify-center p-2.5 rounded-md text-sidebar-muted hover:text-white hover:bg-sidebar-accent transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </aside>
  );
}
