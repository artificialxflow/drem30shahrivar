export function isAdmin(role: string | undefined | null): boolean {
  return role === 'admin';
}

export function isGuard(role: string | undefined | null): boolean {
  return role === 'guard';
}

export function canManageAttendance(role: string | undefined | null): boolean {
  return isAdmin(role) || isGuard(role);
}

export function canAccessAdminPanel(role: string | undefined | null): boolean {
  return isAdmin(role) || isGuard(role);
}
