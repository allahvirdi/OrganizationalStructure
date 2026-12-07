"use client";

import * as React from "react";
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  IconButton,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import { getAdminLogs, type AppLogEntry, type LogCategoryValue } from "../../../src/lib/api/logs";

/**
 * صفحه جستجوی متمرکز لاگ‌های امنیتی، کاربری و پرفورمنس در Elasticsearch (مخصوص ادمین).
 */
export default function AdminLogsPage() {
  const [category, setCategory] = React.useState<LogCategoryValue | "all">("all");
  const [severity, setSeverity] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [items, setItems] = React.useState<AppLogEntry[]>([]);
  const [counts, setCounts] = React.useState({ security: 0, activity: 0, performance: 0, source: "" });
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  const load = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAdminLogs({
        category: category === "all" ? undefined : category,
        severity: severity || undefined,
        search: search || undefined,
        pageSize: 100,
      });
      setItems(res.items);
      setCounts({
        security: res.securityCount,
        activity: res.activityCount,
        performance: res.performanceCount,
        source: res.source,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "خطا در بازیابی لاگ‌های سیستم");
    } finally {
      setLoading(false);
    }
  }, [category, severity, search]);

  React.useEffect(() => {
    load();
  }, [load]);

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="caption" color="text.secondary">لاگ‌های امنیتی</Typography>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>{counts.security}</Typography>
          </CardContent>
        </Card>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="caption" color="text.secondary">لاگ‌های فعالیت کاربری</Typography>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>{counts.activity}</Typography>
          </CardContent>
        </Card>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="caption" color="text.secondary">لاگ‌های پرفورمنس</Typography>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>{counts.performance}</Typography>
          </CardContent>
        </Card>
      </Stack>

      <Card>
        <Box sx={{ borderBottom: 1, borderColor: "divider", px: 2, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Tabs value={category} onChange={(_, v) => setCategory(v)}>
            <Tab value="all" label="همه" />
            <Tab value={1} label="امنیتی" />
            <Tab value={2} label="فعالیت کاربری" />
            <Tab value={3} label="پرفورمنس" />
          </Tabs>
          {counts.source && <Chip label={`منبع: ${counts.source}`} size="small" variant="outlined" />}
        </Box>

        <CardContent>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mb: 2 }}>
            <TextField
              size="small"
              fullWidth
              placeholder="جستجو در نام کاربر، عملیات، مسیر..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <TextField
              select
              size="small"
              label="شدت"
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              sx={{ minWidth: 160 }}
            >
              <MenuItem value="">همه</MenuItem>
              <MenuItem value="Information">Information</MenuItem>
              <MenuItem value="Warning">Warning</MenuItem>
              <MenuItem value="Error">Error</MenuItem>
            </TextField>
            <IconButton onClick={load} aria-label="بروزرسانی">
              <RefreshIcon />
            </IconButton>
          </Stack>

          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
              <CircularProgress size={28} />
            </Box>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>زمان</TableCell>
                  <TableCell>دسته</TableCell>
                  <TableCell>شدت</TableCell>
                  <TableCell>کاربر</TableCell>
                  <TableCell>شرح عملیات</TableCell>
                  <TableCell>مسیر / IP</TableCell>
                  <TableCell>کد / زمان</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell dir="ltr" sx={{ whiteSpace: "nowrap", fontSize: 12 }}>
                      {new Date(row.timestampUtc).toLocaleString("fa-IR")}
                    </TableCell>
                    <TableCell>
                      <Chip label={row.categoryName} size="small" />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={row.severity}
                        size="small"
                        color={row.severity === "Error" ? "error" : row.severity === "Warning" ? "warning" : "default"}
                      />
                    </TableCell>
                    <TableCell>{row.displayName || row.userName || "—"}</TableCell>
                    <TableCell>{row.actionTitle}</TableCell>
                    <TableCell dir="ltr" sx={{ fontSize: 12 }}>
                      {row.path ?? "—"} {row.ipAddress ? `(${row.ipAddress})` : ""}
                    </TableCell>
                    <TableCell dir="ltr" sx={{ fontSize: 12 }}>
                      {row.statusCode ?? "—"} {row.elapsedMs != null ? `/ ${row.elapsedMs}ms` : ""}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
}
