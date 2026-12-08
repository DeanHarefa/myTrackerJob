"use client";

import { useEffect, useMemo, useSyncExternalStore, useState } from "react";
import axios from "axios";
import API_URL from "../api/config";
import {
  Alert,
  Button,
  IconButton,
  Link,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";

const STORAGE_KEY = "financialPlanningItems";
const ITEMS_EVENT = "mytracker-financial-planning";

const formatRupiah = (amount) =>
  `Rp${amount.toLocaleString("id-ID")}`;

const formatDate = (date) => {
  if (!date) return "";
  const [year, month, day] = date.split("-");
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

const FinancialPlanning = () => {
  const itemsSnapshot = useSyncExternalStore(
    subscribeToItems,
    getItemsSnapshot,
    getServerItemsSnapshot
  );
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
        const response = await axios.get(
          `${API_URL}/api/assets`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );
        setAssets(response.data);
        setAssetsError("");
      } catch (error) {
        console.error("Gagal memuat saldo Financial Tracker.", error);
        setAssetsError(
          error.response?.data?.msg ||
            "Saldo Financial Tracker gagal dimuat. Coba muat ulang halaman."
        );
      }
    };

    fetchAssets();
  }, []);

  const trackerBalance = assets.reduce(
    (total, asset) => total + Number(asset.balance || 0),
    0
  );
  const plannedTotal = items.reduce(
    (total, item) => total + Number(item.amount || 0),
    0
  );

  const addItem = (event) => {
    event.preventDefault();
    const amount = Number(form.amount);

    if (
      !form.category ||
      !form.description.trim() ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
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
    setForm({
      category: "",
      description: "",
      link: "",
      amount: "",
      date: "",
    });
    setFormError("");
  };

  const removeItem = (id) => {
    updateStoredItems((currentItems) =>
      currentItems.filter((item) => item.id !== id)
    );
  };

  return (
    <Stack spacing={2} sx={{ maxWidth: 1000, mx: "auto", p: { xs: 2, md: 3 } }}>
      <Typography variant="h4">Financial Planning</Typography>
      <Typography color="text.secondary">
        Catat wishlist dan pengeluaran mendatang, lalu pantau sisa saldo Anda.
      </Typography>

      {assetsError && <Alert severity="error">{assetsError}</Alert>}

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <Paper sx={{ flex: 1, p: 2 }}>
          <Typography color="text.secondary" variant="body2">
            Total saldo Financial Tracker
          </Typography>
          <Typography variant="h6">{formatRupiah(trackerBalance)}</Typography>
        </Paper>
        <Paper sx={{ flex: 1, p: 2 }}>
          <Typography color="text.secondary" variant="body2">
            Total rencana
          </Typography>
          <Typography variant="h6">{formatRupiah(plannedTotal)}</Typography>
        </Paper>
        <Paper sx={{ flex: 1, p: 2 }}>
          <Typography color="text.secondary" variant="body2">
            Sisa saldo setelah rencana
          </Typography>
          <Typography
            variant="h6"
            color={trackerBalance - plannedTotal < 0 ? "error" : "success.main"}
          >
            {formatRupiah(trackerBalance - plannedTotal)}
          </Typography>
        </Paper>
      </Stack>

      <Paper component="form" onSubmit={addItem} sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Tambah rencana
        </Typography>
        {formError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {formError}
          </Alert>
        )}
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={1.5}
          alignItems={{ md: "flex-start" }}
        >
          <TextField
            select
            required
            fullWidth
            size="small"
            label="Kategori"
            value={form.category}
            onChange={(event) =>
              setForm({ ...form, category: event.target.value })
            }
          >
            <MenuItem value="Wish list">Wish list</MenuItem>
            <MenuItem value="Upcoming expenses">Upcoming expenses</MenuItem>
          </TextField>
          <TextField
            required
            fullWidth
            size="small"
            label="Keterangan"
            value={form.description}
            onChange={(event) =>
              setForm({ ...form, description: event.target.value })
            }
          />
          <TextField
            fullWidth
            size="small"
            type="url"
            label="Link"
            placeholder="https://..."
            value={form.link}
            onChange={(event) => setForm({ ...form, link: event.target.value })}
          />
          <TextField
            required
            fullWidth
            size="small"
            type="number"
            label="Nominal"
            inputProps={{ min: 1, step: "any" }}
            value={form.amount}
            onChange={(event) =>
              setForm({ ...form, amount: event.target.value })
            }
          />
          <TextField
            fullWidth
            size="small"
            type="date"
            label="Tanggal (opsional)"
            slotProps={{ inputLabel: { shrink: true } }}
            value={form.date}
            onChange={(event) =>
              setForm({ ...form, date: event.target.value })
            }
          />
          <Button type="submit" variant="contained" sx={{ minWidth: 100 }}>
            Tambah
          </Button>
        </Stack>
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ mb: 1 }}>
          Daftar rencana
        </Typography>
        {items.length === 0 ? (
          <Typography color="text.secondary">
            Belum ada wishlist atau pengeluaran mendatang.
          </Typography>
        ) : (
          <Stack spacing={1}>
            {items.map((item) => (
              <Stack
                key={item.id}
                direction="row"
                alignItems="center"
                spacing={1}
                sx={(theme) => {
                  const color =
                    item.category === "Wish list"
                      ? theme.palette.info.main
                      : theme.palette.warning.main;
                  const opacity = theme.palette.mode === "dark" ? 0.22 : 0.1;

                  return {
                    backgroundColor: alpha(color, opacity),
                    borderRadius: 1,
                    px: 1.5,
                    py: 1,
                    "&:hover": {
                      backgroundColor: alpha(color, opacity + 0.08),
                    },
                  };
                }}
              >
                <Stack spacing={0.25} sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="subtitle1">{item.description}</Typography>
                  <Typography color="text.secondary" variant="body2">
                    {item.category}
                    {item.date && ` · ${formatDate(item.date)}`}
                    {item.link && (
                      <>
                        {" · "}
                        <Link
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Buka link
                        </Link>
                      </>
                    )}
                  </Typography>
                </Stack>
                <Typography fontWeight="bold" sx={{ whiteSpace: "nowrap" }}>
                  {formatRupiah(Number(item.amount))}
                </Typography>
                <IconButton
                  aria-label={`Hapus ${item.description}`}
                  color="error"
                  onClick={() => removeItem(item.id)}
                >
                  <DeleteOutlineIcon />
                </IconButton>
              </Stack>
            ))}
          </Stack>
        )}
      </Paper>
    </Stack>
  );
};

export default FinancialPlanning;
