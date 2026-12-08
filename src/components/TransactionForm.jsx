"use client";

import { useEffect, useState } from "react";
import { api } from "../api/api";
import {
  TextField,
  Button,
  MenuItem,
  Box,
} from "@mui/material";

export default function TransactionForm() {
  const [assets, setAssets] = useState([]);
  const [form, setForm] = useState({
    type: "income",
    asset: "",
    description: "",
    amount: "",
  });

  useEffect(() => {
    api.get("/assets").then((res) => setAssets(res.data));
  }, []);

  const submit = async () => {
    await api.post("/transactions", {
      type: form.type,
      assetId: form.asset,
      description: form.description,
      amount: Number(form.amount),
    });
    setForm({ type: "income", asset: "", description: "", amount: "" });
  };

  return (
    <Box mb={3}>
      <TextField
        select
        label="Jenis"
        value={form.type}
        onChange={(e) => setForm({ ...form, type: e.target.value })}
        fullWidth
        margin="dense"
      >
        <MenuItem value="income">Pemasukan</MenuItem>
        <MenuItem value="expense">Pengeluaran</MenuItem>
      </TextField>

      <TextField
        select
        label="Asset"
        value={form.asset}
        onChange={(e) => setForm({ ...form, asset: e.target.value })}
        fullWidth
        margin="dense"
      >
        {assets.map((a) => (
          <MenuItem key={a._id} value={a._id}>
            {a.name}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        label="Keterangan"
        fullWidth
        margin="dense"
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
      />

      <TextField
        label="Jumlah"
        type="number"
        fullWidth
        margin="dense"
        value={form.amount}
        onChange={(e) => setForm({ ...form, amount: e.target.value })}
      />

      <Button fullWidth variant="contained" onClick={submit} sx={{ mt: 1 }}>
        Simpan
      </Button>
    </Box>
  );
}
