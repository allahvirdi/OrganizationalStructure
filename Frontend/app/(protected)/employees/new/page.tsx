"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Container,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import { useCreateEmployee } from "../../../../src/features/employees/useEmployees";
import {
  employeeSchema,
  type EmployeeForm,
} from "../../../../src/features/employees/schemas";
import type { OrganizationOption } from "../../../../src/features/organizations/api";
import { useOrganizations } from "../../../../src/features/organizations/useOrganizations";
import JalaliDatePicker from "../../../../src/components/JalaliDatePicker";
import { ApiError } from "../../../../src/lib/api/client";

/**
 * صفحه ثبت پرسنل جدید.
 */
export default function NewEmployeePage() {
  return (
    <NewEmployeeContent />
  );
}

function NewEmployeeContent() {
  const router = useRouter();
  const createEmployee = useCreateEmployee();
  const [organizationSearchTerm, setOrganizationSearchTerm] = React.useState("");
  const organizations = useOrganizations({ searchTerm: organizationSearchTerm });
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<EmployeeForm>({
    resolver: zodResolver(employeeSchema),
    defaultValues: { organizationId: "" },
  });

  const onSubmit = (values: EmployeeForm) => {
    createEmployee.mutate(
      {
        organizationId: values.organizationId,
        personnelCode: values.personnelCode,
        firstName: values.firstName,
        lastName: values.lastName,
        nationalCode: values.nationalCode,
        mobile: values.mobile?.trim() ? values.mobile.trim() : null,
        birthDate: values.birthDate?.trim() ? values.birthDate.trim() : null,
        serviceYears:
          values.serviceYears && values.serviceYears.trim() !== ""
            ? Number(values.serviceYears)
            : null,
        serviceMonths:
          values.serviceMonths && values.serviceMonths.trim() !== ""
            ? Number(values.serviceMonths)
            : null,
        pezhvakMobile: values.pezhvakMobile?.trim()
          ? values.pezhvakMobile.trim()
          : null,
      },
      {
        onSuccess: (id) => router.replace(`/employees/${id}`),
      },
    );
  };

  const serverError =
    createEmployee.error instanceof ApiError
      ? createEmployee.error.message
      : null;

  return (
    <Container maxWidth="sm">
      <Box sx={{ py: 4 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }} gutterBottom>
          پرسنل جدید
        </Typography>
        <Paper sx={{ p: 3 }}>
          <Box
            component="form"
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            sx={{ display: "grid", gap: 2 }}
          >
            <Controller
              name="organizationId"
              control={control}
              render={({ field, fieldState }) => {
                const selected =
                  (organizations.data ?? []).find(
                    (option) => option.id === field.value,
                  ) ?? null;
                return (
                  <Autocomplete<OrganizationOption, false, false, false>
                    options={organizations.data ?? []}
                    value={selected}
                    onChange={(_, value) => field.onChange(value?.id ?? "")}
                    getOptionLabel={(option) => option.name}
                    isOptionEqualToValue={(option, value) =>
                      option.id === value.id
                    }
                    loading={organizations.isFetching}
                    loadingText="در حال دریافت سازمان‌ها..."
                    noOptionsText={
                      organizations.isError
                        ? "خطا در دریافت سازمان‌ها"
                        : "سازمانی یافت نشد"
                    }
                    onInputChange={(_, value) =>
                      setOrganizationSearchTerm(value)
                    }
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="سازمان"
                        error={Boolean(fieldState.error)}
                        helperText={fieldState.error?.message}
                      />
                    )}
                  />
                );
              }}
            />
            <TextField
              label="کد پرسنلی (۸ رقم)"
              fullWidth
              error={Boolean(errors.personnelCode)}
              helperText={errors.personnelCode?.message}
              {...register("personnelCode")}
            />
            <TextField
              label="نام"
              fullWidth
              error={Boolean(errors.firstName)}
              helperText={errors.firstName?.message}
              {...register("firstName")}
            />
            <TextField
              label="نام خانوادگی"
              fullWidth
              error={Boolean(errors.lastName)}
              helperText={errors.lastName?.message}
              {...register("lastName")}
            />
            <TextField
              label="کد ملی"
              fullWidth
              error={Boolean(errors.nationalCode)}
              helperText={errors.nationalCode?.message}
              {...register("nationalCode")}
            />
            <TextField
              label="شماره همراه (اختیاری)"
              fullWidth
              error={Boolean(errors.mobile)}
              helperText={errors.mobile?.message}
              {...register("mobile")}
            />
            <Controller
              name="birthDate"
              control={control}
              render={({ field }) => (
                <JalaliDatePicker
                  label="تاریخ تولد (شمسی - اختیاری)"
                  value={field.value || null}
                  onChange={(iso) => field.onChange(iso ?? "")}
                  error={Boolean(errors.birthDate)}
                  helperText={errors.birthDate?.message}
                />
              )}
            />
            <Box sx={{ display: "flex", gap: 2 }}>
              <TextField
                label="سال سابقه (اختیاری)"
                fullWidth
                error={Boolean(errors.serviceYears)}
                helperText={errors.serviceYears?.message}
                {...register("serviceYears")}
              />
              <TextField
                label="ماه سابقه (۰ تا ۱۱ - اختیاری)"
                fullWidth
                error={Boolean(errors.serviceMonths)}
                helperText={errors.serviceMonths?.message}
                {...register("serviceMonths")}
              />
            </Box>
            <TextField
              label="موبایل پژواک (اختیاری)"
              fullWidth
              error={Boolean(errors.pezhvakMobile)}
              helperText={errors.pezhvakMobile?.message}
              {...register("pezhvakMobile")}
            />
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <Button
              type="submit"
              variant="contained"
              disabled={createEmployee.isPending}
            >
              ثبت پرسنل
            </Button>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
}
