
"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";
import styles from "./page.module.css";

/* =========================
   TYPES
========================= */

type BarangRow = {
  id: string | number;
  nama_barang?: string | null;
  kode_barang?: string | null;
  jumlah?: number | null;
  jumlah_baik?: number | null;
  jumlah_rusak_ringan?: number | null;
  jumlah_rusak_berat?: number | null;
  kondisi?: string | null;
  lokasi?: string | null;
  asal_perolehan?: string | null;
  tahun_pembelian?: string | number | null;
  is_active?: boolean;
};

type PengaduanRow = {
  id: string | number;
  nomor?: string | null;
  status?: string | null;
  created_at?: string | null;
};

type ChartItem = {
  name: string;
  value: number;
  color: string;
};

type MonthlyReport = {
  period: string;
  months: string[];
  values: number[];
};

/* =========================
   COLORS
========================= */

const COLORS = [
  "#2878e8",
  "#20a565",
  "#f2c313",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
  "#f97316",
  "#64748b",
  "#ec4899",
  "#14b8a6",
];

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

/* =========================
   ICON
========================= */

function Icon({
  children,
  size = 20,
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

function BoxIcon() {
  return (
    <Icon>
      <path d="m21 8-9-5-9 5 9 5 9-5Z" />
      <path d="m3 8 9 5 9-5" />
      <path d="M3 8v8l9 5 9-5V8" />
      <path d="M12 13v8" />
    </Icon>
  );
}

function CheckIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 2.5 2.5L16 9" />
    </Icon>
  );
}

function WarningIcon() {
  return (
    <Icon>
      <path d="M10.3 3.8 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.8a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </Icon>
  );
}

function AlertIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9l6 6" />
      <path d="m15 9-6 6" />
    </Icon>
  );
}

function ChevronIcon({
  direction = "right",
}: {
  direction?: "left" | "right";
}) {
  return (
    <Icon size={16}>
      {direction === "left" && (
        <path d="m15 18-6-6 6-6" />
      )}

      {direction === "right" && (
        <path d="m9 18 6-6-6-6" />
      )}
    </Icon>
  );
}

/* =========================
   HELPER DATA
========================= */

function safeNumber(value: unknown): number {
  const number = Number(value ?? 0);

  return Number.isFinite(number)
    ? Math.max(0, number)
    : 0;
}

function getBarangCondition(item: BarangRow) {
  const baik = safeNumber(
    item.jumlah_baik ??
      (item.kondisi === "Baik" ? item.jumlah : 0)
  );

  const ringan = safeNumber(
    item.jumlah_rusak_ringan ??
      (item.kondisi === "Rusak Ringan" ? item.jumlah : 0)
  );

  const berat = safeNumber(
    item.jumlah_rusak_berat ??
      (item.kondisi === "Rusak Berat" ? item.jumlah : 0)
  );

  return {
    baik,
    ringan,
    berat,
    total:
      safeNumber(item.jumlah) ||
      baik + ringan + berat,
  };
}

/* =========================
   GROUP DATA
========================= */

function groupBarang(
  barang: BarangRow[],
  getName: (item: BarangRow) => string,
  limit = 5
): ChartItem[] {
  const grouped = new Map<string, number>();

  barang.forEach((item) => {
    const name =
      getName(item).trim() || "Tidak diketahui";

    const quantity = getBarangCondition(item).total;

    if (quantity <= 0) return;

    grouped.set(
      name,
      (grouped.get(name) ?? 0) + quantity
    );
  });

  const sorted = Array.from(grouped.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const visible = sorted.slice(0, limit);
  const remaining = sorted.slice(limit);

  const result: ChartItem[] = visible.map(
    (item, index) => ({
      ...item,
      color: COLORS[index % COLORS.length],
    })
  );

  const otherTotal = remaining.reduce(
    (total, item) => total + item.value,
    0
  );

  if (otherTotal > 0) {
    result.push({
      name: "Lainnya",
      value: otherTotal,
      color: "#9ca3af",
    });
  }

  return result;
}

/* =========================
   DONUT HELPER
========================= */

function getDonutBackground(items: ChartItem[]) {
  const total = items.reduce(
    (sum, item) => sum + item.value,
    0
  );

  if (total <= 0) {
    return "conic-gradient(#e5e7eb 0deg 360deg)";
  }

  let currentDegree = 0;

  const segments = items.map((item) => {
    const start = currentDegree;

    currentDegree +=
      (item.value / total) * 360;

    return `${item.color} ${start}deg ${currentDegree}deg`;
  });

  return `conic-gradient(${segments.join(", ")})`;
}

function getPercentage(value: number, total: number) {
  if (total <= 0) return 0;

  return Number(((value / total) * 100).toFixed(1));
}

/* =========================
   DONUT COMPONENT
========================= */

function DonutChart({
  items,
  total,
  label,
}: {
  items: ChartItem[];
  total: number;
  label: string;
}) {
  return (
    <div className={styles.donutArea}>
      <div
        className={styles.donut}
        style={{
          background: getDonutBackground(items),
        }}
      >
        <div className={styles.donutInner}>
          <strong>
            {total.toLocaleString("id-ID")}
          </strong>
          <span>{label}</span>
        </div>
      </div>

      <div className={styles.legend}>
        {items.length > 0 ? (
          items.map((item) => (
            <div key={item.name}>
              <span
                className={styles.legendDot}
                style={{
                  backgroundColor: item.color,
                }}
              />

              <span>{item.name}</span>

              <strong>
                {getPercentage(item.value, total)}%
              </strong>
            </div>
          ))
        ) : (
          <div>
            <span
              className={styles.legendDot}
              style={{ backgroundColor: "#9ca3af" }}
            />
            <span>Belum ada data</span>
            <strong>0%</strong>
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================
   DASHBOARD
========================= */

export default function DashboardPage() {
  const [barangData, setBarangData] =
    useState<BarangRow[]>([]);

  const [pengaduanData, setPengaduanData] =
    useState<PengaduanRow[]>([]);

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const [reportPage, setReportPage] = useState(0);

  /* =========================
     LOAD DATA SUPABASE
  ========================= */

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      const [barangResult, pengaduanResult] =
        await Promise.all([
          supabase
            .from("barang")
            .select("*")
            .eq("is_active", true),

          supabase
            .from("pengaduan")
            .select("*")
            .order("created_at", { ascending: true }),
        ]);

      if (!active) return;

      const errors: string[] = [];

      if (barangResult.error) {
        errors.push(
          `Data barang: ${barangResult.error.message}`
        );
      }

      if (pengaduanResult.error) {
        errors.push(
          `Data pengaduan: ${pengaduanResult.error.message}`
        );
      }

      if (!barangResult.error) {
        setBarangData(
          (barangResult.data ?? []) as BarangRow[]
        );
      }

      if (!pengaduanResult.error) {
        setPengaduanData(
          (pengaduanResult.data ?? []) as PengaduanRow[]
        );
      }

      setErrorMessage(errors.join(" | "));
      setLoading(false);
    }

    loadDashboard();

    /* REALTIME BARANG DAN PENGADUAN */

    const channel = supabase
      .channel("dashboard-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "barang",
        },
        () => {
          loadDashboard();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pengaduan",
        },
        () => {
          loadDashboard();
        }
      )
      .subscribe();

    /* CADANGAN REFRESH */

    const refreshInterval = window.setInterval(
      () => {
        loadDashboard();
      },
      15000
    );

    return () => {
      active = false;

      window.clearInterval(refreshInterval);

      supabase.removeChannel(channel);
    };
  }, []);

  /* =========================
     STATISTIK BARANG
  ========================= */

  const statistics = useMemo(() => {
    return barangData.reduce(
      (result, item) => {
        const condition = getBarangCondition(item);

        result.total += condition.total;
        result.baik += condition.baik;
        result.ringan += condition.ringan;
        result.berat += condition.berat;

        return result;
      },
      {
        total: 0,
        baik: 0,
        ringan: 0,
        berat: 0,
      }
    );
  }, [barangData]);

  const persentaseBaik = getPercentage(
    statistics.baik,
    statistics.total
  );

  /* =========================
     GRAFIK KONDISI
  ========================= */

  const conditionChart = useMemo(
    () => [
      {
        name: "Baik",
        value: statistics.baik,
        color: "#20bd69",
      },
      {
        name: "Rusak Ringan",
        value: statistics.ringan,
        color: "#f2c313",
      },
      {
        name: "Rusak Berat",
        value: statistics.berat,
        color: "#ef4444",
      },
    ].filter((item) => item.value > 0),
    [statistics]
  );

  /* =========================
     GRAFIK PEROLEHAN
  ========================= */

  const acquisitionChart = useMemo(
    () =>
      groupBarang(
        barangData,
        (item) => item.asal_perolehan || "Lainnya"
      ),
    [barangData]
  );

  /* =========================
     GRAFIK TAHUN PEMBELIAN
  ========================= */

  const purchaseYearChart = useMemo(
    () =>
      groupBarang(
        barangData,
        (item) =>
          String(item.tahun_pembelian ?? "").trim() ||
          "Tidak diketahui"
      ),
    [barangData]
  );

  /* =========================
     GRAFIK RUANGAN
  ========================= */

  const roomChart = useMemo(
    () =>
      groupBarang(
        barangData,
        (item) => item.lokasi || "Tidak diketahui"
      ),
    [barangData]
  );

  /* =========================
     REKAP LAPORAN BULANAN
  ========================= */

  const monthlyData = useMemo(() => {
    const validReports = pengaduanData.filter(
      (item) =>
        item.status !== "Draft" &&
        item.created_at &&
        !Number.isNaN(
          new Date(item.created_at).getTime()
        )
    );

    const currentYear = new Date().getFullYear();

    const years = new Set<number>([currentYear]);

    validReports.forEach((item) => {
      const date = new Date(item.created_at!);
      years.add(date.getFullYear());
    });

    const sortedYears = Array.from(years).sort(
      (a, b) => a - b
    );

    const periods: MonthlyReport[] = [];

    sortedYears.forEach((year) => {
      for (let half = 0; half < 2; half++) {
        const startMonth = half * 6;

        const values = Array(6).fill(0);

        validReports.forEach((item) => {
          const date = new Date(item.created_at!);

          if (
            date.getFullYear() === year &&
            Math.floor(date.getMonth() / 6) === half
          ) {
            values[date.getMonth() - startMonth]++;
          }
        });

        periods.push({
          period:
            half === 0
              ? `Jan - Jun ${year}`
              : `Jul - Des ${year}`,
          months: MONTHS.slice(
            startMonth,
            startMonth + 6
          ),
          values,
        });
      }
    });

    return periods;
  }, [pengaduanData]);

  /* =========================
     PERIODE AKTIF
  ========================= */

  const safeReportPage = Math.min(
    reportPage,
    Math.max(0, monthlyData.length - 1)
  );

  const currentReport = monthlyData[safeReportPage];

  const maxValue = Math.max(
    5,
    Math.ceil(
      Math.max(...(currentReport?.values ?? [0])) / 5
    ) * 5
  );

  /* =========================
     GRAFIK GARIS
  ========================= */

  const chartWidth = 600;
  const chartHeight = 220;

  const horizontalPadding = 8;

  const usableWidth =
    chartWidth - horizontalPadding * 2;

  const usableHeight = 190;

  const points = (currentReport?.values ?? []).map(
    (value, index) => {
      const x =
        horizontalPadding +
        (index / 5) * usableWidth;

      const y =
        usableHeight -
        (value / maxValue) * usableHeight +
        5;

      return { x, y };
    }
  );

  const polylinePoints = points
    .map((point) => `${point.x},${point.y}`)
    .join(" ");

  const axisLabels = [
    maxValue,
    Math.round(maxValue * 0.75),
    Math.round(maxValue * 0.5),
    Math.round(maxValue * 0.25),
    0,
  ];

  /* =========================
     RENDER
  ========================= */

  return (
    <div className={styles.dashboard}>

      {/* HEADER */}

      <section className={styles.topArea}>
        <header className={styles.header}>
          <div className={styles.headerText}>
            <h1>Dasbor</h1>

            <p className={styles.subtitle}>
              Ringkasan kondisi sarana dan prasarana sekolah
            </p>
          </div>
        </header>
      </section>

      {/* ERROR */}

      {errorMessage && (
        <div
          role="alert"
          style={{
            marginBottom: 16,
            padding: "12px 16px",
            borderRadius: 9,
            background: "#fff0f0",
            color: "#c62828",
            fontSize: 12,
          }}
        >
          Gagal memuat sebagian data: {errorMessage}
        </div>
      )}

      {/* STATISTIK */}

      <section className={styles.statsGrid}>

        <div className={`${styles.statCard} ${styles.blueCard}`}>
          <div className={styles.statTop}>
            <span className={styles.statLabel}>
              Total Barang
            </span>

            <div className={`${styles.statIcon} ${styles.blueIcon}`}>
              <BoxIcon />
            </div>
          </div>

          <h2>
            {loading
              ? "..."
              : statistics.total.toLocaleString("id-ID")}
          </h2>

          <p className={styles.statInfo}>
            Total seluruh sarana yang tercatat
          </p>
        </div>

        <div className={`${styles.statCard} ${styles.greenCard}`}>
          <div className={styles.statTop}>
            <span className={styles.statLabel}>
              Kondisi Baik
            </span>

            <div className={`${styles.statIcon} ${styles.greenIcon}`}>
              <CheckIcon />
            </div>
          </div>

          <h2>
            {loading
              ? "..."
              : statistics.baik.toLocaleString("id-ID")}
          </h2>

          <p className={styles.statInfo}>
            {persentaseBaik}% dari total barang
          </p>
        </div>

        <div className={`${styles.statCard} ${styles.yellowCard}`}>
          <div className={styles.statTop}>
            <span className={styles.statLabel}>
              Rusak Ringan
            </span>

            <div className={`${styles.statIcon} ${styles.yellowIcon}`}>
              <WarningIcon />
            </div>
          </div>

          <h2>
            {loading
              ? "..."
              : statistics.ringan.toLocaleString("id-ID")}
          </h2>

          <p className={styles.statInfo}>
            Perlu pemeliharaan berkala
          </p>
        </div>

        <div className={`${styles.statCard} ${styles.redCard}`}>
          <div className={styles.statTop}>
            <span className={styles.statLabel}>
              Rusak Berat
            </span>

            <div className={`${styles.statIcon} ${styles.redIcon}`}>
              <AlertIcon />
            </div>
          </div>

          <h2>
            {loading
              ? "..."
              : statistics.berat.toLocaleString("id-ID")}
          </h2>

          <p className={styles.statInfo}>
            Perlu penanganan lebih lanjut
          </p>
        </div>

      </section>

      {/* GRAFIK BARIS 1 */}

      <section className={styles.chartGrid}>

        {/* KONDISI */}

        <div className={styles.chartCard}>
          <div className={styles.cardHeader}>
            <h3>
              Grafik Barang Berdasarkan Kondisi
            </h3>
          </div>

          <DonutChart
            items={conditionChart}
            total={statistics.total}
            label="Barang"
          />
        </div>

        {/* PEROLEHAN */}

        <div className={styles.chartCard}>
          <div className={styles.cardHeader}>
            <h3>
              Grafik Jumlah Barang Berdasarkan Perolehan
            </h3>
          </div>

          <DonutChart
            items={acquisitionChart}
            total={statistics.total}
            label="Barang"
          />
        </div>

      </section>

      {/* GRAFIK BARIS 2 */}

      <section className={styles.chartGrid}>

        {/* TAHUN PEMBELIAN */}

        <div className={styles.chartCard}>
          <div className={styles.cardHeader}>
            <h3>
              Grafik Jumlah Barang Berdasarkan Tahun Pembelian
            </h3>
          </div>

          <DonutChart
            items={purchaseYearChart}
            total={statistics.total}
            label="Barang"
          />
        </div>

        {/* RUANGAN */}

        <div className={styles.chartCard}>
          <div className={styles.cardHeader}>
            <h3>
              Grafik Jumlah Barang Berdasarkan Ruangan
            </h3>
          </div>

          <DonutChart
            items={roomChart}
            total={statistics.total}
            label="Barang"
          />
        </div>

      </section>

      {/* REKAP LAPORAN BULANAN */}

      <section className={styles.reportCard}>

        <div className={styles.reportHeader}>

          <div>
            <h3>Rekap Laporan Bulanan</h3>

            <p>
              Jumlah laporan kerusakan yang masuk setiap bulan
            </p>
          </div>

          {/* NAVIGASI PERIODE */}

          <div className={styles.reportNavigation}>

            <button
              type="button"
              className={styles.reportArrow}
              disabled={
                loading || safeReportPage === 0
              }
              onClick={() =>
                setReportPage((prev) =>
                  Math.max(prev - 1, 0)
                )
              }
              aria-label="Periode sebelumnya"
            >
              <ChevronIcon direction="left" />
            </button>

            <div className={styles.reportPeriod}>
              {loading
                ? "Memuat..."
                : currentReport?.period ?? "Belum ada data"}
            </div>

            <button
              type="button"
              className={styles.reportArrow}
              disabled={
                loading ||
                safeReportPage >= monthlyData.length - 1
              }
              onClick={() =>
                setReportPage((prev) =>
                  Math.min(
                    prev + 1,
                    monthlyData.length - 1
                  )
                )
              }
              aria-label="Periode berikutnya"
            >
              <ChevronIcon direction="right" />
            </button>

          </div>
        </div>

        {/* GRAFIK GARIS */}

        <div className={styles.lineChart}>

          <div className={styles.yAxis}>
            {axisLabels.map((value, index) => (
              <span key={index}>{value}</span>
            ))}
          </div>

          <div className={styles.chartBody}>

            <div className={styles.gridLines}>
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>

            <svg
              className={styles.lineSvg}
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              preserveAspectRatio="none"
            >

              {points.length > 0 && (
                <>
                  <polyline
                    points={polylinePoints}
                    fill="none"
                    stroke="#243b7a"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {points.map((point, index) => (
                    <circle
                      key={`${currentReport?.period}-${index}`}
                      cx={point.x}
                      cy={point.y}
                      r="5"
                      fill="#243b7a"
                    />
                  ))}
                </>
              )}

            </svg>

            <div className={styles.monthLabels}>
              {(currentReport?.months ?? MONTHS.slice(0, 6)).map(
                (month) => (
                  <span key={month}>{month}</span>
                )
              )}
            </div>

          </div>
        </div>

        {!loading && pengaduanData.length === 0 && (
          <p
            style={{
              textAlign: "center",
              color: "#9aa1b0",
              fontSize: 11,
              marginTop: 8,
            }}
          >
            Belum ada laporan yang tercatat.
          </p>
        )}

      </section>

    </div>
  );
}
