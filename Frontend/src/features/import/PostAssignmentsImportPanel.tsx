"use client";

import * as React from "react";
import { useMutation } from "@tanstack/react-query";
import { useOrganizations } from "../organizations/useOrganizations";
import type { OrganizationOption } from "../organizations/api";
import {
  importPostAssignments,
  POST_ASSIGNMENTS_TEMPLATE_URL,
} from "./api";
import { ApiError } from "../../lib/api/client";

import {
  Alert,
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  Container,
  Divider,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import DownloadIcon from "@mui/icons-material/Download";

/**
 * پنل بارگذاری دسته‌جمعی انتساب پست و پرسنل با کد پست و کد پرسنلی.
 */
export default function PostAssignmentsImportPanel() {
  const importMutation = useMutation({
    mutationFn: importPostAssignments,
  });

  const [organization, setOrganization] =
    React.useState<OrganizationOption | null>(null);
  const [organizationSearchTerm, setOrganizationSearchTerm] =
    React.useState("");
  const [file, setFile] = React.useState<File | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(
    null,
  );
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const organizations = useOrganizations({
    searchTerm: organizationSearchTerm,
  });
  const allOrganizations = useOrganizations();

  const defaultOrganization =
    organization ??
    (allOrganizations.data?.find((o) => o.isCurrent) ??
      allOrganizations.data?.[0] ??
      null);
  const selectedOrganization = organization ?? defaultOrganization;

  const handleSubmit = async () => {
    if (!selectedOrganization || !file) return;
    setSuccessMessage(null);
    try {
      const result = await importMutation.mutateAsync({
        organizationId: selectedOrganization.id,
        file,
      });
      setSuccessMessage(
        `✓ ${result.importedCount} انتساب پست و پرسنل با موفقیت حل و ثبت شد.`,
      );
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch {
      // خطا توسط Alert خودکار نمایش داده می‌شود
    }
  };

  const isSubmitting = importMutation.isPending;
  const canSubmit = Boolean(selectedOrganization && file && !isSubmitting);

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" sx={{ mb: 1 }}>
          انتساب پست و پرسنل (اکسل)
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          کد پست و کد پرسنلی را در فایل اکسل وارد کنید؛ سامانه ارتباط بین پست و پرسنل را به‌صورت خودکار پیدا و ثبت می‌کند.
        </Typography>

        <Divider sx={{ mb: 3 }} />

        <Autocomplete
          options={organizations.data ?? []}
          value={selectedOrganization}
          onChange={(_, newValue) => {
            setOrganization(newValue);
            setSuccessMessage(null);
          }}
          onInputChange={(_, newInput) => setOrganizationSearchTerm(newInput)}
          getOptionLabel={(option) => `${option.name} (${option.code})`}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          loading={organizations.isLoading}
          renderInput={(params) => (
            <TextField
              {...params}
              label="سازمان مقصد"
              placeholder="جستجو با نام یا کد سازمان…"
            />
          )}
          sx={{ mb: 3 }}
          noOptionsText="سازمانی یافت نشد"
          loadingText="در حال بارگذاری…"
        />

        <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
          <Button
            variant="outlined"
            component="a"
            href={POST_ASSIGNMENTS_TEMPLATE_URL}
            download
            startIcon={<DownloadIcon />}
          >
            دانلود قالب اکسل انتساب (.xlsx)
          </Button>

          <Button
            variant="outlined"
            component="label"
            startIcon={<UploadFileIcon />}
          >
            انتخاب فایل اکسل
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx"
              hidden
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setSuccessMessage(null);
              }}
            />
          </Button>
        </Box>

        {file && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            فایل انتخاب‌شده: {file.name} ({(file.size / 1024).toFixed(1)} کیلوبایت)
          </Typography>
        )}

        {successMessage && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {successMessage}
          </Alert>
        )}

        {importMutation.isError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {importMutation.error instanceof ApiError
              ? importMutation.error.message
              : "خطایی در بارگذاری انتساب‌ها رخ داد."}
          </Alert>
        )}

        <Button
          variant="contained"
          fullWidth
          size="large"
          onClick={handleSubmit}
          disabled={!canSubmit}
          startIcon={
            isSubmitting ? <CircularProgress size={20} /> : <UploadFileIcon />
          }
        >
          {isSubmitting ? "در حال ثبت انتساب‌ها…" : "ثبت انتساب‌های اکسل"}
        </Button>
      </Paper>
    </Container>
  );
}
