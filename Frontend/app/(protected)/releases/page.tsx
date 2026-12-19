"use client";

import * as React from "react";
import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Paper,
  Typography,
} from "@mui/material";
import NewReleasesOutlinedIcon from "@mui/icons-material/NewReleasesOutlined";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import BuildOutlinedIcon from "@mui/icons-material/BuildOutlined";
import TuneOutlinedIcon from "@mui/icons-material/TuneOutlined";
import { useMe } from "../../../src/features/auth/useAuth";
import {
  CURRENT_VERSION,
  RELEASES,
  type ChangeCategory,
  type ReleaseType,
} from "../../../src/config/releases";

const TYPE_META: Record<
  ReleaseType,
  { label: string; color: "primary" | "info" | "default" }
> = {
  major: { label: "اصلی (Major)", color: "primary" },
  minor: { label: "قابلیت جدید (Minor)", color: "info" },
  patch: { label: "اصلاحیه (Patch)", color: "default" },
};

const CATEGORY_META: Record<
  ChangeCategory,
  { label: string; icon: React.ReactNode; chipColor: "success" | "info" | "warning" }
> = {
  added: {
    label: "افزوده‌شده",
    icon: <CheckCircleIcon fontSize="small" color="success" />,
    chipColor: "success",
  },
  changed: {
    label: "تغییریافته",
    icon: <TuneOutlinedIcon fontSize="small" color="info" />,
    chipColor: "info",
  },
  fixed: {
    label: "رفع خطا",
    icon: <BuildOutlinedIcon fontSize="small" color="warning" />,
    chipColor: "warning",
  },
};

/**
 * صفحه تاریخچه نگارش‌ها و نسخه فعلی سامانه (فقط قابل مشاهده توسط SystemAdmin).
 */
export default function ReleasesPage() {
  const { data: user, isLoading } = useMe();

  if (isLoading) {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: "center" }}>
        <CircularProgress />
      </Container>
    );
  }

  const isSystemAdmin = user?.roles?.includes("SystemAdmin") === true;
  if (!isSystemAdmin) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Alert severity="error">
          دسترسی به صفحه نگارش‌های سامانه فقط برای مدیر سیستم (SystemAdmin) مجاز است.
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 2 }}>
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <NewReleasesOutlinedIcon color="primary" sx={{ fontSize: 32 }} />
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                نگارش‌ها و تاریخچه تغییرات
              </Typography>
              <Typography variant="body2" color="text.secondary">
                فهرست رسمی نسخه‌ها و تغییرات سامانه ساختار سازمانی (ویژه SystemAdmin)
              </Typography>
            </Box>
          </Box>
          <Chip
            label={`نسخه فعلی: v${CURRENT_VERSION}`}
            color="primary"
            sx={{ fontWeight: 700, direction: "ltr" }}
          />
        </Box>
      </Paper>

      <Box sx={{ display: "grid", gap: 2.5 }}>
        {RELEASES.map((release) => {
          const isCurrent = release.version === CURRENT_VERSION;
          const typeMeta = TYPE_META[release.type];

          return (
            <Paper
              key={release.version}
              sx={{
                p: 3,
                border: isCurrent ? "1px solid" : undefined,
                borderColor: isCurrent ? "primary.main" : undefined,
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 1.5,
                  mb: 1.5,
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 700, direction: "ltr" }}
                  >
                    v{release.version}
                  </Typography>
                  <Chip
                    label={typeMeta.label}
                    color={typeMeta.color}
                    size="small"
                    variant="outlined"
                  />
                  {isCurrent && (
                    <Chip label="نسخه فعال" color="success" size="small" />
                  )}
                </Box>
                <Typography variant="caption" color="text.secondary">
                  تاریخ انتشار: {release.date}
                </Typography>
              </Box>

              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1.5 }}>
                {release.title}
              </Typography>

              <Divider sx={{ mb: 2 }} />

              <Box sx={{ display: "grid", gap: 1.25 }}>
                {release.changes.map((change, idx) => {
                  const meta = CATEGORY_META[change.category];
                  return (
                    <Box
                      key={idx}
                      sx={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 1.25,
                      }}
                    >
                      <Box sx={{ mt: 0.25 }}>{meta.icon}</Box>
                      <Chip
                        label={meta.label}
                        color={meta.chipColor}
                        size="small"
                        variant="outlined"
                        sx={{ minWidth: 82, flexShrink: 0 }}
                      />
                      <Typography variant="body2" sx={{ lineHeight: 1.8 }}>
                        {change.text}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            </Paper>
          );
        })}
      </Box>
    </Container>
  );
}
