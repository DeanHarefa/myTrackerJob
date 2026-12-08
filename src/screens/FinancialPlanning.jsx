"use client";

import { useEffect, useMemo, useSyncExternalStore, useState } from "react";
import axios from "axios";
import API_URL from "../api/config";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  Grid,
  IconButton,
  Link,
  Paper,
  Stack,
  TextField,
  Typography,
  MenuItem,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import SavingsOutlinedIcon from "@mui/icons-material/SavingsOutlined";
import PlaylistAddCheckOutlinedIcon from "@mui/icons-material/PlaylistAddCheckOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";

const STORAGE_KEY = "financialPlanningItems";
const ITEMS_EVENT = "mytracker-financial-planning";

const formatRupiah = (amount) => `Rp${Number(amount || 0).toLocaleString("id-ID")}`;

const formatDate = (date) => {
  if (!date) return "";
  const [year, month, day] = date.split("-");
  if (!year || !month || !day) return date;
  return `${day}/${month}/${year}`;
};

const loadItems = () => {
  try {
    const storedItems = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(storedItems) ? storedItems : [];
  } catch (error) {
    console.error("Gagal membaca data Financial Planning.", error);
    return [];
  }
};

const subscribeToItems = (callback) => {
  window.addEventListener(ITEMS_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(ITEMS_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
};

const getItemsSnapshot = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) || "[]";
  } catch (error) {
    console.error("Gagal membaca data Financial Planning.", error);
    return "[]";
  }
};

const getServerItemsSnapshot = () => "[]";

const updateStoredItems = (updater) => {
  const nextItems = updater(loadItems());
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextItems));
  window.dispatchEvent(new Event(ITEMS_EVENT));
};

const StatCard = ({ icon, label, value, color = "primary.main", valueColor }) => (
  <Card sx={{ height: "100%", borderRadius: 3 }}>
    <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
      <Stack direction="row" spacing={1.5} alignItems="flex-start">
        <Box
          sx={{
            width: 42,
            height: 42,
            borderRadius: 2,
            display: "grid",
            placeItems: "center",
            bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1),
            color,
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary">
            {label}
          </Typography>
          <Typography variant="h6" sx={{ mt: 0.25, color: valueColor || "text.primary", wordBreak: "break-word" }}>
            {value}
          </Typography>
        </Box>
      </Stack>
    </CardContent>
  </Card>
);

const FinancialPlanning = () => {
  const itemsSnapshot = useSyncExternalStore(subscribeToItems, getItemsSnapshot, getServerItemsSnapshot);
  const items = useMemo(() => {
    try {
      const parsed = JSON.parse(itemsSnapshot);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error("Gagal membaca data Financial Planning.", error);
      return [];
    }
  }, [itemsSnapshot]);
  const [assets, setAssets] = useState([]);
  const [assetsError, setAssetsError] = useState("");
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    category: "",
    description: "",
    link: "",
    amount: "",
    date: "",
  });

  useEffect(() => {
    const fetchAssets = async () => {
      try {
        const response = await axios.get(`${API_URL}/api/assets`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        setAssets(response.data);
        setAssetsError("");
      } catch (error) {
        console.error("Gagal memuat saldo Financial Tracker.", error);
        setAssetsError(
          error.response?.data?.msg || "Saldo Financial Tracker gagal dimuat. Coba muat ulang halaman."
        );
      }
    };

    fetchAssets();
  }, []);

  const trackerBalance = assets.reduce((total, asset) => total + Number(asset.balance || 0), 0);
  const plannedTotal = items.reduce((total, item) => total + Number(item.amount || 0), 0);
  const remaining = trackerBalance - plannedTotal;

  const addItem = (event) => {
    event.preventDefault();
    const amount = Number(form.amount);

    if (!form.category || !form.description.trim() || !Number.isFinite(amount) || amount <= 0) {
      setFormError("Lengkapi kategori, keterangan, dan nominal lebih dari 0.");
      return;
    }

    const newItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      category: form.category,
      description: form.description.trim(),
      link: form.link.trim(),
      amount,
      date: form.date,
    };

    updateStoredItems((currentItems) => [newItem, ...currentItems]);
    setForm({ category: "", description: "", link: "", amount: "", date: "" });
    setFormError("");
  };

  const removeItem = (id) => {
    updateStoredItems((currentItems) => currentItems.filter((item) => item.id !== id));
  };

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, md: 4 } }}>
      <Stack spacing={3}>
        <Box>
          <Typography variant="overline" color="primary" sx={{ fontWeight: 700, letterSpacing: 1.1 }}>
            Perencanaan
          </Typography>
          <Typography variant="h4" sx={{ mt: 0.5 }}>
            Financial Planning
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 720 }}>
            Catat wishlist dan pengeluaran mendatang, lalu pantau dampaknya terhadap saldo Anda.
          </Typography>
        </Box>

        {assetsError && <Alert severity="error">{assetsError}</Alert>}

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <StatCard
              icon={<AccountBalanceWalletOutlinedIcon fontSize="small" />}
              label="Total saldo Financial Tracker"
              value={formatRupiah(trackerBalance)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <StatCard
              icon={<PlaylistAddCheckOutlinedIcon fontSize="small" />}
              label="Total rencana"
              value={formatRupiah(plannedTotal)}
              color="warning.main"
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 12, md: 4 }}>
            <StatCard
              icon={<SavingsOutlinedIcon fontSize="small" />}
              label="Sisa saldo setelah rencana"
              value={formatRupiah(remaining)}
              color={remaining < 0 ? "error.main" : "success.main"}
              valueColor={remaining < 0 ? "error.main" : "success.main"}
            />
          </Grid>
        </Grid>

        <Paper sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
          <Stack spacing={0.5} sx={{ mb: 2.5 }}>
            <Typography variant="h6">Tambah rencana</Typography>
            <Typography variant="body2" color="text.secondary">
              Masukkan item wishlist atau pengeluaran yang akan datang.
            </Typography>
          </Stack>

          {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}

          <Box component="form" onSubmit={addItem}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  select
                  required
                  fullWidth
                  label="Kategori"
                  value={form.category}
                  onChange={(event) => setForm({ ...form, category: event.target.value })}
                >
                  <MenuItem value="Wish list">Wish list</MenuItem>
                  <MenuItem value="Upcoming expenses">Upcoming expenses</MenuItem>
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, md: 8 }}>
                <TextField
                  required
                  fullWidth
                  label="Keterangan"
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="Contoh: bayar kos, beli kursi kerja"
                />
              </Grid>
              <Grid size={{ xs: 12, md: 5 }}>
                <TextField
                  fullWidth
                  type="url"
                  label="Link (opsional)"
                  placeholder="https://..."
                  value={form.link}
                  onChange={(event) => setForm({ ...form, link: event.target.value })}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <TextField
                  required
                  fullWidth
                  type="number"
                  label="Nominal"
                  inputProps={{ min: 1, step: "any" }}
                  value={form.amount}
                  onChange={(event) => setForm({ ...form, amount: event.target.value })}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                <TextField
                  fullWidth
                  type="date"
                  label="Tanggal"
                  slotProps={{ inputLabel: { shrink: true } }}
                  value={form.date}
                  onChange={(event) => setForm({ ...form, date: event.target.value })}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 2 }} sx={{ display: "flex" }}>
                <Button type="submit" variant="contained" fullWidth sx={{ minHeight: 40 }}>
                  Tambah
                </Button>
              </Grid>
            </Grid>
          </Box>
        </Paper>

        <Paper sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1}
            justifyContent="space-between"
            alignItems={{ sm: "center" }}
            sx={{ mb: 2 }}
          >
            <Box>
              <Typography variant="h6">Daftar rencana</Typography>
              <Typography variant="body2" color="text.secondary">
                {items.length} item tercatat
              </Typography>
            </Box>
          </Stack>

          {items.length === 0 ? (
            <Box
              sx={{
                py: 5,
                px: 2,
                textAlign: "center",
                border: "1px dashed",
                borderColor: "divider",
                borderRadius: 3,
                bgcolor: "action.hover",
              }}
            >
              <Typography fontWeight={600}>Belum ada rencana</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Tambahkan wishlist atau pengeluaran mendatang untuk mulai merencanakan.
              </Typography>
            </Box>
          ) : (
            <Stack spacing={1.25}>
              {items.map((item) => {
                const isWishList = item.category === "Wish list";
                return (
                  <Box
                    key={item.id}
                    sx={(theme) => {
                      const color = isWishList ? theme.palette.info.main : theme.palette.warning.main;
                      return {
                        p: { xs: 1.5, sm: 2 },
                        borderRadius: 2.5,
                        border: "1px solid",
                        borderColor: alpha(color, 0.25),
                        bgcolor: alpha(color, theme.palette.mode === "dark" ? 0.12 : 0.06),
                      };
                    }}
                  >
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      spacing={1.5}
                      alignItems={{ sm: "center" }}
                      justifyContent="space-between"
                    >
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                          <Typography variant="subtitle1" fontWeight={700} sx={{ wordBreak: "break-word" }}>
                            {item.description}
                          </Typography>
                          <Chip
                            size="small"
                            label={item.category}
                            color={isWishList ? "info" : "warning"}
                            variant="outlined"
                          />
                        </Stack>
                        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 0.75 }}>
                          {item.date && (
                            <Typography variant="body2" color="text.secondary">
                              Tanggal: {formatDate(item.date)}
                            </Typography>
                          )}
                          {item.link && (
                            <Link href={item.link} target="_blank" rel="noopener noreferrer" variant="body2">
                              Buka link
                            </Link>
                          )}
                        </Stack>
                      </Box>

                      <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                        <Typography fontWeight={800} sx={{ whiteSpace: "nowrap" }}>
                          {formatRupiah(Number(item.amount))}
                        </Typography>
                        <IconButton
                          aria-label={`Hapus ${item.description}`}
                          color="error"
                          onClick={() => removeItem(item.id)}
                          sx={{ bgcolor: "background.paper" }}
                        >
                          <DeleteOutlineIcon />
                        </IconButton>
                      </Stack>
                    </Stack>
                  </Box>
                );
              })}
            </Stack>
          )}
        </Paper>
      </Stack>
    </Container>
  );
};

export default FinancialPlanning;
