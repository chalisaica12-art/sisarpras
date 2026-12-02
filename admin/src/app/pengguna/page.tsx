 "use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import styles from "./page.module.css";
import { supabase } from "../../lib/supabase";

type Role = "Administrator" | "User";
type Pengguna = {
  id: string;
  nama: string;
  email: string;
  role: Role;
  tanggal: string;
};

type SortKey = "nama" | "email" | "role" | "tanggal";
type SortDirection = "asc" | "desc";

function Icon({ children, size = 18 }: { children: React.ReactNode; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{children}</svg>;
}
function SearchIcon() { return <Icon size={17}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></Icon>; }
function FilterIcon() { return <Icon size={17}><path d="M4 5h16" /><path d="M7 12h10" /><path d="M10 19h4" /></Icon>; }
function UsersIcon() { return <Icon size={21}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></Icon>; }
function TrashIcon() { return <Icon size={16}><path d="M4 7h16" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M6 7l1 14h10l1-14" /><path d="M9 7V4h6v3" /></Icon>; }

function formatDate(value: string | null | undefined) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function mapRole(value: unknown): Role {
  return String(value ?? "").toLowerCase() === "admin" ||
    String(value ?? "").toLowerCase() === "administrator"
    ? "Administrator"
    : "User";
}

export default function PenggunaPage() {
  const [pengguna, setPengguna] = useState<Pengguna[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("Semua");
  const [sortKey, setSortKey] = useState<SortKey>("nama");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Pengguna | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((current) => current?.message === message ? null : current);
    }, 3500);
  }, []);

  const loadPengguna = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("id,nama,email,role,created_at")
      .order("created_at", { ascending: false });

    if (error) {
      showToast(`Gagal memuat data pengguna: ${error.message}`, "error");
      setLoading(false);
      return;
    }

    setPengguna((data ?? []).map((item: any) => ({
      id: String(item.id),
      nama: item.nama || "Belum mengisi nama",
      email: item.email || "-",
      role: mapRole(item.role),
      tanggal: item.created_at || "",
    })));
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    loadPengguna();
  }, [loadPengguna]);

  const totalAdministrator = pengguna.filter((item) => item.role === "Administrator").length;
  const totalUser = pengguna.filter((item) => item.role === "User").length;

  const filteredData = useMemo(() => {
    const keyword = search.toLowerCase().trim();
    return pengguna.filter((item) => {
      const matchesSearch = !keyword ||
        item.nama.toLowerCase().includes(keyword) ||
        item.email.toLowerCase().includes(keyword) ||
        item.role.toLowerCase().includes(keyword);
      const matchesRole = filterRole === "Semua" || item.role === filterRole;
      return matchesSearch && matchesRole;
    });
  }, [pengguna, search, filterRole]);

  const sortedData = useMemo(() => {
    const data = [...filteredData];
    data.sort((a, b) => {
      const result = sortKey === "tanggal"
        ? new Date(a.tanggal || 0).getTime() - new Date(b.tanggal || 0).getTime()
        : a[sortKey].localeCompare(b[sortKey], "id", { sensitivity: "base" });
      return sortDirection === "asc" ? result : -result;
    });
    return data;
  }, [filteredData, sortKey, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sortedData.length / rowsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const currentData = sortedData.slice((safeCurrentPage - 1) * rowsPerPage, safeCurrentPage * rowsPerPage);
  const startNumber = sortedData.length ? (safeCurrentPage - 1) * rowsPerPage + 1 : 0;
  const endNumber = Math.min(safeCurrentPage * rowsPerPage, sortedData.length);

  async function getAccessToken() {
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session?.access_token) {
      throw new Error("Sesi login tidak ditemukan. Silakan login kembali.");
    }

    return data.session.access_token;
  }

  async function handleDeleteUser() {
    if (!confirmDelete) return;
    setDeletingId(confirmDelete.id);
    try {
      const token = await getAccessToken();
      const response = await fetch("/api/admin/pengguna", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ userId: confirmDelete.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Gagal menghapus pengguna.");

      setPengguna((current) => current.filter((item) => item.id !== confirmDelete.id));
      setConfirmDelete(null);
      showToast("Pengguna berhasil dihapus.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Terjadi kesalahan saat menghapus pengguna.", "error");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className={styles.page}>
      {toast && <div role="status" aria-live="polite" style={{
        position: "fixed", top: 20, right: 24, zIndex: 1600,
        width: "min(360px, calc(100vw - 32px))", boxSizing: "border-box",
        display: "flex", alignItems: "center", gap: 10,
        padding: "12px 15px", borderRadius: 10,
        background: toast.type === "success" ? "#eaf8ef" : "#fff0f0",
        border: `1px solid ${toast.type === "success" ? "#ccebd6" : "#f2d0d0"}`,
        color: toast.type === "success" ? "#287348" : "#b42323",
        boxShadow: "0 6px 20px rgba(31,45,61,.10)", fontSize: 12, lineHeight: 1.45, fontWeight: 600,
      }}>
        <span style={{ width: 7, height: 7, flex: "0 0 7px", borderRadius: "50%", background: toast.type === "success" ? "#2eaa61" : "#d64b4b" }} />
        {toast.message}
      </div>}

      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <h1>Daftar Pengguna</h1>
          <p>Kelola data pengguna dan peran akses dalam sistem SISARPRAS.</p>
        </div>
      </section>

      <section className={styles.content}>
        <div className={styles.summaryGrid}>
          <div className={`${styles.summaryCard} ${styles.adminCard}`}>
            <div className={styles.cardIcon}><UsersIcon /></div>
            <div className={styles.cardContent}>
              <span className={styles.cardTitle}>Total Administrator</span>
              <strong className={styles.cardNumber}>{totalAdministrator}</strong>
              <span className={styles.cardDescription}>Pengguna dengan peran administrator</span>
            </div>
          </div>
          <div className={`${styles.summaryCard} ${styles.staffCard}`}>
            <div className={styles.cardIcon}><UsersIcon /></div>
            <div className={styles.cardContent}>
              <span className={styles.cardTitle}>Total User</span>
              <strong className={styles.cardNumber}>{totalUser}</strong>
              <span className={styles.cardDescription}>Pengguna dengan peran user</span>
            </div>
          </div>
        </div>

        <section className={styles.tableCard}>
          <div className={styles.toolbar}>
            <div className={styles.toolbarLeft}>
              <div className={styles.entriesControl}>
                <span>Tampilkan</span>
                <select value={rowsPerPage} onChange={(event) => { setRowsPerPage(Number(event.target.value)); setCurrentPage(1); }}>
                  <option value={5}>5</option><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option>
                </select>
                <span>entri</span>
              </div>
              <div className={styles.filterControl}>
                <FilterIcon />
                <select value={filterRole} onChange={(event) => { setFilterRole(event.target.value); setCurrentPage(1); }}>
                  <option value="Semua">Semua Peran</option>
                  <option value="Administrator">Administrator</option>
                  <option value="User">User</option>
                </select>
              </div>
            </div>
            <div className={styles.searchBox}>
              <SearchIcon />
              <input type="text" placeholder="Cari nama, email, atau peran..." value={search} onChange={(event) => { setSearch(event.target.value); setCurrentPage(1); }} />
            </div>
          </div>

          <div className={styles.sortBar}>
            <div className={styles.sortLabel}>Urutkan data</div>
            <select value={sortKey} onChange={(event) => { setSortKey(event.target.value as SortKey); setCurrentPage(1); }}>
              <option value="nama">Nama</option><option value="email">Email</option><option value="role">Peran</option><option value="tanggal">Tanggal Ditambahkan</option>
            </select>
            <select value={sortDirection} onChange={(event) => { setSortDirection(event.target.value as SortDirection); setCurrentPage(1); }}>
              <option value="asc">A-Z / Terlama</option><option value="desc">Z-A / Terbaru</option>
            </select>
            <span className={styles.resultCount}>{sortedData.length} pengguna</span>
          </div>

          <div className={styles.tableWrapper}>
            <table>
              <thead><tr>
                <th className={styles.numberColumn}>No</th><th>Nama Lengkap</th><th>Alamat Email</th><th>Peran</th><th>Tanggal Ditambahkan</th><th className={styles.actionColumn}>Aksi</th>
              </tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={6} className={styles.emptyState}>Memuat data pengguna...</td></tr> :
                  currentData.length ? currentData.map((item, index) => (
                    <tr key={item.id}>
                      <td className={styles.numberColumn}>{(safeCurrentPage - 1) * rowsPerPage + index + 1}</td>
                      <td><span className={styles.nameText}>{item.nama}</span></td>
                      <td><span className={styles.emailText}>{item.email}</span></td>
                      <td><span className={item.role === "Administrator" ? styles.adminBadge : styles.staffBadge}>{item.role}</span></td>
                      <td><span className={styles.dateText}>{formatDate(item.tanggal)}</span></td>
                      <td><div className={styles.actionButtons}>
                        <button type="button" className={`${styles.actionButton} ${styles.deleteButton}`} title="Hapus pengguna" aria-label={`Hapus ${item.nama}`} onClick={() => setConfirmDelete(item)}>
                          <TrashIcon />
                        </button>
                      </div></td>
                    </tr>
                  )) : <tr><td colSpan={6} className={styles.emptyState}>Data pengguna tidak ditemukan.</td></tr>}
              </tbody>
            </table>
          </div>

          <div className={styles.tableFooter}>
            <span className={styles.showingText}>Menampilkan {startNumber}–{endNumber} dari {sortedData.length} pengguna</span>
            <div className={styles.pagination}>
              <button type="button" disabled={safeCurrentPage === 1} onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}>‹</button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
                <button key={number} type="button" className={safeCurrentPage === number ? styles.activePage : ""} onClick={() => setCurrentPage(number)}>{number}</button>
              ))}
              <button type="button" disabled={safeCurrentPage === totalPages} onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}>›</button>
            </div>
          </div>
        </section>
      </section>

      {confirmDelete && <div onClick={() => { if (!deletingId) setConfirmDelete(null); }} style={{
        position: "fixed", inset: 0, zIndex: 1500, display: "flex", alignItems: "center", justifyContent: "center",
        padding: 16, background: "rgba(15,23,42,.42)",
      }}>
        {confirmDelete && <section role="dialog" aria-modal="true" aria-labelledby="delete-user-title" onClick={(event) => event.stopPropagation()} style={{
          width: "min(390px, 100%)", boxSizing: "border-box", background: "#fff", borderRadius: 14, padding: 24,
          boxShadow: "0 18px 50px rgba(15,23,42,.2)", color: "#26354a",
        }}>
          <h2 id="delete-user-title" style={{ margin: "0 0 9px", color: "#173b6c", fontSize: 18 }}>Hapus Pengguna?</h2>
          <p style={{ margin: 0, color: "#68778d", fontSize: 13, lineHeight: 1.6 }}>Akun <strong>{confirmDelete.nama}</strong> ({confirmDelete.email}) akan dihapus dari sistem dan tidak dapat login lagi.</p>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 9, marginTop: 22 }}>
            <button type="button" onClick={() => setConfirmDelete(null)} disabled={!!deletingId} style={secondaryButtonStyle}>Batal</button>
            <button type="button" onClick={handleDeleteUser} disabled={!!deletingId} style={{ ...primaryButtonStyle, background: "#c84d4d" }}>{deletingId ? "Menghapus..." : "Ya, Hapus"}</button>
          </div>
        </section>}
      </div>}
    </main>
  );
}

const secondaryButtonStyle: React.CSSProperties = {
  height: 36, padding: "0 14px", border: "1px solid #dfe4eb", borderRadius: 8,
  background: "#fff", color: "#526176", fontSize: 12, fontWeight: 600, cursor: "pointer",
};
const primaryButtonStyle: React.CSSProperties = {
  height: 36, padding: "0 15px", border: 0, borderRadius: 8,
  background: "#315fbd", color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer",
};
