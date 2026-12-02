"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import styles from "./page.module.css";

type Priority = "Tinggi" | "Sedang" | "Rendah";
type Status = "Pending" | "Diproses" | "Selesai";

type Pengaduan = {
  id: string;
  nomor: string;
  pelapor: string;
  kontak: string;
  lokasi: string;
  barang: string;
  deskripsi: string;
  prioritas: Priority;
  status: Status;
  tanggal: string;
  unread: boolean;
};

type SortKey =
  | "pelapor"
  | "lokasi"
  | "barang"
  | "prioritas"
  | "status"
  | "tanggal";

type SortDirection = "asc" | "desc";

type ToastType = "success" | "error" | "warning";

const STORAGE_KEY = "sisarpras_pengaduan_dibaca";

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

function convertDate(value: string) {
  const [date, time] = value.split(" ");
  const [day, month, year] = date.split("/");

  return `${year}-${month}-${day}T${time}`;
}

export default function PengaduanPage() {
  const router = useRouter();

  const [data, setData] =
    useState<Pengaduan[]>([]);

  const [readIds, setReadIds] =
    useState<string[]>([]);

  const [search, setSearch] =
    useState("");

  const [filter, setFilter] =
    useState("Semua");

  const [sortKey, setSortKey] =
    useState<SortKey>("tanggal");

  const [sortDirection, setSortDirection] =
    useState<SortDirection>("desc");

  const [rowsPerPage, setRowsPerPage] =
    useState(10);

  const [currentPage, setCurrentPage] =
    useState(1);

  const [toast, setToast] = useState<{
    message: string;
    type: ToastType;
  } | null>(null);

  const [deleteConfirmId, setDeleteConfirmId] =
    useState<string | null>(null);

  function showToast(message: string, type: ToastType = "success") {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((current) =>
        current?.message === message && current?.type === type
          ? null
          : current
      );
    }, 3500);
  }

  /* =======================================================
     LOAD DATA LAPORAN DARI SUPABASE + REALTIME
  ======================================================= */

  useEffect(() => {
    let active = true;

    function formatTanggal(value: string) {
      if (!value) return "-";

      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return "-";

      return new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(date).replace(",", "");
    }

    async function loadReports() {
      const { data: rows, error } = await supabase
        .from("pengaduan")
        .select("*")
        .order("created_at", { ascending: false });

      if (!active) return;

      if (error) {
        console.error("Gagal mengambil laporan:", error);
        showToast(`Gagal mengambil laporan: ${error.message}`, "error");
        return;
      }

      const mapped: Pengaduan[] = (rows ?? []).map((row) => ({
        id: row.nomor,
        nomor: row.nomor,
        pelapor: row.pelapor ?? "-",
        kontak: row.kontak ?? "-",
        lokasi: row.lokasi ?? "-",
        barang: row.barang ?? "-",
        deskripsi: row.deskripsi ?? "-",
        prioritas: row.prioritas as Priority,
        status: row.status as Status,
        tanggal: formatTanggal(row.created_at),
        unread: true,
      }));

      setData(mapped);
    }

    loadReports();

    const channel = supabase
      .channel("admin-pengaduan-list")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pengaduan",
        },
        () => {
          loadReports();
        }
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Realtime daftar pengaduan:", status);
        }
      });

    // Cadangan jika Realtime tidak aktif/terhubung.
    const refreshInterval = window.setInterval(() => {
      loadReports();
    }, 5000);

    return () => {
      active = false;
      window.clearInterval(refreshInterval);
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const saved =
      localStorage.getItem(STORAGE_KEY);

    if (!saved) return;

    try {
      const parsed = JSON.parse(saved);

      if (Array.isArray(parsed)) {
        setReadIds(parsed);
      }
    } catch {
      setReadIds([]);
    }
  }, []);

  const displayData = useMemo(() => {
    return data.map((item) => ({
      ...item,
      unread:
        item.unread &&
        !readIds.includes(item.id),
    }));
  }, [data, readIds]);

  const unreadCount =
    displayData.filter(
      (item) => item.unread
    ).length;

  const filteredData = useMemo(() => {
    const keyword =
      search.toLowerCase().trim();

    return displayData.filter((item) => {
      const matchesSearch =
        keyword === "" ||
        item.pelapor
          .toLowerCase()
          .includes(keyword) ||
        item.lokasi
          .toLowerCase()
          .includes(keyword) ||
        item.barang
          .toLowerCase()
          .includes(keyword) ||
        item.deskripsi
          .toLowerCase()
          .includes(keyword);

      const matchesFilter =
        filter === "Semua" ||
        item.status === filter ||
        item.prioritas === filter;

      return (
        matchesSearch &&
        matchesFilter
      );
    });
  }, [displayData, search, filter]);

  const sortedData = useMemo(() => {
    const result = [...filteredData];

    result.sort((a, b) => {
      let comparison = 0;

      if (sortKey === "tanggal") {
        comparison =
          new Date(
            convertDate(a.tanggal)
          ).getTime() -
          new Date(
            convertDate(b.tanggal)
          ).getTime();
      } else if (sortKey === "prioritas") {
        const order = {
          Tinggi: 3,
          Sedang: 2,
          Rendah: 1,
        };

        comparison =
          order[a.prioritas] -
          order[b.prioritas];
      } else if (sortKey === "status") {
        const order = {
          Pending: 1,
          Diproses: 2,
          Selesai: 3,
        };

        comparison =
          order[a.status] -
          order[b.status];
      } else {
        comparison = a[sortKey]
          .toString()
          .localeCompare(
            b[sortKey].toString(),
            "id",
            {
              sensitivity: "base",
            }
          );
      }

      return sortDirection === "asc"
        ? comparison
        : -comparison;
    });

    return result;
  }, [
    filteredData,
    sortKey,
    sortDirection,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(
      sortedData.length /
        rowsPerPage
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
      safeCurrentPage *
        rowsPerPage
    );

  const startNumber =
    sortedData.length === 0
      ? 0
      : (safeCurrentPage - 1) *
          rowsPerPage +
        1;

  const endNumber = Math.min(
    safeCurrentPage *
      rowsPerPage,
    sortedData.length
  );

  function markAsRead(id: string) {
    const newReadIds = Array.from(
      new Set([...readIds, id])
    );

    setReadIds(newReadIds);

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(newReadIds)
    );

    // Perbarui badge sidebar pada tab yang sama.
    window.dispatchEvent(
      new Event("pengaduan-read-change")
    );
  }

  function openDetail(id: string) {
    markAsRead(id);
    router.push(`/pengaduan/${id}`);
  }

  function handleDelete(id: string) {
    setDeleteConfirmId(id);
  }

  async function confirmDelete() {
    const id = deleteConfirmId;
    if (!id) return;

    setDeleteConfirmId(null);

    try {
      // Ambil URL foto. Jika tidak ada atau file sudah hilang,
      // penghapusan data laporan tetap dilanjutkan.
      const { data: report, error: fetchError } = await supabase
        .from("pengaduan")
        .select("foto_url")
        .eq("nomor", id)
        .maybeSingle();

      if (fetchError) {
        console.error("Gagal mengambil URL foto laporan:", fetchError);
        showToast(`Gagal mengambil data laporan: ${fetchError.message}`, "error");
        return;
      }

      if (!report) {
        showToast("Laporan tidak ditemukan.", "error");
        return;
      }

      let photoWarning = false;
      const photoUrl = report.foto_url;

      // Hapus foto sebagai proses tambahan, bukan syarat penghapusan laporan.
      // Bila URL tidak valid, file tidak ditemukan, atau Storage gagal,
      // data laporan tetap akan dihapus.
      if (photoUrl && typeof photoUrl === "string") {
        try {
          const parsedUrl = new URL(photoUrl);
          const bucketMarker = "/storage/v1/object/public/bukti-kerusakan/";
          const markerIndex = parsedUrl.pathname.indexOf(bucketMarker);

          if (markerIndex !== -1) {
            const photoPath = decodeURIComponent(
              parsedUrl.pathname.slice(markerIndex + bucketMarker.length)
            );

            if (photoPath) {
              const { error: storageError } = await supabase.storage
                .from("bukti-kerusakan")
                .remove([photoPath]);

              if (storageError) {
                console.warn(
                  "Foto tidak berhasil dihapus dari Storage, tetapi penghapusan laporan tetap dilanjutkan:",
                  storageError
                );
                photoWarning = true;
              }
            }
          } else {
            console.warn(
              "URL foto bukan dari bucket bukti-kerusakan. Penghapusan laporan tetap dilanjutkan."
            );
            photoWarning = true;
          }
        } catch (photoError) {
          console.warn(
            "Foto tidak ditemukan atau URL foto tidak valid. Penghapusan laporan tetap dilanjutkan:",
            photoError
          );
          photoWarning = true;
        }
      }

      // Hapus data laporan tanpa bergantung pada keberadaan foto di Storage.
      const { error: deleteError } = await supabase
        .from("pengaduan")
        .delete()
        .eq("nomor", id);

      if (deleteError) {
        console.error("Gagal menghapus laporan:", deleteError);
        showToast(`Laporan gagal dihapus: ${deleteError.message}`, "error");
        return;
      }

      setData((current) => current.filter((item) => item.id !== id));

      const updatedReadIds = readIds.filter((item) => item !== id);
      setReadIds(updatedReadIds);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedReadIds));

      window.dispatchEvent(new Event("pengaduan-read-change"));

      if (photoWarning) {
        showToast(
          "Laporan berhasil dihapus. Foto tidak ditemukan atau tidak berhasil dihapus dari Storage.",
          "success"
        );
      } else {
        showToast("Laporan berhasil dihapus.", "success");
      }
    } catch (error) {
      console.error("Terjadi kesalahan saat menghapus laporan:", error);
      showToast("Terjadi kesalahan saat menghapus laporan.", "error");
    }
  }

  return (
    <main className={styles.page}>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: "fixed",
            top: 24,
            right: 24,
            zIndex: 1200,
            width: "min(370px, calc(100vw - 32px))",
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "12px 16px",
            borderRadius: 18,
            background:
              toast.type === "success"
                ? "#dcfce7"
                : toast.type === "warning"
                  ? "#ffedd5"
                  : "#fee2e2",
            border: `1.5px solid ${
              toast.type === "success"
                ? "#86efac"
                : toast.type === "warning"
                  ? "#fdba74"
                  : "#fca5a5"
            }`,
            boxShadow: "0 12px 30px rgba(15, 23, 42, 0.10)",
            color:
              toast.type === "success"
                ? "#166534"
                : toast.type === "warning"
                  ? "#9a3412"
                  : "#991b1b",
          }}
        >
          <span
            style={{
              flex: 1,
              fontSize: 15,
              lineHeight: 1.4,
              fontWeight: 700,
            }}
          >
            {toast.message}
          </span>
          <button
            type="button"
            aria-label="Tutup notifikasi"
            onClick={() => setToast(null)}
            style={{
              flex: "0 0 auto",
              border: 0,
              background: "transparent",
              color:
                toast.type === "success"
                  ? "#166534"
                  : toast.type === "warning"
                    ? "#9a3412"
                    : "#991b1b",
              cursor: "pointer",
              fontSize: 23,
              fontWeight: 700,
              lineHeight: 1,
              padding: 0,
            }}
          >
            ×
          </button>
        </div>
      )}

      {deleteConfirmId && (
        <div
          role="presentation"
          onClick={() => setDeleteConfirmId(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1300,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
            background: "rgba(15, 23, 42, 0.48)",
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "min(440px, 100%)",
              padding: 24,
              borderRadius: 16,
              background: "#ffffff",
              boxShadow: "0 18px 55px rgba(15, 23, 42, 0.22)",
            }}
          >
            <h2
              id="delete-dialog-title"
              style={{
                margin: "0 0 10px",
                color: "#172033",
                fontSize: 18,
                fontWeight: 700,
              }}
            >
              Hapus Laporan?
            </h2>
            <p
              style={{
                margin: "0 0 24px",
                color: "#64748b",
                fontSize: 14,
                lineHeight: 1.6,
              }}
            >
              Apakah kamu yakin ingin menghapus laporan ini beserta foto buktinya?
              Tindakan ini tidak dapat dibatalkan.
            </p>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
              }}
            >
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                style={{
                  padding: "10px 16px",
                  border: "1px solid #dbe2ea",
                  borderRadius: 9,
                  background: "#ffffff",
                  color: "#475569",
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                style={{
                  padding: "10px 16px",
                  border: 0,
                  borderRadius: 9,
                  background: "#dc2626",
                  color: "#ffffff",
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Ya, Hapus
              </button>
            </div>
          </section>
        </div>
      )}

      {/* HEADER */}

      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <div>
            <h1>
              Manajemen Pengaduan Kerusakan
            </h1>

            <p>
              Kelola dan tindak lanjuti
              seluruh pengaduan kerusakan
              sarana dan prasarana sekolah.
            </p>
          </div>
        </div>
      </section>

      <section className={styles.content}>

        <section className={styles.tableCard}>

          {/* TITLE */}

          <div className={styles.tableHeader}>

            <div className={styles.titleGroup}>

              <div>
                <h2>
                  Daftar Pengaduan Kerusakan
                </h2>

                <p>
                  Pantau dan tindak lanjuti
                  laporan kerusakan yang masuk.
                </p>
              </div>

              {unreadCount > 0 && (
                <span
                  className={
                    styles.unreadCount
                  }
                >
                  {unreadCount} belum dibaca
                </span>
              )}

            </div>


          </div>

          {/* TOOLBAR */}

          <div className={styles.toolbar}>

            <div className={styles.toolbarLeft}>

              <div className={styles.entriesControl}>
                <span>
                  Tampilkan
                </span>

                <select
                  value={rowsPerPage}
                  onChange={(event) => {
                    setRowsPerPage(
                      Number(
                        event.target.value
                      )
                    );
                    setCurrentPage(1);
                  }}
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

                <span>
                  entri
                </span>
              </div>

              <div className={styles.filterControl}>
                <FilterIcon />

                <select
                  value={filter}
                  onChange={(event) => {
                    setFilter(
                      event.target.value
                    );
                    setCurrentPage(1);
                  }}
                >
                  <option value="Semua">
                    Semua Data
                  </option>

                  <option value="Pending">
                    Pending
                  </option>

                  <option value="Diproses">
                    Diproses
                  </option>

                  <option value="Selesai">
                    Selesai
                  </option>

                  <option value="Tinggi">
                    Prioritas Tinggi
                  </option>

                  <option value="Sedang">
                    Prioritas Sedang
                  </option>

                  <option value="Rendah">
                    Prioritas Rendah
                  </option>
                </select>
              </div>

            </div>

            <div className={styles.searchBox}>
              <SearchIcon />

              <input
                type="text"
                placeholder="Cari pelapor, lokasi, barang..."
                value={search}
                onChange={(event) => {
                  setSearch(
                    event.target.value
                  );
                  setCurrentPage(1);
                }}
              />
            </div>

          </div>

          {/* SORTING */}

          <div className={styles.sortBar}>

            <span className={styles.sortLabel}>
              Urutkan data
            </span>

            <select
              value={sortKey}
              onChange={(event) => {
                setSortKey(
                  event.target.value as SortKey
                );
                setCurrentPage(1);
              }}
            >
              <option value="tanggal">
                Tanggal
              </option>

              <option value="pelapor">
                Pelapor
              </option>

              <option value="lokasi">
                Lokasi
              </option>

              <option value="barang">
                Barang
              </option>

              <option value="prioritas">
                Prioritas
              </option>

              <option value="status">
                Status
              </option>
            </select>

            <select
              value={sortDirection}
              onChange={(event) => {
                setSortDirection(
                  event.target
                    .value as SortDirection
                );
                setCurrentPage(1);
              }}
            >
              <option value="asc">
                A-Z / Terlama
              </option>

              <option value="desc">
                Z-A / Terbaru
              </option>
            </select>

            <span className={styles.resultCount}>
              {sortedData.length} pengaduan
            </span>

          </div>

          {/* LEGEND */}

          <div className={styles.legend}>
            <span className={styles.legendDot} />

            <span>
              Warna biru muda menandakan
              pengaduan belum dibaca.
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

                  <th>
                    Pelapor
                  </th>

                  <th>
                    Lokasi
                  </th>

                  <th>
                    Barang
                  </th>

                  <th className={styles.centerColumn}>
                    Prioritas
                  </th>

                  <th className={styles.centerColumn}>
                    Status
                  </th>

                  <th>
                    Tanggal
                  </th>

                  <th className={styles.actionColumn}>
                    Aksi
                  </th>
                </tr>
              </thead>

              <tbody>

                {currentData.length > 0 ? (
                  currentData.map(
                    (item, index) => (
                      <tr
                        key={item.id}
                        className={
                          item.unread
                            ? styles.unreadRow
                            : ""
                        }
                      >

                        <td
                          className={
                            styles.numberColumn
                          }
                        >
                          <div
                            className={
                              styles.numberWrap
                            }
                          >
                            {item.unread && (
                              <span
                                className={
                                  styles.rowDot
                                }
                              />
                            )}

                            <span>
                              {(safeCurrentPage -
                                1) *
                                rowsPerPage +
                                index +
                                1}
                            </span>
                          </div>
                        </td>

                        <td>
                          <div
                            className={
                              item.unread
                                ? styles.unreadText
                                : styles.primaryText
                            }
                          >
                            {item.pelapor}
                          </div>

                          <div
                            className={
                              styles.secondaryText
                            }
                          >
                            {item.kontak}
                          </div>
                        </td>

                        <td>
                          <span
                            className={
                              styles.normalText
                            }
                          >
                            {item.lokasi}
                          </span>
                        </td>

                        <td>
                          <div
                            className={
                              item.unread
                                ? styles.unreadText
                                : styles.primaryText
                            }
                          >
                            {item.barang}
                          </div>

                          <div
                            className={
                              styles.secondaryText
                            }
                          >
                            {item.deskripsi}
                          </div>
                        </td>

                        <td
                          className={
                            styles.centerColumn
                          }
                        >
                          <span
                            className={`${styles.badge} ${
                              item.prioritas ===
                              "Tinggi"
                                ? styles.highBadge
                                : item.prioritas ===
                                    "Sedang"
                                  ? styles.mediumBadge
                                  : styles.lowBadge
                            }`}
                          >
                            {item.prioritas}
                          </span>
                        </td>

                        <td
                          className={
                            styles.centerColumn
                          }
                        >
                          <span
                            className={`${styles.badge} ${
                              item.status ===
                              "Selesai"
                                ? styles.successBadge
                                : item.status ===
                                    "Diproses"
                                  ? styles.processBadge
                                  : styles.pendingBadge
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>

                        <td>
                          <span
                            className={
                              styles.dateText
                            }
                          >
                            {item.tanggal}
                          </span>
                        </td>

                        <td
                          className={
                            styles.actionColumn
                          }
                        >
                          <div
                            className={
                              styles.actionButtons
                            }
                          >

                            <button
                              type="button"
                              title="Lihat detail"
                              onClick={() =>
                                openDetail(
                                  item.id
                                )
                              }
                              className={`${styles.actionButton} ${styles.viewButton}`}
                            >
                              <EyeIcon />
                            </button>

                            <button
                              type="button"
                              title="Hapus"
                              onClick={() =>
                                handleDelete(
                                  item.id
                                )
                              }
                              className={`${styles.actionButton} ${styles.deleteButton}`}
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
                      colSpan={8}
                      className={
                        styles.emptyState
                      }
                    >
                      Data pengaduan tidak
                      ditemukan.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

          {/* FOOTER */}

          <div className={styles.tableFooter}>

            <span
              className={
                styles.showingText
              }
            >
              Menampilkan{" "}
              {startNumber}–
              {endNumber} dari{" "}
              {sortedData.length}{" "}
              pengaduan
            </span>

            <div className={styles.pagination}>

              <button
                type="button"
                disabled={
                  safeCurrentPage === 1
                }
                onClick={() =>
                  setCurrentPage((page) =>
                    Math.max(1, page - 1)
                  )
                }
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
                onClick={() =>
                  setCurrentPage((page) =>
                    Math.min(
                      totalPages,
                      page + 1
                    )
                  )
                }
              >
                ›
              </button>

            </div>

          </div>

        </section>

      </section>

    </main>
  );
}