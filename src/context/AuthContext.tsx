"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import {
  auth,
  db,
  googleProvider,
  STRUCUREO_ADMIN_EMAIL,
} from "@/lib/firebase";
import { roleToOrg } from "@/lib/rbac";
import type { ApprovalStatus, UserProfile, UserRole } from "@/types/platform";

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
  clearError: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    name: string,
    email: string,
    password: string
  ) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function syncUserProfile(user: User): Promise<UserProfile> {
  const email = (user.email || "").trim().toLowerCase();
  const isSuperAdmin = email === STRUCUREO_ADMIN_EMAIL;
  const now = new Date().toISOString();

  const fallbackRole: UserRole = isSuperAdmin ? "strucureo_admin" : "client";
  const fallbackStatus: ApprovalStatus = isSuperAdmin ? "approved" : "pending";

  const fallbackProfile: UserProfile = {
    uid: user.uid,
    email,
    displayName:
      user.displayName ||
      (isSuperAdmin ? "Aathish (Strucureo)" : email.split("@")[0] || "Client"),
    photoURL: user.photoURL || null,
    role: fallbackRole,
    org: roleToOrg(fallbackRole),
    approvalStatus: fallbackStatus,
    clientId: null,
    createdAt: now,
    lastLoginAt: now,
  };

  if (!db) return fallbackProfile;

  try {
    let matchedClientId: string | null = null;
    let preAssignedRole: UserRole | null = null;
    let isPreApproved = false;

    if (!isSuperAdmin && email) {
      try {
        // 1. Check pre-added team invites across all 3 sides (SOVO, Strucureo, Client)
        const inviteSnap = await getDocs(
          query(collection(db, "teamInvites"), where("email", "==", email))
        );
        if (!inviteSnap.empty) {
          preAssignedRole = inviteSnap.docs[0].data().role as UserRole;
          isPreApproved = true;
        }

        // 2. Check pre-added clients or projects
        const clientSnap = await getDocs(
          query(collection(db, "clients"), where("email", "==", email))
        );
        if (!clientSnap.empty) {
          isPreApproved = true;
          matchedClientId = clientSnap.docs[0].id;
        } else if (!isPreApproved) {
          const projSnap = await getDocs(
            query(collection(db, "projects"), where("clientEmail", "==", email))
          );
          if (!projSnap.empty) {
            isPreApproved = true;
            matchedClientId = projSnap.docs[0].data().clientId || null;
          }
        }
      } catch {
        // Ignore lookup error if rules restrict unapproved reads
      }
    }

    const userRef = doc(db, "users", user.uid);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      const existing = snap.data() as Partial<UserProfile>;
      const resolvedRole: UserRole = isSuperAdmin
        ? "strucureo_admin"
        : preAssignedRole || (existing.role as UserRole) || "client";

      const resolvedStatus: ApprovalStatus = isSuperAdmin
        ? "approved"
        : existing.approvalStatus === "approved" || isPreApproved
        ? "approved"
        : existing.approvalStatus || "pending";

      const updated: UserProfile = {
        uid: user.uid,
        email,
        displayName:
          user.displayName ||
          existing.displayName ||
          fallbackProfile.displayName,
        photoURL: user.photoURL ?? existing.photoURL ?? null,
        role: resolvedRole,
        org: roleToOrg(resolvedRole),
        approvalStatus: resolvedStatus,
        clientId: matchedClientId ?? existing.clientId ?? null,
        createdAt: existing.createdAt || now,
        lastLoginAt: now,
      };

      await setDoc(userRef, updated, { merge: true });
      return updated;
    }

    const finalRole: UserRole = isSuperAdmin
      ? "strucureo_admin"
      : preAssignedRole || "client";
    const created: UserProfile = {
      ...fallbackProfile,
      role: finalRole,
      org: roleToOrg(finalRole),
      approvalStatus: isSuperAdmin || isPreApproved ? "approved" : "pending",
      clientId: matchedClientId,
    };

    await setDoc(userRef, created);
    return created;
  } catch (err) {
    console.warn("Firestore user sync skipped:", err);
    return fallbackProfile;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }

    let unsubUserDoc: (() => void) | null = null;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (unsubUserDoc) {
        unsubUserDoc();
        unsubUserDoc = null;
      }

      setFirebaseUser(user);
      if (user) {
        const synced = await syncUserProfile(user);
        setProfile(synced);

        if (db) {
          unsubUserDoc = onSnapshot(
            doc(db, "users", user.uid),
            (snap) => {
              if (snap.exists()) {
                const live = snap.data() as UserProfile;
                const isSuperAdmin =
                  (user.email || "").toLowerCase() === STRUCUREO_ADMIN_EMAIL;
                setProfile({
                  ...live,
                  photoURL: user.photoURL ?? live.photoURL ?? null,
                  role: isSuperAdmin ? "strucureo_admin" : live.role,
                  approvalStatus: isSuperAdmin
                    ? "approved"
                    : live.approvalStatus || "pending",
                });
              }
            },
            () => {}
          );
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      unsubscribe();
      if (unsubUserDoc) unsubUserDoc();
    };
  }, []);

  const signInWithGoogle = async () => {
    if (!auth) {
      setError("Firebase is not initialized. Check your .env configuration.");
      return;
    }
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Google sign-in failed.";
      setError(msg.replace("Firebase: ", ""));
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    if (!auth) {
      setError("Firebase is not initialized. Check your .env configuration.");
      return;
    }
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Sign-in failed.";
      setError(msg.replace("Firebase: ", ""));
    }
  };

  const signUpWithEmail = async (
    name: string,
    email: string,
    password: string
  ) => {
    if (!auth) {
      setError("Firebase is not initialized. Check your .env configuration.");
      return;
    }
    setError(null);
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
      const synced = await syncUserProfile(cred.user);
      setProfile(synced);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Account creation failed.";
      setError(msg.replace("Firebase: ", ""));
    }
  };

  const logout = async () => {
    if (!auth) return;
    await signOut(auth);
    setProfile(null);
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      profile,
      loading,
      error,
      clearError: () => setError(null),
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      logout,
    }),
    [firebaseUser, profile, loading, error]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
