"use client";

import * as React from "react";
import Link from "next/link";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import WorkIcon from "@mui/icons-material/Work";
import PeopleIcon from "@mui/icons-material/People";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import FileUploadOutlinedIcon from "@mui/icons-material/FileUploadOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useMe } from "../../../src/features/auth/useAuth";
import { displayUserName } from "../../../src/lib/api/auth";

const quickActions = [
  {
    label: "چارت سازمانی",
    desc: "مشاهده ساختار درختی واحدها و پست‌ها",
    path: "/org-chart",
    icon: AccountTreeIcon,
    color: "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400",
  },
  {
    label: "پست‌های سازمانی",
    desc: "مدیریت و ویرایش پست‌ها و جایگاه‌ها",
    path: "/posts",
    icon: WorkIcon,
    color: "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400",
  },
  {
    label: "پرسنل",
    desc: "فهرست کارکنان و انتصاب‌های شغلی",
    path: "/employees",
    icon: PeopleIcon,
    color: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400",
  },
  {
    label: "مسئولیت‌ها",
    desc: "تعریف شرح وظایف و مسئولیت‌های سازمانی",
    path: "/responsibilities",
    icon: AssignmentOutlinedIcon,
    color: "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400",
  },
  {
    label: "حق امضاها",
    desc: "مدیریت اختیارات و سطوح امضای مجاز",
    path: "/authorities",
    icon: VerifiedUserOutlinedIcon,
    color: "bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400",
  },
  {
    label: "ورود اطلاعات ساختار",
    desc: "بارگذاری گروهی پست‌ها و پرسنل",
    path: "/import",
    icon: FileUploadOutlinedIcon,
    color: "bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400",
  },
] as const;

/**
 * داشبورد سامانه ساختار سازمانی — طراحی یکپارچه مطابق DashboardOverview سامانه OperationalPlan.
 */
export default function DashboardPage() {
  const { data: user } = useMe();

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <ShieldOutlinedIcon sx={{ fontSize: 24 }} />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              خوش آمدید، {displayUserName(user) || "کاربر گرامی"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              نمای کلی سامانه ساختار سازمانی و دسترسی سریع به بخش‌های مدیریتی
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/org-chart"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors shadow-sm shadow-blue-500/20"
          >
            <AccountTreeIcon sx={{ fontSize: 16 }} />
            <span>مشاهده چارت سازمانی</span>
          </Link>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <div className="lg:col-span-2 p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              دسترسی سریع به ماژول‌ها
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              بخش‌های پرکاربرد مدیریت ساختار سازمانی
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {quickActions.map(({ label, desc, path, icon: Icon, color }) => (
              <Link
                key={path}
                href={path}
                className="group p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:bg-blue-50/40 dark:hover:bg-blue-950/20 hover:border-blue-300 dark:hover:border-blue-800 transition-all flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
                    <Icon sx={{ fontSize: 20 }} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-300 transition-colors">
                      {label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                      {desc}
                    </div>
                  </div>
                </div>
                <ArrowBackIcon
                  sx={{ fontSize: 16 }}
                  className="text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 shrink-0 mt-1 transition-transform group-hover:-translate-x-0.5"
                />
              </Link>
            ))}
          </div>
        </div>

        {/* Session Info */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              اطلاعات نشست کاربری
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              احراز هویت متمرکز IAM
            </p>
          </div>

          <div className="space-y-2.5">
            <InfoRow label="نام و نام خانوادگی" value={displayUserName(user)} />
            <InfoRow label="شناسه کاربر" value={user?.userId ?? "—"} ltr />
            <InfoRow label="مستأجر" value={user?.tenantId ?? "—"} ltr />
            <InfoRow label="سازمان" value={user?.organizationId ?? "—"} ltr />
            <InfoRow
              label="نقش‌ها"
              value={user?.roles?.length ? user.roles.join("، ") : "—"}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value, ltr = false }: { label: string; value: string; ltr?: boolean }) {
  return (
    <div className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
      <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</div>
      <div
        dir={ltr ? "ltr" : "rtl"}
        className={`text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5 break-all ${
          ltr ? "text-left font-mono" : "text-right"
        }`}
      >
        {value}
      </div>
    </div>
  );
}
