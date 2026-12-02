"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";
import styles from "./page.module.css";

type Perolehan = {
  id: number | string;
  nama: string;
  deskripsi: string;
};

type SortKey = "nama" | "deskripsi";
type SortDirection = "asc" | "desc";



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

function EyeIcon() {
  return (
    <Icon size={16}>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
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

type BarangPerolehan = {
  id: number | string;
  kode_barang: string;
  nama_barang: string;
  tahun_pembelian: string;
  kondisi: string;
  lokasi: string;
  jumlah: number;
  jumlah_baik: number;
  jumlah_rusak_ringan: number;
  jumlah_rusak_berat: number;
};

export default function PerolehanPage() {
  const [perolehanData, setPerolehanData] = useState<Perolehan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Perolehan | null>(null);
  const [detailItem, setDetailItem] = useState<Perolehan | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Perolehan | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [detailBarang, setDetailBarang] = useState<BarangPerolehan[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [formNama, setFormNama] = useState("");
  const [formDeskripsi, setFormDeskripsi] = useState("");

  const [search, setSearch] = useState("");

  const [filter, setFilter] =
    useState("Semua");

  const [sortKey, setSortKey] =
    useState<SortKey>("nama");

  const [sortDirection, setSortDirection] =
    useState<SortDirection>("asc");

  const [rowsPerPage, setRowsPerPage] =
    useState(10);

  const [currentPage, setCurrentPage] =
    useState(1);

  async function loadPerolehan() {
    setLoading(true);
    setErrorMessage("");

    const { data, error } = await supabase
      .from("data_perolehan")
      .select("id, nama, deskripsi")
      .order("nama", { ascending: true });

    if (error) {
      setErrorMessage(`Gagal memuat data perolehan: ${error.message}`);
      setPerolehanData([]);
    } else {
      setPerolehanData((data ?? []).map((item: any) => ({
        id: item.id,
        nama: String(item.nama ?? ""),
        deskripsi: String(item.deskripsi ?? ""),
      })));
    }

    setLoading(false);
  }

  useEffect(() => {
    loadPerolehan();
  }, []);

  // Notifikasi otomatis menghilang agar tidak memenuhi halaman.
  useEffect(() => {
    if (!successMessage && !errorMessage) return;

    const timer = window.setTimeout(() => {
      setSuccessMessage("");
      setErrorMessage("");
    }, errorMessage ? 5000 : 4000);

    return () => window.clearTimeout(timer);
  }, [successMessage, errorMessage]);

  function openAddModal() {
    setEditingItem(null);
    setFormNama("");
    setFormDeskripsi("");
    setErrorMessage("");
    setModalOpen(true);
  }

  function openEditModal(item: Perolehan) {
    setEditingItem(item);
    setFormNama(item.nama);
    setFormDeskripsi(item.deskripsi);
    setErrorMessage("");
    setModalOpen(true);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nama = formNama.trim();
    const deskripsi = formDeskripsi.trim();

    if (!nama || !deskripsi) {
      setErrorMessage("Nama dan deskripsi perolehan wajib diisi.");
      return;
    }

    const duplicate = perolehanData.some(
      (item) =>
        item.id !== editingItem?.id &&
        item.nama.trim().toLowerCase() === nama.toLowerCase()
    );

    if (duplicate) {
      setErrorMessage("Nama perolehan tersebut sudah tersedia.");
      return;
    }

    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      if (editingItem) {
        const namaLama = editingItem.nama;

        const { error: updateError } = await supabase
          .from("data_perolehan")
          .update({ nama, deskripsi })
          .eq("id", editingItem.id);

        if (updateError) throw updateError;

        // Keep existing inventory references synchronized when the source is renamed.
        if (namaLama !== nama) {
          const { error: barangError } = await supabase
            .from("barang")
            .update({ asal_perolehan: nama })
            .eq("asal_perolehan", namaLama);

          if (barangError) {
            throw new Error(
              `Nama perolehan tersimpan, tetapi referensi pada Data Barang belum berhasil diperbarui: ${barangError.message}`
            );
          }
        }

        setSuccessMessage("Data perolehan berhasil diperbarui.");
      } else {
        const { error: insertError } = await supabase
          .from("data_perolehan")
          .insert({ nama, deskripsi });

        if (insertError) throw insertError;
        setSuccessMessage("Data perolehan berhasil ditambahkan.");
      }

      setModalOpen(false);
      setEditingItem(null);
      setFormNama("");
      setFormDeskripsi("");
      await loadPerolehan();
    } catch (error: any) {
      setErrorMessage(error?.message ?? "Gagal menyimpan data perolehan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: Perolehan) {
    setErrorMessage("");
    setSuccessMessage("");

    const { count, error: countError } = await supabase
      .from("barang")
      .select("id", { count: "exact", head: true })
      .eq("asal_perolehan", item.nama);

    if (countError) {
      setErrorMessage(`Gagal memeriksa penggunaan perolehan: ${countError.message}`);
      return;
    }

    if ((count ?? 0) > 0) {
      setErrorMessage(
        `Perolehan ${item.nama} masih digunakan oleh ${count} data barang. Ubah asal perolehan barang tersebut sebelum menghapusnya.`
      );
      return;
    }

    // Tampilkan modal konfirmasi buatan aplikasi, bukan dialog bawaan browser.
    setDeleteTarget(item);
  }

  async function confirmDelete() {
    if (!deleteTarget || deleting) return;

    setDeleting(true);
    setErrorMessage("");
    setSuccessMessage("");

    const { error } = await supabase
      .from("data_perolehan")
      .delete()
      .eq("id", deleteTarget.id);

    if (error) {
      setErrorMessage(`Gagal menghapus data perolehan: ${error.message}`);
      setDeleting(false);
      setDeleteTarget(null);
      return;
    }

    setDeleteTarget(null);
    setDeleting(false);
    setSuccessMessage("Data perolehan berhasil dihapus.");
    await loadPerolehan();
  }

  async function openDetail(item: Perolehan) {
    setDetailItem(item);
    setDetailBarang([]);
    setDetailLoading(true);
    setErrorMessage("");

    const { data, error } = await supabase
      .from("barang")
      .select("id, kode_barang, nama_barang, tahun_pembelian, kondisi, lokasi, jumlah, jumlah_baik, jumlah_rusak_ringan, jumlah_rusak_berat")
      .eq("asal_perolehan", item.nama)
      .eq("is_active", true)
      .order("nama_barang", { ascending: true });

    if (error) {
      setErrorMessage(`Gagal memuat barang dari ${item.nama}: ${error.message}`);
    } else {
      setDetailBarang((data ?? []) as BarangPerolehan[]);
    }

    setDetailLoading(false);
  }

  /* =========================================================
     SEARCH + FILTER
  ========================================================= */

  const filteredData = useMemo(() => {
    const keyword = search
      .toLowerCase()
      .trim();

    return perolehanData.filter((item) => {
      const matchesSearch =
        keyword === "" ||
        item.nama
          .toLowerCase()
          .includes(keyword) ||
        item.deskripsi
          .toLowerCase()
          .includes(keyword);

      const matchesFilter =
        filter === "Semua" ||
        item.nama === filter;

      return (
        matchesSearch &&
        matchesFilter
      );
    });
  }, [perolehanData, search, filter]);

  /* =========================================================
     SORTING
  ========================================================= */

  const sortedData = useMemo(() => {
    const data = [...filteredData];

    data.sort((a, b) => {
      const valueA = a[sortKey];
      const valueB = b[sortKey];

      const result =
        valueA.localeCompare(
          valueB,
          "id",
          {
            sensitivity: "base",
          }
        );

      return sortDirection === "asc"
        ? result
        : -result;
    });

    return data;
  }, [
    filteredData,
    sortKey,
    sortDirection,
  ]);

  /* =========================================================
     PAGINATION
  ========================================================= */

  const totalPages = Math.max(
    1,
    Math.ceil(
      sortedData.length / rowsPerPage
    )
  );

  const safeCurrentPage = Math.min(
    currentPage,
    totalPages
  );

  const currentData =
    sortedData.slice(
      (safeCurrentPage - 1) *
        rowsPerPage,
      safeCurrentPage * rowsPerPage
    );

  const startNumber =
    sortedData.length === 0
      ? 0
      : (safeCurrentPage - 1) *
          rowsPerPage +
        1;

  const endNumber = Math.min(
    safeCurrentPage * rowsPerPage,
    sortedData.length
  );

  /* =========================================================
     HANDLER
  ========================================================= */

  function handleSearch(value: string) {
    setSearch(value);
    setCurrentPage(1);
  }

  function handleFilter(value: string) {
    setFilter(value);
    setCurrentPage(1);
  }

  function handleRowsPerPage(
    value: number
  ) {
    setRowsPerPage(value);
    setCurrentPage(1);
  }

  function handleSortKey(value: SortKey) {
    setSortKey(value);
    setCurrentPage(1);
  }

  function handleSortDirection(
    value: SortDirection
  ) {
    setSortDirection(value);
    setCurrentPage(1);
  }

  function handlePrevious() {
    setCurrentPage((page) =>
      Math.max(1, page - 1)
    );
  }

  function handleNext() {
    setCurrentPage((page) =>
      Math.min(totalPages, page + 1)
    );
  }

  /* =========================================================
     RETURN
  ========================================================= */

  return (
    <main className={styles.page}>

      {/* =====================================================
          HEADER BIRU FULL
      ===================================================== */}

      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <h1>Daftar Perolehan</h1>

          <p>
            Kelola sumber perolehan
            barang sarana dan prasarana
            sekolah.
          </p>
        </div>
      </section>

      {/* =====================================================
          CONTENT
      ===================================================== */}

      <section className={styles.content}>

        {/* ===================================================
            ADD BUTTON
        =================================================== */}

        <div className={styles.addDataRow}>
          <button
            type="button"
            className={styles.addButton}
            onClick={openAddModal}
          >
            <PlusIcon />
            Tambah Data
          </button>
        </div>

        {/* ===================================================
            TABLE CARD
        =================================================== */}

        <section className={styles.tableCard}>
          {(errorMessage || successMessage) && (
            <div
              role={errorMessage ? "alert" : "status"}
              style={{
                position: "fixed",
                top: 22,
                right: 22,
                zIndex: 2000,
                display: "flex",
                alignItems: "center",
                gap: 12,
                width: "max-content",
                minWidth: 0,
                maxWidth: "min(420px, calc(100vw - 32px))",
                boxSizing: "border-box",
                padding: "13px 16px",
                borderRadius: 16,
                border: `1px solid ${errorMessage ? "#fca5a5" : "#86efac"}`,
                background: errorMessage ? "#fee2e2" : "#dcfce7",
                color: errorMessage ? "#991b1b" : "#166534",
                boxShadow: "0 8px 24px rgba(15, 23, 42, 0.10)",
                fontSize: 14,
                lineHeight: 1.45,
                fontWeight: 600,
              }}
            >
              <span style={{ flex: 1, overflowWrap: "anywhere" }}>
                {errorMessage || successMessage}
              </span>
              <button
                type="button"
                onClick={() => {
                  setErrorMessage("");
                  setSuccessMessage("");
                }}
                style={{
                  flex: "0 0 auto",
                  border: 0,
                  padding: 0,
                  width: 22,
                  height: 22,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "transparent",
                  cursor: "pointer",
                  color: "inherit",
                  fontSize: 22,
                  lineHeight: 1,
                }}
                aria-label="Tutup notifikasi"
              >
                ×
              </button>
            </div>
          )}

          {/* =================================================
              TOOLBAR
          ================================================= */}

          <div className={styles.toolbar}>

            <div className={styles.toolbarLeft}>

              {/* TAMPILKAN */}

              <div
                className={
                  styles.entriesControl
                }
              >
                <span>Tampilkan</span>

                <select
                  value={rowsPerPage}
                  onChange={(event) =>
                    handleRowsPerPage(
                      Number(
                        event.target.value
                      )
                    )
                  }
                >
                  <option value={5}>
                    5
                  </option>

                  <option value={10}>
                    10
                  </option>

                  <option value={25}>
                    25
                  </option>

                  <option value={50}>
                    50
                  </option>
                </select>

                <span>entri</span>
              </div>

              {/* FILTER */}

              <div
                className={
                  styles.filterControl
                }
              >
                <FilterIcon />

                <select
                  value={filter}
                  onChange={(event) =>
                    handleFilter(
                      event.target.value
                    )
                  }
                >
                  <option value="Semua">
                    Semua Perolehan
                  </option>

                  {perolehanData.map(
                    (item) => (
                      <option
                        key={item.id}
                        value={item.nama}
                      >
                        {item.nama}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            {/* SEARCH */}

            <div
              className={
                styles.searchBox
              }
            >
              <SearchIcon />

              <input
                type="text"
                placeholder="Cari nama atau deskripsi..."
                value={search}
                onChange={(event) =>
                  handleSearch(
                    event.target.value
                  )
                }
              />
            </div>
          </div>

          {/* =================================================
              SORTING
          ================================================= */}

          <div className={styles.sortBar}>

            <div
              className={
                styles.sortLabel
              }
            >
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
              <option value="nama">
                Nama
              </option>

              <option value="deskripsi">
                Deskripsi
              </option>
            </select>

            <select
              value={sortDirection}
              onChange={(event) =>
                handleSortDirection(
                  event.target
                    .value as SortDirection
                )
              }
            >
              <option value="asc">
                A-Z
              </option>

              <option value="desc">
                Z-A
              </option>
            </select>

            <span
              className={
                styles.resultCount
              }
            >
              {sortedData.length} data
            </span>
          </div>

          {/* =================================================
              TABLE
          ================================================= */}

          <div
            className={
              styles.tableWrapper
            }
          >
            <table>

              <thead>
                <tr>

                  <th
                    className={
                      styles.numberColumn
                    }
                  >
                    No
                  </th>

                  <th>Nama</th>

                  <th>Deskripsi</th>

                  <th
                    className={
                      styles.actionColumn
                    }
                  >
                    Aksi
                  </th>

                </tr>
              </thead>

              <tbody>

                {loading ? (
                  <tr><td colSpan={4} className={styles.emptyState}>Memuat data perolehan...</td></tr>
                ) : currentData.length > 0 ? (
                  currentData.map(
                    (item, index) => (
                      <tr key={item.id}>

                        {/* NOMOR */}

                        <td
                          className={
                            styles.numberColumn
                          }
                        >
                          {(safeCurrentPage -
                            1) *
                            rowsPerPage +
                            index +
                            1}
                        </td>

                        {/* NAMA */}

                        <td>
                          <span
                            className={
                              styles.nameText
                            }
                          >
                            {item.nama}
                          </span>
                        </td>

                        {/* DESKRIPSI */}

                        <td>
                          <span
                            className={
                              styles.descriptionText
                            }
                          >
                            {item.deskripsi}
                          </span>
                        </td>

                        {/* AKSI */}

                        <td>
                          <div
                            className={
                              styles.actionButtons
                            }
                          >

                            <button
                              type="button"
                              className={`${styles.actionButton} ${styles.viewButton}`}
                              title="Lihat barang dari perolehan ini"
                              onClick={() => openDetail(item)}
                            >
                              <EyeIcon />
                            </button>

                            <button
                              type="button"
                              className={`${styles.actionButton} ${styles.deleteButton}`}
                              title="Hapus"
                              onClick={() => handleDelete(item)}
                            >
                              <TrashIcon />
                            </button>

                          </div>
                        </td>

                      </tr>
                    )
                  )
                ) : (
                  <tr>
                    <td
                      colSpan={4}
                      className={
                        styles.emptyState
                      }
                    >
                      Data perolehan
                      tidak ditemukan.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>
          </div>

          {/* =================================================
              FOOTER TABLE
          ================================================= */}

          <div
            className={
              styles.tableFooter
            }
          >

            <span
              className={
                styles.showingText
              }
            >
              Menampilkan {startNumber}–
              {endNumber} dari{" "}
              {sortedData.length} data
            </span>

            <div
              className={
                styles.pagination
              }
            >

              <button
                type="button"
                disabled={
                  safeCurrentPage === 1
                }
                onClick={
                  handlePrevious
                }
              >
                ‹
              </button>

              {Array.from(
                {
                  length: totalPages,
                },
                (_, index) =>
                  index + 1
              ).map((number) => (
                <button
                  key={number}
                  type="button"
                  className={
                    safeCurrentPage ===
                    number
                      ? styles.activePage
                      : ""
                  }
                  onClick={() =>
                    setCurrentPage(
                      number
                    )
                  }
                >
                  {number}
                </button>
              ))}

              <button
                type="button"
                disabled={
                  safeCurrentPage ===
                  totalPages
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
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => !saving && setModalOpen(false)}
          style={{
            position: "fixed", inset: 0, zIndex: 1000,
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: 20, background: "rgba(15, 23, 42, 0.48)",
          }}
        >
          <form
            onSubmit={handleSave}
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "min(520px, 100%)", background: "#fff", borderRadius: 18,
              padding: 26, boxShadow: "0 24px 60px rgba(15,23,42,.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", marginBottom: 20 }}>
              <div>
                <h2 style={{ margin: 0, color: "#1e293b", fontSize: 21 }}>
                  {editingItem ? "Edit Data Perolehan" : "Tambah Data Perolehan"}
                </h2>
                <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 13 }}>
                  Lengkapi nama dan deskripsi sumber perolehan.
                </p>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} disabled={saving} aria-label="Tutup"
                style={{ border: 0, background: "transparent", fontSize: 25, color: "#64748b", cursor: "pointer" }}>×</button>
            </div>

            {errorMessage && (
              <div style={{
                marginBottom: 12,
                padding: "8px 11px",
                borderRadius: 8,
                background: "#fee2e2",
                color: "#991b1b",
                fontSize: 12,
                lineHeight: 1.45,
                fontWeight: 600,
              }}>
                {errorMessage}
              </div>
            )}

            <label style={{ display: "block", marginBottom: 15, color: "#475569", fontSize: 13, fontWeight: 600 }}>
              Nama Perolehan *
              <input value={formNama} onChange={(event) => setFormNama(event.target.value)}
                placeholder="Contoh: BOS" required maxLength={100}
                style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 7, padding: "12px 13px", border: "1px solid #dbe1e8", borderRadius: 10, fontSize: 14 }} />
            </label>

            <label style={{ display: "block", marginBottom: 22, color: "#475569", fontSize: 13, fontWeight: 600 }}>
              Deskripsi *
              <textarea value={formDeskripsi} onChange={(event) => setFormDeskripsi(event.target.value)}
                placeholder="Masukkan keterangan sumber perolehan..." required rows={4} maxLength={500}
                style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 7, padding: "12px 13px", border: "1px solid #dbe1e8", borderRadius: 10, fontSize: 14, resize: "vertical" }} />
            </label>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button type="button" onClick={() => setModalOpen(false)} disabled={saving}
                style={{ padding: "11px 18px", border: "1px solid #dbe1e8", borderRadius: 10, background: "#fff", color: "#475569", fontWeight: 600, cursor: "pointer" }}>
                Batal
              </button>
              <button type="submit" disabled={saving}
                style={{ padding: "11px 20px", border: 0, borderRadius: 10, background: "#3164c8", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
                {saving ? "Menyimpan..." : editingItem ? "Simpan Perubahan" : "Simpan Data"}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-perolehan-title"
          onClick={() => !deleting && setDeleteTarget(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 18,
            background: "rgba(15, 23, 42, 0.52)",
            backdropFilter: "blur(3px)",
          }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "min(360px, 100%)",
              padding: "22px 22px 18px",
              borderRadius: 16,
              background: "#fff",
              boxShadow: "0 24px 60px rgba(15, 23, 42, 0.24)",
              textAlign: "center",
            }}
          >
            <div style={{
              width: 46, height: 46, margin: "0 auto 12px", borderRadius: "50%",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#dc2626", background: "#fee2e2",
            }}>
              <TrashIcon />
            </div>
            <h2 id="delete-perolehan-title" style={{ margin: "0 0 7px", color: "#1e293b", fontSize: 17, fontWeight: 700 }}>
              Hapus Sumber Perolehan?
            </h2>
            <p style={{ margin: 0, color: "#64748b", fontSize: 13, lineHeight: 1.55 }}>
              Yakin ingin menghapus sumber perolehan <strong style={{ color: "#334155" }}>“{deleteTarget.nama}”</strong>?
            </p>
            <div style={{ display: "flex", justifyContent: "center", gap: 9, marginTop: 20 }}>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                style={{ padding: "9px 16px", border: "1px solid #dbe1e8", borderRadius: 9, background: "#fff", color: "#475569", fontSize: 13, fontWeight: 600, cursor: deleting ? "not-allowed" : "pointer" }}
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                style={{ padding: "9px 16px", border: 0, borderRadius: 9, background: "#dc2626", color: "#fff", fontSize: 13, fontWeight: 700, cursor: deleting ? "not-allowed" : "pointer", opacity: deleting ? 0.7 : 1 }}
              >
                {deleting ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}

      {detailItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setDetailItem(null)}
          style={{
            position: "fixed", inset: 0, zIndex: 1000,
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: 20, background: "rgba(15, 23, 42, 0.48)",
          }}
        >
          <div onClick={(event) => event.stopPropagation()}
            style={{ width: "min(900px, 100%)", maxHeight: "85vh", overflow: "auto", background: "#fff", borderRadius: 18, padding: 24, boxShadow: "0 24px 60px rgba(15,23,42,.2)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "flex-start", marginBottom: 18 }}>
              <div>
                <h2 style={{ margin: 0, color: "#1e293b", fontSize: 21 }}>Barang dari {detailItem.nama}</h2>
                <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 13 }}>{detailItem.deskripsi}</p>
              </div>
              <button type="button" onClick={() => setDetailItem(null)} aria-label="Tutup"
                style={{ border: 0, background: "transparent", fontSize: 25, color: "#64748b", cursor: "pointer" }}>×</button>
            </div>

            {detailLoading ? (
              <p style={{ padding: 24, textAlign: "center", color: "#64748b" }}>Memuat barang...</p>
            ) : detailBarang.length > 0 ? (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: "#f8fafc", color: "#475569", textAlign: "left" }}>
                      {["No", "Kode Barang", "Nama Barang", "Tahun", "Baik", "Rusak Ringan", "Rusak Berat", "Total Stok", "Lokasi"].map((heading) => (
                        <th key={heading} style={{ padding: 12, borderBottom: "1px solid #e2e8f0" }}>{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {detailBarang.map((barang, index) => (
                      <tr key={barang.id}>
                        <td style={{ padding: 12, borderBottom: "1px solid #eef2f7" }}>{index + 1}</td>
                        <td style={{ padding: 12, borderBottom: "1px solid #eef2f7" }}>{barang.kode_barang}</td>
                        <td style={{ padding: 12, borderBottom: "1px solid #eef2f7", fontWeight: 600 }}>{barang.nama_barang}</td>
                        <td style={{ padding: 12, borderBottom: "1px solid #eef2f7" }}>{barang.tahun_pembelian}</td>
                        <td style={{ padding: 12, borderBottom: "1px solid #eef2f7" }}>{barang.jumlah_baik ?? (barang.kondisi === "Baik" ? barang.jumlah : 0)}</td>
                        <td style={{ padding: 12, borderBottom: "1px solid #eef2f7" }}>{barang.jumlah_rusak_ringan ?? (barang.kondisi === "Rusak Ringan" ? barang.jumlah : 0)}</td>
                        <td style={{ padding: 12, borderBottom: "1px solid #eef2f7" }}>{barang.jumlah_rusak_berat ?? (barang.kondisi === "Rusak Berat" ? barang.jumlah : 0)}</td>
                        <td style={{ padding: 12, borderBottom: "1px solid #eef2f7", fontWeight: 700 }}>{barang.jumlah}</td>
                        <td style={{ padding: 12, borderBottom: "1px solid #eef2f7" }}>{barang.lokasi}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ padding: 28, textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: 12 }}>
                Belum ada barang dengan asal perolehan {detailItem.nama}.
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
              <button type="button" onClick={() => setDetailItem(null)}
                style={{ padding: "7px 14px", minWidth: 0, height: 36, fontSize: 13, lineHeight: 1.2, border: "1px solid #dbe1e8", borderRadius: 9, background: "#fff", color: "#475569", fontWeight: 600, cursor: "pointer" }}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}