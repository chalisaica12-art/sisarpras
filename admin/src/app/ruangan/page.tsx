"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import { supabase } from "../../lib/supabase";
import styles from "./page.module.css";

type Ruangan = {
  id: number;
  nama: string;
  deskripsi: string;
};

type SortKey = "nama" | "deskripsi";
type SortDirection = "asc" | "desc";

type BarangRuangan = {
  id: number | string;
  kode_barang: string;
  nama_barang: string;
  tahun_pembelian: string;
  kondisi: string;
  lokasi: string;
  asal_perolehan: string;
  jumlah: number;
  jumlah_baik: number;
  jumlah_rusak_ringan: number;
  jumlah_rusak_berat: number;
};


/* =========================================================
   ICON
========================================================= */

function Icon({
  children,
  size = 18,
}: {
  children: React.ReactNode;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

function SearchIcon() {
  return (
    <Icon size={17}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </Icon>
  );
}

function PlusIcon() {
  return (
    <Icon size={17}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </Icon>
  );
}

function FilterIcon() {
  return (
    <Icon size={17}>
      <path d="M4 5h16" />
      <path d="M7 12h10" />
      <path d="M10 19h4" />
    </Icon>
  );
}

function UploadIcon() {
  return (
    <Icon size={16}>
      <path d="M12 16V4" />
      <path d="m7 9 5-5 5 5" />
      <path d="M5 20h14" />
    </Icon>
  );
}

function DownloadIcon() {
  return (
    <Icon size={16}>
      <path d="M12 4v12" />
      <path d="m7 11 5 5 5-5" />
      <path d="M5 20h14" />
    </Icon>
  );
}

function EyeIcon() {
  return (
    <Icon size={16}>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </Icon>
  );
}

function EditIcon() {
  return (
    <Icon size={16}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
    </Icon>
  );
}

function PrintIcon() {
  return (
    <Icon size={16}>
      <path d="M6 9V4h12v5" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" />
      <path d="M6 14h12v7H6z" />
    </Icon>
  );
}

function TrashIcon() {
  return (
    <Icon size={16}>
      <path d="M4 7h16" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M6 7l1 14h10l1-14" />
      <path d="M9 7V4h6v3" />
    </Icon>
  );
}

/* =========================================================
   PAGE
========================================================= */

export default function RuanganPage() {
  const [ruanganData, setRuanganData] = useState<Ruangan[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Semua");
  const [sortKey, setSortKey] = useState<SortKey>("nama");
  const [sortDirection, setSortDirection] =
    useState<SortDirection>("asc");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const [printingId, setPrintingId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Ruangan | null>(null);
  const [detailItem, setDetailItem] = useState<Ruangan | null>(null);
  const [detailBarang, setDetailBarang] = useState<BarangRuangan[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Ruangan | null>(null);
  const [formNama, setFormNama] = useState("");
  const [formDeskripsi, setFormDeskripsi] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notification, setNotification] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function loadRuangan() {
    setLoading(true);
    const { data, error } = await supabase
      .from("ruangan")
      .select("id, nama, deskripsi")
      .order("nama", { ascending: true });
    if (error) {
      setErrorMessage(`Gagal memuat data ruangan: ${error.message}`);
      setRuanganData([]);
    } else {
      setRuanganData((data ?? []).map((item: any) => ({
        id: Number(item.id),
        nama: String(item.nama ?? ""),
        deskripsi: String(item.deskripsi ?? ""),
      })));
    }
    setLoading(false);
  }

  useEffect(() => {
    loadRuangan();
    const channel = supabase
      .channel("ruangan-page-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "ruangan" }, () => loadRuangan())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  useEffect(() => {
    if (!notification) return;
    const timer = window.setTimeout(() => setNotification(""), 4000);
    return () => window.clearTimeout(timer);
  }, [notification]);

  useEffect(() => {
    if (!errorMessage) return;
    const timer = window.setTimeout(() => setErrorMessage(""), 5000);
    return () => window.clearTimeout(timer);
  }, [errorMessage]);

  function openAddModal() {
    setEditingItem(null); setFormNama(""); setFormDeskripsi("");
    setErrorMessage(""); setModalOpen(true);
  }

  function openEditModal(item: Ruangan) {
    setEditingItem(item); setFormNama(item.nama); setFormDeskripsi(item.deskripsi);
    setErrorMessage(""); setModalOpen(true);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nama = formNama.trim();
    const deskripsi = formDeskripsi.trim();
    if (!nama || !deskripsi) { setErrorMessage("Nama dan deskripsi ruangan wajib diisi."); return; }
    const duplicate = ruanganData.some(item =>
      item.id !== editingItem?.id && item.nama.trim().toLowerCase() === nama.toLowerCase()
    );
    if (duplicate) { setErrorMessage("Nama ruangan tersebut sudah tersedia."); return; }
    setSaving(true); setErrorMessage(""); setNotification("");
    try {
      const result = editingItem
        ? await supabase.from("ruangan").update({ nama, deskripsi }).eq("id", editingItem.id)
        : await supabase.from("ruangan").insert({ nama, deskripsi });
      if (result.error) throw result.error;
      setModalOpen(false); setEditingItem(null); setFormNama(""); setFormDeskripsi("");
      setNotification(editingItem ? "Data ruangan berhasil diperbarui." : "Data ruangan berhasil ditambahkan.");
      await loadRuangan();
    } catch (error: any) {
      setErrorMessage(error?.message || "Gagal menyimpan data ruangan.");
    } finally { setSaving(false); }
  }

  async function confirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true); setErrorMessage(""); setNotification("");
    try {
      const { error } = await supabase.from("ruangan").delete().eq("id", deleteTarget.id);
      if (error) throw error;
      setNotification("Data ruangan berhasil dihapus.");
      setDeleteTarget(null);
      await loadRuangan();
    } catch (error: any) {
      setErrorMessage(error?.message || "Gagal menghapus data ruangan.");
      setDeleteTarget(null);
    } finally { setDeleting(false); }
  }

  async function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setErrorMessage(""); setNotification("");
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!sheet) throw new Error("File Excel tidak memiliki sheet.");
      const rows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: "" });
      const normalized = rows.map(row => {
        const values: Record<string, any> = {};
        Object.keys(row).forEach(key => values[key.trim().toLowerCase()] = row[key]);
        return {
          nama: String(values.nama ?? values["nama ruangan"] ?? values["nama_ruangan"] ?? "").trim(),
          deskripsi: String(values.deskripsi ?? values.keterangan ?? "").trim(),
        };
      }).filter(row => row.nama && row.deskripsi);
      if (!normalized.length) throw new Error("Tidak ada data valid. Kolom wajib: Nama dan Deskripsi.");
      const existing = new Set(ruanganData.map(item => item.nama.toLowerCase()));
      const unique = normalized.filter((item, index) =>
        !existing.has(item.nama.toLowerCase()) &&
        normalized.findIndex(other => other.nama.toLowerCase() === item.nama.toLowerCase()) === index
      );
      if (!unique.length) throw new Error("Semua nama ruangan sudah terdaftar atau duplikat.");
      const { error } = await supabase.from("ruangan").insert(unique);
      if (error) throw error;
      setNotification(`${unique.length} data ruangan berhasil diimport.`);
      await loadRuangan();
    } catch (error: any) {
      setErrorMessage(error?.message || "Import Excel gagal.");
    } finally { event.target.value = ""; }
  }

  function handleExport() {
    const rows = sortedData.map((item, index) => ({
      No: index + 1, Nama: item.nama, Deskripsi: item.deskripsi,
    }));
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data Ruangan");
    XLSX.writeFile(workbook, `Data_Ruangan_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  async function loadBarangRuangan(room: Ruangan): Promise<BarangRuangan[]> {
    const { data, error } = await supabase
      .from("barang")
      .select("id, kode_barang, nama_barang, tahun_pembelian, kondisi, lokasi, asal_perolehan, jumlah, jumlah_baik, jumlah_rusak_ringan, jumlah_rusak_berat")
      .eq("lokasi", room.nama)
      .eq("is_active", true)
      .order("nama_barang", { ascending: true });

    if (error) throw error;
    return (data ?? []) as BarangRuangan[];
  }

  async function openDetail(room: Ruangan) {
    setDetailItem(room);
    setDetailBarang([]);
    setDetailLoading(true);
    setErrorMessage("");
    try {
      const items = await loadBarangRuangan(room);
      setDetailBarang(items);
    } catch (error: any) {
      setErrorMessage(error?.message || "Gagal memuat barang pada ruangan ini.");
    } finally {
      setDetailLoading(false);
    }
  }

  function printBarangRuangan(room: Ruangan, items: BarangRuangan[]) {
    if (items.length === 0) {
      setErrorMessage(`Belum ada data barang di ruangan ${room.nama} untuk dicetak.`);
      return;
    }

    const rows = items.map((barang, index) => {
      const baik = Number(barang.jumlah_baik ?? (barang.kondisi === "Baik" ? barang.jumlah : 0));
      const ringan = Number(barang.jumlah_rusak_ringan ?? (barang.kondisi === "Rusak Ringan" ? barang.jumlah : 0));
      const berat = Number(barang.jumlah_rusak_berat ?? (barang.kondisi === "Rusak Berat" ? barang.jumlah : 0));
      return `<tr>
        <td>${index + 1}</td>
        <td>${escapeHtml(String(barang.kode_barang ?? "-"))}</td>
        <td>${escapeHtml(String(barang.nama_barang ?? "-"))}</td>
        <td>${escapeHtml(String(barang.tahun_pembelian ?? "-"))}</td>
        <td>${baik}</td><td>${ringan}</td><td>${berat}</td>
        <td>${Number(barang.jumlah ?? baik + ringan + berat)}</td>
        <td>${escapeHtml(String(barang.asal_perolehan ?? "-"))}</td>
      </tr>`;
    }).join("");

    const html = `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>Laporan Barang - ${escapeHtml(room.nama)}</title>
      <style>
        @page{size:A4 portrait;margin:18mm 14mm}*{box-sizing:border-box}
        body{font-family:Arial,Helvetica,sans-serif;color:#222;margin:0}
        .kop{width:100%;display:grid;grid-template-columns:62px minmax(0,1fr) 62px;align-items:center;padding:0 0 7px;border-bottom:2px solid #222;margin-bottom:12px}
        .logo{width:48px;height:66px;object-fit:contain;display:block;justify-self:center}
        .identitas{text-align:center;line-height:1.18;padding:0 3px}
        .provinsi{font-size:11px;font-weight:400;letter-spacing:.1px}.dinas{font-size:10px;font-weight:400}
        .sekolah{font-size:13px;font-weight:700;margin:1px 0}.alamat{font-size:7px}.kontak{font-size:6px}
        h2{text-align:center;font-size:12px;margin:0 0 4px}.subjudul{text-align:center;font-size:8px;margin:0 0 4px}
        .lokasi{text-align:center;font-size:8px;margin:0 0 10px}
        table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:7px;overflow-wrap:anywhere}
        th,td{border:1px solid #999;padding:4px 2px;text-align:center;vertical-align:middle}
        th{background:#f1f1f1;font-weight:700}tr{page-break-inside:avoid}
      </style></head><body>
      <header class="kop"><img class="logo" src="/logo-jatim.png" alt="Logo Jawa Timur"><div class="identitas">
      <div class="provinsi">PEMERINTAH PROVINSI JAWA TIMUR</div><div class="dinas">DINAS PENDIDIKAN</div>
      <div class="sekolah">SMK NEGERI 4 KOTA MALANG</div>
      <div class="alamat">Jalan Tanimbar Nomor 22, Kasin, Klojen, Malang, Jawa Timur 65117</div>
      <div class="kontak">Telepon (0341) 353798, Faksimile (0341) 363099, Laman www.smkn4malang.sch.id, Pos-el mail@smkn4malang.sch.id</div>
      </div><div aria-hidden="true"></div></header>
      <h2>LAPORAN DATA BARANG PER RUANGAN</h2>
      <p class="subjudul">Sistem Informasi Sarana &amp; Prasarana Sekolah</p>
      <p class="lokasi"><strong>Ruangan:</strong> ${escapeHtml(room.nama)} &nbsp; | &nbsp; <strong>Deskripsi:</strong> ${escapeHtml(room.deskripsi || "-")}</p>
      <table><thead><tr><th style="width:4%">No</th><th style="width:18%">Kode Barang</th><th style="width:20%">Nama Barang</th><th style="width:8%">Tahun</th><th style="width:8%">Baik</th><th style="width:10%">Rusak Ringan</th><th style="width:10%">Rusak Berat</th><th style="width:8%">Total Stok</th><th style="width:14%">Asal Perolehan</th></tr></thead><tbody>${rows}</tbody></table>
      </body></html>`;

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed"; iframe.style.right = "0"; iframe.style.bottom = "0";
    iframe.style.width = "0"; iframe.style.height = "0"; iframe.style.border = "0";
    document.body.appendChild(iframe);
    const win = iframe.contentWindow; const doc = win?.document;
    if (!win || !doc) { iframe.remove(); setErrorMessage("Gagal menyiapkan halaman cetak."); return; }
    doc.open(); doc.write(html); doc.close();
    const cleanup = () => { if (document.body.contains(iframe)) iframe.remove(); };
    win.onafterprint = cleanup;
    window.setTimeout(() => { win.focus(); win.print(); window.setTimeout(cleanup, 60000); }, 350);
  }

  async function handlePrint(room?: Ruangan) {
    const target = room ?? detailItem;
    if (!target) {
      setErrorMessage("Pilih ruangan terlebih dahulu untuk mencetak laporan barang.");
      return;
    }
    setPrintingId(target.id);
    setErrorMessage("");
    try {
      const items = await loadBarangRuangan(target);
      printBarangRuangan(target, items);
    } catch (error: any) {
      setErrorMessage(error?.message || "Gagal memuat laporan barang ruangan.");
    } finally {
      setPrintingId(null);
    }
  }

  function escapeHtml(value: string) {
    return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  const filteredData = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return ruanganData.filter((item) => {
      const matchesSearch =
        keyword === "" ||
        item.nama.toLowerCase().includes(keyword) ||
        item.deskripsi.toLowerCase().includes(keyword);

      const matchesFilter =
        filter === "Semua" || item.nama === filter;

      return matchesSearch && matchesFilter;
    });
  }, [ruanganData, search, filter]);

  const sortedData = useMemo(() => {
    const data = [...filteredData];

    data.sort((a, b) => {
      const valueA = a[sortKey];
      const valueB = b[sortKey];

      const result = valueA.localeCompare(valueB, "id", {
        sensitivity: "base",
      });

      return sortDirection === "asc" ? result : -result;
    });

    return data;
  }, [filteredData, sortKey, sortDirection]);

  const totalPages = Math.max(
    1,
    Math.ceil(sortedData.length / rowsPerPage)
  );

  const safeCurrentPage = Math.min(
    currentPage,
    totalPages
  );

  const currentData = sortedData.slice(
    (safeCurrentPage - 1) * rowsPerPage,
    safeCurrentPage * rowsPerPage
  );

  const startNumber =
    sortedData.length === 0
      ? 0
      : (safeCurrentPage - 1) * rowsPerPage + 1;

  const endNumber = Math.min(
    safeCurrentPage * rowsPerPage,
    sortedData.length
  );

  function handleSearch(value: string) {
    setSearch(value);
    setCurrentPage(1);
  }

  function handleFilter(value: string) {
    setFilter(value);
    setCurrentPage(1);
  }

  function handleRowsPerPage(value: number) {
    setRowsPerPage(value);
    setCurrentPage(1);
  }

  function handleSortKey(value: SortKey) {
    setSortKey(value);
    setCurrentPage(1);
  }

  function handleSortDirection(value: SortDirection) {
    setSortDirection(value);
    setCurrentPage(1);
  }

  function handlePrevious() {
    setCurrentPage((page) => Math.max(1, page - 1));
  }

  function handleNext() {
    setCurrentPage((page) =>
      Math.min(totalPages, page + 1)
    );
  }


  return (
    <main className={styles.page}>
      {(notification || errorMessage) && (
        <div role={errorMessage ? "alert" : "status"} style={{
          position: "fixed", top: 24, right: 24, zIndex: 2000,
          width: "max-content", maxWidth: "min(420px, calc(100vw - 32px))",
          padding: "10px 13px", borderRadius: 12, boxSizing: "border-box",
          background: errorMessage ? "#fee2e2" : "#dcfce7",
          border: `1px solid ${errorMessage ? "#fecaca" : "#86efac"}`,
          color: errorMessage ? "#991b1b" : "#166534",
          boxShadow: "0 8px 24px rgba(15,23,42,.10)", fontSize: 13,
          lineHeight: 1.45, fontWeight: 600, display: "flex",
          alignItems: "center", gap: 12
        }}>
          <span>{errorMessage || notification}</span>
          <button type="button" onClick={() => { setErrorMessage(""); setNotification(""); }}
            aria-label="Tutup notifikasi" style={{ border: 0, background: "transparent", color: "inherit", fontSize: 21, lineHeight: 1, cursor: "pointer", padding: 0 }}>×</button>
        </div>
      )}
      {/* HEADER */}

      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <h1>Daftar Ruangan</h1>

          <p>
            Kelola data ruangan yang digunakan dalam sarana dan
            prasarana sekolah.
          </p>
        </div>
      </section>

      {/* CONTENT */}

      <section className={styles.content}>
        {/* ACTION BUTTONS */}

        <div className={styles.actionRow}>
          <div className={styles.importExportGroup}>
            <button
              type="button"
              className={styles.importButton}
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadIcon />
              Import Excel
            </button>

            <button
              type="button"
              className={styles.exportButton}
              onClick={handleExport}
            >
              <DownloadIcon />
              Export
            </button>
          </div>

          <button
            type="button"
            className={styles.addButton}
            onClick={openAddModal}
          >
            <PlusIcon />
            Tambah Data
          </button>
        </div>
        <input ref={fileInputRef} type="file" accept=".xlsx,.xls" hidden onChange={handleImport} />

        {/* TABLE CARD */}

        <section className={styles.tableCard}>
          {/* TOOLBAR */}

          <div className={styles.toolbar}>
            <div className={styles.toolbarLeft}>
              <div className={styles.entriesControl}>
                <span>Tampilkan</span>

                <select
                  value={rowsPerPage}
                  onChange={(event) =>
                    handleRowsPerPage(
                      Number(event.target.value)
                    )
                  }
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>

                <span>entri</span>
              </div>

              <div className={styles.filterControl}>
                <FilterIcon />

                <select
                  value={filter}
                  onChange={(event) =>
                    handleFilter(event.target.value)
                  }
                >
                  <option value="Semua">
                    Semua Ruangan
                  </option>

                  {ruanganData.map((item) => (
                    <option
                      key={item.id}
                      value={item.nama}
                    >
                      {item.nama}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className={styles.searchBox}>
              <SearchIcon />

              <input
                type="text"
                placeholder="Cari nama atau deskripsi..."
                value={search}
                onChange={(event) =>
                  handleSearch(event.target.value)
                }
              />
            </div>
          </div>

          {/* SORTING */}

          <div className={styles.sortBar}>
            <div className={styles.sortLabel}>
              Urutkan data
            </div>

            <select
              value={sortKey}
              onChange={(event) =>
                handleSortKey(
                  event.target.value as SortKey
                )
              }
            >
              <option value="nama">Nama</option>
              <option value="deskripsi">
                Deskripsi
              </option>
            </select>

            <select
              value={sortDirection}
              onChange={(event) =>
                handleSortDirection(
                  event.target.value as SortDirection
                )
              }
            >
              <option value="asc">A-Z</option>
              <option value="desc">Z-A</option>
            </select>

            <span className={styles.resultCount}>
              {sortedData.length} data
            </span>
          </div>

          {/* TABLE */}

          <div className={styles.tableWrapper}>
            <table>
              <thead>
                <tr>
                  <th className={styles.numberColumn}>
                    No
                  </th>

                  <th>Nama</th>

                  <th>Deskripsi</th>

                  <th className={styles.actionColumn}>
                    Aksi
                  </th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr><td colSpan={4} className={styles.emptyState}>Memuat data ruangan...</td></tr>
                ) : currentData.length > 0 ? (
                  currentData.map((item, index) => (
                    <tr
                      key={item.id}
                      className={
                        printingId === item.id
                          ? styles.printingRow
                          : ""
                      }
                    >
                      <td className={styles.numberColumn}>
                        {(safeCurrentPage - 1) *
                          rowsPerPage +
                          index +
                          1}
                      </td>

                      <td>
                        <span className={styles.nameText}>
                          {item.nama}
                        </span>
                      </td>

                      <td>
                        <span
                          className={
                            styles.descriptionText
                          }
                        >
                          {item.deskripsi}
                        </span>
                      </td>

                      <td>
                        <div
                          className={
                            styles.actionButtons
                          }
                        >
                          {/* LIHAT */}

                          <button
                            type="button"
                            className={`${styles.actionButton} ${styles.viewButton}`}
                            title="Lihat"
                            onClick={() => openDetail(item)}
                          >
                            <EyeIcon />
                          </button>

                          {/* EDIT */}

                          <button
                            type="button"
                            className={`${styles.actionButton} ${styles.editButton}`}
                            title="Edit"
                            onClick={() => openEditModal(item)}
                          >
                            <EditIcon />
                          </button>

                          {/* PRINT */}

                          <button
                            type="button"
                            className={`${styles.actionButton} ${styles.printRowButton}`}
                            title="Print laporan barang ruangan"
                            onClick={() => handlePrint(item)}
                          >
                            <PrintIcon />
                          </button>

                          {/* HAPUS */}

                          <button
                            type="button"
                            className={`${styles.actionButton} ${styles.deleteButton}`}
                            title="Hapus"
                            onClick={() => setDeleteTarget(item)}
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={4}
                      className={styles.emptyState}
                    >
                      Data ruangan tidak ditemukan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* FOOTER */}

          <div className={styles.tableFooter}>
            <span className={styles.showingText}>
              Menampilkan {startNumber}–{endNumber} dari{" "}
              {sortedData.length} data
            </span>

            <div className={styles.pagination}>
              <button
                type="button"
                disabled={safeCurrentPage === 1}
                onClick={handlePrevious}
              >
                ‹
              </button>

              {Array.from(
                { length: totalPages },
                (_, index) => index + 1
              ).map((number) => (
                <button
                  key={number}
                  type="button"
                  className={
                    safeCurrentPage === number
                      ? styles.activePage
                      : ""
                  }
                  onClick={() =>
                    setCurrentPage(number)
                  }
                >
                  {number}
                </button>
              ))}

              <button
                type="button"
                disabled={
                  safeCurrentPage === totalPages
                }
                onClick={handleNext}
              >
                ›
              </button>
            </div>
          </div>
        </section>
      </section>

      {modalOpen && (
        <div role="dialog" aria-modal="true" onClick={() => !saving && setModalOpen(false)}
          style={{ position: "fixed", inset: 0, zIndex: 2100, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, background: "rgba(15,23,42,.48)" }}>
          <form onSubmit={handleSave} onClick={event => event.stopPropagation()}
            style={{ width: "min(520px,100%)", background: "#fff", borderRadius: 18, padding: 26, boxShadow: "0 24px 60px rgba(15,23,42,.2)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, marginBottom: 20 }}>
              <div><h2 style={{ margin: 0, color: "#1e293b", fontSize: 21 }}>{editingItem ? "Edit Data Ruangan" : "Tambah Data Ruangan"}</h2>
              <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 13 }}>Lengkapi nama dan deskripsi ruangan.</p></div>
              <button type="button" onClick={() => setModalOpen(false)} disabled={saving} aria-label="Tutup" style={{ border: 0, background: "transparent", fontSize: 25, color: "#64748b", cursor: "pointer" }}>×</button>
            </div>
            {errorMessage && <p style={{ padding: 9, background: "#fee2e2", color: "#991b1b", borderRadius: 8, fontSize: 12 }}>{errorMessage}</p>}
            <label style={{ display: "block", marginBottom: 15, color: "#475569", fontSize: 13, fontWeight: 600 }}>Nama Ruangan *
              <input value={formNama} onChange={e => setFormNama(e.target.value)} required maxLength={120} placeholder="Contoh: Ruang Multimedia"
                style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 7, padding: "12px 13px", border: "1px solid #dbe1e8", borderRadius: 10, fontSize: 14 }} />
            </label>
            <label style={{ display: "block", marginBottom: 22, color: "#475569", fontSize: 13, fontWeight: 600 }}>Deskripsi *
              <textarea value={formDeskripsi} onChange={e => setFormDeskripsi(e.target.value)} required rows={4} maxLength={500} placeholder="Keterangan ruangan..."
                style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 7, padding: "12px 13px", border: "1px solid #dbe1e8", borderRadius: 10, fontSize: 14, resize: "vertical" }} />
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button type="button" onClick={() => setModalOpen(false)} disabled={saving} style={{ padding: "11px 18px", border: "1px solid #dbe1e8", borderRadius: 10, background: "#fff", color: "#475569", fontWeight: 600 }}>Batal</button>
              <button type="submit" disabled={saving} style={{ padding: "11px 20px", border: 0, borderRadius: 10, background: "#3164c8", color: "#fff", fontWeight: 700 }}>{saving ? "Menyimpan..." : editingItem ? "Simpan Perubahan" : "Simpan Data"}</button>
            </div>
          </form>
        </div>
      )}

      {detailItem && (
        <div role="dialog" aria-modal="true" aria-labelledby="detail-ruangan-title" onClick={() => setDetailItem(null)}
          style={{ position: "fixed", inset: 0, zIndex: 2100, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, background: "rgba(15,23,42,.48)" }}>
          <div onClick={e => e.stopPropagation()} style={{ width: "min(1000px,100%)", maxHeight: "88vh", overflow: "auto", background: "#fff", borderRadius: 16, padding: 24, boxShadow: "0 24px 60px rgba(15,23,42,.2)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, marginBottom: 18 }}>
              <div>
                <h2 id="detail-ruangan-title" style={{ margin: 0, color: "#1e293b", fontSize: 20 }}>Detail Ruangan</h2>
              </div>
              <button type="button" onClick={() => setDetailItem(null)} aria-label="Tutup" style={{ border: 0, background: "transparent", color: "#64748b", fontSize: 26, cursor: "pointer", lineHeight: 1 }}>×</button>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, margin: "18px 0 10px" }}>
              <h3 style={{ margin: 0, color: "#1e293b", fontSize: 15 }}>Barang pada ruangan: {detailItem.nama}</h3>
              <span style={{ color: "#64748b", fontSize: 12 }}>{detailBarang.length} data barang</span>
            </div>
            {detailLoading ? (
              <p style={{ padding: 28, textAlign: "center", color: "#64748b" }}>Memuat data barang...</p>
            ) : detailBarang.length > 0 ? (
              <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, minWidth: 780 }}>
                  <thead><tr style={{ background: "#f8fafc", color: "#475569", textAlign: "left" }}>
                    { ["No", "Kode Barang", "Nama Barang", "Tahun", "Baik", "Rusak Ringan", "Rusak Berat", "Total Stok", "Asal Perolehan"].map(label => <th key={label} style={{ padding: 11, borderBottom: "1px solid #e2e8f0", whiteSpace: "nowrap" }}>{label}</th>) }
                  </tr></thead>
                  <tbody>{detailBarang.map((barang, index) => {
                    const baik = Number(barang.jumlah_baik ?? (barang.kondisi === "Baik" ? barang.jumlah : 0));
                    const ringan = Number(barang.jumlah_rusak_ringan ?? (barang.kondisi === "Rusak Ringan" ? barang.jumlah : 0));
                    const berat = Number(barang.jumlah_rusak_berat ?? (barang.kondisi === "Rusak Berat" ? barang.jumlah : 0));
                    return <tr key={barang.id}>
                      {[index + 1, barang.kode_barang || "-", barang.nama_barang || "-", barang.tahun_pembelian || "-", baik, ringan, berat, Number(barang.jumlah ?? baik + ringan + berat), barang.asal_perolehan || "-"].map((value, cellIndex) => <td key={cellIndex} style={{ padding: 11, borderBottom: "1px solid #eef2f7", color: "#475569", whiteSpace: "nowrap" }}>{value}</td>)}
                    </tr>;
                  })}</tbody>
                </table>
              </div>
            ) : (
              <div style={{ padding: 28, textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: 10 }}>Belum ada barang yang tercatat di ruangan {detailItem.nama}.</div>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
              <button type="button" onClick={() => setDetailItem(null)} style={{ padding: "9px 16px", border: "1px solid #dbe1e8", borderRadius: 9, background: "#fff", color: "#475569", fontSize: 13 }}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div role="dialog" aria-modal="true" onClick={() => !deleting && setDeleteTarget(null)}
          style={{ position: "fixed", inset: 0, zIndex: 2200, display: "flex", alignItems: "center", justifyContent: "center", padding: 18, background: "rgba(15,23,42,.52)", backdropFilter: "blur(3px)" }}>
          <div onClick={e => e.stopPropagation()} style={{ width: "min(360px,100%)", padding: "22px", borderRadius: 16, background: "#fff", boxShadow: "0 24px 60px rgba(15,23,42,.24)", textAlign: "center" }}>
            <div style={{ width: 46, height: 46, margin: "0 auto 12px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: "#dc2626", background: "#fee2e2" }}><TrashIcon /></div>
            <h2 style={{ margin: "0 0 7px", color: "#1e293b", fontSize: 17 }}>Hapus Ruangan?</h2>
            <p style={{ margin: 0, color: "#64748b", fontSize: 13, lineHeight: 1.55 }}>Yakin ingin menghapus ruangan <strong style={{ color: "#334155" }}>“{deleteTarget.nama}”</strong>?</p>
            <div style={{ display: "flex", justifyContent: "center", gap: 9, marginTop: 20 }}>
              <button type="button" disabled={deleting} onClick={() => setDeleteTarget(null)} style={{ padding: "9px 16px", border: "1px solid #dbe1e8", borderRadius: 9, background: "#fff", color: "#475569", fontSize: 13 }}>Batal</button>
              <button type="button" disabled={deleting} onClick={confirmDelete} style={{ padding: "9px 16px", border: 0, borderRadius: 9, background: "#dc2626", color: "#fff", fontSize: 13, fontWeight: 700 }}>{deleting ? "Menghapus..." : "Ya, Hapus"}</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}