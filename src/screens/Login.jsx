"use client";

import { useState } from "react";
import { TextField, Button, Container, Typography, Box } from "@mui/material";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import API_URL from "../api/config";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();

  const handleSubmit = async () => {
    try {
      const res = await axios.post(
        `${API_URL}/api/auth/login`,
        { email, password }
      );

      // simpan token ke localStorage
      localStorage.setItem("token", res.data.token);

      router.push("/dashboard");
    } catch (err) {
      alert(
        "Login gagal: " +
          (err.response?.data?.message || err.message)
      );
    }
  };

  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 8 }}>
        <Typography variant="h4" gutterBottom>
          Login
        </Typography>

        <TextField
          label="Email"
          fullWidth
          margin="normal"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <TextField
          label="Password"
          type="password"
          fullWidth
          margin="normal"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <Button
          variant="contained"
          fullWidth
          sx={{ mt: 2 }}
          onClick={handleSubmit}
        >
          Login
        </Button>

        <Typography sx={{ mt: 2 }}>
          Belum punya akun? <Link href="/register">Register</Link>
        </Typography>
      </Box>
    </Container>
  );
}
