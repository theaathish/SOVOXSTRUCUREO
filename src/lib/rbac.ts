import type { UserOrg, UserRole } from "@/types/platform";

export function roleToOrg(role: UserRole): UserOrg {
  if (role.startsWith("strucureo")) return "strucureo";
  if (role.startsWith("sovo")) return "sovo";
  return "client";
}

export function isStrucureo(role?: UserRole | null): boolean {
  return role === "strucureo_admin" || role === "strucureo_member";
}

export function isSovo(role?: UserRole | null): boolean {
  return role === "sovo_admin" || role === "sovo_member";
}

export function isPartner(role?: UserRole | null): boolean {
  return isStrucureo(role) || isSovo(role);
}

export function isClient(role?: UserRole | null): boolean {
  return !role || role === "client";
}

export function canManageRoles(role?: UserRole | null): boolean {
  return role === "strucureo_admin" || role === "sovo_admin";
}

export function canUpdatePaymentStatus(role?: UserRole | null): boolean {
  return (
    role === "sovo_admin" ||
    role === "sovo_member" ||
    role === "strucureo_admin"
  );
}

export function canManageProjects(role?: UserRole | null): boolean {
  return isPartner(role);
}

export function canManageMaintenance(role?: UserRole | null): boolean {
  return isStrucureo(role) || role === "sovo_admin";
}

export function canWriteInternalNote(role?: UserRole | null): boolean {
  return isPartner(role);
}

export function canViewPartnerSplits(role?: UserRole | null): boolean {
  return isPartner(role);
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case "strucureo_admin":
      return "Strucureo Admin";
    case "strucureo_member":
      return "Strucureo Tech";
    case "sovo_admin":
      return "SOVO Admin";
    case "sovo_member":
      return "SOVO Team";
    case "client":
      return "Client";
  }
}

export function getRoleBadgeClass(role: UserRole): string {
  switch (role) {
    case "strucureo_admin":
      return "bg-blue-500/12 text-blue-600 dark:text-blue-400 border-blue-500/20";
    case "strucureo_member":
      return "bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/20";
    case "sovo_admin":
      return "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/20";
    case "sovo_member":
      return "bg-orange-500/12 text-orange-600 dark:text-orange-300 border-orange-500/20";
    case "client":
      return "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20";
  }
}
