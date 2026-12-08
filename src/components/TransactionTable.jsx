"use client";

import { useEffect, useState } from "react";
import { api } from "../api/api";
import {
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
} from "@mui/material";

export default function TransactionTable() {
  const [data, setData] = useState([]);

  useEffect(() => {
    api.get("/transactions").then((res) => setData(res.data));
  }, []);

  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableCell>Tanggal</TableCell>
          <TableCell>Jenis</TableCell>
          <TableCell>Asset</TableCell>
          <TableCell>Keterangan</TableCell>
          <TableCell>Nominal</TableCell>
        </TableRow>
      </TableHead>

      <TableBody>
        {data.map((t) => (
          <TableRow key={t._id}>
            <TableCell>
              {new Date(t.date).toLocaleDateString()}
            </TableCell>
            <TableCell>{t.type}</TableCell>
            <TableCell>{t.assetId?.name}</TableCell>
            <TableCell>{t.description}</TableCell>
            <TableCell>
              Rp{t.amount.toLocaleString("id-ID")}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
