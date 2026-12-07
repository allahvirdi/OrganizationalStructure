"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AppBar,
  Avatar,
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import LogoutIcon from "@mui/icons-material/Logout";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import ShieldIcon from "@mui/icons-material/Shield";
import HistoryIcon from "@mui/icons-material/History";
import { useColorMode } from "../theme/ThemeRegistry";
import { filterMenuByPermissions } from "../config/menu";
import { useLogout, useMe } from "../features/auth/useAuth";
import { displayUserName } from "../lib/api/auth";
import { recordNavigation } from "../lib/api/logs";
import AccountSecurityModal from "./AccountSecurityModal";
import UserActivityModal from "./UserActivityModal";

const drawerWidth = 272;

/**
 * پوسته برنامه هم‌راستا با قالب سامانه برنامه عملیاتی (سایدبار + هدر + محتوا + تنظیمات امنیتی و کارنامه فعالیت).
 */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [securityOpen, setSecurityOpen] = React.useState(false);
  const [activityOpen, setActivityOpen] = React.useState(false);
  const pathname = usePathname();
  const { data: user } = useMe();

  const currentTitle = React.useMemo(
    () =>
      filterMenuByPermissions(user?.permissions, user?.roles).find(
        (item) => pathname === item.path || pathname.startsWith(`${item.path}/`),
      )?.label ?? "داشبورد",
    [pathname, user?.permissions, user?.roles],
  );

  React.useEffect(() => {
    if (user) {
      recordNavigation({ viewName: pathname, viewTitle: currentTitle });
    }
  }, [pathname, currentTitle, user]);

  // stylis-plugin-rtl mirrors the left anchor to the physical right edge.
  const drawer = (
    <SidebarContent
      onNavigate={() => setMobileOpen(false)}
      onOpenSecurity={() => setSecurityOpen(true)}
      onOpenActivity={() => setActivityOpen(true)}
    />
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      <Box
        component="nav"
        sx={{ width: { lg: drawerWidth }, flexShrink: { lg: 0 } }}
      >
        <Drawer
          variant="temporary"
          anchor="left"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", lg: "none" },
            "& .MuiDrawer-paper": { width: drawerWidth },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          anchor="left"
          sx={{
            display: { xs: "none", lg: "block" },
            "& .MuiDrawer-paper": { width: drawerWidth },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Header
          onMenu={() => setMobileOpen(true)}
          pathname={pathname}
          onOpenSecurity={() => setSecurityOpen(true)}
          onOpenActivity={() => setActivityOpen(true)}
        />
        <Box
          component="main"
          sx={{ p: { xs: 2, sm: 3, lg: 4 }, maxWidth: 1440, mx: "auto" }}
        >
          {children}
        </Box>
      </Box>
      <AccountSecurityModal open={securityOpen} onClose={() => setSecurityOpen(false)} />
      <UserActivityModal open={activityOpen} onClose={() => setActivityOpen(false)} />
    </Box>
  );
}

function SidebarContent({
  onNavigate,
  onOpenSecurity,
  onOpenActivity,
}: {
  onNavigate: () => void;
  onOpenSecurity: () => void;
  onOpenActivity: () => void;
}) {
  const { data: user } = useMe();
  const pathname = usePathname();
  const visibleMenu = React.useMemo(
    () => filterMenuByPermissions(user?.permissions, user?.roles),
    [user?.permissions, user?.roles],
  );

  return (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        p: 2.5,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 1, mb: 4 }}>
        <Box
          sx={{
            width: 44,
            height: 44,
            borderRadius: 3,
            bgcolor: "primary.main",
            color: "#fff",
            flexShrink: 0,
            boxShadow: "0 10px 15px rgba(5, 150, 105, 0.22)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <AccountTreeIcon />
        </Box>
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
            ساختار سازمانی
          </Typography>
          <Typography variant="caption" color="text.secondary">
            پنل راهبری سازمانی
          </Typography>
        </Box>
      </Box>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ px: 1.5, mb: 1, fontWeight: 700 }}
      >
        منوی اصلی
      </Typography>
      <List sx={{ display: "grid", gap: 0.5, p: 0 }}>
        {visibleMenu.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.path || pathname.startsWith(`${item.path}/`);
          return (
            <ListItemButton
              key={item.id}
              component={Link}
              href={item.path}
              onClick={onNavigate}
              selected={active}
              sx={{
                borderRadius: "12px",
                "&.Mui-selected": {
                  bgcolor: "primary.main",
                  color: "#fff",
                  "&:hover": { bgcolor: "primary.dark" },
                  "& .MuiListItemIcon-root": { color: "#fff" },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 36 }}>
                <Icon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          );
        })}
      </List>
      <Box sx={{ mt: "auto" }}>
        <Divider sx={{ my: 2 }} />
        <UserCard onOpenSecurity={onOpenSecurity} onOpenActivity={onOpenActivity} />
      </Box>
    </Box>
  );
}

function UserCard({
  onOpenSecurity,
  onOpenActivity,
}: {
  onOpenSecurity: () => void;
  onOpenActivity: () => void;
}) {
  const router = useRouter();
  const { data: user } = useMe();
  const logout = useLogout();
  const [anchor, setAnchor] = React.useState<null | HTMLElement>(null);

  return (
    <>
      <Box
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          p: 1,
          borderRadius: 2,
          cursor: "pointer",
          "&:hover": { bgcolor: "action.hover" },
        }}
      >
        <Avatar sx={{ bgcolor: "primary.main", width: 36, height: 36 }}>
          {displayUserName(user).charAt(0)}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
            {displayUserName(user)}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap dir="ltr">
            {user?.userId?.slice(0, 8) ?? "—"}
          </Typography>
        </Box>
      </Box>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
      >
        <MenuItem
          onClick={() => {
            setAnchor(null);
            onOpenActivity();
          }}
        >
          <HistoryIcon fontSize="small" sx={{ ml: 1 }} />
          کارنامه فعالیت من
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            onOpenSecurity();
          }}
        >
          <ShieldIcon fontSize="small" sx={{ ml: 1 }} />
          تنظیمات امنیتی و 2FA
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={() => {
            setAnchor(null);
            logout.mutate(undefined, {
              onSettled: () => router.replace("/"),
            });
          }}
        >
          <LogoutIcon fontSize="small" sx={{ ml: 1 }} />
          خروج
        </MenuItem>
      </Menu>
    </>
  );
}

function Header({
  onMenu,
  pathname,
  onOpenSecurity,
  onOpenActivity,
}: {
  onMenu: () => void;
  pathname: string;
  onOpenSecurity: () => void;
  onOpenActivity: () => void;
}) {
  const { mode, toggleMode } = useColorMode();
  const { data: user } = useMe();
  const title =
    filterMenuByPermissions(user?.permissions, user?.roles).find(
      (item) => pathname === item.path || pathname.startsWith(`${item.path}/`),
    )?.label ?? "داشبورد";

  return (
    <AppBar
      position="sticky"
      color="default"
      elevation={0}
      sx={{
        borderBottom: 1,
        borderColor: "divider",
        bgcolor: "background.default",
        backdropFilter: "blur(24px)",
      }}
    >
      <Toolbar sx={{ height: 82, minHeight: "82px !important", px: { xs: 2, sm: 3, lg: 4 }, gap: 1.5 }}>
        <IconButton
          onClick={onMenu}
          sx={{ display: { lg: "none" }, ml: 1 }}
          aria-label="باز کردن منو"
        >
          <MenuIcon />
        </IconButton>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: 12 }}>
            سامانه ساختار سازمانی
          </Typography>
          <Typography component="h1" sx={{ fontWeight: 800, fontSize: { xs: 20, sm: 24 } }}>
            {title}
          </Typography>
        </Box>
        <Box sx={{ flexGrow: 1 }} />
        <Tooltip title="کارنامه فعالیت من">
          <IconButton onClick={onOpenActivity} aria-label="کارنامه فعالیت من">
            <HistoryIcon />
          </IconButton>
        </Tooltip>
        <Tooltip title="تنظیمات امنیتی و ورود دو مرحله‌ای">
          <IconButton onClick={onOpenSecurity} aria-label="تنظیمات امنیتی">
            <ShieldIcon />
          </IconButton>
        </Tooltip>
        <IconButton onClick={toggleMode} aria-label="تغییر حالت نمایش">
          {mode === "dark" ? <LightModeIcon /> : <DarkModeIcon />}
        </IconButton>
      </Toolbar>
    </AppBar>
  );
}
