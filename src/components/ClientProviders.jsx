"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  AppBar,
  Avatar,
  Box,
  Button,
  CssBaseline,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Menu,
  MenuItem,
  ThemeProvider,
  Toolbar,
  Typography,
  createTheme,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import Brightness4Icon from "@mui/icons-material/Brightness4";
import Brightness7Icon from "@mui/icons-material/Brightness7";
import LogoutIcon from "@mui/icons-material/Logout";

const menuItems = [
  { text: "Job Tracker", path: "/dashboard" },
  { text: "Financial Tracker", path: "/financial-tracker" },
  { text: "Financial Planning", path: "/financial-planning" },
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
    <Box sx={{ width: 260, textAlign: "center" }}>
      <Typography variant="h6" sx={{ my: 2 }}>
        My Tracker
      </Typography>
      <List>
        {menuItems.map((item) => (
          <ListItem key={item.path} disablePadding>
            <ListItemButton
              component={Link}
              href={item.path}
              selected={pathname === item.path}
              onClick={() => setMobileOpen(false)}
            >
              <ListItemText primary={item.text} />
            </ListItemButton>
          </ListItem>
        ))}
        <ListItem disablePadding>
          <ListItemButton onClick={handleLogout}>
            <LogoutIcon color="error" sx={{ mr: 1 }} />
            <ListItemText primary="Logout" />
          </ListItemButton>
        </ListItem>
      </List>
    </Box>
  );

  return (
    <>
      <AppBar position="fixed" component="nav" elevation={3}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            My Tracker
          </Typography>
          <Box sx={{ display: { xs: "none", sm: "flex" }, gap: 1 }}>
            {menuItems.map((item) => (
              <Button
                key={item.path}
                component={Link}
                href={item.path}
                color="inherit"
                sx={{
                  fontWeight: pathname === item.path ? "bold" : "normal",
                  borderBottom:
                    pathname === item.path
                      ? "2px solid currentColor"
                      : "2px solid transparent",
                  borderRadius: 0,
                }}
              >
                {item.text}
              </Button>
            ))}
            <IconButton color="inherit" onClick={onToggleMode}>
              {mode === "light" ? <Brightness4Icon /> : <Brightness7Icon />}
            </IconButton>
            <IconButton
              color="inherit"
              onClick={(event) => setAnchorEl(event.currentTarget)}
              sx={{ p: 0 }}
            >
              <Avatar alt="User" />
            </IconButton>
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={() => setAnchorEl(null)}
            >
              <MenuItem onClick={() => setAnchorEl(null)}>Profile</MenuItem>
              <MenuItem onClick={() => setAnchorEl(null)}>Settings</MenuItem>
              <MenuItem onClick={handleLogout}>
                <LogoutIcon color="error" sx={{ mr: 1 }} />
                Logout
              </MenuItem>
            </Menu>
          </Box>
          <IconButton
            color="inherit"
            edge="end"
            sx={{ display: { sm: "none" } }}
            onClick={() => setMobileOpen(true)}
            aria-label="Buka menu"
          >
            <MenuIcon />
          </IconButton>
        </Toolbar>
      </AppBar>
      <Box sx={{ height: "70px" }} />
      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        sx={{ display: { sm: "none", xs: "block" } }}
      >
        {drawer}
      </Drawer>
    </>
  );
}

export default function ClientProviders({ children }) {
  const mode = useSyncExternalStore(
    subscribeToMode,
    getStoredMode,
    getServerMode
  );

  const theme = useMemo(
    () =>
      createTheme({
        palette: { mode },
      }),
    [mode]
  );

  const toggleMode = () => {
    const nextMode = mode === "light" ? "dark" : "light";
    localStorage.setItem("mode", nextMode);
    window.dispatchEvent(new Event(MODE_EVENT));
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Navigation mode={mode} onToggleMode={toggleMode} />
      <div id="root">{children}</div>
    </ThemeProvider>
  );
}
