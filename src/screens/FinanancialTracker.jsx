"use client";

import { useCallback, useState, useEffect } from "react";
import axios from "axios";
import dayjs from "dayjs";
import API_URL from "../api/config";

import {
  Typography,
  Paper,
  TextField,
  Button,
  Select,
  MenuItem,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";

const isTransferTransaction = (transaction) =>
  transaction.description?.startsWith("[Pengubahan ") ||
  transaction.description?.startsWith("Received from ") ||
  /^.+ -> .+:\s/.test(transaction.description || "");

const getTransactionDescription = (transaction) => {
  const description = transaction.description || "";
  const outgoingTransfer = description.match(
    /^\[Pengubahan ke: (.*?)\](?:\s(.*))?$/
  );
  if (outgoingTransfer) {
    return `${transaction.assetId?.name || ""} -> ${outgoingTransfer[1]}: ${
      outgoingTransfer[2] || ""
    }`;
  }

  const incomingTransfer = description.match(
    /^\[Pengubahan dari: (.*?)\](?:\s(.*))?$/
  );
  if (incomingTransfer) {
    return `Received from ${incomingTransfer[1]}: ${
      incomingTransfer[2] || ""
    }`;
  }

  return description;
};

const getToken = () =>
  typeof window === "undefined" ? "" : localStorage.getItem("token") || "";

const FinancialTracker = () => {
  const [assets, setAssets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [assetName, setAssetName] = useState("");
  const [deletingAssetId, setDeletingAssetId] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [editForm, setEditForm] = useState({
    type: "income",
    assetId: "",
    description: "",
    amount: "",
  });
  const [editError, setEditError] = useState("");
  const [deletingTransactionId, setDeletingTransactionId] = useState("");
  const [transactionError, setTransactionError] = useState("");
  const [savingTransaction, setSavingTransaction] = useState(false);

  const totalBalance = assets.reduce((total, asset) => total + asset.balance, 0);

  const [form, setForm] = useState({
    type: "income",
    assetId: "",
    fromAssetId: "",
    toAssetId: "",
    description: "",
    amount: "",
  });

  const fetchAssets = useCallback(async () => {
    const res = await axios.get(
      `${API_URL}/api/assets`,
      {
        headers: { Authorization: `Bearer ${getToken()}` },
      }
    );
    setAssets(res.data);
  }, []);

  const fetchTransactions = useCallback(async () => {
    const res = await axios.get(
      `${API_URL}/api/transactions`,
      {
        headers: { Authorization: `Bearer ${getToken()}` },
      }
    );
    setTransactions(res.data);
  }, []);

  useEffect(() => {
    // Load the initial financial data from the API after the page mounts.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- State updates happen after the API requests resolve.
    Promise.allSettled([fetchAssets(), fetchTransactions()]).then((results) => {
      if (results.some((result) => result.status === "rejected")) {
        setTransactionError(
          "Financial Tracker gagal dimuat. Pastikan Anda sudah login lalu coba lagi."
        );
      }
    });
  }, [fetchAssets, fetchTransactions]);

  const addAsset = async () => {
    if (!assetName.trim()) return;

    await axios.post(
      `${API_URL}/api/assets`,
      { name: assetName },
      { headers: { Authorization: `Bearer ${getToken()}` } }
    );

    setAssetName("");
    fetchAssets();
  };

  const deleteAsset = async (asset) => {
    if (!window.confirm(`Hapus asset "${asset.name}"?`)) return;

    setDeletingAssetId(asset._id);
    setDeleteError("");

    try {
      await axios.delete(
        `${API_URL}/api/assets/${asset._id}`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );

      setAssets((currentAssets) =>
        currentAssets.filter((currentAsset) => currentAsset._id !== asset._id)
      );
      setForm((currentForm) => ({
        ...currentForm,
        assetId: currentForm.assetId === asset._id ? "" : currentForm.assetId,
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
      const destinationAsset = assets.find(
        (asset) => asset._id === form.toAssetId
      );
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
        const destinationAsset = assets.find(
          (asset) => asset._id === form.toAssetId
        );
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
            if (!sourceTransactionId) {
              throw new Error("ID transaksi pengurangan tidak tersedia.");
            }
            await axios.delete(
              `${transactionsUrl}/${sourceTransactionId}`,
              headers
            );
          } catch {
            setTransactionError(
              "Penambahan ke asset tujuan gagal dan pengurangan asset asal tidak dapat dibatalkan otomatis. Periksa saldo asset."
            );
            await Promise.allSettled([fetchAssets(), fetchTransactions()]);
            return;
          }
          throw destinationError;
        }
      } else {
        await axios.post(
          transactionsUrl,
          {
            ...form,
            amount,
          },
          headers
        );
      }

      setForm({
        type: "income",
        assetId: "",
        fromAssetId: "",
        toAssetId: "",
        description: "",
        amount: "",
      });

      const refreshResults = await Promise.allSettled([
        fetchAssets(),
        fetchTransactions(),
      ]);
      if (refreshResults.some((result) => result.status === "rejected")) {
        setTransactionError(
          "Transaksi berhasil disimpan, tetapi data terbaru gagal dimuat."
        );
      }
    } catch (error) {
      setTransactionError(
        error.response?.data?.msg || "Gagal menyimpan transaksi."
      );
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
        setTransactionError(
          "Transaksi berhasil diperbarui, tetapi saldo asset gagal dimuat ulang."
        )
      );
    } catch (error) {
      setEditError(
        error.response?.data?.msg || "Gagal memperbarui transaksi."
      );
    }
  };

  const deleteTransaction = async (transaction) => {
    if (!window.confirm("Hapus transaksi ini?")) return;

    setDeletingTransactionId(transaction._id);
    setTransactionError("");

    try {
      await axios.delete(
        `${API_URL}/api/transactions/${transaction._id}`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );

      setTransactions((currentTransactions) =>
        currentTransactions.filter(
          (currentTransaction) => currentTransaction._id !== transaction._id
        )
      );
      fetchAssets().catch(() =>
        setTransactionError(
          "Transaksi berhasil dihapus, tetapi saldo asset gagal dimuat ulang."
        )
      );
    } catch (error) {
      setTransactionError(
        error.response?.data?.msg || "Gagal menghapus transaksi."
      );
    } finally {
      setDeletingTransactionId("");
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <Typography variant="h4" gutterBottom>
        Financial Tracker
      </Typography>

      {/* SUMMARY */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="h6">Summary</Typography>
        {assets.map((a) => (
          <div
            key={a._id}
            style={{ display: "flex", justifyContent: "space-between" }}
          >
            <span>{a.name}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <b>Rp{a.balance.toLocaleString("id-ID")}</b>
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
            </div>
          </div>
        ))}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid",
            marginTop: 8,
            paddingTop: 8,
          }}
        >
          <strong>Total</strong>
          <strong>
            {assets.length
              ? `Rp${totalBalance.toLocaleString("id-ID")}`
              : "-"}
          </strong>
        </div>
        {deleteError && (
          <Typography color="error" variant="body2" role="alert" sx={{ mt: 1 }}>
            {deleteError}
          </Typography>
        )}
      </Paper>

      {/* ADD ASSET */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <TextField
          label="Nama Asset"
          size="small"
          value={assetName}
          onChange={(e) => setAssetName(e.target.value)}
        />
        <Button
          onClick={addAsset}
          variant="contained"
          sx={{ ml: 1 }}
        >
          Tambah Asset
        </Button>
      </Paper>

      {/* TRANSACTION FORM */}
      <Paper
        sx={{
          p: 2,
          mb: 2,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 1,
        }}
      >
        <Select
          size="small"
          value={form.type}
          onChange={(e) => {
            setForm({ ...form, type: e.target.value });
            setTransactionError("");
          }}
          sx={{ minWidth: 150 }}
        >
          <MenuItem value="income">Pemasukan</MenuItem>
          <MenuItem value="expense">Pengeluaran</MenuItem>
          <MenuItem value="transfer">Pengubahan</MenuItem>
        </Select>

        {form.type === "transfer" ? (
          <>
            <Select
              size="small"
              displayEmpty
              value={form.fromAssetId}
              onChange={(e) =>
                setForm({ ...form, fromAssetId: e.target.value })
              }
              sx={{ minWidth: 160 }}
            >
              <MenuItem value="" disabled>
                Dari Asset
              </MenuItem>
              {assets.map((a) => (
                <MenuItem key={a._id} value={a._id}>
                  {a.name}
                </MenuItem>
              ))}
            </Select>

            <Select
              size="small"
              displayEmpty
              value={form.toAssetId}
              onChange={(e) =>
                setForm({ ...form, toAssetId: e.target.value })
              }
              sx={{ minWidth: 160 }}
            >
              <MenuItem value="" disabled>
                Ke Asset
              </MenuItem>
              {assets.map((a) => (
                <MenuItem key={a._id} value={a._id}>
                  {a.name}
                </MenuItem>
              ))}
            </Select>
          </>
        ) : (
          <Select
            size="small"
            value={form.assetId}
            onChange={(e) => setForm({ ...form, assetId: e.target.value })}
            displayEmpty
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="" disabled>
              Asset
            </MenuItem>
            {assets.map((a) => (
              <MenuItem key={a._id} value={a._id}>
                {a.name}
              </MenuItem>
            ))}
          </Select>
        )}

        <TextField
          size="small"
          label="Keterangan"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />

        <TextField
          size="small"
          type="number"
          label="Nominal"
          inputProps={{ min: 1 }}
          value={form.amount}
          onChange={(e) => setForm({ ...form, amount: e.target.value })}
        />

        <Button
          variant="contained"
          onClick={addTransaction}
          disabled={savingTransaction}
        >
          Simpan
        </Button>
      </Paper>

      {/* TABLE */}
      {transactionError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {transactionError}
        </Alert>
      )}
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Tanggal</TableCell>
            <TableCell>Jenis</TableCell>
            <TableCell>Asset</TableCell>
            <TableCell>Keterangan</TableCell>
            <TableCell>Nominal</TableCell>
            <TableCell>Aksi</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {transactions.map((t) => (
            <TableRow
              key={t._id}
              sx={(theme) => {
                const isTransfer = isTransferTransaction(t);
                const color = isTransfer
                  ? theme.palette.info.main
                  : t.type === "expense"
                    ? theme.palette.error.main
                    : theme.palette.success.main;
                const opacity = theme.palette.mode === "dark" ? 0.28 : 0.12;

                return {
                  backgroundColor: alpha(color, opacity),
                  "&:hover": {
                    backgroundColor: alpha(color, opacity + 0.08),
                  },
                };
              }}
            >
              <TableCell>
                {dayjs(t.date).format("DD/MM/YYYY")}
              </TableCell>
              <TableCell>
                {isTransferTransaction(t) ? "Move to" : t.type}
              </TableCell>
              <TableCell>{t.assetId?.name || "-"}</TableCell>
              <TableCell>{getTransactionDescription(t)}</TableCell>
              <TableCell>
                Rp{t.amount.toLocaleString("id-ID")}
              </TableCell>
              <TableCell>
                <Tooltip title="Edit transaksi">
                  <IconButton
                    aria-label="Edit transaksi"
                    size="small"
                    onClick={() => openEditTransaction(t)}
                  >
                    <EditOutlinedIcon fontSize="small" />
                  </IconButton>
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
          ))}
        </TableBody>
      </Table>

      <Dialog
        open={Boolean(editingTransaction)}
        onClose={() => setEditingTransaction(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Edit Transaksi</DialogTitle>
        <DialogContent>
          {editError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {editError}
            </Alert>
          )}
          <Select
            fullWidth
            size="small"
            value={editForm.type}
            onChange={(e) =>
              setEditForm({ ...editForm, type: e.target.value })
            }
            sx={{ mt: 1, mb: 2 }}
          >
            <MenuItem value="income">Pemasukan</MenuItem>
            <MenuItem value="expense">Pengeluaran</MenuItem>
          </Select>
          <Select
            fullWidth
            size="small"
            value={editForm.assetId}
            onChange={(e) =>
              setEditForm({ ...editForm, assetId: e.target.value })
            }
            sx={{ mb: 2 }}
          >
            {assets.map((asset) => (
              <MenuItem key={asset._id} value={asset._id}>
                {asset.name}
              </MenuItem>
            ))}
          </Select>
          <TextField
            fullWidth
            size="small"
            label="Keterangan"
            value={editForm.description}
            onChange={(e) =>
              setEditForm({ ...editForm, description: e.target.value })
            }
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            size="small"
            type="number"
            label="Nominal"
            value={editForm.amount}
            onChange={(e) =>
              setEditForm({ ...editForm, amount: e.target.value })
            }
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditingTransaction(null)}>Batal</Button>
          <Button variant="contained" onClick={saveTransactionEdit}>
            Simpan Perubahan
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default FinancialTracker;
