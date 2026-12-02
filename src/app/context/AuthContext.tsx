import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  getIdTokenResult,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { auth, db, functions, isFirebaseConfigured } from "../lib/firebase";

export type UserRole =
  | "admin"
  | "principal"
  | "hod"
  | "staff"
  | "student"
  | "parent";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  tenantId: string;
  department?: string;
  avatar?: string;
  platformAdmin?: boolean;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  register: (name: string, email: string, password: string, role: UserRole, phone: string, tenantJoinCode: string, departmentId?: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const authLoadVersion = useRef(0);
  const registrationInProgress = useRef(false);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setUser(null);
      setIsAuthenticated(false);
      setIsLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      const version = ++authLoadVersion.current;
      if (registrationInProgress.current) return;
      const loadUser = async () => {
        try {
          if (!firebaseUser) {
            setUser(null);
            setIsAuthenticated(false);
            return;
          }

          const [profile, token] = await Promise.all([
            getDoc(doc(db, "users", firebaseUser.uid)),
            getIdTokenResult(firebaseUser, true),
          ]);
          if (version !== authLoadVersion.current) return;
          if (!profile.exists()) {
            setUser(null);
            setIsAuthenticated(false);
            return;
          }
          const data = profile.data();
          const tenantId = token.claims.tenantId;
          if (typeof tenantId !== "string" || data.tenantId !== tenantId) {
            throw new Error("Your institution access is not configured correctly.");
          }
          setUser({
            id: firebaseUser.uid,
            name: (data.name as string) || firebaseUser.displayName || firebaseUser.email || "User",
            email: firebaseUser.email || "",
            role: isUserRole(token.claims.role) ? token.claims.role : "student",
            tenantId,
            department: data.department as string | undefined,
            platformAdmin: token.claims.platformAdmin === true,
            avatar: firebaseUser.photoURL || undefined,
          });
          setIsAuthenticated(true);
        } catch (error) {
          if (version !== authLoadVersion.current) return;
          console.error("Unable to load the authenticated user's profile.", error);
          setUser(null);
          setIsAuthenticated(false);
        } finally {
          if (version === authLoadVersion.current) setIsLoading(false);
        }
      };
      void loadUser();
    });
    return () => {
      authLoadVersion.current++;
      unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string, role: UserRole) => {
    if (!isFirebaseConfigured || !auth || !db) {
      throw new Error("Configure Firebase before signing in.");
    }

    const credential = await signInWithEmailAndPassword(auth, email, password);
    const profile = await getDoc(doc(db, "users", credential.user.uid));
    const data = profile.data();
    const token = await getIdTokenResult(credential.user, true);
    const actualRole = isUserRole(token.claims.role) ? token.claims.role : "student";
    const tenantId = token.claims.tenantId;
    if (typeof tenantId !== "string" || data?.tenantId !== tenantId) {
      await signOut(auth);
      throw new Error("Your account is not associated with an institution. Contact your administrator.");
    }
    if (actualRole !== role) {
      await signOut(auth);
      throw new Error(`This account is registered as ${actualRole}, not ${role}.`);
    }
    if (!data) {
      await signOut(auth);
      throw new Error("Your account profile is missing. Contact your administrator.");
    }
  };

  const register = async (name: string, email: string, password: string, role: UserRole, phone: string, tenantJoinCode: string, departmentId?: string) => {
    if (!isFirebaseConfigured || !auth || !functions) throw new Error("Configure Firebase and deploy Cloud Functions before creating accounts.");
    if (role !== "student") throw new Error("Public registration is limited to student accounts.");
    const validateJoinCode = httpsCallable<
      { tenantJoinCode: string },
      { name: string }
    >(functions, "validateInstitutionJoinCode");
    await validateJoinCode({ tenantJoinCode });

    registrationInProgress.current = true;
    authLoadVersion.current++;
    try {
      let firebaseUser = auth.currentUser;
      if (!firebaseUser || firebaseUser.email?.toLowerCase() !== email.toLowerCase()) {
        if (firebaseUser) await signOut(auth);
        firebaseUser = (await createUserWithEmailAndPassword(auth, email, password)).user;
        await updateProfile(firebaseUser, { displayName: name });
      }

      const completeRegistration = httpsCallable<
        { name: string; phone: string; tenantJoinCode: string; departmentId?: string },
        { id: string; role: UserRole; tenantId: string; name: string }
      >(functions, "completeRegistration");
      const { data: profile } = await completeRegistration({ name, phone, tenantJoinCode, departmentId });
      if (profile.role !== "student") {
        await signOut(auth);
        throw new Error("This account already has a different role. Sign in instead.");
      }
      const token = await getIdTokenResult(firebaseUser, true);
      if (token.claims.role !== profile.role || token.claims.tenantId !== profile.tenantId) {
        throw new Error("Your institution access could not be verified. Please sign in again.");
      }
      setUser({
        id: firebaseUser.uid,
        name: profile.name,
        email: firebaseUser.email || email,
        role: profile.role,
        tenantId: profile.tenantId,
        avatar: firebaseUser.photoURL || undefined,
      });
      setIsAuthenticated(true);
    } catch (error) {
      setUser(null);
      setIsAuthenticated(false);
      throw error;
    } finally {
      registrationInProgress.current = false;
      setIsLoading(false);
    }
  };

  const resetPassword = async (email: string) => {
    if (!isFirebaseConfigured || !auth) throw new Error("Configure Firebase environment variables before resetting passwords.");
    await sendPasswordResetEmail(auth, email);
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) await signOut(auth);
    setUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem("user");
  };

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated, isLoading, login, logout, register, resetPassword }}
    >
      {children}
    </AuthContext.Provider>
  );
};

function isUserRole(role: unknown): role is UserRole {
  return ["admin", "principal", "hod", "staff", "student", "parent"].includes(String(role));
}
