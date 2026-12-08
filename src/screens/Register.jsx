"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import PersonAddAlt1RoundedIcon from "@mui/icons-material/PersonAddAlt1Rounded";
import API_URL from "../api/config";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const router = useRouter();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await axios.post(`${API_URL}/api/auth/register`, { name, email, password });
      setSuccess("Registrasi berhasil. Mengalihkan ke halaman login...");
      setTimeout(() => router.push("/"), 700);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Registrasi gagal. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        py: { xs: 4, md: 8 },
        background: (theme) =>
          theme.palette.mode === "light"
            ? "linear-gradient(180deg, rgba(15,118,110,0.06) 0%, rgba(246,248,251,0) 45%)"
            : "linear-gradient(180deg, rgba(45,212,191,0.08) 0%, rgba(11,18,32,0) 45%)",
      }}
    >
      <Container maxWidth="sm">
        <Stack spacing={3}>
          <Box sx={{ textAlign: "center" }}>
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: 3,
                bgcolor: "primary.main",
                color: "primary.contrastText",
                display: "grid",
                placeItems: "center",
                mx: "auto",
                mb: 2,
                boxShadow: "0 10px 25px rgba(37,99,235,0.25)",
              }}
            >
              <PersonAddAlt1RoundedIcon />
            </Box>
            <Typography variant="overline" color="primary" sx={{ letterSpacing: 1.2, fontWeight: 700 }}>
              My Tracker
            </Typography>
            <Typography variant="h4" sx={{ mt: 0.5 }}>
              Buat akun baru
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Mulai pantau lamaran kerja dan keuangan Anda dalam satu tempat.
            </Typography>
          </Box>

          <Card sx={{ borderRadius: 4, boxShadow: { xs: "0 8px 24px rgba(15,23,42,0.06)", md: "0 16px 40px rgba(15,23,42,0.08)" } }}>
            <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
              <Stack component="form" spacing={2.25} onSubmit={handleSubmit}>
                {error && <Alert severity="error">{error}</Alert>}
                {success && <Alert severity="success">{success}</Alert>}

                <TextField
                  label="Nama"
                  fullWidth
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  placeholder="Nama Anda"
                />

                <TextField
                  label="Email"
                  type="email"
                  fullWidth
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  placeholder="nama@email.com"
                />

                <TextField
                  label="Password"
                  type={showPassword ? "text" : "password"}
                  fullWidth
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                          onClick={() => setShowPassword((v) => !v)}
                          edge="end"
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />

                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  fullWidth
                  disabled={loading}
                  sx={{ py: 1.2, mt: 0.5 }}
                >
                  {loading ? <CircularProgress size={22} color="inherit" /> : "Daftar"}
                </Button>

                <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", pt: 0.5 }}>
                  Sudah punya akun?{" "}
                  <Box
                    component={Link}
                    href="/"
                    sx={{ color: "primary.main", fontWeight: 600, textDecoration: "none", "&:hover": { textDecoration: "underline" } }}
                  >
                    Masuk
                  </Box>
                </Typography>
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </Box>
  );
}
