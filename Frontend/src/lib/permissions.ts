/** بررسی دسترسی نمایشی؛ کنترل قطعی مجوز و محدوده سازمان در سرور انجام می‌شود. */
export function hasPermission(
  user: { roles?: readonly string[]; permissions?: readonly string[] | null } | null | undefined,
  permission: string,
): boolean {
  if (!user) return false;
  return user.roles?.includes("SystemAdmin") === true ||
    user.roles?.includes("Manager") === true ||
    user.roles?.includes("OrganizationStructureAdmin") === true ||
    user.permissions?.includes(permission) === true;
}
