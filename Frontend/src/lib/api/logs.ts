import { apiFetch } from "./client";

/** دسته‌بندی لاگ‌های سامانه. */
export type LogCategoryValue = 1 | 2 | 3;

/** رکورد لاگ ساختاریافته. */
export interface AppLogEntry {
  id: string;
  timestampUtc: string;
  category: LogCategoryValue;
  categoryName: string;
  eventType: string;
  severity: string;
  actionTitle: string;
  targetEntity?: string | null;
  targetCase?: string | null;
  viewName?: string | null;
  viewTitle?: string | null;
  userId?: string | null;
  userName?: string | null;
  displayName?: string | null;
  activeRole?: string | null;
  ipAddress?: string | null;
  httpMethod?: string | null;
  path?: string | null;
  statusCode?: number | null;
  elapsedMs?: number | null;
  detail?: string | null;
}

/** نتیجه صفحه‌بندی‌شده جستجوی لاگ. */
export interface LogQueryResult {
  items: AppLogEntry[];
  totalCount: number;
  securityCount: number;
  activityCount: number;
  performanceCount: number;
  source: string;
}

/** ثبت رخداد بازدید صفحه در Elasticsearch. */
export function recordNavigation(input: {
  viewName: string;
  viewTitle?: string;
  targetCase?: string;
  detail?: string;
}): Promise<void> {
  return apiFetch<void>("/api/v1/logs/navigation", {
    method: "POST",
    body: input,
  }).catch(() => undefined);
}

/** دریافت کارنامه فعالیت کاربر جاری. */
export function getMyActivityLogs(params?: {
  eventType?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<LogQueryResult> {
  const qs = new URLSearchParams();
  if (params?.eventType) qs.set("eventType", params.eventType);
  if (params?.search) qs.set("search", params.search);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
  const query = qs.toString();
  return apiFetch<LogQueryResult>(`/api/v1/logs/my-activity${query ? `?${query}` : ""}`);
}

/** جستجوی کامل لاگ‌های سامانه (ویژه ادمین). */
export function getAdminLogs(params?: {
  category?: LogCategoryValue;
  eventType?: string;
  severity?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<LogQueryResult> {
  const qs = new URLSearchParams();
  if (params?.category) qs.set("category", String(params.category));
  if (params?.eventType) qs.set("eventType", params.eventType);
  if (params?.severity) qs.set("severity", params.severity);
  if (params?.search) qs.set("search", params.search);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
  const query = qs.toString();
  return apiFetch<LogQueryResult>(`/api/v1/logs/admin${query ? `?${query}` : ""}`);
}
