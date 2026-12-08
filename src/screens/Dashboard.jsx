 "use client";

import React, { useCallback, useState, useEffect } from "react";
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
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Pagination,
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
  useTheme,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Description as DescriptionIcon,
  Bookmark as BookmarkIcon,
  BookmarkBorder as BookmarkBorderIcon,
  Search as SearchIcon,
  Sort as SortIcon,
  UploadFile as UploadFileIcon,
  Download as DownloadIcon,
  AddRounded as AddRoundedIcon,
  WorkOutline as WorkOutlineIcon,
} from "@mui/icons-material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";

const statusOptions = [
  "Sedang diproses",
  "Review HR",
  "Screened",
  "Review User",
  "Ditolak",
  "Posisi ditutup",
  "Diterima",
];

const sourceOptions = ["Jobstreet", "LinkedIn", "Website", "Kalibrr", "Dealls", "Email", "Other"];
const getToken = () => (typeof window === "undefined" ? "" : localStorage.getItem("token") || "");

const sortApplications = (data, sortBy, sortOrder) => {
  return [...data].sort((a, b) => {
    if (sortBy === "company") return sortOrder === "asc" ? a.company.localeCompare(b.company) : b.company.localeCompare(a.company);
    if (sortBy === "status") return sortOrder === "asc" ? a.status.localeCompare(b.status) : b.status.localeCompare(a.status);
    if (sortBy === "startDate") {
      return sortOrder === "asc"
        ? new Date(a.startDate || a.createdAt) - new Date(b.startDate || b.createdAt)
        : new Date(b.startDate || b.createdAt) - new Date(a.startDate || a.createdAt);
    }
    if (sortBy === "bookmarked") return sortOrder === "asc" ? a.bookmarked - b.bookmarked : b.bookmarked - a.bookmarked;
    return sortOrder === "asc" ? new Date(a.updatedAt) - new Date(b.updatedAt) : new Date(b.updatedAt) - new Date(a.updatedAt);
  });
};

const StatCard = ({ label, value, color = "primary.main" }) => (
  <Card sx={{ borderRadius: 3, height: "100%" }}>
    <CardContent sx={{ p: 2.25 }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="h5" sx={{ mt: 0.5, color, fontWeight: 800 }}>{value}</Typography>
    </CardContent>
  </Card>
);

const Dashboard = () => {
  const theme = useTheme();
  const [applications, setApplications] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [company, setCompany] = useState("");
  const [position, setPosition] = useState("");
  const [link, setLink] = useState("");
  const [applicationSource, setApplicationSource] = useState("");
  const [customSource, setCustomSource] = useState("");
  const [status, setStatus] = useState("Sedang diproses");
  const [startDate, setStartDate] = useState("");

  const [editId, setEditId] = useState(null);
  const [editedData, setEditedData] = useState({});
  const [customEditSource, setCustomEditSource] = useState("");
  const [openEditDialog, setOpenEditDialog] = useState(false);

  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const [openNote, setOpenNote] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [currentNoteId, setCurrentNoteId] = useState(null);
  const [openReadNote, setOpenReadNote] = useState(false);
  const [readNoteText, setReadNoteText] = useState("");

  const [selectedFile, setSelectedFile] = useState(null);
  const [openConfirmUpload, setOpenConfirmUpload] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("updatedAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [sortField, setSortField] = useState("updatedAt");
  const [sortDirection, setSortDirection] = useState("desc");

  const fetchApplications = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/api/applications`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      setApplications(res.data);
      setLoadError("");
    } catch (err) {
      console.error("Gagal memuat daftar lamaran.", err);
      setLoadError(err.response?.data?.message || err.response?.data?.msg || "Daftar lamaran gagal dimuat. Pastikan Anda sudah login lalu coba lagi.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch updates state after request resolves
    fetchApplications();
  }, [fetchApplications]);

  useEffect(() => {
    const handleExtensionImport = async (event) => {
      if (event.source !== window || event.data?.channel !== "mytracker-browser-extension") return;
      if (event.data?.type === "EXTENSION_BRIDGE_READY") {
        window.postMessage({ channel: "mytracker-browser-extension", type: "TRACKER_READY" }, window.location.origin);
        return;
      }
      if (event.data?.type !== "IMPORT_APPLICATIONS" || !Array.isArray(event.data.applications)) return;

      const results = [];
      let existingApplications = [];
      try {
        const existingResponse = await axios.get(`${API_URL}/api/applications`, { headers: { Authorization: `Bearer ${getToken()}` } });
        existingApplications = existingResponse.data;
      } catch (error) { console.error("Gagal membaca lamaran sebelum sinkronisasi", error); }

      for (const application of event.data.applications) {
        try {
          const response = await axios.post(`${API_URL}/api/applications/capture`, {
            company: application.company, position: application.position, link: application.link,
            applicationSource: application.applicationSource, status: application.status || "Sedang diproses", startDate: application.capturedAt,
          }, { headers: { Authorization: `Bearer ${getToken()}` } });

          const existingApplication = existingApplications.find((item) =>
            (item.link && application.link && item.link.split("?")[0] === application.link.split("?")[0]) ||
            (item.company?.trim().toLowerCase() === application.company?.trim().toLowerCase() && item.position?.trim().toLowerCase() === application.position?.trim().toLowerCase())
          );
          const synchronizedStatus = application.status || response.data.application?.status || "Sedang diproses";
          if (existingApplication && existingApplication.status !== synchronizedStatus) {
            await axios.put(`${API_URL}/api/applications/${existingApplication._id}`, { status: synchronizedStatus, statusUpdatedAt: new Date() }, { headers: { Authorization: `Bearer ${getToken()}` } });
          }
          if (response.data.application) {
            response.data.application.status = synchronizedStatus;
            response.data.application.statusUpdatedAt = new Date();
          }
          results.push({ id: application.id, success: true, application: response.data.application });
        } catch (error) {
          results.push({ id: application.id, success: false, message: error.response?.data?.msg || "Gagal menyimpan lamaran" });
        }
      }

      window.postMessage({ channel: "mytracker-browser-extension", type: "IMPORT_RESULTS", results: results.map(({ id, success, message }) => ({ id, success, message })) }, window.location.origin);
      const importedApplications = results.filter((r) => r.success && r.application).map((r) => r.application);
      if (importedApplications.length) {
        setPage(1);
        setApplications((currentApplications) => {
          const applicationsById = new Map(currentApplications.map((a) => [a._id, a]));
          importedApplications.forEach((a) => applicationsById.set(a._id, a));
          return [...applicationsById.values()];
        });
      }
    };
    window.addEventListener("message", handleExtensionImport);
    window.postMessage({ channel: "mytracker-browser-extension", type: "TRACKER_READY" }, window.location.origin);
    return () => window.removeEventListener("message", handleExtensionImport);
  }, []);

  const handleSort = (field) => {
    if (sortField === field) setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDirection("asc"); }
  };
  const renderSortIcon = (field) => (sortField !== field ? "?" : sortDirection === "asc" ? "?" : "?");
  const applySorting = (data) => [...data].sort((a, b) => {
    let x = a[sortField]; let y = b[sortField];
    if (["updatedAt", "startDate", "statusUpdatedAt", "createdAt"].includes(sortField)) { x = x ? new Date(x) : new Date(0); y = y ? new Date(y) : new Date(0); }
    if (x < y) return sortDirection === "asc" ? -1 : 1;
    if (x > y) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });

  const copyLink = async (url) => { try { await navigator.clipboard.writeText(url); alert("Link copied!"); } catch { alert("Gagal menyalin link."); } };
  const handleOpenReadNote = (app) => { setReadNoteText(app.notes || "(Tidak ada catatan)"); setOpenReadNote(true); };

  const addApplication = async () => {
    if (!company || !position) return alert("Lengkapi data dulu!");
    try {
      const finalSource = applicationSource === "Other" ? customSource : applicationSource;
      await axios.post(`${API_URL}/api/applications`, { company, position, link, applicationSource: finalSource, startDate, status }, { headers: { Authorization: `Bearer ${getToken()}` } });
      setCompany(""); setPosition(""); setLink(""); setApplicationSource(""); setCustomSource(""); setStartDate(""); setStatus("Sedang diproses");
      fetchApplications();
    } catch (err) { console.error(err); alert(err.response?.data?.msg || "Gagal menambah lamaran."); }
  };

  const deleteApplication = async (id) => {
    if (!window.confirm("Yakin hapus data ini?")) return;
    try { await axios.delete(`${API_URL}/api/applications/${id}`, { headers: { Authorization: `Bearer ${getToken()}` } }); fetchApplications(); } catch (err) { console.error(err); }
  };

  const updateApplication = async (id, data) => {
    try {
      const finalData = { ...data, applicationSource: data.applicationSource === "Other" ? customEditSource || data.applicationSource : data.applicationSource };
      const oldApp = applications.find((a) => a._id === id);
      if (oldApp && data.status && oldApp.status !== data.status) finalData.statusUpdatedAt = new Date();
      await axios.put(`${API_URL}/api/applications/${id}`, finalData, { headers: { Authorization: `Bearer ${getToken()}` } });
      setEditId(null); setCustomEditSource(""); setOpenEditDialog(false); fetchApplications();
    } catch (err) { console.error(err); alert(err.response?.data?.msg || "Gagal memperbarui lamaran."); }
  };

  const toggleBookmark = async (id) => {
    try {
      const res = await axios.put(`${API_URL}/api/applications/${id}/bookmark`, {}, { headers: { Authorization: `Bearer ${getToken()}` } });
      setApplications((prev) => sortApplications(prev.map((app) => (app._id === id ? res.data : app)), sortBy, sortOrder));
    } catch (err) { console.error("Bookmark failed", err); }
  };

  const formatDate = (date) => (date ? dayjs(date).format("D MMMM YYYY") : "-");
  const getElapsedLabel = (app) => {
    const baseDate = app.statusUpdatedAt || app.startDate || app.createdAt;
    const diffDays = dayjs().diff(dayjs(baseDate), "day");
    if (diffDays < 1) return "Hari ini";
    if (diffDays === 1) return "1 hari";
    return `${diffDays} hari`;
  };

  const filteredApps = applications.filter((app) => {
    const keyword = searchTerm.toLowerCase();
    return (app.company || "").toLowerCase().includes(keyword) || (app.position || "").toLowerCase().includes(keyword) || (app.applicationSource || "").toLowerCase().includes(keyword);
  });
  const sortedFilteredApps = sortApplications(filteredApps, sortBy, sortOrder);
  const paginatedData = sortedFilteredApps.slice((page - 1) * itemsPerPage, page * itemsPerPage);
  const handlePageChange = (e, value) => setPage(value);
  const getStatusChipColor = (v) => (v === "Diterima" ? "success" : v === "Ditolak" || v === "Posisi ditutup" ? "error" : ["Review HR","Review User","Screened"].includes(v) ? "info" : "warning");
  const getRowColor = (app) => {
    const baseDate = app.statusUpdatedAt || app.startDate || app.createdAt;
    const diffDays = dayjs().diff(dayjs(baseDate), "day");
    if (app.status === "Diterima") return alpha(theme.palette.success.main, theme.palette.mode === "dark" ? 0.14 : 0.08);
    const isRejected = app.status === "Ditolak" || diffDays > 30;
    if (!isRejected) return "transparent";
    return alpha(theme.palette.error.main, theme.palette.mode === "dark" ? 0.12 : 0.06);
  };

  const handleOpenNote = (app) => { setCurrentNoteId(app._id); setNoteText(app.notes || ""); setOpenNote(true); };
  const handleSaveNote = async () => { try { await updateApplication(currentNoteId, { notes: noteText }); setOpenNote(false); } catch (err) { console.error("Failed to save note", err); } };
  const handleSortChange = (e) => { setSortBy(e.target.value); setPage(1); };
  const toggleSortOrder = () => { setSortOrder((prev) => (prev === "asc" ? "desc" : "asc")); setPage(1); };
  const handleFileSelect = (e) => { const file = e.target.files[0]; if (file) { setSelectedFile(file); setOpenConfirmUpload(true); } };

  const handleUploadCV = async () => {
    if (!selectedFile) return;
    const formData = new FormData(); formData.append("cv", selectedFile);
    try {
      await axios.post(`${API_URL}/api/cv/upload-cv`, formData, { headers: { "Content-Type": "multipart/form-data", Authorization: `Bearer ${getToken()}` } });
      alert("CV berhasil diupload!"); setOpenConfirmUpload(false); setSelectedFile(null);
    } catch (err) { console.error("Upload gagal:", err); alert(err.response?.data?.message || "Gagal upload CV."); }
  };

  const handleDownloadCV = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/cv/download-cv`, { headers: { Authorization: `Bearer ${getToken()}` }, responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const linkEl = document.createElement("a"); linkEl.href = url; linkEl.setAttribute("download", "CV_Updated.pdf"); document.body.appendChild(linkEl); linkEl.click(); linkEl.remove(); window.URL.revokeObjectURL(url);
    } catch (err) { console.error("Download gagal:", err); alert("Belum ada CV yang diupload atau terjadi kesalahan."); }
  };

  const handleOpenEdit = (app) => {
    setEditId(app._id);
    setEditedData({ company: app.company || "", position: app.position || "", link: app.link || "", applicationSource: app.applicationSource || "", status: app.status || "Sedang diproses", startDate: app.startDate ? app.startDate.slice(0, 10) : "" });
    setCustomEditSource(app.applicationSource === "Other" ? "" : "");
    setOpenEditDialog(true);
  };
  const handleChangeEdited = (field, value) => setEditedData((prev) => ({ ...prev, [field]: value }));
  const handleSaveEdit = () => { if (!editId) return; updateApplication(editId, { ...editedData, applicationSource: editedData.applicationSource === "Other" ? customEditSource || editedData.applicationSource : editedData.applicationSource }); };

  const total = applications.length;
  const inProgress = applications.filter((a) => ["Sedang diproses", "Review HR", "Screened", "Review User"].includes(a.status)).length;
  const accepted = applications.filter((a) => a.status === "Diterima").length;
  const rejected = applications.filter((a) => ["Ditolak", "Posisi ditutup"].includes(a.status)).length;

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, md: 4 } }}>
      <Stack spacing={3}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} justifyContent="space-between" alignItems={{ md: "flex-start" }}>
          <Box>
            <Typography variant="overline" color="primary" sx={{ fontWeight: 700, letterSpacing: 1.1 }}>Karier</Typography>
            <Typography variant="h4" sx={{ mt: 0.5 }}>Job Tracker Dashboard</Typography>
            <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 760 }}>Pantau semua lamaran kerja, status proses, dan catatan penting dalam satu tampilan.</Typography>
          </Box>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} sx={{ width: { xs: "100%", md: "auto" } }}>
            <Button variant="outlined" startIcon={<UploadFileIcon />} component="label">Upload CV<input type="file" hidden accept=".pdf,.doc,.docx" onChange={handleFileSelect} /></Button>
            <Button variant="contained" color="secondary" startIcon={<DownloadIcon />} onClick={handleDownloadCV}>Download CV</Button>
          </Stack>
        </Stack>

        {loadError && <Alert severity="error">{loadError}</Alert>}

        <Grid container spacing={2}>
          <Grid size={{ xs: 6, md: 3 }}><StatCard label="Total lamaran" value={total} /></Grid>
          <Grid size={{ xs: 6, md: 3 }}><StatCard label="Dalam proses" value={inProgress} color="warning.main" /></Grid>
          <Grid size={{ xs: 6, md: 3 }}><StatCard label="Diterima" value={accepted} color="success.main" /></Grid>
          <Grid size={{ xs: 6, md: 3 }}><StatCard label="Ditolak/ditutup" value={rejected} color="error.main" /></Grid>
        </Grid>

        <Paper sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 3 }}>
          <Stack spacing={0.5} sx={{ mb: 2 }}>
            <Typography variant="h6">Tambah Lamaran</Typography>
            <Typography variant="body2" color="text.secondary">Catat lamaran baru agar progresnya mudah dipantau.</Typography>
          </Stack>
          <Grid container spacing={1.5}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}><TextField label="Perusahaan" value={company} onChange={(e) => setCompany(e.target.value)} fullWidth /></Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}><TextField label="Posisi" value={position} onChange={(e) => setPosition(e.target.value)} fullWidth /></Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}><TextField label="Link" value={link} onChange={(e) => setLink(e.target.value)} fullWidth placeholder="https://..." /></Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField select label="Source" value={applicationSource} onChange={(e) => setApplicationSource(e.target.value)} fullWidth>
                <MenuItem value="">Pilih source</MenuItem>
                {sourceOptions.map((s) => (<MenuItem key={s} value={s}>{s}</MenuItem>))}
              </TextField>
            </Grid>
            {applicationSource === "Other" && <Grid size={{ xs: 12, sm: 6, md: 3 }}><TextField label="Sumber lain" value={customSource} onChange={(e) => setCustomSource(e.target.value)} fullWidth /></Grid>}
            <Grid size={{ xs: 12, sm: 6, md: 3 }}><TextField label="Tanggal Masuk" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} fullWidth InputLabelProps={{ shrink: true }} /></Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} fullWidth>
                {statusOptions.map((s) => (<MenuItem key={s} value={s}>{s}</MenuItem>))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, md: 3 }} sx={{ display: "flex" }}><Button variant="contained" onClick={addApplication} startIcon={<AddRoundedIcon />} fullWidth>Tambah</Button></Grid>
          </Grid>
        </Paper>

        <Paper sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 3 }}>
          <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} justifyContent="space-between" alignItems={{ md: "center" }} sx={{ mb: 2 }}>
            <Box>
              <Typography variant="h6">Daftar Lamaran</Typography>
              <Typography variant="body2" color="text.secondary">{filteredApps.length} dari {applications.length} lamaran ditampilkan</Typography>
            </Box>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} sx={{ width: { xs: "100%", md: "auto" } }}>
              <TextField size="small" placeholder="Cari perusahaan, posisi, atau sumber..." value={searchTerm} onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }} InputProps={{ startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) }} sx={{ minWidth: { sm: 280 } }} />
              <TextField select size="small" value={sortBy} onChange={handleSortChange} sx={{ minWidth: { sm: 180 } }}>
                <MenuItem value="updatedAt">Terbaru</MenuItem>
                <MenuItem value="company">Company</MenuItem>
                <MenuItem value="status">Status</MenuItem>
                <MenuItem value="startDate">Tanggal Masuk</MenuItem>
                <MenuItem value="bookmarked">Bookmark</MenuItem>
              </TextField>
              <Tooltip title={`Urutan: ${sortOrder === "asc" ? "Naik" : "Turun"}`}>
                <IconButton onClick={toggleSortOrder} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2, alignSelf: { xs: "flex-start", sm: "center" } }}>
                  <SortIcon color={sortOrder === "asc" ? "primary" : "action"} sx={{ transform: sortOrder === "asc" ? "scaleY(-1)" : "none" }} />
                </IconButton>
              </Tooltip>
            </Stack>
          </Stack>

          <TableContainer sx={{ overflowX: "auto", borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
            <Table stickyHeader size="small" sx={{ minWidth: 1100 }}>
              <TableHead>
                <TableRow>
                  {["No","Company","Position","Source","Link","Status","Tanggal Masuk","Update","Days","Actions"].map((header) => {
                    const fieldMap = { Company: "company", Position: "position", Source: "applicationSource", Status: "status", "Tanggal Masuk": "startDate", Update: "statusUpdatedAt" };
                    const field = fieldMap[header];
                    return (
                      <TableCell key={header} onClick={() => field && handleSort(field)} sx={{ backgroundColor: theme.palette.mode === "dark" ? alpha(theme.palette.background.paper, 0.96) : theme.palette.grey[50], fontWeight: 700, whiteSpace: "nowrap", cursor: field ? "pointer" : "default", userSelect: "none" }}>
                        <Stack direction="row" spacing={0.5} alignItems="center"><span>{header}</span>{field && <Box component="span" sx={{ color: "text.secondary", fontSize: 12 }}>{renderSortIcon(field)}</Box>}</Stack>
                      </TableCell>
                    );
                  })}
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedData.length === 0 ? (
                  <TableRow><TableCell colSpan={10} align="center" sx={{ py: 8 }}><Stack spacing={1} alignItems="center"><WorkOutlineIcon color="disabled" sx={{ fontSize: 36 }} /><Typography fontWeight={600}>Belum ada data lamaran</Typography><Typography variant="body2" color="text.secondary">Tambahkan lamaran baru atau ubah kata kunci pencarian.</Typography></Stack></TableCell></TableRow>
                ) : (
                  applySorting(paginatedData).map((app, index) => (
                    <TableRow key={app._id} hover sx={{ backgroundColor: getRowColor(app), cursor: "pointer", "& td": { verticalAlign: "middle" } }} onClick={() => handleOpenReadNote(app)}>
                      <TableCell>{(page - 1) * itemsPerPage + index + 1}</TableCell>
                      <TableCell sx={{ minWidth: 180 }}><Typography variant="body2" fontWeight={600}>{app.company}</Typography></TableCell>
                      <TableCell sx={{ minWidth: 220 }}>{app.position}</TableCell>
                      <TableCell sx={{ minWidth: 120 }}>{app.applicationSource || "-"}</TableCell>
                      <TableCell sx={{ minWidth: 220 }}>
                        {app.link ? (
                          <Stack direction="row" spacing={0.5} alignItems="center" onClick={(e) => e.stopPropagation()}>
                            <Box component="a" href={app.link.startsWith("http") ? app.link : `https://${app.link}`} target="_blank" rel="noopener noreferrer" sx={{ color: "primary.main", textDecoration: "none", maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "inline-block", "&:hover": { textDecoration: "underline" } }} title={app.link}>{app.link}</Box>
                            <Tooltip title="Salin link"><IconButton size="small" onClick={() => copyLink(app.link)}><ContentCopyIcon fontSize="inherit" /></IconButton></Tooltip>
                          </Stack>
                        ) : "-"}
                      </TableCell>
                      <TableCell><Chip size="small" label={app.status} color={getStatusChipColor(app.status)} variant="outlined" /></TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDate(app.startDate || app.createdAt)}</TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>{app.statusUpdatedAt ? formatDate(app.statusUpdatedAt) : "-"}</TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>{getElapsedLabel(app)}</TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()} sx={{ whiteSpace: "nowrap" }}>
                        <Stack direction="row" spacing={0.25}>
                          <Tooltip title={app.bookmarked ? "Hapus bookmark" : "Bookmark"}><IconButton size="small" onClick={() => toggleBookmark(app._id)}>{app.bookmarked ? <BookmarkIcon color="warning" fontSize="small" /> : <BookmarkBorderIcon fontSize="small" />}</IconButton></Tooltip>
                          <Tooltip title="Catatan"><IconButton size="small" color="primary" onClick={() => handleOpenNote(app)}><DescriptionIcon fontSize="small" /></IconButton></Tooltip>
                          <Tooltip title="Edit"><IconButton size="small" color="primary" onClick={() => handleOpenEdit(app)}><EditIcon fontSize="small" /></IconButton></Tooltip>
                          <Tooltip title="Hapus"><IconButton size="small" color="error" onClick={() => deleteApplication(app._id)}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} justifyContent="space-between" alignItems="center" sx={{ mt: 2.5 }}>
            <Typography variant="body2" color="text.secondary">Halaman {page} dari {Math.max(1, Math.ceil(filteredApps.length / itemsPerPage))}</Typography>
            <Pagination count={Math.max(1, Math.ceil(filteredApps.length / itemsPerPage))} page={page} onChange={handlePageChange} color="primary" shape="rounded" />
          </Stack>
          <Typography variant="caption" color="text.secondary" sx={{ display: { xs: "block", md: "none" }, mt: 1.5 }}>Geser tabel ke samping untuk melihat semua kolom.</Typography>
        </Paper>
      </Stack>

      <Dialog open={openNote} onClose={() => setOpenNote(false)} fullWidth maxWidth="sm">
        <DialogTitle>Catatan Lamaran</DialogTitle>
        <DialogContent><TextField multiline rows={6} fullWidth value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Tulis catatan tentang aplikasi ini..." sx={{ mt: 1 }} /></DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}><Button onClick={() => setOpenNote(false)}>Batal</Button><Button variant="contained" onClick={handleSaveNote}>Simpan</Button></DialogActions>
      </Dialog>

      <Dialog open={openConfirmUpload} onClose={() => setOpenConfirmUpload(false)} fullWidth maxWidth="xs">
        <DialogTitle>Upload CV</DialogTitle>
        <DialogContent><Stack spacing={1.5} sx={{ mt: 0.5 }}><Typography>File terpilih:</Typography><Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, bgcolor: "action.hover" }}><Typography variant="body2" fontWeight={600} sx={{ wordBreak: "break-word" }}>{selectedFile ? selectedFile.name : "Tidak ada file"}</Typography></Paper><Typography variant="body2" color="text.secondary">File CV sebelumnya akan diganti dengan file ini.</Typography></Stack></DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}><Button onClick={() => setOpenConfirmUpload(false)}>Batal</Button><Button variant="contained" onClick={handleUploadCV} disabled={!selectedFile}>Upload</Button></DialogActions>
      </Dialog>

      <Dialog open={openReadNote} onClose={() => setOpenReadNote(false)} fullWidth maxWidth="sm">
        <DialogTitle>Catatan</DialogTitle>
        <DialogContent><Paper variant="outlined" sx={{ p: 2, borderRadius: 2, minHeight: 140, bgcolor: "action.hover" }}><Typography sx={{ whiteSpace: "pre-wrap" }}>{readNoteText}</Typography></Paper></DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}><Button onClick={() => setOpenReadNote(false)}>Tutup</Button></DialogActions>
      </Dialog>

      <Dialog open={openEditDialog} onClose={() => { setOpenEditDialog(false); setEditId(null); }} fullWidth maxWidth="sm">
        <DialogTitle>Edit Lamaran</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.25 }}>
            <Grid size={{ xs: 12, sm: 6 }}><TextField label="Perusahaan" value={editedData.company || ""} onChange={(e) => handleChangeEdited("company", e.target.value)} fullWidth /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><TextField label="Posisi" value={editedData.position || ""} onChange={(e) => handleChangeEdited("position", e.target.value)} fullWidth /></Grid>
            <Grid size={{ xs: 12 }}><TextField label="Link" value={editedData.link || ""} onChange={(e) => handleChangeEdited("link", e.target.value)} fullWidth /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><TextField select label="Source" value={editedData.applicationSource || ""} onChange={(e) => handleChangeEdited("applicationSource", e.target.value)} fullWidth><MenuItem value="">Pilih source</MenuItem>{sourceOptions.map((s) => (<MenuItem key={s} value={s}>{s}</MenuItem>))}</TextField></Grid>
            {editedData.applicationSource === "Other" && <Grid size={{ xs: 12, sm: 6 }}><TextField label="Sumber lainnya" value={customEditSource} onChange={(e) => setCustomEditSource(e.target.value)} fullWidth /></Grid>}
            <Grid size={{ xs: 12, sm: 6 }}><TextField select label="Status" value={editedData.status || "Sedang diproses"} onChange={(e) => handleChangeEdited("status", e.target.value)} fullWidth>{statusOptions.map((s) => (<MenuItem key={s} value={s}>{s}</MenuItem>))}</TextField></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><TextField label="Tanggal Masuk" type="date" value={editedData.startDate || ""} onChange={(e) => handleChangeEdited("startDate", e.target.value)} InputLabelProps={{ shrink: true }} fullWidth /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}><Button onClick={() => { setOpenEditDialog(false); setEditId(null); }}>Batal</Button><Button variant="contained" onClick={handleSaveEdit}>Simpan</Button></DialogActions>
      </Dialog>
    </Container>
  );
};

export default Dashboard;
