export const ROLES = [
  "super_admin",
  "admin",
  "fashion_designer",
  "measurement_expert",
  "tailor",
] as const;

export type AppRole = (typeof ROLES)[number];

export const ROLE_LABELS: Record<AppRole, { ml: string; en: string }> = {
  super_admin: { ml: "സൂപ്പർ അഡ്മിൻ", en: "Super Admin" },
  admin: { ml: "അഡ്മിൻ", en: "Admin" },
  fashion_designer: { ml: "ഫാഷൻ ഡിസൈനർ", en: "Fashion Designer" },
  measurement_expert: { ml: "മെഷർമെന്റ് എക്സ്പെർട്ട്", en: "Measurement Expert" },
  tailor: { ml: "ടെയ്‌ലർ", en: "Tailor" },
};

/** Roles a person holding `callerRoles` is allowed to create. */
export function creatableRoles(callerRoles: readonly AppRole[]): AppRole[] {
  if (callerRoles.includes("super_admin")) {
    return ["admin", "fashion_designer", "measurement_expert", "tailor"];
  }
  if (callerRoles.includes("admin")) {
    return ["fashion_designer", "measurement_expert", "tailor"];
  }
  return [];
}

export function canCreateRole(callerRoles: readonly AppRole[], target: AppRole): boolean {
  return creatableRoles(callerRoles).includes(target);
}

export function isAdminRole(roles: readonly AppRole[]): boolean {
  return roles.includes("super_admin") || roles.includes("admin");
}

/** The most senior role a person holds, or null when they hold none. */
export function primaryRole(roles: readonly AppRole[]): AppRole | null {
  return ROLES.find((role) => roles.includes(role)) ?? null;
}

export const MAX_WARD_COUNT = 200;

/** A panchayath with ward count N has wards 1..N. */
export function wardNumbers(wardCount: number): number[] {
  if (!Number.isInteger(wardCount) || wardCount < 1) return [];
  return Array.from({ length: wardCount }, (_, index) => index + 1);
}
/** Only Super Admin and Admin can manage customers. */
export function canManageCustomers(roles: readonly AppRole[]): boolean {
  return isAdminRole(roles);
}


/** Super Admin, Admin, and Measurement Expert can record measurements. */
export function canRecordMeasurements(roles: readonly AppRole[]): boolean {
  return isAdminRole(roles) || roles.includes("measurement_expert");
}
/** Only Super Admin and Admin can manage Thaiko store products. */
export function canManageProducts(roles: readonly AppRole[]): boolean {
  return isAdminRole(roles);
}
/** Only Super Admin and Admin can manage customer orders. */
export function canManageOrders(roles: readonly AppRole[]): boolean {
  return isAdminRole(roles);
}
/** Only Super Admin and Admin can manage independent stitching bookings and pricing. */
export function canManageStitching(roles: readonly AppRole[]): boolean {
  return isAdminRole(roles);
}
/** Measurement Expert (and Admins) can access the Measurement Expert stitching dashboard. */
export function canViewExpertDashboard(roles: readonly AppRole[]): boolean {
  return isAdminRole(roles) || roles.includes("measurement_expert");
}

/** Tailor (and Admins) can access the Tailor stitching dashboard. */
export function canViewTailorDashboard(roles: readonly AppRole[]): boolean {
  return isAdminRole(roles) || roles.includes("tailor");
}
