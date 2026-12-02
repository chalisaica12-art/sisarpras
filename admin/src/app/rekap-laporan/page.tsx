
"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import * as XLSX from "xlsx";
import { supabase } from "@/lib/supabase";
import styles from "./page.module.css";

/* =========================================================
   TYPE
========================================================= */

type SortField =
  | "bulan"
  | "total"
  | "pending"
  | "diverifikasi"
  | "diproses"
  | "selesai";

type SortDirection = "asc" | "desc";

type ReportRecord = {
  id: string | number;
  status: string | null;
  created_at: string;
};

type ArchiveRecord = {
  id: number;
  bulan_mulai: string;
  tahun: number;
  bulan: number;
  total_laporan: number;
  pending: number;
  diverifikasi: number;
  diproses: number;
  selesai: number;
};

type MonthlyReport = {
  id: string;
  bulan: string;
  bulanNumber: number;
  tahun: number;
  total: number;
  pending: number;
  diverifikasi: number;
  diproses: number;
  selesai: number;
  archived: boolean;
};

/* =========================================================
   CONSTANT
========================================================= */

const MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const START_YEAR = 2026;

/* =========================================================
   STATUS
========================================================= */

function normalizeStatus(status: string | null) {
  return String(status || "")
    .toLowerCase()
    .trim()
    .replace(/[_-]/g, " ")
    .replace(/\s+/g, " ");
}

function getStatusCategory(
  status: string | null
): "pending" | "diverifikasi" | "diproses" | "selesai" | null {
  const value = normalizeStatus(status);

  if (
    [
      "pending",
      "menunggu",
      "menunggu verifikasi",
      "menunggu konfirmasi",
      "baru",
      "diajukan",
      "draft",
    ].includes(value)
  ) {
    return "pending";
  }

  if (
    [
      "diverifikasi",
      "verified",
      "verifikasi",
      "disetujui",
      "diterima",
    ].includes(value)
  ) {
    return "diverifikasi";
  }

  if (
    [
      "diproses",
      "sedang diproses",
      "processing",
      "in progress",
      "dalam penanganan",
      "dalam proses",
    ].includes(value)
  ) {
    return "diproses";
  }

  if (
    [
      "selesai",
      "completed",
      "complete",
      "resolved",
      "ditangani",
    ].includes(value)
  ) {
    return "selesai";
  }

  return null;
}

/* =========================================================
   TANGGAL
========================================================= */

function getDateParts(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "numeric",
  }).formatToParts(date);

  const year = Number(
    parts.find((part) => part.type === "year")?.value
  );

  const month = Number(
    parts.find((part) => part.type === "month")?.value
  );

  if (!year || !month) return null;

  return { year, month };
}

/* =========================================================
   ICON
========================================================= */

function Icon({
  children,
  size = 18,
}: {
  children: ReactNode;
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
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function SearchIcon() {
  return (
    <Icon size={16}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </Icon>
  );
}

function FilterIcon() {
  return (
    <Icon size={16}>
      <path d="M4 6h16" />
      <path d="M7 12h10" />
      <path d="M10 18h4" />
    </Icon>
  );
}

function ChevronDownIcon() {
  return (
    <Icon size={14}>
      <path d="m6 9 6 6 6-6" />
    </Icon>
  );
}

function DownloadIcon() {
  return (
    <Icon size={18}>
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </Icon>
  );
}

/* =========================================================
   PAGE
========================================================= */

export default function RekapLaporanBulananPage() {
  const currentYear = new Date().getFullYear();

  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [archives, setArchives] = useState<ArchiveRecord[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedYear, setSelectedYear] = useState(
    String(currentYear)
  );

  const [selectedMonth, setSelectedMonth] = useState("Semua");
  const [search, setSearch] = useState("");

  const [sortField, setSortField] =
    useState<SortField>("bulan");

  const [sortDirection, setSortDirection] =
    useState<SortDirection>("asc");

  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  /* =======================================================
     FETCH DATA SUPABASE
  ======================================================= */

  async function fetchReports() {
    setLoading(true);
    setError("");

    try {
      const [
        { data: reportData, error: reportError },
        { data: archiveData, error: archiveError },
      ] = await Promise.all([
        supabase
          .from("pengaduan")
          .select("id, status, created_at")
          .order("created_at", { ascending: false }),

        supabase
          .from("arsip_rekap_bulanan")
          .select(
            "id, bulan_mulai, tahun, bulan, total_laporan, pending, diverifikasi, diproses, selesai"
          )
          .order("bulan_mulai", { ascending: false }),
      ]);

      if (reportError) throw reportError;
      if (archiveError) throw archiveError;

      setReports((reportData || []) as ReportRecord[]);
      setArchives((archiveData || []) as ArchiveRecord[]);
    } catch (err: unknown) {
      console.error("Gagal mengambil data rekap:", err);

      const errorData = err as {
        message?: string;
        details?: string;
        hint?: string;
        code?: string;
      };

      const message = [
        errorData.message,
        errorData.details,
        errorData.hint,
        errorData.code ? `Kode: ${errorData.code}` : "",
      ]
        .filter(Boolean)
        .join(" — ");

      setError(message || "Gagal mengambil data rekap.");

      setReports([]);
      setArchives([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchReports();
  }, []);

  /* =======================================================
     YEAR OPTIONS
  ======================================================= */

  const yearOptions = useMemo(() => {
    const lastYear = Math.max(currentYear, START_YEAR);
    const years: number[] = [];

    for (let year = lastYear; year >= START_YEAR; year--) {
      years.push(year);
    }

    return years;
  }, [currentYear]);

  /* =======================================================
     MONTHLY AGGREGATION
  ======================================================= */

  const monthlyData = useMemo(() => {
    const grouped = new Map<string, MonthlyReport>();

    // Menghitung laporan aktif.

    reports.forEach((report) => {
      if (!report.created_at) return;

      const date = getDateParts(report.created_at);
      if (!date) return;

      const { year, month } = date;
      const key = `${year}-${month}`;

      if (!grouped.has(key)) {
        grouped.set(key, {
          id: key,
          bulan: MONTHS[month - 1],
          bulanNumber: month,
          tahun: year,
          total: 0,
          pending: 0,
          diverifikasi: 0,
          diproses: 0,
          selesai: 0,
          archived: false,
        });
      }

      const item = grouped.get(key)!;

      item.total += 1;

      const category = getStatusCategory(report.status);

      if (category) {
        item[category] += 1;
      }
    });

    // Data arsip menjadi sumber utama bulan yang sudah diarsipkan.

    archives.forEach((archive) => {
      const key = `${archive.tahun}-${archive.bulan}`;

      grouped.set(key, {
        id: key,
        bulan: MONTHS[archive.bulan - 1],
        bulanNumber: archive.bulan,
        tahun: archive.tahun,
        total: archive.total_laporan,
        pending: archive.pending,
        diverifikasi: archive.diverifikasi,
        diproses: archive.diproses,
        selesai: archive.selesai,
        archived: true,
      });
    });

    // Jika tahun dipilih, tampilkan seluruh 12 bulan.

    if (selectedYear !== "Semua") {
      const year = Number(selectedYear);

      return MONTHS.map((month, index) => {
        const key = `${year}-${index + 1}`;

        return (
          grouped.get(key) || {
            id: key,
            bulan: month,
            bulanNumber: index + 1,
            tahun: year,
            total: 0,
            pending: 0,
            diverifikasi: 0,
            diproses: 0,
            selesai: 0,
            archived: false,
          }
        );
      });
    }

    return Array.from(grouped.values()).sort(
      (a, b) =>
        b.tahun - a.tahun ||
        a.bulanNumber - b.bulanNumber
    );
  }, [reports, archives, selectedYear]);

  /* =======================================================
     FILTER + SORT
  ======================================================= */

  const filteredData = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    const result = monthlyData.filter((item) => {
      const matchesMonth =
        selectedMonth === "Semua" ||
        item.bulan === selectedMonth;

      const matchesSearch =
        !keyword ||
        item.bulan.toLowerCase().includes(keyword) ||
        String(item.tahun).includes(keyword);

      return matchesMonth && matchesSearch;
    });

    result.sort((a, b) => {
      let comparison = 0;

      switch (sortField) {
        case "bulan":
          comparison =
            a.tahun !== b.tahun
              ? a.tahun - b.tahun
              : a.bulanNumber - b.bulanNumber;
          break;

        case "total":
          comparison = a.total - b.total;
          break;

        case "pending":
          comparison = a.pending - b.pending;
          break;

        case "diverifikasi":
          comparison = a.diverifikasi - b.diverifikasi;
          break;

        case "diproses":
          comparison = a.diproses - b.diproses;
          break;

        case "selesai":
          comparison = a.selesai - b.selesai;
          break;
      }

      return sortDirection === "asc"
        ? comparison
        : -comparison;
    });

    return result;
  }, [
    monthlyData,
    selectedMonth,
    search,
    sortField,
    sortDirection,
  ]);

  /* =======================================================
     SUMMARY
  ======================================================= */

  const summaryData = useMemo(() => {
    return filteredData.reduce(
      (acc, item) => {
        acc.total += item.total;
        acc.pending += item.pending;
        acc.diproses += item.diproses;
        acc.selesai += item.selesai;

        return acc;
      },
      {
        total: 0,
        pending: 0,
        diproses: 0,
        selesai: 0,
      }
    );
  }, [filteredData]);

  /* =======================================================
     PAGINATION
  ======================================================= */

  const totalPages = Math.max(
    1,
    Math.ceil(filteredData.length / entriesPerPage)
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const startIndex = (safeCurrentPage - 1) * entriesPerPage;

  const paginatedData = filteredData.slice(
    startIndex,
    startIndex + entriesPerPage
  );

  /* =======================================================
     SORT HANDLER
  ======================================================= */

  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDirection((previous) =>
        previous === "asc" ? "desc" : "asc"
      );
    } else {
      setSortField(field);
      setSortDirection("asc");
    }

    setCurrentPage(1);
  }

  /* =======================================================
     EXPORT EXCEL
  ======================================================= */

  function handleExport() {
    if (filteredData.length === 0) {
      alert("Tidak ada data untuk diekspor.");
      return;
    }

    const exportData = filteredData.map((item, index) => ({
      No: index + 1,
      Bulan: item.bulan,
      Tahun: item.tahun,
      "Total Laporan": item.total,
      Pending: item.pending,
      Diverifikasi: item.diverifikasi,
      Diproses: item.diproses,
      Selesai: item.selesai,
      Keterangan: item.archived ? "Arsip" : "Data aktif",
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);

    worksheet["!cols"] = [
      { wch: 7 },
      { wch: 16 },
      { wch: 10 },
      { wch: 17 },
      { wch: 12 },
      { wch: 16 },
      { wch: 12 },
      { wch: 12 },
      { wch: 15 },
    ];

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Rekap Bulanan"
    );

    const filename =
      selectedYear === "Semua"
        ? "Rekap-Laporan-SISARPRAS.xlsx"
        : `Rekap-Laporan-SISARPRAS-${selectedYear}.xlsx`;

    XLSX.writeFile(workbook, filename);
  }

  /* =======================================================
     RESET
  ======================================================= */

  function handleReset() {
    setSelectedYear(String(currentYear));
    setSelectedMonth("Semua");
    setSearch("");
    setSortField("bulan");
    setSortDirection("asc");
    setCurrentPage(1);
  }

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <main className={styles.page}>
      {/* HEADER */}

      <section className={styles.header}>
        <div>
          <h1>Rekap Laporan Bulanan</h1>

          <p>
            Rekapitulasi jumlah laporan kerusakan
            berdasarkan periode
          </p>
        </div>
      </section>

      <div className={styles.container}>
        {/* FILTER */}

        <section className={styles.filterCard}>
          <div className={styles.filterTitle}>
            <div className={styles.filterIcon}>
              <FilterIcon />
            </div>

            <div>
              <h2>Filter Rekap</h2>

              <p>
                Pilih tahun dan bulan yang ingin
                ditampilkan.
              </p>
            </div>
          </div>

          <div className={styles.filterControls}>
            <div className={styles.field}>
              <label>Tahun</label>

              <div className={styles.selectWrap}>
                <select
                  value={selectedYear}
                  onChange={(event) => {
                    setSelectedYear(event.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="Semua">Semua Tahun</option>

                  {yearOptions.map((year) => (
                    <option key={year} value={String(year)}>
                      {year}
                    </option>
                  ))}
                </select>

                <ChevronDownIcon />
              </div>
            </div>

            <div className={styles.field}>
              <label>Bulan</label>

              <div className={styles.selectWrap}>
                <select
                  value={selectedMonth}
                  onChange={(event) => {
                    setSelectedMonth(event.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="Semua">Semua Bulan</option>

                  {MONTHS.map((month) => (
                    <option key={month} value={month}>
                      {month}
                    </option>
                  ))}
                </select>

                <ChevronDownIcon />
              </div>
            </div>

            <button
              type="button"
              className={styles.resetButton}
              onClick={handleReset}
            >
              Reset
            </button>
          </div>
        </section>

        {/* INFORMASI ARSIP */}

        <div className={styles.archiveNotice}>
          <span className={styles.archiveNoticeIcon}>
            <span>i</span>
          </span>

          <p>
            Data rekap yang berusia lebih dari 5 tahun
            akan dihapus secara otomatis.
          </p>
        </div>

        {/* SUMMARY */}

        <section className={styles.summaryGrid}>
          <div className={styles.summaryCard}>
            <span className={styles.summaryLabel}>
              Total Laporan
            </span>

            <strong>
              {loading ? "..." : summaryData.total}
            </strong>

            <small>Laporan masuk</small>
          </div>

          <div className={styles.summaryCard}>
            <span className={styles.summaryLabel}>
              Pending
            </span>

            <strong>
              {loading ? "..." : summaryData.pending}
            </strong>

            <small>Menunggu tindakan</small>
          </div>

          <div className={styles.summaryCard}>
            <span className={styles.summaryLabel}>
              Sedang Diproses
            </span>

            <strong>
              {loading ? "..." : summaryData.diproses}
            </strong>

            <small>Dalam penanganan</small>
          </div>

          <div className={styles.summaryCard}>
            <span className={styles.summaryLabel}>
              Selesai
            </span>

            <strong>
              {loading ? "..." : summaryData.selesai}
            </strong>

            <small>Penanganan selesai</small>
          </div>
        </section>

        {/* TABLE CARD */}

        <section className={styles.tableCard}>
          <div className={styles.tableHeader}>
            <div>
              <h2>Rekapitulasi Laporan</h2>

              <p>
                Data jumlah laporan berdasarkan bulan.
              </p>
            </div>

            {/* EXPORT EXCEL */}

            <div className={styles.headerActions}>
              <button
                type="button"
                className={styles.exportButton}
                onClick={handleExport}
                disabled={loading || !!error}
              >
                <DownloadIcon />
                <span>Export</span>
              </button>
            </div>
          </div>

          {/* ERROR */}

          {error && (
            <div
              style={{
                padding: "18px 20px",
                color: "#b42318",
                background: "#fff1f0",
                fontSize: "12px",
              }}
            >
              <strong>Gagal memuat data:</strong> {error}

              <br />

              <button
                type="button"
                onClick={fetchReports}
                style={{
                  marginTop: "10px",
                  padding: "7px 12px",
                  cursor: "pointer",
                }}
              >
                Coba lagi
              </button>
            </div>
          )}

          {/* TABLE TOOLS */}

          <div className={styles.tableTools}>
            <div className={styles.searchBox}>
              <SearchIcon />

              <input
                type="text"
                placeholder="Cari bulan..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>

            <div className={styles.sortArea}>
              <label>Urutkan</label>

              <div className={styles.sortSelect}>
                <select
                  value={sortField}
                  onChange={(event) => {
                    setSortField(
                      event.target.value as SortField
                    );
                    setCurrentPage(1);
                  }}
                >
                  <option value="bulan">Bulan</option>
                  <option value="total">Total Laporan</option>
                  <option value="pending">Pending</option>
                  <option value="diverifikasi">Diverifikasi</option>
                  <option value="diproses">Diproses</option>
                  <option value="selesai">Selesai</option>
                </select>

                <button
                  type="button"
                  onClick={() =>
                    setSortDirection((previous) =>
                      previous === "asc" ? "desc" : "asc"
                    )
                  }
                >
                  {sortDirection === "asc" ? "A-Z" : "Z-A"}
                </button>
              </div>
            </div>

            <div className={styles.entries}>
              <span>Tampilkan</span>

              <select
                value={entriesPerPage}
                onChange={(event) => {
                  setEntriesPerPage(Number(event.target.value));
                  setCurrentPage(1);
                }}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>

              <span>entri</span>
            </div>
          </div>

          {/* TABLE */}

          <div className={styles.tableWrapper}>
            <table>
              <thead>
                <tr>
                  <th className={styles.numberColumn}>No</th>
                  <th>Bulan</th>
                  <th>Total Laporan</th>
                  <th>Pending</th>
                  <th>Diverifikasi</th>
                  <th>Diproses</th>
                  <th>Selesai</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className={styles.emptyTable}
                    >
                      Memuat data laporan...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td
                      colSpan={7}
                      className={styles.emptyTable}
                    >
                      Data belum dapat dimuat.
                    </td>
                  </tr>
                ) : paginatedData.length > 0 ? (
                  paginatedData.map((item, index) => (
                    <tr key={item.id}>
                      <td className={styles.numberColumn}>
                        {startIndex + index + 1}
                      </td>

                      <td>
                        <strong className={styles.monthName}>
                          {item.bulan}
                        </strong>

                        <small>
                          {item.tahun}
                          {item.archived ? " • Arsip" : ""}
                        </small>
                      </td>

                      <td>
                        <span className={styles.totalBadge}>
                          {item.total}
                        </span>
                      </td>

                      <td>
                        <span
                          className={
                            item.pending > 0
                              ? styles.pendingValue
                              : styles.zeroValue
                          }
                        >
                          {item.pending}
                        </span>
                      </td>

                      <td>
                        <span
                          className={
                            item.diverifikasi > 0
                              ? styles.verifiedValue
                              : styles.zeroValue
                          }
                        >
                          {item.diverifikasi}
                        </span>
                      </td>

                      <td>
                        <span
                          className={
                            item.diproses > 0
                              ? styles.processValue
                              : styles.zeroValue
                          }
                        >
                          {item.diproses}
                        </span>
                      </td>

                      <td>
                        <span
                          className={
                            item.selesai > 0
                              ? styles.completeValue
                              : styles.zeroValue
                          }
                        >
                          {item.selesai}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className={styles.emptyTable}
                    >
                      Tidak ada data laporan yang sesuai
                      dengan filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}

          <div className={styles.tableFooter}>
            <span>
              Menampilkan{" "}
              {filteredData.length === 0
                ? 0
                : startIndex + 1}{" "}
              sampai{" "}
              {Math.min(
                startIndex + entriesPerPage,
                filteredData.length
              )}{" "}
              dari {filteredData.length} entri
            </span>

            <div className={styles.pagination}>
              <button
                type="button"
                disabled={safeCurrentPage === 1}
                onClick={() =>
                  setCurrentPage((previous) =>
                    Math.max(1, previous - 1)
                  )
                }
              >
                ‹
              </button>

              {Array.from(
                { length: totalPages },
                (_, index) => index + 1
              ).map((page) => (
                <button
                  key={page}
                  type="button"
                  className={
                    page === safeCurrentPage
                      ? styles.activePage
                      : ""
                  }
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ))}

              <button
                type="button"
                disabled={safeCurrentPage === totalPages}
                onClick={() =>
                  setCurrentPage((previous) =>
                    Math.min(totalPages, previous + 1)
                  )
                }
              >
                ›
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
