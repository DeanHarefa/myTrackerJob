"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Container,
  CssBaseline,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  ThemeProvider,
  Toolbar,
  Tooltip,
  Typography,
  createTheme,
  alpha,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import Brightness4Icon from "@mui/icons-material/Brightness4";
import Brightness7Icon from "@mui/icons-material/Brightness7";
import LogoutIcon from "@mui/icons-material/Logout";
import WorkOutlineIcon from "@mui/icons-material/WorkOutline";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import ChecklistOutlinedIcon from "@mui/icons-material/ChecklistOutlined";

const menuItems = [
  { text: "Job Tracker", path: "/dashboard", icon: <WorkOutlineIcon fontSize="small" /> },
  { text: "Financial Tracker", path: "/financial-tracker", icon: <AccountBalanceWalletOutlinedIcon fontSize="small" /> },
  { text: "Financial Planning", path: "/financial-planning", icon: <ChecklistOutlinedIcon fontSize="small" /> },
];

const MODE_EVENT = "mytracker-color-mode";

function subscribeToMode(callback) {
  window.addEventListener(MODE_EVENT, callback);
  return () => window.removeEventListener(MODE_EVENT, callback);
}

function getStoredMode() {
  const storedMode = localStorage.getItem("mode");
  return storedMode === "dark" ? "dark" : "light";
}

function getServerMode() {
  return "light";
}

function Navigation({ mode, onToggleMode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const hideNavigation = pathname === "/" || pathname === "/register";

  const handleLogout = () => {
    localStorage.removeItem("token");
    router.push("/");
  };

  if (hideNavigation) return null;

  const drawer = (
    <Box sx={{ width: 290, p: 2, display: "flex", flexDirection: "column", height: "100%" }}>
      <Box sx={{ px: 1, py: 1.5 }}>
        <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: 1.2 }}>
          Workspace
        </Typography>
        <Typography variant="h6" fontWeight={700}>
          My Tracker
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Kelola lamaran dan keuangan Anda.
        </Typography>
      </Box>
      <Divider sx={{ my: 1.5 }} />
      <List sx={{ px: 0 }}>
        {menuItems.map((item) => {
          const selected = pathname === item.path;
          return (
            <ListItemButton
              key={item.path}
              component={Link}
              href={item.path}
              selected={selected}
              onClick={() => setMobileOpen(false)}
              sx={{
                borderRadius: 2,
                mb: 0.5,
                py: 1.1,
                "&.Mui-selected": {
                  bgcolor: "primary.main",
                  color: "primary.contrastText",
                  "&:hover": { bgcolor: "primary.dark" },
                },
              }}
            >
              <Box sx={{ mr: 1.5, display: "flex", alignItems: "center" }}>{item.icon}</Box>
              <ListItemText primary={item.text} primaryTypographyProps={{ fontWeight: selected ? 700 : 500 }} />
            </ListItemButton>
          );
        })}
      </List>
      <Box sx={{ flexGrow: 1 }} />
      <Divider sx={{ my: 1.5 }} />
      <Stack spacing={1}>
        <Button
          variant="outlined"
          onClick={onToggleMode}
          startIcon={mode === "light" ? <Brightness4Icon /> : <Brightness7Icon />}
          sx={{ justifyContent: "flex-start" }}
        >
          Mode {mode === "light" ? "Gelap" : "Terang"}
        </Button>
        <Button
          variant="text"
          color="error"
          onClick={handleLogout}
          startIcon={<LogoutIcon />}
          sx={{ justifyContent: "flex-start" }}
        >
          Logout
        </Button>
      </Stack>
    </Box>
  );

  return (
    <>
      <AppBar
        position="sticky"
        color="default"
        elevation={0}
        sx={(theme) => ({
          bgcolor: alpha(theme.palette.background.paper, 0.8),
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid",
          borderColor: "divider",
        })}
      >
        <Container maxWidth="xl">
          <Toolbar disableGutters sx={{ minHeight: { xs: 64, sm: 72 }, gap: 1 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, flexGrow: 1, minWidth: 0 }}>
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: 2,
                  bgcolor: "primary.main",
                  color: "primary.contrastText",
                  display: "grid",
                  placeItems: "center",
                  fontWeight: 800,
                  fontSize: 14,
                  flexShrink: 0,
                }}
              >
                MT
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle1" fontWeight={800} noWrap lineHeight={1.2}>
                  My Tracker
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap sx={{ display: { xs: "none", sm: "block" } }}>
                  Job & Finance workspace
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 0.5 }}>
              {menuItems.map((item) => {
                const selected = pathname === item.path;
                return (
                  <Button
                    key={item.path}
                    component={Link}
                    href={item.path}
                    color={selected ? "primary" : "inherit"}
                    sx={{
                      px: 1.5,
                      borderRadius: 2,
                      fontWeight: selected ? 700 : 500,
                      bgcolor: selected ? "action.selected" : "transparent",
                    }}
                  >
                    {item.text}
                  </Button>
                );
              })}
            </Box>

            <Stack direction="row" spacing={0.5} alignItems="center" sx={{ ml: { xs: 0, md: 1 } }}>
              <Tooltip title={mode === "light" ? "Mode gelap" : "Mode terang"}>
                <IconButton color="inherit" onClick={onToggleMode} aria-label="Ubah tema">
                  {mode === "light" ? <Brightness4Icon /> : <Brightness7Icon />}
                </IconButton>
              </Tooltip>

              <Tooltip title="Akun">
                <IconButton
                  color="inherit"
                  onClick={(event) => setAnchorEl(event.currentTarget)}
                  sx={{ p: 0.5, display: { xs: "none", sm: "inline-flex" } }}
                  aria-label="Menu akun"
                >
                  <Avatar sx={{ width: 34, height: 34, bgcolor: "primary.main", fontSize: 14 }}>U</Avatar>
                </IconButton>
              </Tooltip>

              <IconButton
                color="inherit"
                edge="end"
                sx={{ display: { md: "none" } }}
                onClick={() => setMobileOpen(true)}
                aria-label="Buka menu"
              >
                <MenuIcon />
              </IconButton>
            </Stack>

            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={() => setAnchorEl(null)}
              transformOrigin={{ horizontal: "right", vertical: "top" }}
              anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
            >
              <MenuItem
                onClick={() => {
                  setAnchorEl(null);
                  router.push("/dashboard");
                }}
              >
                Dashboard
              </MenuItem>
              <Divider />
              <MenuItem onClick={handleLogout} sx={{ color: "error.main" }}>
                <LogoutIcon fontSize="small" sx={{ mr: 1 }} />
                Logout
              </MenuItem>
            </Menu>
          </Toolbar>
        </Container>
      </AppBar>

      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        sx={{ display: { md: "none", xs: "block" } }}
      >
        {drawer}
      </Drawer>
    </>
  );
}

export default function ClientProviders({ children }) {
  const mode = useSyncExternalStore(subscribeToMode, getStoredMode, getServerMode);

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,
          primary: {
            main: mode === "light" ? "#2563eb" : "#60a5fa",
          },
          secondary: {
            main: mode === "light" ? "#0f766e" : "#2dd4bf",
          },
          background: {
            default: mode === "light" ? "#f6f8fb" : "#0b1220",
            paper: mode === "light" ? "#ffffff" : "#111a2b",
          },
        },
        shape: { borderRadius: 12 },
        typography: {
          fontFamily: 'Inter, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
          h4: { fontWeight: 800, letterSpacing: "-0.02em" },
          h5: { fontWeight: 700, letterSpacing: "-0.01em" },
          h6: { fontWeight: 700 },
          button: { textTransform: "none", fontWeight: 600 },
        },
        components: {
          MuiCssBaseline: {
            styleOverrides: {
              body: {
                backgroundImage:
                  mode === "light"
                    ? "radial-gradient(circle at top, rgba(37,99,235,0.06), transparent 35%)"
                    : "radial-gradient(circle at top, rgba(96,165,250,0.10), transparent 35%)",
              },
            },
          },
          MuiButton: {
            defaultProps: { disableElevation: true },
            styleOverrides: {
              root: { borderRadius: 10, minHeight: 40 },
            },
          },
          MuiPaper: {
            styleOverrides: {
              root: {
                backgroundImage: "none",
              },
            },
          },
          MuiCard: {
            styleOverrides: {
              root: {
                backgroundImage: "none",
                border: "1px solid",
                borderColor: mode === "light" ? "rgba(15,23,42,0.08)" : "rgba(148,163,184,0.16)",
              },
            },
          },
          MuiTextField: {
            defaultProps: { size: "small" },
          },
          MuiOutlinedInput: {
            styleOverrides: {
              root: { borderRadius: 10 },
            },
          },
          MuiTableCell: {
            styleOverrides: {
              head: { fontWeight: 700 },
            },
          },
          MuiChip: {
            styleOverrides: {
              root: { fontWeight: 600 },
            },
          },
        },
      }),
    [mode]
  );

  const toggleMode = () => {
    const nextMode = mode === "light" ? "dark" : "light";
    localStorage.setItem("mode", nextMode);
    window.dispatchEvent(new Event(MODE_EVENT));
  };

  const hideNavigation = false; // Navigation handles itself, but we want consistent background wrapper
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Navigation mode={mode} onToggleMode={toggleMode} />
      <Box
        component="main"
        sx={{
          minHeight: "calc(100vh - 72px)",
          pb: { xs: 3, md: 5 },
        }}
      >
        {children}
      </Box>
    </ThemeProvider>
  );
}
