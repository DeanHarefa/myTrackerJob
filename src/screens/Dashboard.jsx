// cara 3
"use client";

import React, { useCallback, useState, useEffect } from "react";
import axios from "axios";
import dayjs from "dayjs";
import { useRouter } from "next/navigation";
import API_URL from "../api/config";
import {
  TextField,
  Button,
  MenuItem,
  IconButton,
  Pagination,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  InputAdornment,
  Select,
  Typography,
  useTheme,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  FormControl,
  InputLabel,
  Box,
  Alert,
} from "@mui/material";
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Save as SaveIcon,
  Close as CloseIcon,
  Description as DescriptionIcon,
  Bookmark as BookmarkIcon,
  BookmarkBorder as BookmarkBorderIcon,
  Search as SearchIcon,
  Sort as SortIcon,
  Logout as LogoutIcon,
  UploadFile as UploadFileIcon,
  Download as DownloadIcon,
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
const getToken = () =>
  typeof window === "undefined" ? "" : localStorage.getItem("token") || "";

const sortApplications = (data, sortBy, sortOrder) => {
  return [...data].sort((a, b) => {
    if (sortBy === "company") {
      return sortOrder === "asc"
        ? a.company.localeCompare(b.company)
        : b.company.localeCompare(a.company);
    }
    if (sortBy === "status") {
      return sortOrder === "asc"
        ? a.status.localeCompare(b.status)
        : b.status.localeCompare(a.status);
    }
    if (sortBy === "startDate") {
      return sortOrder === "asc"
        ? new Date(a.startDate || a.createdAt) -
            new Date(b.startDate || b.createdAt)
        : new Date(b.startDate || b.createdAt) -
            new Date(a.startDate || a.createdAt);
    }
    if (sortBy === "bookmarked") {
      return sortOrder === "asc"
        ? a.bookmarked - b.bookmarked
        : b.bookmarked - a.bookmarked;
    }
    return sortOrder === "asc"
      ? new Date(a.updatedAt) - new Date(b.updatedAt)
      : new Date(b.updatedAt) - new Date(a.updatedAt);
  });
};

const Dashboard = () => {
  const theme = useTheme();
  const router = useRouter();
  const [applications, setApplications] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [company, setCompany] = useState("");
  const [position, setPosition] = useState("");
  const [link, setLink] = useState("");
  const [applicationSource, setApplicationSource] = useState("");
  const [customSource, setCustomSource] = useState("");
  const [status, setStatus] = useState("Sedang diproses");
  const [startDate, setStartDate] = useState("");

  // ✅ state edit (sudah ada di kode 1, kita manfaatkan)
  const [editId, setEditId] = useState(null);
  const [editedData, setEditedData] = useState({});
  const [customEditSource, setCustomEditSource] = useState("");

  // ✅ dialog edit
  const [openEditDialog, setOpenEditDialog] = useState(false);

  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  // Notes
  const [openNote, setOpenNote] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [currentNoteId, setCurrentNoteId] = useState(null);

  // Note tidak bisa diedit
  const [openReadNote, setOpenReadNote] = useState(false);
  const [readNoteText, setReadNoteText] = useState("");

  // Upload CV
  const [selectedFile, setSelectedFile] = useState(null);
  const [openConfirmUpload, setOpenConfirmUpload] = useState(false);

  // Search & Sort
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("updatedAt");
  const [sortOrder, setSortOrder] = useState("desc");

  // Sorting di header table
  const [sortField, setSortField] = useState("updatedAt");
  const [sortDirection, setSortDirection] = useState("desc");

  useEffect(() => {
    console.log("DATA:", applications);
  }, [applications]);

  const fetchApplications = useCallback(async () => {
    try {
      const res = await axios.get(
        `${API_URL}/api/applications`,
        {
          headers: { Authorization: `Bearer ${getToken()}` },
        }
      );
      setApplications(res.data);
      setLoadError("");
    } catch (err) {
      console.error("Gagal memuat daftar lamaran.", err);
      setLoadError(
        err.response?.data?.message ||
          err.response?.data?.msg ||
          "Daftar lamaran gagal dimuat. Pastikan Anda sudah login lalu coba lagi."
      );
    }
  }, []);

  useEffect(() => {
    // Load the initial list from the API after the page mounts.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- The request updates the list after its network response.
    fetchApplications();
  }, [fetchApplications]);

  useEffect(() => {
    const handleExtensionImport = async (event) => {
      if (
        event.source !== window ||
        event.data?.channel !== "mytracker-browser-extension"
      ) {
        return;
      }

      if (event.data?.type === "EXTENSION_BRIDGE_READY") {
        window.postMessage(
          {
            channel: "mytracker-browser-extension",
            type: "TRACKER_READY",
          },
          window.location.origin
        );
        return;
      }

      if (
        event.data?.type !== "IMPORT_APPLICATIONS" ||
        !Array.isArray(event.data.applications)
      ) {
        return;
      }

      const results = [];
      let existingApplications = [];
      try {
        const existingResponse = await axios.get(
          `${API_URL}/api/applications`,
          { headers: { Authorization: `Bearer ${getToken()}` } }
        );
        existingApplications = existingResponse.data;
      } catch (error) {
        console.error("Gagal membaca lamaran sebelum sinkronisasi", error);
      }

      for (const application of event.data.applications) {
        try {
          const response = await axios.post(
            `${API_URL}/api/applications/capture`,
            {
              company: application.company,
              position: application.position,
              link: application.link,
              applicationSource: application.applicationSource,
              status: application.status || "Sedang diproses",
              startDate: application.capturedAt,
            },
            { headers: { Authorization: `Bearer ${getToken()}` } }
          );

          const existingApplication = existingApplications.find(
            (item) =>
              (
                item.link &&
                application.link &&
                item.link.split("?")[0] === application.link.split("?")[0]
              ) ||
              (
                item.company?.trim().toLowerCase() === application.company?.trim().toLowerCase() &&
                item.position?.trim().toLowerCase() === application.position?.trim().toLowerCase()
              )
          );
          const synchronizedStatus =
            application.status ||
            response.data.application?.status ||
            "Sedang diproses";

          if (existingApplication && existingApplication.status !== synchronizedStatus) {
            await axios.put(
              `${API_URL}/api/applications/${existingApplication._id}`,
              {
                status: synchronizedStatus,
                statusUpdatedAt: new Date(),
              },
              { headers: { Authorization: `Bearer ${getToken()}` } }
            );
          }

          if (response.data.application) {
            response.data.application.status = synchronizedStatus;
            response.data.application.statusUpdatedAt = new Date();
          }

          results.push({
            id: application.id,
            success: true,
            application: response.data.application,
          });
        } catch (error) {
          results.push({
            id: application.id,
            success: false,
            message: error.response?.data?.msg || "Gagal menyimpan lamaran",
          });
        }
      }

      window.postMessage(
        {
          channel: "mytracker-browser-extension",
          type: "IMPORT_RESULTS",
          results: results.map(({ id, success, message }) => ({
            id,
            success,
            message,
          })),
        },
        window.location.origin
      );

      const importedApplications = results
        .filter((result) => result.success && result.application)
        .map((result) => result.application);
      if (importedApplications.length) {
        setPage(1);
        setApplications((currentApplications) => {
          const applicationsById = new Map(
            currentApplications.map((application) => [
              application._id,
              application,
            ])
          );
          importedApplications.forEach((application) =>
            applicationsById.set(application._id, application)
          );
          return [...applicationsById.values()];
        });
      }
    };

    window.addEventListener("message", handleExtensionImport);
    window.postMessage(
      {
        channel: "mytracker-browser-extension",
        type: "TRACKER_READY",
      },
      window.location.origin
    );
    return () => window.removeEventListener("message", handleExtensionImport);
  }, []);

  // Sorting header
  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const renderSortIcon = (field) => {
    if (sortField !== field) return "↕";
    return sortDirection === "asc" ? "⬆" : "⬇";
  };

  const applySorting = (data) => {
    return [...data].sort((a, b) => {
      let x = a[sortField];
      let y = b[sortField];

      if (["updatedAt", "startDate", "statusUpdatedAt", "createdAt"].includes(sortField)) {
        x = x ? new Date(x) : new Date(0);
        y = y ? new Date(y) : new Date(0);
      }

      if (x < y) return sortDirection === "asc" ? -1 : 1;
      if (x > y) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  };

  // function copy link
  const copyLink = (url) => {
    navigator.clipboard.writeText(url);
    alert("Link copied!");
  };

  // Buka note di table (read only)
  const handleOpenReadNote = (app) => {
    setReadNoteText(app.notes || "(Tidak ada catatan)");
    setOpenReadNote(true);
  };

  const addApplication = async () => {
    if (!company || !position) return alert("Lengkapi data dulu!");
    try {
      const finalSource =
        applicationSource === "Other" ? customSource : applicationSource;
      await axios.post(
        `${API_URL}/api/applications`,
        {
          company,
          position,
          link,
          applicationSource: finalSource,
          startDate,
          status,
        },
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      setCompany("");
      setPosition("");
      setLink("");
      setApplicationSource("");
      setCustomSource("");
      setStartDate("");
      setStatus("Sedang diproses");
      fetchApplications();
    } catch (err) {
      console.error(err);
    }
  };

  const deleteApplication = async (id) => {
    if (!window.confirm("Yakin hapus data ini?")) return;
    try {
      await axios.delete(
        `${API_URL}/api/applications/${id}`,
        {
          headers: { Authorization: `Bearer ${getToken()}` },
        }
      );
      fetchApplications();
    } catch (err) {
      console.error(err);
    }
  };

  // ✅ updateApplication sudah ada, kita biarkan tapi pakai juga untuk edit
  const updateApplication = async (id, data) => {
    try {
      const finalData = {
        ...data,
        applicationSource:
          data.applicationSource === "Other"
            ? customEditSource || data.applicationSource
            : data.applicationSource,
      };

      const oldApp = applications.find((a) => a._id === id);
      if (oldApp && data.status && oldApp.status !== data.status) {
        finalData.statusUpdatedAt = new Date();
      }

      await axios.put(
        `${API_URL}/api/applications/${id}`,
        finalData,
        {
          headers: { Authorization: `Bearer ${getToken()}` },
        }
      );
      setEditId(null);
      setCustomEditSource("");
      setOpenEditDialog(false);
      fetchApplications();
    } catch (err) {
      console.error(err);
    }
  };

  const toggleBookmark = async (id) => {
    try {
      const res = await axios.put(
        `${API_URL}/api/applications/${id}/bookmark`,
        {},
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      setApplications((prev) => {
        const updated = prev.map((app) => (app._id === id ? res.data : app));
        return sortApplications(updated, sortBy, sortOrder);
      });
    } catch (err) {
      console.error("Bookmark failed", err);
    }
  };

  const formatDate = (date) =>
    date ? dayjs(date).format("D MMMM YYYY") : "-";

  const getElapsedLabel = (app) => {
    const baseDate = app.statusUpdatedAt || app.startDate || app.createdAt;
    const diffDays = dayjs().diff(dayjs(baseDate), "day");
    if (diffDays < 1) return "Hari ini";
    if (diffDays === 1) return "1 hari";
    return `${diffDays} hari`;
  };

  const filteredApps = applications.filter((app) => {
    const keyword = searchTerm.toLowerCase();
    return (
      app.company.toLowerCase().includes(keyword) ||
      app.position.toLowerCase().includes(keyword) ||
      (app.applicationSource || "").toLowerCase().includes(keyword)
    );
  });

  const sortedFilteredApps = sortApplications(filteredApps, sortBy, sortOrder);
  const paginatedData = sortedFilteredApps.slice(
    (page - 1) * itemsPerPage,
    page * itemsPerPage
  );

  const handlePageChange = (e, value) => setPage(value);

  const getRowColor = (app) => {
    const baseDate = app.statusUpdatedAt || app.startDate || app.createdAt;
    const diffDays = dayjs().diff(dayjs(baseDate), "day");

    if (app.status === "Diterima") {
      return theme.palette.mode === "dark"
        ? "rgba(76, 175, 80, 0.16)"
        : "rgba(76, 175, 80, 0.2)";
    }

    const isRejected = app.status === "Ditolak" || diffDays > 30;

    if (!isRejected) return "transparent";

    if (theme.palette.mode === "dark") {
      return "rgba(255, 80, 80, 0.12)";
    }

    return "rgba(255, 0, 0, 0.2)";
  };

  const handleOpenNote = (app) => {
    setCurrentNoteId(app._id);
    setNoteText(app.notes || "");
    setOpenNote(true);
  };

  const handleSaveNote = async () => {
    try {
      await updateApplication(currentNoteId, { notes: noteText });
      setOpenNote(false);
    } catch (err) {
      console.error("Failed to save note", err);
    }
  };

  const handleSortChange = (e) => {
    setSortBy(e.target.value);
    setPage(1);
  };

  const toggleSortOrder = () => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    setPage(1);
  };

  // === Upload & Download CV ===
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setOpenConfirmUpload(true);
    }
  };

  const handleUploadCV = async () => {
    if (!selectedFile) return;
    const formData = new FormData();
    formData.append("cv", selectedFile);
    try {
      await axios.post(
        `${API_URL}/api/cv/upload-cv`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${getToken()}`,
          },
        }
      );
      alert("CV berhasil diupload!");
      setOpenConfirmUpload(false);
      setSelectedFile(null);
    } catch (err) {
      console.error("Upload gagal:", err);
      alert("Gagal upload CV.");
    }
  };

  const handleDownloadCV = async () => {
    try {
      const res = await axios.get(
        `${API_URL}/api/cv/download-cv`,
        {
          headers: { Authorization: `Bearer ${getToken()}` },
          responseType: "blob",
        }
      );
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "CV_Updated.pdf");
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error("Download gagal:", err);
      alert("Belum ada CV yang diupload atau terjadi kesalahan.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    router.push("/");
  };

  // ✅ buka dialog edit
  const handleOpenEdit = (app) => {
    setEditId(app._id);
    setEditedData({
      company: app.company || "",
      position: app.position || "",
      link: app.link || "",
      applicationSource: app.applicationSource || "",
      status: app.status || "Sedang diproses",
      startDate: app.startDate ? app.startDate.slice(0, 10) : "",
    });
    if (app.applicationSource === "Other") {
      setCustomEditSource("");
    }
    setOpenEditDialog(true);
  };

  const handleChangeEdited = (field, value) => {
    setEditedData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSaveEdit = () => {
    if (!editId) return;
    const payload = {
      ...editedData,
      applicationSource:
        editedData.applicationSource === "Other"
          ? customEditSource || editedData.applicationSource
          : editedData.applicationSource,
    };
    updateApplication(editId, payload);
  };

  return (
    <div style={{ padding: 20 }}>
      {/* HEADER */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
        }}
      >
        <Typography variant="h4">Dashboard Lamaran</Typography>
        {loadError && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {loadError}
          </Alert>
        )}
        <div style={{ display: "flex", gap: 10 }}>
          <Button
            variant="contained"
            startIcon={<UploadFileIcon />}
            component="label"
          >
            Upload CV
            <input
              type="file"
              hidden
              accept=".pdf,.doc,.docx"
              onChange={handleFileSelect}
            />
          </Button>
          <Button
            variant="outlined"
            color="secondary"
            startIcon={<DownloadIcon />}
            onClick={handleDownloadCV}
          >
            Download CV
          </Button>
          {/* <Button
            variant="contained"
            color="error"
            startIcon={<LogoutIcon />}
            onClick={handleLogout}
          >
            Logout
          </Button> */}
        </div>
      </div>

      {/* FORM INPUT */}
      <div style={{ marginBottom: 20 }}>
        <TextField
          label="Company"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          size="small"
          sx={{ mr: 1, mb: 1 }}
        />
        <TextField
          label="Position"
          value={position}
          onChange={(e) => setPosition(e.target.value)}
          size="small"
          sx={{ mr: 1, mb: 1 }}
        />
        <TextField
          label="Link"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          size="small"
          sx={{ mr: 1, mb: 1 }}
        />
        <TextField
          select
          label="Source"
          value={applicationSource}
          onChange={(e) => setApplicationSource(e.target.value)}
          size="small"
          sx={{ mr: 1, mb: 1, width: 200 }}
        >
          {sourceOptions.map((s) => (
            <MenuItem key={s} value={s}>
              {s}
            </MenuItem>
          ))}
        </TextField>
        {applicationSource === "Other" && (
          <TextField
            label="Sumber lain"
            value={customSource}
            onChange={(e) => setCustomSource(e.target.value)}
            size="small"
            sx={{ mr: 1, mb: 1, width: 200 }}
          />
        )}
        <TextField
          label="Tanggal Masuk"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          size="small"
          InputLabelProps={{ shrink: true }}
          sx={{ mr: 1, mb: 1 }}
        />
        <TextField
          select
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          size="small"
          sx={{ mr: 1, mb: 1, width: 180 }}
        >
          {statusOptions.map((s) => (
            <MenuItem key={s} value={s}>
              {s}
            </MenuItem>
          ))}
        </TextField>
        <Button variant="contained" onClick={addApplication}>
          Tambah
        </Button>
      </div>

      {/* SEARCH & SORT */}
      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <TextField
          size="small"
          variant="outlined"
          placeholder="Cari perusahaan, posisi, atau sumber..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon color="action" />
              </InputAdornment>
            ),
          }}
          sx={{ width: "40%" }}
        />
        <Select
          size="small"
          value={sortBy}
          onChange={handleSortChange}
          sx={{ width: 180 }}
        >
          <MenuItem value="updatedAt">Terbaru</MenuItem>
          <MenuItem value="company">Company</MenuItem>
          <MenuItem value="status">Status</MenuItem>
          <MenuItem value="startDate">Tanggal Masuk</MenuItem>
          <MenuItem value="bookmarked">Bookmark</MenuItem>
        </Select>
        <IconButton onClick={toggleSortOrder}>
          <SortIcon color={sortOrder === "asc" ? "primary" : "action"} />
        </IconButton>
      </div>

      {/* TABLE */}
      <TableContainer
        component={Paper}
        sx={{
          maxHeight: 600,
          overflowX: "auto",
          borderRadius: 2,
        }}
      >
        <Table stickyHeader>
          <TableHead>
            <TableRow>
              {[
                "No",
                "Company",
                "Position",
                "Source",
                "Link",
                "Status",
                "Tanggal Masuk",
                "Update",
                "Days",
                "Actions",
              ].map((header) => {
                const fieldMap = {
                  Company: "company",
                  Position: "position",
                  Source: "applicationSource",
                  Status: "status",
                  "Tanggal Masuk": "startDate",
                  Update: "statusUpdatedAt",
                };
                const field = fieldMap[header];

                return (
                  <TableCell
                    key={header}
                    sx={{
                      backgroundColor:
                        theme.palette.mode === "dark"
                          ? theme.palette.grey[900]
                          : theme.palette.grey[200],
                      color: theme.palette.text.primary,
                      fontWeight: "bold",
                      textAlign: "center",
                      whiteSpace: "nowrap",
                      cursor: field ? "pointer" : "default",
                    }}
                    onClick={() => field && handleSort(field)}
                  >
                    {header} {field && renderSortIcon(field)}
                  </TableCell>
                );
              })}
            </TableRow>
          </TableHead>

          <TableBody>
            {applySorting(paginatedData).map((app, index) => (
              <TableRow
                key={app._id}
                hover
                sx={{
                  backgroundColor: getRowColor(app),
                  cursor: "pointer",
                }}
                onClick={() => handleOpenReadNote(app)}
              >
                {/* No */}
                <TableCell align="center">
                  {(page - 1) * itemsPerPage + index + 1}
                </TableCell>

                {/* Company */}
                <TableCell align="center">{app.company}</TableCell>

                {/* Position */}
                <TableCell align="center">{app.position}</TableCell>

                {/* Source */}
                <TableCell align="center">
                  {app.applicationSource || "-"}
                </TableCell>

                {/* Link */}
                <TableCell align="center">
                  {app.link ? (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "center",
                        gap: 5,
                      }}
                    >
                      <a
                        href={
                          app.link.startsWith("http")
                            ? app.link
                            : `https://${app.link}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          color: "#1976d2",
                          textDecoration: "none",
                          wordBreak: "break-all",
                        }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {app.link.length > 20
                          ? app.link.slice(0, 20) + "..."
                          : app.link}
                      </a>
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          copyLink(app.link);
                        }}
                      >
                        <ContentCopyIcon fontSize="small" />
                      </IconButton>
                    </div>
                  ) : (
                    "-"
                  )}
                </TableCell>

                {/* Status */}
                <TableCell align="center">{app.status}</TableCell>

                {/* Tanggal Masuk */}
                <TableCell align="center">
                  {formatDate(app.startDate || app.createdAt)}
                </TableCell>

                {/* Update */}
                <TableCell align="center">
                  {app.statusUpdatedAt ? formatDate(app.statusUpdatedAt) : "-"}
                </TableCell>

                {/* Days */}
                <TableCell align="center">{getElapsedLabel(app)}</TableCell>

                {/* Actions */}
                <TableCell
                  align="center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "center",
                      gap: 4,
                    }}
                  >
                    <IconButton
                      size="small"
                      onClick={() => toggleBookmark(app._id)}
                    >
                      {app.bookmarked ? (
                        <BookmarkIcon color="warning" />
                      ) : (
                        <BookmarkBorderIcon />
                      )}
                    </IconButton>
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => handleOpenNote(app)}
                    >
                      <DescriptionIcon />
                    </IconButton>
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => handleOpenEdit(app)}
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => deleteApplication(app._id)}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* PAGINATION */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          marginTop: 20,
        }}
      >
        <Pagination
          count={Math.ceil(filteredApps.length / itemsPerPage)}
          page={page}
          onChange={handlePageChange}
          color="primary"
        />
      </div>

      {/* DIALOG NOTE EDIT */}
      <Dialog open={openNote} onClose={() => setOpenNote(false)} fullWidth>
        <DialogTitle>Catatan</DialogTitle>
        <DialogContent>
          <TextField
            multiline
            rows={5}
            fullWidth
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Tulis catatan tentang aplikasi ini..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenNote(false)}>Batal</Button>
          <Button variant="contained" onClick={handleSaveNote}>
            Simpan
          </Button>
        </DialogActions>
      </Dialog>

      {/* DIALOG UPLOAD CV */}
      <Dialog
        open={openConfirmUpload}
        onClose={() => setOpenConfirmUpload(false)}
      >
        <DialogTitle>Upload CV</DialogTitle>
        <DialogContent>
          <Typography>
            File:{" "}
            <b>{selectedFile ? selectedFile.name : "Tidak ada file"}</b>
          </Typography>
          <Typography variant="body2" sx={{ mt: 1 }}>
            Apakah kamu yakin ingin mengupload CV ini? File sebelumnya akan
            diganti.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenConfirmUpload(false)}>Batal</Button>
          <Button
            variant="contained"
            onClick={handleUploadCV}
            disabled={!selectedFile}
          >
            Upload
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Note Read Only */}
      <Dialog
        open={openReadNote}
        onClose={() => setOpenReadNote(false)}
        fullWidth
      >
        <DialogTitle>Catatan</DialogTitle>
        <DialogContent>
          <Typography sx={{ whiteSpace: "pre-wrap", minHeight: 120 }}>
            {readNoteText}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenReadNote(false)}>Tutup</Button>
        </DialogActions>
      </Dialog>

      {/* ✅ Dialog Edit Application */}
      <Dialog
        open={openEditDialog}
        onClose={() => {
          setOpenEditDialog(false);
          setEditId(null);
        }}
        fullWidth
      >
        <DialogTitle>Edit Lamaran</DialogTitle>
        <DialogContent sx={{ mt: 1 }}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              label="Company"
              value={editedData.company || ""}
              onChange={(e) =>
                handleChangeEdited("company", e.target.value)
              }
              fullWidth
            />
            <TextField
              label="Position"
              value={editedData.position || ""}
              onChange={(e) =>
                handleChangeEdited("position", e.target.value)
              }
              fullWidth
            />
            <TextField
              label="Link"
              value={editedData.link || ""}
              onChange={(e) => handleChangeEdited("link", e.target.value)}
              fullWidth
            />

            <FormControl fullWidth>
              <InputLabel>Source</InputLabel>
              <Select
                label="Source"
                value={editedData.applicationSource || ""}
                onChange={(e) =>
                  handleChangeEdited("applicationSource", e.target.value)
                }
              >
                {sourceOptions.map((s) => (
                  <MenuItem key={s} value={s}>
                    {s}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {editedData.applicationSource === "Other" && (
              <TextField
                label="Sumber Lainnya"
                value={customEditSource}
                onChange={(e) => setCustomEditSource(e.target.value)}
                fullWidth
              />
            )}

            <TextField
              select
              label="Status"
              value={editedData.status || "Sedang diproses"}
              onChange={(e) => handleChangeEdited("status", e.target.value)}
              fullWidth
            >
              {statusOptions.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Tanggal Masuk"
              type="date"
              value={editedData.startDate || ""}
              onChange={(e) =>
                handleChangeEdited("startDate", e.target.value)
              }
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setOpenEditDialog(false);
              setEditId(null);
            }}
          >
            Batal
          </Button>
          <Button variant="contained" onClick={handleSaveEdit}>
            Simpan
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default Dashboard;

