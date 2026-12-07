"use client";

import * as React from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import KeyIcon from "@mui/icons-material/Key";
import ShieldIcon from "@mui/icons-material/Shield";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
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

/**
 * پنجره تنظیمات امنیتی حساب کاربری: تغییر رمز عبور و مدیریت ورود دو مرحله‌ای (Google Authenticator) متصل به IAM.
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
      setMfaError(err instanceof Error ? err.message : "خطا در دریافت وضعیت 2FA از IAM");
    } finally {
      setMfaLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (open && tab === "mfa") {
      loadMfaStatus();
    }
  }, [open, tab, loadMfaStatus]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError("");
    setPwSuccess("");
    if (newPassword !== confirmPassword) {
      setPwError("رمز عبور جدید و تکرار آن یکسان نیستند.");
      return;
    }
    setPwLoading(true);
    try {
      const res = await changePassword({ currentPassword, newPassword });
      setPwSuccess(res.message || "رمز عبور با موفقیت تغییر یافت.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      setPwError(err instanceof Error ? err.message : "خطا در تغییر رمز عبور");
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
      setMfaSuccess("احراز هویت دو مرحله‌ای فعال شد. کد QR زیر را در Google Authenticator اسکن کنید.");
      await loadMfaStatus();
    } catch (err: unknown) {
      setMfaError(err instanceof Error ? err.message : "خطا در فعال‌سازی 2FA");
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
      setMfaSuccess("احراز هویت دو مرحله‌ای غیرفعال شد.");
      await loadMfaStatus();
    } catch (err: unknown) {
      setMfaError(err instanceof Error ? err.message : "خطا در غیرفعال‌سازی 2FA");
    } finally {
      setMfaActionLoading(false);
    }
  };

  const handleCopySecret = async (secret: string) => {
    await navigator.clipboard.writeText(secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <ShieldIcon color="primary" />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            تنظیمات امنیتی حساب کاربری
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small" aria-label="بستن">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        variant="fullWidth"
        sx={{ borderBottom: 1, borderColor: "divider", px: 2 }}
      >
        <Tab value="password" icon={<KeyIcon fontSize="small" />} iconPosition="start" label="تغییر رمز عبور" />
        <Tab value="mfa" icon={<ShieldIcon fontSize="small" />} iconPosition="start" label="ورود دو مرحله‌ای (2FA)" />
      </Tabs>

      <DialogContent sx={{ pt: 3 }}>
        {tab === "password" ? (
          <Stack component="form" spacing={2.5} onSubmit={handlePasswordSubmit}>
            {pwError && <Alert severity="error">{pwError}</Alert>}
            {pwSuccess && <Alert severity="success">{pwSuccess}</Alert>}

            <TextField
              label="رمز عبور فعلی"
              type={showCurrent ? "text" : "password"}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              fullWidth
              dir="ltr"
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowCurrent((v) => !v)} edge="end" size="small">
                        {showCurrent ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />

            <TextField
              label="رمز عبور جدید"
              type={showNew ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              fullWidth
              dir="ltr"
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowNew((v) => !v)} edge="end" size="small">
                        {showNew ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />

            <TextField
              label="تکرار رمز عبور جدید"
              type={showNew ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              fullWidth
              dir="ltr"
            />

            <Alert severity="info">
              سیاست‌های پیچیدگی و طول رمز عبور مستقیماً از سامانه مدیریت هویت (IAM) اعمال می‌شوند.
            </Alert>

            <Button type="submit" variant="contained" disabled={pwLoading} fullWidth>
              {pwLoading ? "در حال ثبت در IAM..." : "تغییر رمز عبور"}
            </Button>
          </Stack>
        ) : (
          <Stack spacing={2.5}>
            {mfaError && <Alert severity="error">{mfaError}</Alert>}
            {mfaSuccess && <Alert severity="success">{mfaSuccess}</Alert>}

            {mfaLoading ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                <CircularProgress size={28} />
              </Box>
            ) : (
              <>
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    border: 1,
                    borderColor: "divider",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      وضعیت ورود دو مرحله‌ای (Google Authenticator)
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      متصل به سامانه مدیریت هویت (IAM)
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                    <Chip
                      label={mfaStatus?.isMfaEnabled ? "فعال" : "غیرفعال"}
                      color={mfaStatus?.isMfaEnabled ? "success" : "default"}
                      size="small"
                    />
                    <IconButton onClick={loadMfaStatus} size="small" aria-label="بروزرسانی">
                      <RefreshIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                </Box>

                {setupResult && (
                  <Box sx={{ p: 2, borderRadius: 2, border: 1, borderColor: "primary.main", textAlign: "center" }}>
                    {setupResult.qrCodeUri.startsWith("data:") && (
                      <Box
                        component="img"
                        src={setupResult.qrCodeUri}
                        alt="QR Code"
                        sx={{ width: 180, height: 180, mx: "auto", mb: 1.5, borderRadius: 1 }}
                      />
                    )}
                    <Typography variant="caption" sx={{ display: "block", mb: 1 }} color="text.secondary">
                      کلید دستی (Manual Setup Key):
                    </Typography>
                    <Stack direction="row" spacing={1} sx={{ justifyContent: "center", alignItems: "center" }}>
                      <Typography variant="body2" dir="ltr" sx={{ fontFamily: "monospace", fontWeight: 700 }}>
                        {setupResult.secretKey}
                      </Typography>
                      <IconButton size="small" onClick={() => handleCopySecret(setupResult.secretKey)}>
                        <ContentCopyIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                    {copied && (
                      <Typography variant="caption" color="success.main">
                        کپی شد!
                      </Typography>
                    )}
                  </Box>
                )}

                {mfaStatus?.isMfaEnabled && mfaStatus.methods.length > 0 ? (
                  <Stack spacing={1}>
                    {mfaStatus.methods.map((m) => (
                      <Box
                        key={m.id}
                        sx={{
                          p: 1.5,
                          borderRadius: 2,
                          border: 1,
                          borderColor: "divider",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {m.methodType}
                        </Typography>
                        <Button
                          size="small"
                          color="error"
                          variant="outlined"
                          disabled={mfaActionLoading}
                          onClick={() => handleDisableMfa(m.id)}
                        >
                          غیرفعال‌سازی
                        </Button>
                      </Box>
                    ))}
                  </Stack>
                ) : (
                  <Button
                    variant="contained"
                    disabled={mfaActionLoading}
                    onClick={handleEnableMfa}
                    fullWidth
                  >
                    {mfaActionLoading ? "در حال فعال‌سازی..." : "فعال‌سازی Google Authenticator"}
                  </Button>
                )}
              </>
            )}
          </Stack>
        )}
      </DialogContent>
    </Dialog>
  );
}
