"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import LogoutIcon from "@mui/icons-material/Logout";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import HistoryIcon from "@mui/icons-material/History";
import KeyIcon from "@mui/icons-material/Key";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import { useColorMode } from "../theme/ThemeRegistry";
import { filterMenuByPermissions, type MenuItem } from "../config/menu";
import { useLogout, useMe } from "../features/auth/useAuth";
import { displayUserName } from "../lib/api/auth";
import { recordNavigation } from "../lib/api/logs";
import AccountSecurityModal from "./AccountSecurityModal";
import UserActivityModal from "./UserActivityModal";

/**
 * پوسته برنامه — طراحی یکپارچه دقیقاً مطابق Sidebar + Header + BreadcrumbBar سامانه OperationalPlan.
 */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);
  const [securityOpen, setSecurityOpen] = React.useState(false);
  const [securityTab, setSecurityTab] = React.useState<"password" | "mfa">("password");
  const [activityOpen, setActivityOpen] = React.useState(false);
  const [profileOpen, setProfileOpen] = React.useState(false);

  const profileRef = React.useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { mode, toggleMode } = useColorMode();
  const { data: user } = useMe();
  const logout = useLogout();

  const visibleItems = React.useMemo(
    () => filterMenuByPermissions(user?.permissions, user?.roles),
    [user?.permissions, user?.roles],
  );

  const currentTitle = React.useMemo(
    () =>
      visibleItems.find(
        (item) => pathname === item.path || pathname.startsWith(`${item.path}/`),
      )?.label ?? "داشبورد",
    [pathname, visibleItems],
  );

  React.useEffect(() => {
    if (user) {
      recordNavigation({ viewName: pathname, viewTitle: currentTitle });
    }
  }, [pathname, currentTitle, user]);

  React.useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const navGroups = React.useMemo(() => {
    const mainIds = new Set(["dashboard", "org-chart"]);
    const coreIds = new Set(["posts", "employees", "responsibilities", "authorities"]);
    const adminIds = new Set(["import", "logs", "releases"]);

    const groups: { title: string; items: MenuItem[] }[] = [
      { title: "ناوبری اصلی", items: visibleItems.filter((i) => mainIds.has(i.id)) },
      { title: "ساختار و اطلاعات پایه", items: visibleItems.filter((i) => coreIds.has(i.id)) },
      { title: "مدیریت و نظارت", items: visibleItems.filter((i) => adminIds.has(i.id)) },
    ];
    return groups.filter((g) => g.items.length > 0);
  }, [visibleItems]);

  const userNameText = displayUserName(user) || "کاربر سامانه";
  const primaryRole = user?.roles?.[0] ?? "کاربر";
  const avatarLetter = userNameText.trim().slice(0, 1) || "ک";
  const appVersion = process.env.NEXT_PUBLIC_APP_VERSION ?? "1.1.0";
  const isSystemAdmin = user?.roles?.includes("SystemAdmin") === true;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 transition-colors">
      {/* Brand Header matching OperationalPlan */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <Link href="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-9 h-9 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
            <AccountTreeIcon sx={{ fontSize: 20 }} />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                سامانه ساختار سازمانی
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                پنل راهبری سازمانی ۱۴۰۵
              </div>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? "باز کردن منو" : "جمع کردن منو"}
          className="hidden lg:flex p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {collapsed ? <ChevronLeftIcon sx={{ fontSize: 18 }} /> : <ChevronRightIcon sx={{ fontSize: 18 }} />}
        </button>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="بستن منو"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <CloseIcon sx={{ fontSize: 18 }} />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                <span>{group.title}</span>
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path || pathname.startsWith(`${item.path}/`);
              return (
                <Link
                  key={item.id}
                  href={item.path}
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/70 font-semibold"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 border border-transparent"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      sx={{ fontSize: 18 }}
                      className={`shrink-0 ${
                        isActive ? "text-blue-700 dark:text-blue-400" : "text-slate-400 dark:text-slate-500"
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Sidebar Footer — Software Version */}
      <div className="shrink-0 px-3 py-2.5 border-t border-slate-200 dark:border-slate-800 text-center">
        {collapsed ? (
          isSystemAdmin ? (
            <Link
              href="/releases"
              title={`نسخه ${appVersion} — مشاهده نگارش‌ها`}
              className="text-[10px] font-medium text-slate-400 hover:text-blue-600 dark:text-slate-500 dark:hover:text-blue-400 tabular-nums transition-colors"
              dir="ltr"
            >
              v{appVersion}
            </Link>
          ) : (
            <span
              title={`نسخه ${appVersion}`}
              className="text-[10px] font-medium text-slate-400 dark:text-slate-500 tabular-nums"
              dir="ltr"
            >
              v{appVersion}
            </span>
          )
        ) : isSystemAdmin ? (
          <Link
            href="/releases"
            className="flex items-center justify-between text-[11px] text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 px-1 transition-colors"
          >
            <span>نسخه نرم‌افزار</span>
            <span className="font-semibold tabular-nums" dir="ltr">
              v{appVersion}
            </span>
          </Link>
        ) : (
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-1">
            <span>نسخه نرم‌افزار</span>
            <span
              className="font-semibold text-slate-600 dark:text-slate-300 tabular-nums"
              dir="ltr"
            >
              v{appVersion}
            </span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? "w-20" : "w-72"
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 h-full shadow-2xl">{sidebarContent}</div>
          <div
            className="flex-1 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Header matching OperationalPlan */}
        <header className="sticky top-0 z-30 h-16 px-4 lg:px-6 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="باز کردن منو"
              className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <MenuIcon sx={{ fontSize: 20 }} />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {currentTitle}
              </h1>
              <p className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                سامانه جامع مدیریت ساختار سازمانی
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleMode}
              title={mode === "dark" ? "تغییر به حالت روشن" : "تغییر به حالت تیره"}
              aria-label="تغییر حالت روشن و تیره"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              {mode === "dark" ? <LightModeIcon sx={{ fontSize: 18 }} /> : <DarkModeIcon sx={{ fontSize: 18 }} />}
            </button>

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2.5 pl-2.5 pr-1.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {avatarLetter}
                </div>
                <div className="hidden sm:block text-right leading-tight">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {userNameText}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {primaryRole}
                  </div>
                </div>
                <KeyboardArrowDownIcon sx={{ fontSize: 16 }} className="text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute left-0 mt-2 w-60 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-2 z-50 text-right">
                  <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {userNameText}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {user?.roles?.join("، ") || "کاربر"}
                    </div>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setSecurityTab("password");
                        setSecurityOpen(true);
                      }}
                      className="w-full px-4 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                    >
                      <KeyIcon sx={{ fontSize: 16 }} className="text-slate-400" />
                      <span>تغییر رمز عبور</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setSecurityTab("mfa");
                        setSecurityOpen(true);
                      }}
                      className="w-full px-4 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                    >
                      <ShieldOutlinedIcon sx={{ fontSize: 16 }} className="text-blue-600 dark:text-blue-400" />
                      <span>ورود دو مرحله‌ای (2FA)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setActivityOpen(true);
                      }}
                      className="w-full px-4 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                    >
                      <HistoryIcon sx={{ fontSize: 16 }} className="text-slate-400" />
                      <span>کارنامه فعالیت من</span>
                    </button>
                  </div>

                  <div className="border-t border-slate-100 dark:border-slate-800 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        logout.mutate(undefined, { onSettled: () => router.replace("/") });
                      }}
                      className="w-full px-4 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2.5"
                    >
                      <LogoutIcon sx={{ fontSize: 16 }} />
                      <span>خروج از سامانه</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* BreadcrumbBar matching OperationalPlan */}
        <div className="px-4 lg:px-6 py-2.5 bg-white/60 dark:bg-slate-900/40 border-b border-slate-200/70 dark:border-slate-800/70 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Link
            href="/dashboard"
            className="flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            <HomeOutlinedIcon sx={{ fontSize: 15 }} />
            <span>سامانه ساختار سازمانی</span>
          </Link>
          <ChevronLeftIcon sx={{ fontSize: 14 }} className="text-slate-400" />
          <span className="font-semibold text-slate-800 dark:text-slate-200">{currentTitle}</span>
        </div>

        {/* Main Container */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      <AccountSecurityModal
        open={securityOpen}
        onClose={() => setSecurityOpen(false)}
        initialTab={securityTab}
      />
      <UserActivityModal open={activityOpen} onClose={() => setActivityOpen(false)} />
    </div>
  );
}
