"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "../api/api";
import {
  Box,
  Typography,
  TextField,
  Button,
} from "@mui/material";

export default function AssetList() {
  const [assets, setAssets] = useState([]);
  const [name, setName] = useState("");

  const fetchAssets = useCallback(async () => {
    const res = await api.get("/assets");
    setAssets(res.data);
  }, []);

  const addAsset = async () => {
    await api.post("/assets", { name });
    setName("");
    fetchAssets();
  };

  const deleteAsset = async (id) => {
    await api.delete(`/assets/${id}`);
    fetchAssets();
  };

  useEffect(() => {
    let active = true;
    api
      .get("/assets")
      .then((res) => {
        if (active) setAssets(res.data);
      })
      .catch((error) => console.error("Failed to load assets", error));

    return () => {
      active = false;
    };
  }, []);

  return (
    <Box>
      <Typography variant="h6">Summary Asset</Typography>

      {assets.map((a) => (
        <Box key={a._id} display="flex" justifyContent="space-between">
          <Typography>{a.name}</Typography>
          <Typography>
            Rp{a.balance.toLocaleString("id-ID")}
          </Typography>
          <Button color="error" onClick={() => deleteAsset(a._id)}>
            X
          </Button>
        </Box>
      ))}

      <TextField
        fullWidth
        size="small"
        placeholder="Tambah Asset"
        value={name}
        onChange={(e) => setName(e.target.value)}
        sx={{ mt: 2 }}
      />
      <Button fullWidth onClick={addAsset} variant="contained" sx={{ mt: 1 }}>
        Tambah Asset
      </Button>
    </Box>
  );
}
