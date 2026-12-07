/**
 * خطای استاندارد API (ProblemDetails).
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly requireCaptcha?: boolean;
  readonly captchaId?: string;

  constructor(
    status: number,
    code: string | undefined,
    message: string,
    requireCaptcha?: boolean,
    captchaId?: string,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.requireCaptcha = requireCaptcha;
    this.captchaId = captchaId;
  }
}

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
}

/**
 * فراخوانی یکپارچه API با کوکی BFF (credentials: include).
 * خطاها به ApiError با پیام فارسی سرور تبدیل می‌شوند.
 */
export async function apiFetch<T>(
  path: string,
  { method = "GET", body, query }: RequestOptions = {},
): Promise<T> {
  const url = new URL(path, window.location.origin);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const response = await fetch(url, {
    method,
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson =
    contentType.includes("application/json") ||
    contentType.includes("application/problem+json") ||
    contentType.includes("+json");

  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    const errObj = payload as {
      detail?: string;
      title?: string;
      requireCaptcha?: boolean;
      captchaId?: string;
      extensions?: { requireCaptcha?: boolean; captchaId?: string };
    } | null;
    const detail = errObj?.detail ?? errObj?.title ?? "خطایی رخ داده است.";
    const code = errObj?.title;
    const requireCaptcha = errObj?.requireCaptcha ?? errObj?.extensions?.requireCaptcha;
    const captchaId = errObj?.captchaId ?? errObj?.extensions?.captchaId;
    throw new ApiError(response.status, code, detail, requireCaptcha, captchaId);
  }

  return payload as T;
}
