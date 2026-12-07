"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import PersonIcon from "@mui/icons-material/Person";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import KeyIcon from "@mui/icons-material/Key";
import SmartphoneIcon from "@mui/icons-material/Smartphone";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ErrorIcon from "@mui/icons-material/Error";
import RefreshIcon from "@mui/icons-material/Refresh";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import { useLogin, useMe, useVerifyMfa } from "../src/features/auth/useAuth";
import { ApiError } from "../src/lib/api/client";
import { getCaptchaImageUrl, refreshCaptcha } from "../src/lib/api/auth";
import { useColorMode } from "../src/theme/ThemeRegistry";

const loginSchema = z.object({
  userName: z.string().min(1, "نام کاربری الزامی است."),
  password: z.string().min(1, "رمز عبور الزامی است."),
});

type LoginForm = z.infer<typeof loginSchema>;

/**
 * صفحه ورود سامانه — طراحی یکپارچه دقیقاً مطابق LoginModal و پوسته OperationalPlan.
 */
export default function LandingLoginPage() {
  const router = useRouter();
  const { mode, toggleMode } = useColorMode();
  const { data: user, isLoading: isAuthLoading } = useMe();
  const login = useLogin();
  const verifyMfa = useVerifyMfa();
  const [requireCaptcha, setRequireCaptcha] = React.useState(false);
  const [captchaId, setCaptchaId] = React.useState<string | null>(null);
  const [captchaInput, setCaptchaInput] = React.useState("");
  const [mfaChallengeToken, setMfaChallengeToken] = React.useState<string | null>(null);
  const [mfaCode, setMfaCode] = React.useState("");

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const watchedUserName = watch("userName") ?? "";
  const watchedPassword = watch("password") ?? "";
  const isAuthenticated = Boolean(user?.userId);

  React.useEffect(() => {
    if (!isAuthLoading && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isAuthLoading, isAuthenticated, router]);

  React.useEffect(() => {
    refreshCaptcha()
      .then((res) => {
        if (res.required && res.captchaId) {
          setRequireCaptcha(true);
          setCaptchaId(res.captchaId);
        }
      })
      .catch(() => undefined);
  }, []);

  const handleRefreshCaptcha = async () => {
    try {
      const res = await refreshCaptcha();
      if (res.captchaId) {
        setRequireCaptcha(true);
        setCaptchaId(res.captchaId);
        setCaptchaInput("");
      }
    } catch {
      // ignore
    }
  };

  const onSubmit = (values: LoginForm) => {
    login.mutate(
      {
        ...values,
        rememberMe: false,
        captchaId: captchaId ?? undefined,
        captchaInput: captchaInput.trim() || undefined,
      },
      {
        onSuccess: (result) => {
          if (result.requiresMfa && result.mfaChallengeToken) {
            setMfaChallengeToken(result.mfaChallengeToken);
          } else {
            router.replace("/dashboard");
          }
        },
        onError: (err) => {
          if (err instanceof ApiError && (err.requireCaptcha || err.captchaId)) {
            setRequireCaptcha(true);
            if (err.captchaId) {
              setCaptchaId(err.captchaId);
              setCaptchaInput("");
            }
          }
        },
      },
    );
  };

  const onMfaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaChallengeToken || !mfaCode.trim()) return;
    verifyMfa.mutate(
      { mfaChallengeToken, code: mfaCode.trim(), rememberMe: false },
      { onSuccess: () => router.replace("/dashboard") },
    );
  };

  const serverError = mfaChallengeToken
    ? verifyMfa.error instanceof ApiError
      ? verifyMfa.error.message
      : null
    : login.error instanceof ApiError
      ? login.error.message
      : null;

  if (isAuthLoading || isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
        <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center max-w-md w-full text-xs text-slate-500 dark:text-slate-400">
          در حال بررسی نشست و واکشی اطلاعات از سرور...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-between p-4 sm:p-6 transition-colors">
      {/* Top Bar matching OperationalPlan */}
      <div className="max-w-[1440px] w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
            <AccountTreeIcon sx={{ fontSize: 20 }} />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
              سامانه ساختار سازمانی
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              هسته مرجع مدیریت پست‌ها، پرسنل، مسئولیت‌ها و اختیارها
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleMode}
          aria-label="تغییر حالت روشن و تیره"
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {mode === "dark" ? <LightModeIcon sx={{ fontSize: 18 }} /> : <DarkModeIcon sx={{ fontSize: 18 }} />}
        </button>
      </div>

      {/* Centered LoginModal-style Card matching OperationalPlan */}
      <div className="flex-1 flex items-center justify-center py-8">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-right">
          {/* Card Header */}
          <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <ShieldOutlinedIcon sx={{ fontSize: 20 }} />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 dark:text-slate-100">
                ورود به سامانه ساختار سازمانی
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                احراز هویت یکپارچه متصل به سامانه مدیریت هویت (IAM)
              </p>
            </div>
          </div>

          {mfaChallengeToken ? (
            <form onSubmit={onMfaSubmit} className="p-6 space-y-4">
              {serverError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs flex items-start gap-2">
                  <ErrorIcon sx={{ fontSize: 16, mt: 0.25 }} />
                  <span className="leading-relaxed">{serverError}</span>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 flex items-start gap-2.5 text-xs text-blue-900 dark:text-blue-200">
                <SmartphoneIcon sx={{ fontSize: 18, mt: 0.25 }} className="shrink-0 text-blue-600 dark:text-blue-400" />
                <div className="leading-relaxed">
                  لطفاً کد ۶ رقمی نمایش‌داده‌شده در اپلیکیشن <strong>Google Authenticator</strong> (یا کد پشتیبان) را وارد نمایید.
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  کد تایید دو مرحله‌ای (۶ رقمی)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={12}
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="123456"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm text-center font-mono tracking-[0.25em] focus:ring-2 focus:ring-blue-500 outline-none"
                  dir="ltr"
                  required
                  autoFocus
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMfaChallengeToken(null);
                    setMfaCode("");
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5"
                >
                  <ArrowForwardIcon sx={{ fontSize: 15 }} />
                  <span>بازگشت</span>
                </button>
                <button
                  type="submit"
                  disabled={verifyMfa.isPending || mfaCode.trim().length < 6}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm shadow-blue-500/20"
                >
                  <KeyIcon sx={{ fontSize: 16 }} />
                  <span>{verifyMfa.isPending ? "در حال تأیید کد..." : "تأیید و ورود به سامانه"}</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="p-6 space-y-4">
              {serverError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs flex items-start gap-2">
                  <ErrorIcon sx={{ fontSize: 16, mt: 0.25 }} />
                  <span className="leading-relaxed">{serverError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  نام کاربری
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="مثال: admin@iam.com"
                    className="w-full px-3.5 py-2.5 pl-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:ring-2 focus:ring-blue-500 outline-none transition-all text-left font-mono"
                    dir="ltr"
                    autoFocus
                    {...register("userName")}
                  />
                  <PersonIcon
                    sx={{ fontSize: 17 }}
                    className="text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  />
                </div>
                {errors.userName?.message && (
                  <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">{errors.userName.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  کلمه عبور
                </label>
                <div className="relative">
                  <input
                    type="password"
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 pl-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:ring-2 focus:ring-blue-500 outline-none transition-all text-left"
                    dir="ltr"
                    {...register("password")}
                  />
                  <LockOutlinedIcon
                    sx={{ fontSize: 17 }}
                    className="text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  />
                </div>
                {errors.password?.message && (
                  <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">{errors.password.message}</p>
                )}
              </div>

              {requireCaptcha && captchaId && (
                <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-amber-900 dark:text-amber-200">
                      کد امنیتی (کپچا)
                    </label>
                    <span className="text-[10px] text-amber-700 dark:text-amber-400">
                      به دلیل چند بار ورود ناموفق الزامی است
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <img
                      src={getCaptchaImageUrl(captchaId)}
                      alt="کد امنیتی"
                      className="h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white shadow-inner"
                    />
                    <button
                      type="button"
                      onClick={handleRefreshCaptcha}
                      aria-label="تغییر کپچا"
                      title="دریافت تصویر جدید"
                      className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      <RefreshIcon sx={{ fontSize: 17 }} />
                    </button>
                    <input
                      type="text"
                      value={captchaInput}
                      onChange={(e) => setCaptchaInput(e.target.value)}
                      placeholder="حروف تصویر"
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs text-center font-mono uppercase tracking-widest outline-none focus:ring-2 focus:ring-blue-500"
                      dir="ltr"
                      required
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  login.isPending ||
                  !watchedUserName.trim() ||
                  !watchedPassword ||
                  (requireCaptcha && !captchaInput.trim())
                }
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm shadow-blue-500/20"
              >
                <KeyIcon sx={{ fontSize: 16 }} />
                <span>{login.isPending ? "در حال تایید هویت و اعتبارسنجی نقش‌ها..." : "ورود به سامانه"}</span>
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Subtle Footer */}
      <div className="text-center text-[11px] text-slate-400 dark:text-slate-500">
        سامانه جامع مدیریت ساختار سازمانی · متصل به سرویس متمرکز هویت (IAM)
      </div>
    </div>
  );
}
