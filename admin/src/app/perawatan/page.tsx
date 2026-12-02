"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import styles from "./page.module.css";
import { supabase } from "../../lib/supabase";

type Report = {
  nomor: string;
  pelapor: string | null;
  lokasi: string | null;
  barang: string | null;
  deskripsi: string | null;
  status: string | null;
  created_at: string | null;
  jumlah_bahan: number | null;
};

type Room = {
  id: string;
  nama: string;
  jumlahBahan: number;
  jumlahBarang: number;
  laporan: Report[];
};

type SortKey = "nama" | "jumlahBahan" | "jumlahBarang";
type SortDirection = "asc" | "desc";
type FilterBarang = "Semua" | "Ada Barang" | "Tidak Ada Barang";
type ExportFormat = "Excel" | "CSV";

function Icon({ children, size = 18 }: { children: React.ReactNode; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{children}</svg>;
}
function SearchIcon() { return <Icon size={17}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></Icon>; }
function FilterIcon() { return <Icon size={17}><path d="M4 5h16" /><path d="M7 12h10" /><path d="M10 19h4" /></Icon>; }
function EyeIcon() { return <Icon size={16}><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.5" /></Icon>; }
function ExportIcon() { return <Icon size={15}><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></Icon>; }
function CloseIcon() { return <Icon size={18}><path d="m18 6-12 12M6 6l12 12" /></Icon>; }

function formatDate(value: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(date);
}
function safeFileName(value: string) {
  return value.trim().replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, "_");
}
function csvCell(value: unknown) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

export default function PerawatanPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterBarang, setFilterBarang] = useState<FilterBarang>("Semua");
  const [sortKey, setSortKey] = useState<SortKey>("nama");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [amountDrafts, setAmountDrafts] = useState<Record<string, string>>({});
  const [exportFormats, setExportFormats] = useState<Record<string, ExportFormat>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast((current) => current?.message === message ? null : current), 3500);
  }, []);

  const loadReports = useCallback(async () => {
    const { data, error } = await supabase
      .from("pengaduan")
      .select("nomor,pelapor,lokasi,barang,deskripsi,status,created_at,jumlah_bahan")
      .order("created_at", { ascending: false });

    if (error) {
      showToast(`Gagal mengambil laporan: ${error.message}`, "error");
      setLoading(false);
      return;
    }
    setReports((data ?? []) as Report[]);
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    loadReports();
    const channel = supabase.channel("perawatan-pengaduan-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "pengaduan" }, loadReports)
      .subscribe();
    const interval = window.setInterval(loadReports, 10000);
    return () => {
      window.clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [loadReports]);

  const rooms = useMemo<Room[]>(() => {
    const grouped = new Map<string, Report[]>();
    reports.forEach((report) => {
      const name = (report.lokasi ?? "").trim();
      if (!name || name === "-") return;
      const key = name.toLocaleLowerCase("id-ID");
      const group = grouped.get(key);
      if (group) group.push(report);
      else grouped.set(key, [report]);
    });
    return Array.from(grouped.entries()).map(([id, roomReports]) => ({
      id,
      nama: (roomReports[0].lokasi ?? "").trim(),
      jumlahBarang: roomReports.length,
      jumlahBahan: roomReports.reduce((sum, report) => sum + Math.max(0, Number(report.jumlah_bahan) || 0), 0),
      laporan: roomReports,
    }));
  }, [reports]);

  const filteredData = useMemo(() => {
    const keyword = search.toLowerCase().trim();
    return rooms.filter((room) => {
      const matchesSearch = !keyword || room.nama.toLowerCase().includes(keyword);
      const matchesFilter = filterBarang === "Semua" ||
        (filterBarang === "Ada Barang" && room.jumlahBarang > 0) ||
        (filterBarang === "Tidak Ada Barang" && room.jumlahBarang === 0);
      return matchesSearch && matchesFilter;
    });
  }, [rooms, search, filterBarang]);

  const sortedData = useMemo(() => {
    const data = [...filteredData];
    data.sort((a, b) => {
      const result = sortKey === "nama"
        ? a.nama.localeCompare(b.nama, "id", { sensitivity: "base" })
        : a[sortKey] - b[sortKey];
      return sortDirection === "asc" ? result : -result;
    });
    return data;
  }, [filteredData, sortKey, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sortedData.length / rowsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const currentData = sortedData.slice((safeCurrentPage - 1) * rowsPerPage, safeCurrentPage * rowsPerPage);
  const startNumber = sortedData.length ? (safeCurrentPage - 1) * rowsPerPage + 1 : 0;
  const endNumber = Math.min(safeCurrentPage * rowsPerPage, sortedData.length);

  function openRoom(room: Room) {
    setSelectedRoom(room);
    const drafts: Record<string, string> = {};
    room.laporan.forEach((report) => { drafts[report.nomor] = String(Math.max(0, Number(report.jumlah_bahan) || 0)); });
    setAmountDrafts(drafts);
  }

  async function saveAmount(report: Report) {
    const amount = Number(amountDrafts[report.nomor] ?? "0");
    if (!Number.isInteger(amount) || amount < 0) {
      showToast("Jumlah bahan harus berupa bilangan bulat 0 atau lebih.", "error");
      return;
    }
    setSavingId(report.nomor);
    const { error } = await supabase.from("pengaduan").update({ jumlah_bahan: amount }).eq("nomor", report.nomor);
    setSavingId(null);
    if (error) {
      showToast(`Gagal menyimpan jumlah bahan: ${error.message}`, "error");
      return;
    }
    setReports((current) => current.map((item) => item.nomor === report.nomor ? { ...item, jumlah_bahan: amount } : item));
    showToast("Jumlah bahan berhasil disimpan.");
  }

  async function handleExport(room: Room) {
    const format = exportFormats[room.id] ?? "Excel";
    const rows = [
      ["No", "Nomor Laporan", "Tanggal", "Pelapor", "Lokasi", "Barang", "Deskripsi Kerusakan", "Status", "Jumlah Bahan"],
      ...room.laporan.map((report, index) => [
        index + 1, report.nomor, formatDate(report.created_at), report.pelapor ?? "-",
        report.lokasi ?? "-", report.barang ?? "-", report.deskripsi ?? "-",
        report.status ?? "-", Math.max(0, Number(report.jumlah_bahan) || 0),
      ]),
    ];
    const fileName = `Perawatan_${safeFileName(room.nama)}`;

    if (format === "CSV") {
      const csv = "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${fileName}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
      return;
    }

    try {
      const XLSX = await import("xlsx");
      const worksheet = XLSX.utils.aoa_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Data Perawatan");
      XLSX.writeFile(workbook, `${fileName}.xlsx`);
    } catch {
      showToast("Export Excel gagal. Pastikan paket xlsx sudah terpasang.", "error");
    }
  }

  return (
    <main className={styles.page}>
      {toast && <div role="status" aria-live="polite" style={{
        position: "fixed", top: 24, right: 24, zIndex: 1500, width: "min(370px, calc(100vw - 32px))",
        padding: "12px 16px", borderRadius: 14, background: toast.type === "success" ? "#dcfce7" : "#fee2e2",
        border: `1px solid ${toast.type === "success" ? "#86efac" : "#fca5a5"}`,
        color: toast.type === "success" ? "#166534" : "#991b1b", boxShadow: "0 12px 30px rgba(15,23,42,.12)",
        fontSize: 13, fontWeight: 600,
      }}>{toast.message}</div>}

      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <h1>Perawatan dan Perbaikan</h1>
          <p>Kelola data bahan dan barang untuk kebutuhan perawatan sarana dan prasarana sekolah.</p>
        </div>
      </section>

      <section className={styles.content}>
        <section className={styles.tableCard}>
          <div className={styles.toolbar}>
            <div className={styles.toolbarLeft}>
              <div className={styles.entriesControl}>
                <span>Tampilkan</span>
                <select value={rowsPerPage} onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }}>
                  <option value={5}>5</option><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option>
                </select>
                <span>entri</span>
              </div>
              <div className={styles.filterControl}>
                <FilterIcon />
                <select value={filterBarang} onChange={(e) => { setFilterBarang(e.target.value as FilterBarang); setCurrentPage(1); }}>
                  <option value="Semua">Semua Data</option>
                  <option value="Ada Barang">Ada Laporan</option>
                  <option value="Tidak Ada Barang">Tidak Ada Laporan</option>
                </select>
              </div>
            </div>
            <div className={styles.searchBox}>
              <SearchIcon />
              <input placeholder="Cari nama ruangan..." value={search} onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }} />
            </div>
          </div>

          <div className={styles.sortBar}>
            <div className={styles.sortLabel}>Urutkan data</div>
            <select value={sortKey} onChange={(e) => { setSortKey(e.target.value as SortKey); setCurrentPage(1); }}>
              <option value="nama">Nama Ruangan</option><option value="jumlahBahan">Jumlah Bahan</option><option value="jumlahBarang">Jumlah Barang</option>
            </select>
            <select value={sortDirection} onChange={(e) => { setSortDirection(e.target.value as SortDirection); setCurrentPage(1); }}>
              <option value="asc">A-Z / Terendah</option><option value="desc">Z-A / Tertinggi</option>
            </select>
            <span className={styles.resultCount}>{sortedData.length} ruangan</span>
          </div>

          <div className={styles.tableWrapper}>
            <table>
              <thead><tr>
                <th className={styles.numberColumn}>No</th><th>Nama Ruangan</th>
                <th className={styles.centerColumn}>Jumlah Bahan</th><th className={styles.centerColumn}>Jumlah Barang</th>
                <th className={styles.exportColumn}>Export</th><th className={styles.actionColumn}>Aksi</th>
              </tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={6} className={styles.emptyState}>Memuat data laporan...</td></tr> :
                  currentData.length ? currentData.map((item, index) => <tr key={item.id}>
                    <td className={styles.numberColumn}>{(safeCurrentPage - 1) * rowsPerPage + index + 1}</td>
                    <td><div className={styles.roomName}><span>{item.nama}</span></div></td>
                    <td className={styles.centerColumn}><span className={styles.materialBadge}>{item.jumlahBahan} bahan</span></td>
                    <td className={styles.centerColumn}><span className={styles.itemBadge}>{item.jumlahBarang} laporan</span></td>
                    <td className={styles.exportColumn}><div className={styles.exportGroup}>
                      <select className={styles.exportSelect} value={exportFormats[item.id] ?? "Excel"} onChange={(e) => setExportFormats((old) => ({ ...old, [item.id]: e.target.value as ExportFormat }))}>
                        <option value="Excel">Excel</option><option value="CSV">CSV</option>
                      </select>
                      <button type="button" className={styles.exportButton} onClick={() => handleExport(item)} title="Export data ruangan"><ExportIcon /> Export</button>
                    </div></td>
                    <td className={styles.actionColumn}><button type="button" className={styles.viewButton} title="Lihat detail" onClick={() => openRoom(item)}><EyeIcon /></button></td>
                  </tr>) : <tr><td colSpan={6} className={styles.emptyState}>Belum ada laporan kerusakan dengan lokasi ruangan.</td></tr>}
              </tbody>
            </table>
          </div>

          <div className={styles.tableFooter}>
            <span className={styles.showingText}>Menampilkan {startNumber}–{endNumber} dari {sortedData.length} ruangan</span>
            <div className={styles.pagination}>
              <button type="button" disabled={safeCurrentPage === 1} onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}>‹</button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((number) =>
                <button key={number} type="button" className={safeCurrentPage === number ? styles.activePage : ""} onClick={() => setCurrentPage(number)}>{number}</button>
              )}
              <button type="button" disabled={safeCurrentPage === totalPages} onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}>›</button>
            </div>
          </div>
        </section>
      </section>

      {selectedRoom && <div role="presentation" onClick={() => setSelectedRoom(null)} style={{
        position: "fixed", inset: 0, zIndex: 1400, background: "rgba(15,23,42,.48)",
        display: "flex", alignItems: "center", justifyContent: "center", padding: 18,
      }}>
        <section role="dialog" aria-modal="true" aria-labelledby="room-detail-title" onClick={(e) => e.stopPropagation()} style={{
          width: "min(900px, 100%)", maxHeight: "88vh", overflow: "auto", background: "#fff",
          borderRadius: 16, padding: 24, boxShadow: "0 20px 60px rgba(15,23,42,.24)", color: "#26354a",
        }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 8 }}>
            <div><h2 id="room-detail-title" style={{ margin: 0, color: "#173b6c", fontSize: 20 }}>Detail Perawatan Ruangan</h2>
              <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 13 }}>{selectedRoom.nama}</p></div>
            <button type="button" onClick={() => setSelectedRoom(null)} aria-label="Tutup detail" style={{
              border: 0, background: "#f1f5f9", color: "#475569", borderRadius: 8, width: 34, height: 34,
              display: "grid", placeItems: "center", cursor: "pointer",
            }}><CloseIcon /></button>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, margin: "18px 0", fontSize: 13 }}>
            <span style={{ padding: "7px 11px", borderRadius: 20, background: "#edf5ff", color: "#315fbd" }}>{selectedRoom.laporan.length} laporan kerusakan</span>
            <span style={{ padding: "7px 11px", borderRadius: 20, background: "#ecfdf3", color: "#247447" }}>
              Total bahan: {selectedRoom.laporan.reduce((sum, r) => sum + Math.max(0, Number(reports.find((x) => x.nomor === r.nomor)?.jumlah_bahan) || 0), 0)}
            </span>
          </div>
          <p style={{ color: "#64748b", fontSize: 12, lineHeight: 1.5, margin: "0 0 14px" }}>
            Masukkan jumlah bahan untuk setiap laporan kerusakan, lalu tekan Simpan. Total bahan ruangan akan diperbarui otomatis.
          </p>

          <div style={{ overflowX: "auto", border: "1px solid #e5eaf1", borderRadius: 10 }}>
            <table style={{ width: "100%", minWidth: 680, borderCollapse: "collapse", fontSize: 12 }}>
              <thead><tr style={{ background: "#f8f9fb", color: "#64748b", textAlign: "left" }}>
                {["Laporan", "Barang", "Tanggal", "Jumlah Bahan", "Aksi"].map((heading) => <th key={heading} style={{ padding: "12px 14px", borderBottom: "1px solid #e5eaf1", whiteSpace: "nowrap" }}>{heading}</th>)}
              </tr></thead>
              <tbody>{selectedRoom.laporan.map((report) => <tr key={report.nomor}>
                <td style={{ padding: "12px 14px", borderBottom: "1px solid #eef0f4", color: "#34445b", fontWeight: 600 }}>
                  {report.nomor}<div style={{ marginTop: 4, color: "#8792a3", fontWeight: 400 }}>{report.pelapor ?? "-"}</div>
                </td>
                <td style={{ padding: "12px 14px", borderBottom: "1px solid #eef0f4", color: "#475569" }}>
                  {report.barang ?? "-"}<div style={{ marginTop: 4, color: "#8792a3" }}>{report.deskripsi ?? "-"}</div>
                </td>
                <td style={{ padding: "12px 14px", borderBottom: "1px solid #eef0f4", color: "#64748b", whiteSpace: "nowrap" }}>{formatDate(report.created_at)}</td>
                <td style={{ padding: "12px 14px", borderBottom: "1px solid #eef0f4" }}>
                  <input type="number" min="0" step="1" inputMode="numeric" aria-label={`Jumlah bahan laporan ${report.nomor}`}
                    value={amountDrafts[report.nomor] ?? "0"}
                    onChange={(e) => setAmountDrafts((old) => ({ ...old, [report.nomor]: e.target.value }))}
                    style={{ width: 105, height: 34, boxSizing: "border-box", border: "1px solid #dbe2ea", borderRadius: 7, padding: "0 9px", color: "#26354a", background: "#fff" }} />
                </td>
                <td style={{ padding: "12px 14px", borderBottom: "1px solid #eef0f4" }}>
                  <button type="button" disabled={savingId === report.nomor} onClick={() => saveAmount(report)} style={{
                    border: 0, borderRadius: 7, padding: "8px 12px", background: savingId === report.nomor ? "#94a3b8" : "#315fbd",
                    color: "#fff", fontSize: 11, fontWeight: 600, cursor: savingId === report.nomor ? "wait" : "pointer", whiteSpace: "nowrap",
                  }}>{savingId === report.nomor ? "Menyimpan..." : "Simpan"}</button>
                </td>
              </tr>)}</tbody>
            </table>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 18 }}>
            <button type="button" onClick={() => setSelectedRoom(null)} style={{ border: "1px solid #dbe2ea", borderRadius: 8, padding: "9px 16px", background: "#fff", color: "#475569", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Tutup</button>
          </div>
        </section>
      </div>}
    </main>
  );
}
