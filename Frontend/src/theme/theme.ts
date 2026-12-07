import { createTheme, type PaletteMode } from "@mui/material/styles";

/**
 * پالت‌های استخراج‌شده از SampleAdminPanel (مرجع بصری/UX).
 */
const ink = {
  50: "#f8fafc",
  100: "#f1f5f9",
  200: "#e2e8f0",
  300: "#cbd5e1",
  400: "#94a3b8",
  500: "#64748b",
  600: "#475569",
  700: "#334155",
  800: "#1e293b",
  900: "#0f172a",
};

const brand = {
  50: "#eff6ff",
  100: "#dbeafe",
  200: "#bfdbfe",
  300: "#93c5fd",
  400: "#60a5fa",
  500: "#3b82f6",
  600: "#2563eb",
  700: "#1d4ed8",
  800: "#1e40af",
  900: "#1e3a8a",
};

const secondaryScale = {
  50: "#eff6ff",
  100: "#dbeafe",
  200: "#bfdbfe",
  300: "#93c5fd",
  400: "#60a5fa",
  500: "#3b82f6",
  600: "#2563eb",
  700: "#1d4ed8",
  800: "#1e40af",
  900: "#1e3a8a",
};

/**
 * فونت رسمی قالب مرجع.
 */
const fontStack = '"Vazirmatn", "Segoe UI", Tahoma, sans-serif';

/**
 * سایه کارت قالب (boxShadow.card).
 */
const shadowCard = "0 8px 30px rgba(31, 49, 61, 0.06)";

/**
 * سایه شناور قالب (boxShadow.float).
 */
const shadowFloat = "0 18px 50px rgba(31, 49, 61, 0.12)";

/**
 * ساخت تم MUI همسو با قالب (راست‌به‌چپ + وزیرمتن + روشن/تیره).
 */
export function createAppTheme(mode: PaletteMode) {
  const isDark = mode === "dark";
  const line = isDark ? "rgba(255, 255, 255, 0.1)" : ink[100];
  return createTheme({
    direction: "rtl",
    breakpoints: { values: { xs: 0, sm: 640, md: 768, lg: 1024, xl: 1280 } },
    palette: {
      mode,
      primary: {
        main: brand[600],
        dark: brand[700],
        light: brand[300],
        contrastText: "#ffffff",
      },
      secondary: {
        main: secondaryScale[600],
        contrastText: "#ffffff",
      },
      background: {
        default: isDark ? "#020617" : "#f8fafc",
        paper: isDark ? "#0f172a" : "#ffffff",
      },
      text: {
        primary: isDark ? "#f8fafc" : ink[900],
        secondary: isDark ? ink[300] : ink[600],
      },
      divider: line,
    },
    typography: {
      fontFamily: fontStack,
      button: { fontFamily: fontStack, fontWeight: 700, textTransform: "none" },
      body1: { fontFamily: fontStack, fontSize: "0.875rem", fontWeight: 400 },
      body2: { fontFamily: fontStack, fontSize: "0.8125rem", fontWeight: 500 },
      subtitle1: { fontFamily: fontStack, fontWeight: 700 },
      subtitle2: { fontFamily: fontStack, fontWeight: 700 },
      h1: { fontFamily: fontStack, fontWeight: 800 },
      h2: { fontFamily: fontStack, fontWeight: 800 },
      h3: { fontFamily: fontStack, fontWeight: 700 },
      h4: { fontFamily: fontStack, fontWeight: 700 },
      h5: { fontFamily: fontStack, fontWeight: 700 },
      h6: { fontFamily: fontStack, fontWeight: 700 },
    },
    shape: {
      // sx numeric radii use this multiplier; component overrides below use pixels.
      borderRadius: 4,
    },
    components: {
      MuiDrawer: {
        styleOverrides: {
          paper: { borderRadius: 0, boxShadow: "none", border: 0, borderInlineEnd: `1px solid ${line}` },
        },
      },
      MuiAppBar: {
        styleOverrides: { root: { borderRadius: 0, boxShadow: "none" } },
      },
      MuiMenu: {
        styleOverrides: { paper: { boxShadow: shadowFloat } },
      },
      MuiTextField: { defaultProps: { size: "small" } },
      MuiListItemText: {
        styleOverrides: { primary: { fontSize: 14, fontWeight: "inherit" } },
      },
      /**
       * سطح کارت قالب (.surface): گوشی ۱۶ + حاشیه + سایه card.
       */
      MuiTableHead: {
        styleOverrides: {
          root: {
            backgroundColor: isDark ? ink[800] : ink[50],
          },
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: {
            "&:hover": {
              backgroundColor: isDark ? "rgba(30, 41, 59, 0.45)" : "rgba(248, 250, 252, 0.85)",
            },
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: {
            fontSize: 13,
            color: isDark ? ink[100] : ink[900],
            borderColor: isDark ? ink[800] : ink[200],
            padding: "12px 16px",
          },
          head: {
            fontSize: 12,
            fontWeight: 700,
            color: isDark ? ink[200] : ink[700],
            whiteSpace: "nowrap",
            backgroundColor: isDark ? ink[800] : ink[50],
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            borderRadius: 16,
            border: "1px solid",
            borderColor: isDark ? ink[800] : ink[200],
            backgroundImage: "none",
            boxShadow: "0 1px 3px rgba(15, 23, 42, 0.04)",
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            fontWeight: 600,
            fontSize: 12,
          },
        },
      },
      /**
       * دکمه قالب: ارتفاع ۳۸px، گوشی ۱۰، برند-۶۰۰ با هاور برند-۷۰۰.
       */
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            minHeight: 38,
            paddingInline: 16,
            fontSize: 12.5,
            fontWeight: 700,
            "&.MuiButton-contained.MuiButton-colorPrimary": {
              backgroundColor: brand[600],
              boxShadow: "0 4px 12px rgba(37, 99, 235, 0.2)",
              "&:hover": { backgroundColor: brand[700] },
            },
          },
        },
      },
      MuiInputLabel: {
        styleOverrides: {
          root: {
            fontSize: 13,
            fontWeight: 600,
            color: isDark ? ink[300] : ink[600],
          },
        },
      },
      /**
       * ورودی قالب (.input): گوشی ۱۰، فوکوس برند-۵۰۰ بدون شکستن فیلدهای چندخطی.
       */
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            fontSize: 13,
            color: isDark ? ink[100] : ink[900],
            backgroundColor: isDark ? ink[800] : "#ffffff",
            "&:not(.MuiInputBase-multiline)": {
              minHeight: 40,
            },
            "& fieldset": { borderColor: isDark ? ink[700] : ink[200] },
            "&:hover .MuiOutlinedInput-notchedOutline": {
              borderColor: isDark ? ink[500] : ink[300],
            },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderColor: brand[500],
              borderWidth: 1.5,
              boxShadow: "0 0 0 3px rgba(37, 99, 235, 0.12)",
            },
          },
          input: {
            padding: "9px 12px",
          },
        },
      },
      /**
       * آیتم منوی سایدبار قالب: انتخاب‌شده = برند-۵۰/برند-۷۰۰ (تیره: برند ۱۵٪/۳۰۰).
       */
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            minHeight: 44,
            paddingInline: 14,
            color: isDark ? ink[300] : ink[500],
            fontWeight: 600,
            "&:hover": {
              backgroundColor: isDark ? "rgba(255,255,255,0.05)" : ink[50],
              color: isDark ? "#ffffff" : ink[800],
            },
            "&.Mui-selected": {
              backgroundColor: isDark ? "rgba(37, 99, 235, 0.18)" : brand[50],
              color: isDark ? brand[300] : brand[700],
              border: `1px solid ${isDark ? "rgba(30, 64, 175, 0.7)" : brand[200]}`,
              fontWeight: 700,
              "&:hover": {
                backgroundColor: isDark ? "rgba(37, 99, 235, 0.25)" : brand[100],
              },
              "& .MuiListItemIcon-root": { color: isDark ? brand[400] : brand[700] },
            },
          },
        },
      },
      /**
       * آیکن دکمه (icon-button قالب): مربع ۴۰ با گوشی ۱۲ و هاور برند.
       */
      MuiIconButton: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            color: isDark ? ink[300] : ink[500],
            "&:hover": {
              backgroundColor: isDark ? "rgba(255,255,255,0.1)" : ink[50],
              color: isDark ? brand[300] : brand[600],
            },
          },
        },
      },
      /**
       * اسکرولبار باریک قالب (۶px) با رنگ ink قالب.
       */
      MuiCssBaseline: {
        styleOverrides: {
          html: {
            backgroundColor: isDark ? "#020617" : "#f8fafc",
          },
          body: {
            fontFamily: fontStack,
          },
          "::-webkit-scrollbar": {
            width: 6,
            height: 6,
          },
          "::-webkit-scrollbar-thumb": {
            backgroundColor: isDark ? ink[600] : ink[300],
            borderRadius: 999,
          },
        },
      },
    },
  });
}
