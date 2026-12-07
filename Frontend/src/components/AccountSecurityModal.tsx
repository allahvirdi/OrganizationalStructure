"use client";

import * as React from "react";
import CloseIcon from "@mui/icons-material/Close";
import KeyIcon from "@mui/icons-material/Key";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import GppMaybeOutlinedIcon from "@mui/icons-material/GppMaybeOutlined";
import SmartphoneIcon from "@mui/icons-material/Smartphone";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import RefreshIcon from "@mui/icons-material/Refresh";
import {
  changePassword,
  disableMfa,
  enableMfa,
  getMfaStatus,
  type EnableMfaResponse,
  type MfaStatusDto,
} from "../lib/api/auth";

interface AccountSecurityModalProps {
  open: boolean;
  onClose: () => void;
  initialTab?: "password" | "mfa";
}

function resolveQrCodeSrc(res: EnableMfaResponse | null): string | null {
  if (!res) return null;
  if (res.qrCodeImage) {
    if (res.qrCodeImage.startsWith("data:")) return res.qrCodeImage;
    return `data:image/svg+xml;base64,${res.qrCodeImage}`;
  }
  if (res.qrCodeUri && res.qrCodeUri.startsWith("data:")) {
    return res.qrCodeUri;
  }
  return null;
}

/**
 * پنجره تنظیمات امنیتی حساب کاربری — همسان با قالب OperationalPlan.
 */
export default function AccountSecurityModal({
  open,
  onClose,
  initialTab = "password",
}: AccountSecurityModalProps) {
  const [tab, setTab] = React.useState<"password" | "mfa">(initialTab);
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showCurrent, setShowCurrent] = React.useState(false);
  const [showNew, setShowNew] = React.useState(false);
  const [pwLoading, setPwLoading] = React.useState(false);
  const [pwError, setPwError] = React.useState("");
  const [pwSuccess, setPwSuccess] = React.useState("");

  const [mfaStatus, setMfaStatus] = React.useState<MfaStatusDto | null>(null);
  const [mfaLoading, setMfaLoading] = React.useState(false);
  const [mfaActionLoading, setMfaActionLoading] = React.useState(false);
  const [mfaError, setMfaError] = React.useState("");
  const [mfaSuccess, setMfaSuccess] = React.useState("");
  const [setupResult, setSetupResult] = React.useState<EnableMfaResponse | null>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
      setPwError("");
      setPwSuccess("");
      setMfaError("");
      setMfaSuccess("");
    }
  }, [open, initialTab]);

  const loadMfaStatus = React.useCallback(async () => {
    setMfaLoading(true);
    setMfaError("");
    try {
      const status = await getMfaStatus();
      setMfaStatus(status);
    } catch (err: unknown) {
      setMfaError(err instanceof Error ? err.message : "خطا در دریافت وضعیت احراز هویت دو مرحله‌ای از IAM");
    } finally {
      setMfaLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (open && tab === "mfa") {
      loadMfaStatus();
    }
  }, [open, tab, loadMfaStatus]);

  if (!open) return null;

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError("");
    setPwSuccess("");
    if (newPassword !== confirmPassword) {
      setPwError("رمز عبور جدید و تکرار آن مطابقت ندارند.");
      return;
    }
    if (newPassword === currentPassword) {
      setPwError("رمز عبور جدید نباید با رمز عبور فعلی یکسان باشد.");
      return;
    }
    setPwLoading(true);
    try {
      const res = await changePassword({ currentPassword, newPassword });
      setPwSuccess(res.message || "رمز عبور شما در سامانه IAM با موفقیت تغییر یافت.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      setPwError(err instanceof Error ? err.message : "تغییر رمز عبور ناموفق بود.");
    } finally {
      setPwLoading(false);
    }
  };

  const handleEnableMfa = async () => {
    setMfaActionLoading(true);
    setMfaError("");
    setMfaSuccess("");
    try {
      const res = await enableMfa();
      setSetupResult(res);
      setMfaSuccess("ورود دو مرحله‌ای با Google Authenticator در IAM فعال شد. لطفاً کد QR را اسکن کنید.");
      await loadMfaStatus();
    } catch (err: unknown) {
      setMfaError(err instanceof Error ? err.message : "خطا در فعال‌سازی ورود دو مرحله‌ای");
    } finally {
      setMfaActionLoading(false);
    }
  };

  const handleDisableMfa = async (methodId: string) => {
    setMfaActionLoading(true);
    setMfaError("");
    setMfaSuccess("");
    try {
      await disableMfa(methodId);
      setSetupResult(null);
      setMfaSuccess("ورود دو مرحله‌ای با Google Authenticator در IAM غیرفعال گردید.");
      await loadMfaStatus();
    } catch (err: unknown) {
      setMfaError(err instanceof Error ? err.message : "خطا در غیرفعال‌سازی ورود دو مرحله‌ای");
    } finally {
      setMfaActionLoading(false);
    }
  };

  const secretValue = setupResult?.secret || setupResult?.secretKey || "";
  const qrSrc = resolveQrCodeSrc(setupResult);

  const handleCopySecret = async () => {
    if (!secretValue) return;
    await navigator.clipboard.writeText(secretValue);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const activeTotpMethod = mfaStatus?.methods?.find(
    (m) =>
      (m.isEnabled ?? m.isVerified ?? true) &&
      (String(m.methodType).toLowerCase() === "totp" || String(m.methodType) === "0")
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-right">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <ShieldOutlinedIcon sx={{ fontSize: 20 }} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                تنظیمات امنیتی حساب کاربری
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                متصل به سامانه مدیریت هویت (IAM)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <CloseIcon sx={{ fontSize: 18 }} />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 border-b border-slate-100 dark:border-slate-800 flex gap-2 bg-slate-50/50 dark:bg-slate-950/30">
          <button
            type="button"
            onClick={() => setTab("password")}
            className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-colors flex items-center gap-1.5 ${
              tab === "password"
                ? "border-blue-600 text-blue-700 dark:text-blue-400 bg-white dark:bg-slate-900"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <KeyIcon sx={{ fontSize: 15 }} />
            <span>تغییر رمز عبور</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("mfa")}
            className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-colors flex items-center gap-1.5 ${
              tab === "mfa"
                ? "border-blue-600 text-blue-700 dark:text-blue-400 bg-white dark:bg-slate-900"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <SmartphoneIcon sx={{ fontSize: 15 }} />
            <span>ورود دو مرحله‌ای (Google Authenticator)</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[75vh] overflow-y-auto">
          {tab === "password" ? (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              {pwError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs flex items-start gap-2">
                  <ErrorIcon sx={{ fontSize: 16, mt: 0.25 }} />
                  <span className="leading-relaxed">{pwError}</span>
                </div>
              )}

              {pwSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-start gap-2">
                  <CheckCircleIcon sx={{ fontSize: 16, mt: 0.25 }} />
                  <span className="leading-relaxed">{pwSuccess}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  رمز عبور فعلی
                </label>
                <div className="relative">
                  <input
                    type={showCurrent ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 pl-10 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:ring-2 focus:ring-blue-500 outline-none text-left"
                    dir="ltr"
                    required
                  />
                  <LockOutlinedIcon
                    sx={{ fontSize: 16 }}
                    className="text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showCurrent ? <VisibilityOffIcon sx={{ fontSize: 16 }} /> : <VisibilityIcon sx={{ fontSize: 16 }} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  رمز عبور جدید
                </label>
                <div className="relative">
                  <input
                    type={showNew ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 pl-10 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:ring-2 focus:ring-blue-500 outline-none text-left"
                    dir="ltr"
                    required
                  />
                  <KeyIcon
                    sx={{ fontSize: 16 }}
                    className="text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showNew ? <VisibilityOffIcon sx={{ fontSize: 16 }} /> : <VisibilityIcon sx={{ fontSize: 16 }} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  تکرار رمز عبور جدید
                </label>
                <div className="relative">
                  <input
                    type={showNew ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 pl-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:ring-2 focus:ring-blue-500 outline-none text-left"
                    dir="ltr"
                    required
                  />
                  <KeyIcon
                    sx={{ fontSize: 16 }}
                    className="text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  />
                </div>
              </div>

              <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700">
                سیاست‌های پیچیدگی و طول رمز عبور مستقیماً از سامانه مدیریت هویت (IAM) اعمال می‌شوند.
              </div>

              <button
                type="submit"
                disabled={pwLoading || !currentPassword || !newPassword || !confirmPassword}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <KeyIcon sx={{ fontSize: 16 }} />
                <span>{pwLoading ? "در حال ثبت در IAM..." : "تغییر رمز عبور"}</span>
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {mfaError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs flex items-start gap-2">
                  <ErrorIcon sx={{ fontSize: 16, mt: 0.25 }} />
                  <span className="leading-relaxed">{mfaError}</span>
                </div>
              )}

              {mfaSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-start gap-2">
                  <CheckCircleIcon sx={{ fontSize: 16, mt: 0.25 }} />
                  <span className="leading-relaxed">{mfaSuccess}</span>
                </div>
              )}

              {mfaLoading ? (
                <div className="py-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <RefreshIcon sx={{ fontSize: 16 }} className="animate-spin" />
                  <span>در حال استعلام وضعیت 2FA از IAM...</span>
                </div>
              ) : (
                <>
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {mfaStatus?.isMfaEnabled ? (
                        <VerifiedUserOutlinedIcon sx={{ fontSize: 24 }} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <GppMaybeOutlinedIcon sx={{ fontSize: 24 }} className="text-amber-600 dark:text-amber-400 shrink-0" />
                      )}
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          وضعیت احراز هویت دو مرحله‌ای (Google Authenticator):{" "}
                          <span
                            className={
                              mfaStatus?.isMfaEnabled
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-amber-600 dark:text-amber-400"
                            }
                          >
                            {mfaStatus?.isMfaEnabled ? "فعال" : "غیرفعال"}
                          </span>
                        </div>
                        {mfaStatus?.isMfaEnabled && typeof mfaStatus.remainingBackupCodes === "number" && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            کدهای پشتیبان باقیمانده: {mfaStatus.remainingBackupCodes}
                          </div>
                        )}
                      </div>
                    </div>

                    {activeTotpMethod ? (
                      <button
                        type="button"
                        disabled={mfaActionLoading}
                        onClick={() => handleDisableMfa(activeTotpMethod.id)}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 shrink-0"
                      >
                        {mfaActionLoading ? "..." : "غیرفعال‌سازی"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={mfaActionLoading}
                        onClick={handleEnableMfa}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 shrink-0"
                      >
                        {mfaActionLoading ? "در حال فعال‌سازی..." : "فعال‌سازی با Google Authenticator"}
                      </button>
                    )}
                  </div>

                  {setupResult && (qrSrc || secretValue) && (
                    <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/20 space-y-3 text-center">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        اسکن کد QR در اپلیکیشن Google Authenticator
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                        اپلیکیشن Google Authenticator را در تلفن همراه خود باز کرده، گزینه اسکن QR را انتخاب نمایید و تصویر زیر را اسکن کنید. از ورود بعدی کد ۶ رقمی از شما درخواست خواهد شد.
                      </p>
                      {qrSrc && (
                        <div className="inline-block p-3 bg-white rounded-xl border border-slate-200 shadow-sm">
                          <img
                            src={qrSrc}
                            alt="Google Authenticator QR Code"
                            className="w-44 h-44 mx-auto"
                          />
                        </div>
                      )}
                      {secretValue && (
                        <div className="text-right space-y-1">
                          <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                            یا وارد کردن دستی کلید (Secret Key):
                          </div>
                          <div className="flex items-center gap-2">
                            <code
                              dir="ltr"
                              className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-800 dark:text-slate-200 select-all text-center"
                            >
                              {secretValue}
                            </code>
                            <button
                              type="button"
                              onClick={handleCopySecret}
                              className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs flex items-center gap-1"
                            >
                              {copied ? (
                                <CheckIcon sx={{ fontSize: 15 }} className="text-emerald-600" />
                              ) : (
                                <ContentCopyIcon sx={{ fontSize: 15 }} />
                              )}
                              <span>{copied ? "کپی شد" : "کپی"}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
