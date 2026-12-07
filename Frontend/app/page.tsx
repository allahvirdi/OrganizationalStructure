"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import RefreshIcon from "@mui/icons-material/Refresh";
import { useLogin, useMe, useVerifyMfa } from "../src/features/auth/useAuth";
import { ApiError } from "../src/lib/api/client";
import { getCaptchaImageUrl, refreshCaptcha } from "../src/lib/api/auth";

const loginSchema = z.object({
  userName: z.string().min(1, "نام کاربری الزامی است."),
  password: z.string().min(1, "رمز عبور الزامی است."),
});

type LoginForm = z.infer<typeof loginSchema>;

/**
 * صفحه لندینگ سامانه = صفحه ورود (الگوی BFF + کپچای هوشمند IAM + ورود دو مرحله‌ای).
 */
export default function LandingLoginPage() {
  const router = useRouter();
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
    formState: { errors },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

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
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "background.default",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: 2,
        bgcolor: "background.default",
      }}
    >
      <Box sx={{ width: "100%", maxWidth: 424 }}>
        <Box sx={{ textAlign: "center", mb: 3 }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: 4,
              mx: "auto",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: "primary.main",
              color: "#fff",
              boxShadow: "0 18px 50px rgba(37, 99, 235, 0.22)",
            }}
          >
            <AccountTreeIcon />
          </Box>
          <Typography variant="h5" component="h1" sx={{ mt: 2 }}>
            سامانه ساختار سازمانی
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            هسته مرجع مدیریت پست‌ها، پرسنل، مسئولیت‌ها و اختیارها
          </Typography>
        </Box>
        <Paper sx={{ p: { xs: 3, sm: 4 } }}>
          {mfaChallengeToken ? (
            <Box component="form" onSubmit={onMfaSubmit} sx={{ display: "grid", gap: 2 }}>
              <Typography variant="subtitle1" component="h2">
                تأیید ورود دو مرحله‌ای (Google Authenticator)
              </Typography>
              <TextField
                label="کد ۶ رقمی تایید"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                dir="ltr"
                required
                fullWidth
              />
              {serverError && <Alert severity="error">{serverError}</Alert>}
              <Button type="submit" variant="contained" disabled={verifyMfa.isPending} fullWidth>
                {verifyMfa.isPending ? "در حال بررسی..." : "تأیید و ورود"}
              </Button>
              <Button variant="text" onClick={() => setMfaChallengeToken(null)} fullWidth>
                بازگشت
              </Button>
            </Box>
          ) : (
            <>
              <Typography variant="subtitle1" component="h2" gutterBottom>
                ورود به سامانه
              </Typography>
              <Box
                component="form"
                onSubmit={handleSubmit(onSubmit)}
                noValidate
                sx={{ mt: 1, display: "grid", gap: 2 }}
              >
                <TextField
                  label="نام کاربری"
                  fullWidth
                  error={Boolean(errors.userName)}
                  helperText={errors.userName?.message}
                  {...register("userName")}
                />
                <TextField
                  label="رمز عبور"
                  type="password"
                  fullWidth
                  error={Boolean(errors.password)}
                  helperText={errors.password?.message}
                  {...register("password")}
                />
                {requireCaptcha && captchaId && (
                  <Box sx={{ p: 1.5, borderRadius: 2, border: 1, borderColor: "warning.main", bgcolor: "action.hover" }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
                      کد امنیتی زیر را وارد کنید:
                    </Typography>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1.5 }}>
                      <Box
                        component="img"
                        src={getCaptchaImageUrl(captchaId)}
                        alt="کد امنیتی"
                        sx={{ height: 42, borderRadius: 1, border: 1, borderColor: "divider", bgcolor: "#fff" }}
                      />
                      <Tooltip title="دریافت تصویر جدید">
                        <IconButton onClick={handleRefreshCaptcha} size="small" aria-label="تغییر کپچا">
                          <RefreshIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                    <TextField
                      label="حروف تصویر"
                      value={captchaInput}
                      onChange={(e) => setCaptchaInput(e.target.value)}
                      dir="ltr"
                      size="small"
                      required
                      fullWidth
                    />
                  </Box>
                )}
                {serverError && <Alert severity="error">{serverError}</Alert>}
                <Button
                  type="submit"
                  variant="contained"
                  disabled={login.isPending || (requireCaptcha && !captchaInput.trim())}
                  fullWidth
                >
                  {login.isPending ? "در حال ورود…" : "ورود"}
                </Button>
              </Box>
            </>
          )}
        </Paper>
      </Box>
    </Box>
  );
}
