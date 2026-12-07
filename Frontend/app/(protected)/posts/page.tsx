"use client";

import * as React from "react";
import Link from "next/link";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  Container,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import RequirePermission from "../../../src/components/RequirePermission";
import { useMe } from "../../../src/features/auth/useAuth";
import { usePosts, useSetPostStatus } from "../../../src/features/posts/usePosts";
import { ApiError } from "../../../src/lib/api/client";
import type { OrganizationOption } from "../../../src/features/organizations/api";
import { useOrganizations } from "../../../src/features/organizations/useOrganizations";

const pageSize = 10;

/**
 * فهرست پست‌های سازمان کاربر جاری و زیرمجموعه‌ها.
 */
export default function PostsPage() {
  return (
    <RequirePermission permission="OrganizationStructure.Post.View">
      <PostsContent />
    </RequirePermission>
  );
}

function PostsContent() {
  const { data: user } = useMe();
  const [page, setPage] = React.useState(0);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [draft, setDraft] = React.useState("");
  const [organizationFilter, setOrganizationFilter] = React.useState<OrganizationOption | null>(null);
  const [organizationSearchTerm, setOrganizationSearchTerm] = React.useState("");

  const organizations = useOrganizations({ searchTerm: organizationSearchTerm });

  const postsQuery = usePosts({
    organizationId: organizationFilter?.id || undefined,
    searchTerm: searchTerm || undefined,
    page: page + 1,
    pageSize,
  });

  return (
    <Container maxWidth="lg">
      <Box sx={{ py: 4 }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 2,
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            پست‌های سازمانی
          </Typography>
          <RequirePermission permission="OrganizationStructure.Post.Create" fallback={null}>
            <Button component={Link} href="/posts/new" variant="contained">
              پست جدید
            </Button>
          </RequirePermission>
        </Box>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, mb: 2, alignItems: "center" }}>
          <TextField
            label="جستجو (کد/عنوان)"
            size="small"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                setPage(0);
                setSearchTerm(draft);
              }
            }}
            sx={{ minWidth: 200 }}
          />
          <Autocomplete
            options={organizations.data ?? []}
            value={organizationFilter}
            onChange={(_, value) => {
              setOrganizationFilter(value);
              setPage(0);
            }}
            onInputChange={(_, value, reason) => {
              if (reason === "input" || reason === "clear") {
                setOrganizationSearchTerm(value);
              }
            }}
            getOptionLabel={(option) => option.name}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            size="small"
            sx={{ minWidth: 260 }}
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
              <TextField {...params} label="فیلتر سازمان (همه سازمان‌های قابل مشاهده)" />
            )}
          />
          <Button
            variant="outlined"
            onClick={() => {
              setPage(0);
              setSearchTerm(draft);
            }}
          >
            جستجو
          </Button>
          {(draft || organizationFilter) && (
            <Button
              variant="text"
              color="inherit"
              onClick={() => {
                setDraft("");
                setSearchTerm("");
                setOrganizationFilter(null);
                setPage(0);
              }}
            >
              پاک کردن فیلترها
            </Button>
          )}
        </Box>
        {postsQuery.isError && (
          <Alert severity="error">خطا در دریافت فهرست پست‌ها.</Alert>
        )}
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>کد</TableCell>
                <TableCell>عنوان</TableCell>
                <TableCell>سازمان</TableCell>
                <TableCell>حق امضا / مسئولیت</TableCell>
                <TableCell>وضعیت</TableCell>
                <TableCell>عملیات</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(postsQuery.data?.items ?? []).map((post) => (
                <PostRow key={post.id} post={post} />
              ))}
            </TableBody>
          </Table>
          <TablePagination
            component="div"
            count={postsQuery.data?.totalCount ?? 0}
            page={page}
            rowsPerPage={pageSize}
            rowsPerPageOptions={[pageSize]}
            onPageChange={(_, next) => setPage(next)}
            labelDisplayedRows={({ from, to, count }) =>
              `${from} تا ${to} از ${count}`
            }
          />
        </TableContainer>
      </Box>
    </Container>
  );
}

function PostRow({
  post,
}: {
  post: {
    id: string;
    code: string;
    title: string;
    isActive: boolean;
    organizationName?: string | null;
    hasSigningAuthority?: boolean;
    responsibilityTitles?: string[];
    authorityTitles?: string[];
  };
}) {
  const setStatus = useSetPostStatus(post.id);
  const [error, setError] = React.useState<string | null>(null);

  const authorityLabels = [
    ...(post.responsibilityTitles ?? []),
    ...(post.authorityTitles ?? []),
  ];

  return (
    <TableRow>
      <TableCell>{post.code}</TableCell>
      <TableCell>{post.title}</TableCell>
      <TableCell>{post.organizationName ?? "—"}</TableCell>
      <TableCell>
        <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap" }}>
          {post.hasSigningAuthority && (
            <Chip label="صاحب امضا" size="small" color="primary" variant="outlined" />
          )}
          {authorityLabels.map((label) => (
            <Chip key={label} label={label} size="small" variant="outlined" />
          ))}
          {authorityLabels.length === 0 && !post.hasSigningAuthority && (
            <Typography variant="caption" color="text.secondary">
              —
            </Typography>
          )}
        </Box>
      </TableCell>
      <TableCell>
        <Chip
          label={post.isActive ? "فعال" : "غیرفعال"}
          size="small"
          color={post.isActive ? "success" : "default"}
        />
      </TableCell>
      <TableCell>
        <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
          <Button component={Link} href={`/posts/${post.id}`} size="small">
            جزئیات
          </Button>
          <Button
            size="small"
            color={post.isActive ? "warning" : "success"}
            disabled={setStatus.isPending}
            onClick={() => {
              setError(null);
              setStatus.mutate(!post.isActive, {
                onError: (e) => {
                  setError(
                    e instanceof ApiError ? e.message : "خطا در تغییر وضعیت.",
                  );
                },
              });
            }}
          >
            {post.isActive ? "غیرفعال" : "فعال"}
          </Button>
        </Box>
        {error && (
          <Typography variant="caption" color="error">
            {error}
          </Typography>
        )}
      </TableCell>
    </TableRow>
  );
}
