"use client";

import * as React from "react";
import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import HistoryIcon from "@mui/icons-material/History";
import RefreshIcon from "@mui/icons-material/Refresh";
import { getMyActivityLogs, type AppLogEntry } from "../lib/api/logs";

interface UserActivityModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * پنجره کارنامه فعالیت شخصی کاربر متصل به لاگ‌های Elasticsearch.
 */
export default function UserActivityModal({ open, onClose }: UserActivityModalProps) {
  const [items, setItems] = React.useState<AppLogEntry[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [source, setSource] = React.useState("");

  const loadLogs = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getMyActivityLogs({ search: search || undefined, pageSize: 50 });
      setItems(res.items);
      setSource(res.source);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "خطا در دریافت سوابق فعالیت");
    } finally {
      setLoading(false);
    }
  }, [search]);

  React.useEffect(() => {
    if (open) {
      loadLogs();
    }
  }, [open, loadLogs]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <HistoryIcon color="primary" />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            کارنامه فعالیت من
          </Typography>
          {source && <Chip label={source} size="small" variant="outlined" />}
        </Box>
        <IconButton onClick={onClose} size="small" aria-label="بستن">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        <Stack direction="row" spacing={1.5} sx={{ mb: 2, mt: 1 }}>
          <TextField
            size="small"
            fullWidth
            placeholder="جستجو در عنوان یا مسیر..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <IconButton onClick={loadLogs} aria-label="بروزرسانی">
            <RefreshIcon />
          </IconButton>
        </Stack>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
            <CircularProgress size={28} />
          </Box>
        ) : items.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", py: 4 }}>
            هنوز فعالیتی ثبت نشده است.
          </Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>زمان</TableCell>
                <TableCell>رویداد</TableCell>
                <TableCell>شرح عملیات</TableCell>
                <TableCell>مسیر</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell dir="ltr" sx={{ whiteSpace: "nowrap", fontSize: 12 }}>
                    {new Date(row.timestampUtc).toLocaleString("fa-IR")}
                  </TableCell>
                  <TableCell>
                    <Chip label={row.eventType} size="small" variant="outlined" />
                  </TableCell>
                  <TableCell>{row.actionTitle}</TableCell>
                  <TableCell dir="ltr" sx={{ fontSize: 12 }}>
                    {row.path ?? "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DialogContent>
    </Dialog>
  );
}
