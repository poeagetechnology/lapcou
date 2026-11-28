import { httpsCallable } from "firebase/functions";
import { functions } from "./firebase";

export interface PlatformStats {
  institutions: number;
  activeInstitutions: number;
  users: number;
  students: number;
  staff: number;
  courses: number;
  enrollments: number;
}

export interface Institution {
  id: string;
  name: string;
  status: "active" | "suspended";
  userCount: number;
  createdAt: number | null;
}

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  role: string;
  tenantId: string;
  disabled: boolean;
}

export interface PlatformCourse {
  id: string;
  code: string;
  title: string;
  tenantId: string;
  published: boolean;
}

function call<Req, Res>(name: string, data?: Req): Promise<Res> {
  if (!functions) throw new Error("Configure Firebase and deploy Cloud Functions first.");
  return httpsCallable<Req, Res>(functions, name)(data as Req).then((result) => result.data);
}

export const platformApi = {
  stats: () => call<void, PlatformStats>("getPlatformStats"),
  listInstitutions: () => call<void, { institutions: Institution[] }>("listInstitutions"),
  createInstitution: (name: string) =>
    call<{ name: string }, { id: string; name: string; joinCode: string }>("createInstitution", { name }),
  updateInstitution: (data: { tenantId: string; name?: string; status?: "active" | "suspended" }) =>
    call("updateInstitution", data),
  rotateJoinCode: (tenantId: string) =>
    call<{ tenantId: string }, { id: string; joinCode: string }>("rotateJoinCode", { tenantId }),
  listUsers: (tenantId?: string) =>
    call<{ tenantId?: string }, { users: PlatformUser[] }>("listPlatformUsers", { tenantId }),
  createUser: (data: { name: string; email: string; password: string; role: string; tenantId: string }) =>
    call<typeof data, PlatformUser>("createPlatformUser", data),
  setUserRole: (uid: string, role: string, tenantId: string) =>
    call("setUserRole", { uid, role, tenantId }),
  setUserDisabled: (uid: string, disabled: boolean) => call("setUserDisabled", { uid, disabled }),
  deleteUser: (uid: string) => call("deletePlatformUser", { uid }),
  listCourses: () => call<void, { courses: PlatformCourse[] }>("listPlatformCourses"),
  setCoursePublished: (id: string, published: boolean) =>
    call("setPlatformCoursePublished", { id, published }),
  deleteCourse: (id: string) => call("deletePlatformCourse", { id }),
};

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}
