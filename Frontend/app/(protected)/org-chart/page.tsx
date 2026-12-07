"use client";

import * as React from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import RequirePermission from "../../../src/components/RequirePermission";
import {
  Alert,
  Autocomplete,
  Box,
  CircularProgress,
  Container,
  TextField,
  Typography,
} from "@mui/material";
import { useMe } from "../../../src/features/auth/useAuth";
import { fetchOrgPosts, fetchSubtree } from "../../../src/features/org-chart/api";
import OrgChartTree from "../../../src/features/org-chart/OrgChartTree";
import type { OrganizationOption } from "../../../src/features/organizations/api";
import { useOrganizations } from "../../../src/features/organizations/useOrganizations";

/**
 * صفحه چارت سازمانی (سازمان کاربر جاری و زیرمجموعه‌ها).
 */
export default function OrgChartPage() {
  return (
    <RequirePermission permission="OrganizationStructure.Post.ViewHierarchy">
      <OrgChartContent />
    </RequirePermission>
  );
}

function OrgChartContent() {
  const { data: user } = useMe();
  const [selectedOrg, setSelectedOrg] = React.useState<OrganizationOption | null>(null);
  const [orgInputValue, setOrgInputValue] = React.useState("");
  const hasInitializedInputRef = React.useRef(false);

  const organizations = useOrganizations();

  // سازمان پیش‌فرض: سازمان خود کاربر جاری
  const defaultOrg = React.useMemo(
    () =>
      organizations.data?.find((o) => o.isCurrent) ??
      (user?.organizationId
        ? organizations.data?.find((o) => o.id === user.organizationId) ?? null
        : null),
    [organizations.data, user?.organizationId],
  );

  React.useEffect(() => {
    if (!hasInitializedInputRef.current && defaultOrg) {
      hasInitializedInputRef.current = true;
      setOrgInputValue(defaultOrg.name);
    }
  }, [defaultOrg]);

  const activeOrg = selectedOrg ?? defaultOrg;
  const organizationId = activeOrg?.id ?? user?.organizationId ?? null;

  const postsQuery = useQuery({
    queryKey: ["org-posts", organizationId],
    queryFn: () => fetchOrgPosts(organizationId!),
    enabled: organizationId !== null,
  });

  const roots =
    postsQuery.data?.items.filter((p) => p.parentId === null) ?? [];

  const subtrees = useQueries({
    queries: roots.map((root) => ({
      queryKey: ["subtree", root.id],
      queryFn: () => fetchSubtree(root.id),
      enabled: organizationId !== null,
    })),
  });

  const isLoading =
    postsQuery.isLoading || subtrees.some((q) => q.isLoading);
  const isError =
    postsQuery.isError || subtrees.some((q) => q.isError);

  return (
    <Container maxWidth="lg">
      <Box sx={{ py: 4 }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 2,
            mb: 3,
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            چارت سازمانی
          </Typography>
          <Autocomplete
            options={organizations.data ?? []}
            value={activeOrg}
            inputValue={orgInputValue}
            onChange={(_, value) => {
              setSelectedOrg(value);
              setOrgInputValue(value?.name ?? "");
            }}
            onInputChange={(_, value, reason) => {
              if (reason === "input") {
                hasInitializedInputRef.current = true;
                setOrgInputValue(value);
              } else if (reason === "clear") {
                hasInitializedInputRef.current = true;
                setOrgInputValue("");
                setSelectedOrg(null);
              }
            }}
            filterOptions={(options, state) => {
              const q = state.inputValue.trim().toLowerCase();
              if (!q || (activeOrg && q === activeOrg.name.trim().toLowerCase())) {
                return options;
              }
              return options.filter(
                (o) =>
                  o.name.toLowerCase().includes(q) ||
                  o.code.toLowerCase().includes(q),
              );
            }}
            getOptionLabel={(option) => option.name}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            size="small"
            sx={{ minWidth: 280 }}
            loading={organizations.isFetching}
            renderOption={(props, option) => {
              const { key, ...optionProps } = props;
              return (
                <Box
                  component="li"
                  key={key}
                  {...optionProps}
                  sx={{
                    display: "flex",
                    gap: 1,
                    alignItems: "center",
                    paddingInlineStart: `${16 + option.depth * 16}px !important`,
                  }}
                >
                  <Typography variant="body2">{option.name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {option.code}
                  </Typography>
                </Box>
              );
            }}
            renderInput={(params) => (
              <TextField {...params} label="انتخاب واحد سازمانی" />
            )}
          />
        </Box>
        {organizationId === null && (
          <Alert severity="warning">سازمان کاربر مشخص نیست.</Alert>
        )}
        {isLoading && (
          <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
            <CircularProgress />
          </Box>
        )}
        {isError && (
          <Alert severity="error">خطا در دریافت ساختار سازمانی.</Alert>
        )}
        {!isLoading && !isError && roots.length === 0 && (
          <Alert severity="info">
            پستی در واحد «{activeOrg?.name ?? "انتخاب‌شده"}» ثبت نشده است.
          </Alert>
        )}
        {!isLoading && !isError && (
          <OrgChartTree
            roots={subtrees
              .map((q) => q.data)
              .filter((n) => n !== undefined)}
          />
        )}
      </Box>
    </Container>
  );
}
