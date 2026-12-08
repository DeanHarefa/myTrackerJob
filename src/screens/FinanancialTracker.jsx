"use client";

import { useCallback, useState, useEffect } from "react";
import axios from "axios";
import dayjs from "dayjs";
import API_URL from "../api/config";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import TrendingDownOutlinedIcon from "@mui/icons-material/TrendingDownOutlined";
import SwapHorizOutlinedIcon from "@mui/icons-material/SwapHorizOutlined";

const isTransferTransaction = (transaction) =>
  transaction.description?.startsWith("[Pengubahan ") ||
  transaction.description?.startsWith("Received from ") ||
  /^.+ -> .+:\s/.test(transaction.description || "");

const getTransactionDescription = (transaction) => {
  const description = transaction.description || "";
  const outgoingTransfer = description.match(/^\[Pengubahan ke: (.*?)\](?:\s(.*))?$/);
  if (outgoingTransfer) {
    return `${transaction.assetId?.name || ""} -> ${outgoingTransfer[1]}: ${outgoingTransfer[2] || ""}`;
  }

  const incomingTransfer = description.match(/^\[Pengubahan dari: (.*?)\](?:\s(.*))?$/);
  if (incomingTransfer) {
    return `Received from ${incomingTransfer[1]}: ${incomingTransfer[2] || ""}`;
  }

  return description;
};

const getToken = () => (typeof window === "undefined" ? "" : localStorage.getItem("token") || "");
const formatRupiah = (amount) => `Rp${Number(amount || 0).toLocaleString("id-ID")}`;

const SummaryStat = ({ label, value, icon }) => (
  <Card sx={{ height: "100%", borderRadius: 3 }}>
    <CardContent sx={{ p: 2.25 }}>
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Box
          sx={{
            width: 42,
            height: 42,
            borderRadius: 2,
            display: "grid",
            placeItems: "center",
            bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1),
            color: "primary.main",
          }}
        >
          {icon}
        </Box>
        <Box>
          <Typography variant="body2" color="text.secondary">{label}</Typography>
          <Typography variant="h6">{value}</Typography>
        </Box>
      </Stack>
    </CardContent>
  </Card>
);

const FinancialTracker = () => {
  const [assets, setAssets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [assetName, setAssetName] = useState("");
  const [deletingAssetId, setDeletingAssetId] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [editForm, setEditForm] = useState({ type: "income", assetId: "", description: "", amount: "" });
  const [editError, setEditError] = useState("");
  const [deletingTransactionId, setDeletingTransactionId] = useState("");
  const [transactionError, setTransactionError] = useState("");
  const [savingTransaction, setSavingTransaction] = useState(false);

  const [form, setForm] = useState({
    type: "income",
    assetId: "",
    fromAssetId: "",
    toAssetId: "",
    description: "",
    amount: "",
  });

  const totalBalance = assets.reduce((total, asset) => total + Number(asset.balance || 0), 0);
  const incomeCount = transactions.filter((t) => t.type === "income" && !isTransferTransaction(t)).length;
  const expenseCount = transactions.filter((t) => t.type === "expense" && !isTransferTransaction(t)).length;

  const fetchAssets = useCallback(async () => {
    const res = await axios.get(`${API_URL}/api/assets`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    setAssets(res.data);
  }, []);

  const fetchTransactions = useCallback(async () => {
    const res = await axios.get(`${API_URL}/api/transactions`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    setTransactions(res.data);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load updates state after requests resolve
    Promise.allSettled([fetchAssets(), fetchTransactions()]).then((results) => {
      if (results.some((result) => result.status === "rejected")) {
        setTransactionError("Financial Tracker gagal dimuat. Pastikan Anda sudah login lalu coba lagi.");
      }
    });
  }, [fetchAssets, fetchTransactions]);

  const addAsset = async () => {
    if (!assetName.trim()) return;
    try {
      await axios.post(
        `${API_URL}/api/assets`,
        { name: assetName },
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      setAssetName("");
      setDeleteError("");
      fetchAssets();
    } catch (error) {
      setDeleteError(error.response?.data?.msg || "Gagal menambah asset.");
    }
  };

  const deleteAsset = async (asset) => {
    if (!window.confirm(`Hapus asset "${asset.name}"?`)) return;
    setDeletingAssetId(asset._id);
    setDeleteError("");
    try {
      await axios.delete(`${API_URL}/api/assets/${asset._id}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      setAssets((currentAssets) => currentAssets.filter((currentAsset) => currentAsset._id !== asset._id));
      setForm((currentForm) => ({
        ...currentForm,
        assetId: currentForm.assetId === asset._id ? "" : currentForm.assetId,
        fromAssetId: currentForm.fromAssetId === asset._id ? "" : currentForm.fromAssetId,
        toAssetId: currentForm.toAssetId === asset._id ? "" : currentForm.toAssetId,
      }));
    } catch (error) {
      setDeleteError(error.response?.data?.msg || "Gagal menghapus asset.");
    } finally {
      setDeletingAssetId("");
    }
  };

  const addTransaction = async () => {
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setTransactionError("Masukkan nominal lebih dari 0.");
      return;
    }

    if (form.type === "transfer") {
      if (!form.fromAssetId || !form.toAssetId) {
        setTransactionError("Pilih asset asal dan asset tujuan.");
        return;
      }
      if (form.fromAssetId === form.toAssetId) {
        setTransactionError("Asset asal dan tujuan harus berbeda.");
        return;
      }
      const sourceAsset = assets.find((asset) => asset._id === form.fromAssetId);
      const destinationAsset = assets.find((asset) => asset._id === form.toAssetId);
      if (!sourceAsset || !destinationAsset) {
        setTransactionError("Asset yang dipilih tidak ditemukan.");
        return;
      }
      if (amount > Number(sourceAsset.balance)) {
        setTransactionError("Saldo asset asal tidak mencukupi.");
        return;
      }
    } else if (!form.assetId) {
      setTransactionError("Pilih asset.");
      return;
    }

    setSavingTransaction(true);
    setTransactionError("");

    const headers = { headers: { Authorization: `Bearer ${getToken()}` } };
    const transactionsUrl = `${API_URL}/api/transactions`;

    try {
      if (form.type === "transfer") {
        const sourceAsset = assets.find((asset) => asset._id === form.fromAssetId);
        const destinationAsset = assets.find((asset) => asset._id === form.toAssetId);
        const description = form.description.trim();
        const sourceTransaction = await axios.post(
          transactionsUrl,
          {
            type: "expense",
            assetId: form.fromAssetId,
            description: `${sourceAsset.name} -> ${destinationAsset.name}: ${description}`,
            amount,
          },
          headers
        );

        try {
          await axios.post(
            transactionsUrl,
            {
              type: "income",
              assetId: form.toAssetId,
              description: `Received from ${sourceAsset.name}: ${description}`,
              amount,
            },
            headers
          );
        } catch (destinationError) {
          try {
            const sourceTransactionId = sourceTransaction.data?._id;
            if (!sourceTransactionId) throw new Error("ID transaksi pengurangan tidak tersedia.");
            await axios.delete(`${transactionsUrl}/${sourceTransactionId}`, headers);
          } catch {
            setTransactionError("Penambahan ke asset tujuan gagal dan pengurangan asset asal tidak dapat dibatalkan otomatis. Periksa saldo asset.");
            await Promise.allSettled([fetchAssets(), fetchTransactions()]);
            return;
          }
          throw destinationError;
        }
      } else {
        await axios.post(transactionsUrl, { ...form, amount }, headers);
      }

      setForm({ type: "income", assetId: "", fromAssetId: "", toAssetId: "", description: "", amount: "" });
      const refreshResults = await Promise.allSettled([fetchAssets(), fetchTransactions()]);
      if (refreshResults.some((result) => result.status === "rejected")) {
        setTransactionError("Transaksi berhasil disimpan, tetapi data terbaru gagal dimuat.");
      }
    } catch (error) {
      setTransactionError(error.response?.data?.msg || "Gagal menyimpan transaksi.");
    } finally {
      setSavingTransaction(false);
    }
  };

  const openEditTransaction = (transaction) => {
    setEditingTransaction(transaction);
    setEditForm({
      type: transaction.type,
      assetId: transaction.assetId?._id || "",
      description: transaction.description || "",
      amount: String(transaction.amount),
    });
    setEditError("");
    setTransactionError("");
  };

  const saveTransactionEdit = async () => {
    const amount = Number(editForm.amount);
    if (!editForm.assetId || !Number.isFinite(amount) || amount <= 0) {
      setEditError("Pilih asset dan masukkan nominal lebih dari 0.");
      return;
    }

    try {
      const res = await axios.put(
        `${API_URL}/api/transactions/${editingTransaction._id}`,
        { ...editForm, amount },
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );

      setTransactions((currentTransactions) =>
        currentTransactions.map((transaction) =>
          transaction._id === editingTransaction._id ? res.data : transaction
        )
      );
      setEditingTransaction(null);
      fetchAssets().catch(() =>
        setTransactionError("Transaksi berhasil diperbarui, tetapi saldo asset gagal dimuat ulang.")
      );
    } catch (error) {
      setEditError(error.response?.data?.msg || "Gagal memperbarui transaksi.");
    }
  };

  const deleteTransaction = async (transaction) => {
    if (!window.confirm("Hapus transaksi ini?")) return;
    setDeletingTransactionId(transaction._id);
    setTransactionError("");
    try {
      await axios.delete(`${API_URL}/api/transactions/${transaction._id}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      setTransactions((currentTransactions) =>
        currentTransactions.filter((currentTransaction) => currentTransaction._id !== transaction._id)
      );
      fetchAssets().catch(() =>
        setTransactionError("Transaksi berhasil dihapus, tetapi saldo asset gagal dimuat ulang.")
      );
    } catch (error) {
      setTransactionError(error.response?.data?.msg || "Gagal menghapus transaksi.");
    } finally {
      setDeletingTransactionId("");
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, md: 4 } }}>
      <Stack spacing={3}>
        <Box>
          <Typography variant="overline" color="primary" sx={{ fontWeight: 700, letterSpacing: 1.1 }}>
            Keuangan
          </Typography>
          <Typography variant="h4" sx={{ mt: 0.5 }}>Financial Tracker</Typography>
          <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 760 }}>
            Pantau saldo asset, catat pemasukan/pengeluaran, dan kelola perpindahan dana dengan rapi.
          </Typography>
        </Box>

        {transactionError && <Alert severity="error">{transactionError}</Alert>}

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <SummaryStat icon={<AccountBalanceWalletOutlinedIcon fontSize="small" />} label="Total saldo" value={formatRupiah(totalBalance)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <SummaryStat icon={<TrendingUpOutlinedIcon fontSize="small" />} label="Transaksi pemasukan" value={`${incomeCount} item`} />
          </Grid>
          <Grid size={{ xs: 12, sm: 12, md: 4 }}>
            <SummaryStat icon={<TrendingDownOutlinedIcon fontSize="small" />} label="Transaksi pengeluaran" value={`${expenseCount} item`} />
          </Grid>
        </Grid>

        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, lg: 4 }}>
            <Stack spacing={2.5}>
              <Paper sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 3 }}>
                <Stack spacing={0.5} sx={{ mb: 2 }}>
                  <Typography variant="h6">Ringkasan Asset</Typography>
                  <Typography variant="body2" color="text.secondary">Saldo per asset yang Anda miliki.</Typography>
                </Stack>
                <Stack spacing={1.25}>
                  {assets.length === 0 ? (
                    <Typography color="text.secondary" variant="body2">Belum ada asset. Tambahkan asset pertama Anda.</Typography>
                  ) : (
                    assets.map((a) => (
                      <Box
                        key={a._id}
                        sx={{
                          p: 1.5,
                          borderRadius: 2,
                          border: "1px solid",
                          borderColor: "divider",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 1,
                        }}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Typography fontWeight={600} noWrap>{a.name}</Typography>
                          <Typography variant="body2" color="text.secondary">{formatRupiah(a.balance)}</Typography>
                        </Box>
                        <Tooltip title="Hapus asset">
                          <span>
                            <IconButton
                              aria-label={`Hapus asset ${a.name}`}
                              color="error"
                              size="small"
                              disabled={deletingAssetId === a._id}
                              onClick={() => deleteAsset(a)}
                            >
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>
                      </Box>
                    ))
                  )}
                </Stack>
                <Divider sx={{ my: 2 }} />
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography fontWeight={700}>Total</Typography>
                  <Typography fontWeight={800} color="primary.main">
                    {assets.length ? formatRupiah(totalBalance) : "-"}
                  </Typography>
                </Stack>
                {deleteError && <Alert severity="error" sx={{ mt: 2 }}>{deleteError}</Alert>}
              </Paper>

              <Paper sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 3 }}>
                <Typography variant="h6" sx={{ mb: 0.5 }}>Tambah Asset</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Buat akun/dompet baru untuk pencatatan transaksi.
                </Typography>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
                  <TextField
                    label="Nama asset"
                    value={assetName}
                    onChange={(e) => setAssetName(e.target.value)}
                    fullWidth
                    placeholder="Contoh: BCA, Cash, OVO"
                  />
                  <Button onClick={addAsset} variant="contained" sx={{ minWidth: { sm: 140 } }}>
                    Tambah
                  </Button>
                </Stack>
              </Paper>
            </Stack>
          </Grid>

          <Grid size={{ xs: 12, lg: 8 }}>
            <Stack spacing={2.5}>
              <Paper sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 3 }}>
                <Stack spacing={0.5} sx={{ mb: 2 }}>
                  <Typography variant="h6">Catat Transaksi</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Tambah pemasukan, pengeluaran, atau pindahkan saldo antar asset.
                  </Typography>
                </Stack>

                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <TextField
                      select
                      fullWidth
                      label="Jenis"
                      value={form.type}
                      onChange={(e) => {
                        setForm({ ...form, type: e.target.value });
                        setTransactionError("");
                      }}
                    >
                      <MenuItem value="income">Pemasukan</MenuItem>
                      <MenuItem value="expense">Pengeluaran</MenuItem>
                      <MenuItem value="transfer">Pengubahan</MenuItem>
                    </TextField>
                  </Grid>

                  {form.type === "transfer" ? (
                    <>
                      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                        <TextField
                          select
                          fullWidth
                          label="Dari asset"
                          value={form.fromAssetId}
                          onChange={(e) => setForm({ ...form, fromAssetId: e.target.value })}
                        >
                          <MenuItem value="" disabled>Pilih asset asal</MenuItem>
                          {assets.map((a) => (
                            <MenuItem key={a._id} value={a._id}>{a.name}</MenuItem>
                          ))}
                        </TextField>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                        <TextField
                          select
                          fullWidth
                          label="Ke asset"
                          value={form.toAssetId}
                          onChange={(e) => setForm({ ...form, toAssetId: e.target.value })}
                        >
                          <MenuItem value="" disabled>Pilih asset tujuan</MenuItem>
                          {assets.map((a) => (
                            <MenuItem key={a._id} value={a._id}>{a.name}</MenuItem>
                          ))}
                        </TextField>
                      </Grid>
                    </>
                  ) : (
                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                      <TextField
                        select
                        fullWidth
                        label="Asset"
                        value={form.assetId}
                        onChange={(e) => setForm({ ...form, assetId: e.target.value })}
                      >
                        <MenuItem value="" disabled>Pilih asset</MenuItem>
                        {assets.map((a) => (
                          <MenuItem key={a._id} value={a._id}>{a.name}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                  )}

                  <Grid size={{ xs: 12, sm: 6, md: form.type === "transfer" ? 3 : 3 }}>
                    <TextField
                      fullWidth
                      type="number"
                      label="Nominal"
                      inputProps={{ min: 1 }}
                      value={form.amount}
                      onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, md: form.type === "transfer" ? 9 : 6 }}>
                    <TextField
                      fullWidth
                      label="Keterangan"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="Contoh: gaji, makan siang, pindah saldo"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 3 }} sx={{ display: "flex" }}>
                    <Button variant="contained" onClick={addTransaction} disabled={savingTransaction} fullWidth>
                      {savingTransaction ? "Menyimpan..." : "Simpan"}
                    </Button>
                  </Grid>
                </Grid>
              </Paper>

              <Paper sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 3 }}>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1}
                  justifyContent="space-between"
                  alignItems={{ sm: "center" }}
                  sx={{ mb: 2 }}
                >
                  <Box>
                    <Typography variant="h6">Riwayat Transaksi</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {transactions.length} transaksi tercatat
                    </Typography>
                  </Box>
                </Stack>

                <TableContainer sx={{ overflowX: "auto" }}>
                  <Table size="small" sx={{ minWidth: 760 }}>
                    <TableHead>
                      <TableRow>
                        <TableCell>Tanggal</TableCell>
                        <TableCell>Jenis</TableCell>
                        <TableCell>Asset</TableCell>
                        <TableCell>Keterangan</TableCell>
                        <TableCell align="right">Nominal</TableCell>
                        <TableCell align="center">Aksi</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {transactions.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} align="center" sx={{ py: 6, color: "text.secondary" }}>
                            Belum ada transaksi.
                          </TableCell>
                        </TableRow>
                      ) : (
                        transactions.map((t) => {
                          const isTransfer = isTransferTransaction(t);
                          const isExpense = t.type === "expense";
                          return (
                            <TableRow
                              key={t._id}
                              hover
                              sx={(theme) => {
                                const color = isTransfer
                                  ? theme.palette.info.main
                                  : isExpense
                                    ? theme.palette.error.main
                                    : theme.palette.success.main;
                                return {
                                  "& td": { borderColor: alpha(color, 0.15) },
                                };
                              }}
                            >
                              <TableCell sx={{ whiteSpace: "nowrap" }}>{dayjs(t.date).format("DD/MM/YYYY")}</TableCell>
                              <TableCell>
                                <Chip
                                  size="small"
                                  icon={isTransfer ? <SwapHorizOutlinedIcon /> : undefined}
                                  label={isTransfer ? "Transfer" : isExpense ? "Expense" : "Income"}
                                  color={isTransfer ? "info" : isExpense ? "error" : "success"}
                                  variant="outlined"
                                />
                              </TableCell>
                              <TableCell>{t.assetId?.name || "-"}</TableCell>
                              <TableCell sx={{ minWidth: 220 }}>{getTransactionDescription(t)}</TableCell>
                              <TableCell align="right" sx={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                                {formatRupiah(t.amount)}
                              </TableCell>
                              <TableCell align="center" sx={{ whiteSpace: "nowrap" }}>
                                <Tooltip title="Edit transaksi">
                                  <span>
                                    <IconButton
                                      aria-label="Edit transaksi"
                                      size="small"
                                      onClick={() => openEditTransaction(t)}
                                      disabled={isTransfer}
                                    >
                                      <EditOutlinedIcon fontSize="small" />
                                    </IconButton>
                                  </span>
                                </Tooltip>
                                <Tooltip title="Hapus transaksi">
                                  <span>
                                    <IconButton
                                      aria-label="Hapus transaksi"
                                      color="error"
                                      size="small"
                                      disabled={Boolean(deletingTransactionId)}
                                      onClick={() => deleteTransaction(t)}
                                    >
                                      <DeleteOutlineIcon fontSize="small" />
                                    </IconButton>
                                  </span>
                                </Tooltip>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
                <Typography variant="caption" color="text.secondary" sx={{ display: { xs: "block", md: "none" }, mt: 1.5 }}>
                  Geser tabel ke samping untuk melihat semua kolom.
                </Typography>
              </Paper>
            </Stack>
          </Grid>
        </Grid>
      </Stack>

      <Dialog open={Boolean(editingTransaction)} onClose={() => setEditingTransaction(null)} fullWidth maxWidth="sm">
        <DialogTitle>Edit Transaksi</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 0.5 }}>
            {editError && <Alert severity="error">{editError}</Alert>}
            <TextField
              select
              fullWidth
              label="Jenis"
              value={editForm.type}
              onChange={(e) => setEditForm({ ...editForm, type: e.target.value })}
            >
              <MenuItem value="income">Pemasukan</MenuItem>
              <MenuItem value="expense">Pengeluaran</MenuItem>
            </TextField>
            <TextField
              select
              fullWidth
              label="Asset"
              value={editForm.assetId}
              onChange={(e) => setEditForm({ ...editForm, assetId: e.target.value })}
            >
              {assets.map((asset) => (
                <MenuItem key={asset._id} value={asset._id}>{asset.name}</MenuItem>
              ))}
            </TextField>
            <TextField
              fullWidth
              label="Keterangan"
              value={editForm.description}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
            />
            <TextField
              fullWidth
              type="number"
              label="Nominal"
              value={editForm.amount}
              onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setEditingTransaction(null)}>Batal</Button>
          <Button variant="contained" onClick={saveTransactionEdit}>Simpan Perubahan</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default FinancialTracker;
