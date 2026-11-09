export type RoleCapability = {
  adminPanel: boolean;
  aiAnalyze: boolean;
  aiAdvise: boolean;
};

export function capabilitiesForRole(role: string): RoleCapability {
  return {
    adminPanel: role === 'admin' || role === 'guard',
    aiAnalyze: role === 'parent' || role === 'admin',
    aiAdvise: role === 'student',
  };
}
