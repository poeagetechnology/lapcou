import { createBrowserRouter } from "react-router";
import { Layout } from "./components/Layout";
import { SuperAdminDashboard } from "./pages/superadmin/SuperAdminDashboard";
import { SuperAdminInstitutions } from "./pages/superadmin/SuperAdminInstitutions";
import { SuperAdminUsers } from "./pages/superadmin/SuperAdminUsers";
import { SuperAdminCourses } from "./pages/superadmin/SuperAdminCourses";
import { Login } from "./pages/auth/Login";
import { Register } from "./pages/auth/Register";
import { ForgotPassword } from "./pages/auth/ForgotPassword";
import { OTPVerification } from "./pages/auth/OTPVerification";
import { InstitutionDashboard } from "./pages/dashboards/InstitutionDashboard";
import { StudentDashboard } from "./pages/dashboards/StudentDashboard";
import { ParentDashboard } from "./pages/dashboards/ParentDashboard";
import { CoursesPage } from "./pages/student/CoursesPage";
import { Students } from "./pages/admin/Students";
import { StaffManagement } from "./pages/admin/StaffManagement";
import { Departments } from "./pages/admin/Departments";
import { Admissions } from "./pages/admin/Admissions";
import { AdmissionApplication } from "./pages/public/AdmissionApplication";
import { Courses } from "./pages/admin/Courses";
import { Timetable } from "./pages/common/Timetable";
import { Attendance } from "./pages/common/Attendance";
import { Practice } from "./pages/common/Practice";
import { Assignments } from "./pages/common/Assignments";
import { Exams } from "./pages/common/Exams";
import { Fees } from "./pages/common/Fees";
import { Profile } from "./pages/common/Profile";
import { Settings } from "./pages/common/Settings";
import {
  HomePage,
  CourseCatalogPage,
  CourseDetailPage,
  AboutPage,
  InstructorsPage,
  PricingPage,
  InstitutionsPage,
  ContactPage,
  TermsPage,
  PrivacyPage,
} from "./pages/public/EducationPublicPages";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <HomePage />,
  },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/about",
    element: <AboutPage />,
  },
  {
    path: "/courses",
    element: <CourseCatalogPage />,
  },
  {
    path: "/courses/:slug",
    element: <CourseDetailPage />,
  },
  {
    path: "/instructors",
    element: <InstructorsPage />,
  },
  {
    path: "/pricing",
    element: <PricingPage />,
  },
  {
    path: "/institutions",
    element: <InstitutionsPage />,
  },
  {
    path: "/contact",
    element: <ContactPage />,
  },
  {
    path: "/terms",
    element: <TermsPage />,
  },
  {
    path: "/privacy",
    element: <PrivacyPage />,
  },
  {
    path: "/register",
    element: <Register />,
  },
  {
    path: "/apply",
    element: <AdmissionApplication />,
  },
  {
    path: "/forgot-password",
    element: <ForgotPassword />,
  },
  {
    path: "/verify-otp",
    element: <OTPVerification />,
  },
  {
    path: "/superadmin",
    element: <Layout role="superadmin" />,
    children: [
      { index: true, element: <SuperAdminDashboard /> },
      { path: "institutions", element: <SuperAdminInstitutions /> },
      { path: "users", element: <SuperAdminUsers /> },
      { path: "courses", element: <SuperAdminCourses /> },
      { path: "profile", element: <Profile /> },
      { path: "settings", element: <Settings /> },
    ],
  },
  {
    path: "/admin",
    element: <Layout role="admin" />,
    children: [
      { index: true, element: <InstitutionDashboard /> },
      { path: "practice", element: <Practice /> },
      { path: "students", element: <Students /> },
      { path: "staff", element: <StaffManagement /> },
      { path: "departments", element: <Departments /> },
      { path: "admissions", element: <Admissions /> },
      { path: "courses", element: <Courses /> },
      { path: "timetable", element: <Timetable /> },
      { path: "attendance", element: <Attendance /> },
      { path: "assignments", element: <Assignments /> },
      { path: "exams", element: <Exams /> },
      { path: "fees", element: <Fees /> },
      { path: "settings", element: <Settings /> },
    ],
  },
  {
    path: "/principal",
    element: <Layout role="principal" />,
    children: [
      { index: true, element: <InstitutionDashboard /> },
      { path: "practice", element: <Practice /> },
      { path: "students", element: <Students /> },
      { path: "staff", element: <StaffManagement /> },
      { path: "departments", element: <Departments /> },
      { path: "admissions", element: <Admissions /> },
      { path: "courses", element: <Courses /> },
      { path: "attendance", element: <Attendance /> },
      { path: "assignments", element: <Assignments /> },
      { path: "exams", element: <Exams /> },
      { path: "timetable", element: <Timetable /> },
      { path: "fees", element: <Fees /> },
      { path: "profile", element: <Profile /> },
      { path: "settings", element: <Settings /> },
    ],
  },
  {
    path: "/hod",
    element: <Layout role="hod" />,
    children: [
      { index: true, element: <InstitutionDashboard /> },
      { path: "practice", element: <Practice /> },
      { path: "students", element: <Students /> },
      { path: "staff", element: <StaffManagement /> },
      { path: "departments", element: <Departments /> },
      { path: "admissions", element: <Admissions /> },
      { path: "courses", element: <Courses /> },
      { path: "attendance", element: <Attendance /> },
      { path: "timetable", element: <Timetable /> },
      { path: "exams", element: <Exams /> },
      { path: "fees", element: <Fees /> },
      { path: "assignments", element: <Assignments /> },
      { path: "profile", element: <Profile /> },
      { path: "settings", element: <Settings /> },
    ],
  },
  {
    path: "/staff",
    element: <Layout role="staff" />,
    children: [
      { index: true, element: <InstitutionDashboard /> },
      { path: "practice", element: <Practice /> },
      { path: "students", element: <Students /> },
      { path: "departments", element: <Departments /> },
      { path: "admissions", element: <Admissions /> },
      { path: "attendance", element: <Attendance /> },
      { path: "assignments", element: <Assignments /> },
      { path: "exams", element: <Exams /> },
      { path: "timetable", element: <Timetable /> },
      { path: "courses", element: <Courses /> },
      { path: "fees", element: <Fees /> },
      { path: "profile", element: <Profile /> },
      { path: "settings", element: <Settings /> },
    ],
  },
  {
    path: "/student",
    element: <Layout role="student" />,
    children: [
      { index: true, element: <StudentDashboard /> },
      { path: "practice", element: <Practice /> },
      { path: "courses", element: <CoursesPage /> },
      { path: "attendance", element: <Attendance /> },
      { path: "assignments", element: <Assignments /> },
      { path: "exams", element: <Exams /> },
      { path: "timetable", element: <Timetable /> },
      { path: "fees", element: <Fees /> },
      { path: "profile", element: <Profile /> },
    ],
  },
  {
    path: "/parent",
    element: <Layout role="parent" />,
    children: [
      { index: true, element: <ParentDashboard /> },
      { path: "profile", element: <Profile /> },
      { path: "settings", element: <Settings /> },
    ],
  },
]);
