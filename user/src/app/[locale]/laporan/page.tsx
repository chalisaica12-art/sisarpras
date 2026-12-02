"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import styles from "./page.module.css";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { supabase } from "../../../lib/supabase";

/* =========================
   ICONS
========================= */

function SearchIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

function LocationIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m5 12 4 4L19 6" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

function ImageIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="m21 15-5-5L5 21" />
    </svg>
  );
}

/* =========================
   TYPES
========================= */

type Language = "id" | "en";

type BilingualText = {
  id: string;
  en: string;
};

type ReportStatus =
  | "All"
  | "Submitted"
  | "Verified"
  | "Processed"
  | "Completed";

type Report = {
  id: string;
  date: string;

  title: BilingualText;
  location: BilingualText;
  description: BilingualText;

  status: ReportStatus;
  image?: string;
  localOnly?: boolean;
};

/* =========================
   STATUS MAPPING
========================= */

function mapDatabaseStatus(status: string): ReportStatus {
  // Normalisasi status dari admin agar variasi ejaan/kapitalisasi
  // tetap tampil dengan status yang benar di sisi pelapor.
  const normalized = (status ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

  switch (normalized) {
    case "draft":
      return "Submitted";
    case "pending":
    case "terkirim":
    case "submitted":
      return "Submitted";
    case "verified":
    case "verifikasi":
    case "diverifikasi":
    case "terverifikasi":
      return "Verified";
    case "diproses":
    case "processed":
      return "Processed";
    case "selesai":
    case "completed":
      return "Completed";
    default:
      return "Submitted";
  }
}

function formatReportDate(date: string, locale: string) {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  return parsedDate.toLocaleDateString(
    locale === "id" ? "id-ID" : "en-US",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );
}

/* =========================
   PAGE
========================= */

export default function ReportsPage() {
  const locale = useLocale();
  const t = useTranslations("Reports");
  const tn = useTranslations("ReportNotifications");

  const language: Language =
    locale === "id" ? "id" : "en";

  const [activeTab, setActiveTab] =
    useState<ReportStatus>("All");

  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const reportsPerPage = 5;
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function loadReports(
    userOverride?: { id: string } | null,
    authProvided = false
  ) {
    setLoading(true);

    try {
      let user: { id: string } | null = null;

      if (authProvided) {
        user = userOverride ?? null;
      } else {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) {
          console.error("Gagal memeriksa sesi login:", sessionError);
        }

        user = session?.user ? { id: session.user.id } : null;
      }

      const hiddenIds: string[] = (() => {
        try {
          return JSON.parse(
            localStorage.getItem("sisarpras-hidden-user-reports") || "[]"
          );
        } catch {
          return [];
        }
      })();

      // Laporan pelapor tanpa login hanya tersedia di browser tempat laporan dikirim.
      let anonymousReports: Report[] = [];

      try {
        const savedAnonymousReports = JSON.parse(
          localStorage.getItem("sisarpras-anonymous-reports") || "[]"
        );

        const savedItems = Array.isArray(savedAnonymousReports)
          ? savedAnonymousReports
          : [];

        anonymousReports = await Promise.all(
          savedItems.map(async (item: any) => {
            const reportNumber = String(item.nomor || item.id || "");
            let latestStatus = item.status || "Pending";

            if (reportNumber) {
              try {
                const { data: statusData, error: statusError } =
                  await supabase.rpc("get_public_report_status", {
                    p_nomor: reportNumber,
                  });

                const statusRow = Array.isArray(statusData)
                  ? statusData[0]
                  : statusData;

                if (!statusError && statusRow?.status) {
                  latestStatus = statusRow.status;
                  item.status = statusRow.status;
                  item.updated_at = statusRow.updated_at || item.updated_at;
                } else if (statusError) {
                  console.warn(
                    "Status laporan anonim belum dapat disinkronkan:",
                    statusError.message
                  );
                }
              } catch (statusError) {
                console.warn("Gagal memperbarui status laporan anonim:", statusError);
              }
            }

            return {
              id: reportNumber,
              date: formatReportDate(item.created_at || new Date().toISOString(), locale),
              title: {
                id: item.barang || "Laporan kerusakan",
                en: item.barang || "Damage report",
              },
              location: {
                id: item.lokasi || "Lokasi belum diisi",
                en: item.lokasi || "Location not entered",
              },
              description: {
                id: item.deskripsi || "-",
                en: item.deskripsi || "-",
              },
              status: mapDatabaseStatus(latestStatus),
              image: item.foto_url || undefined,
              localOnly: true,
            };
          })
        );

        localStorage.setItem(
          "sisarpras-anonymous-reports",
          JSON.stringify(savedItems)
        );
      } catch (localError) {
        console.error("Gagal membaca laporan lokal:", localError);
      }

      let databaseReports: Report[] = [];

      // Laporan akun login hanya diambil berdasarkan user_id pemiliknya.
      if (user) {
        const { data, error } = await supabase
          .from("pengaduan")
          .select(
            "id, nomor, lokasi, barang, deskripsi, status, foto_url, created_at, user_id"
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (error) {
          console.error("Gagal mengambil daftar laporan:", error);
        } else {
          databaseReports = (data ?? [])
            .filter((item) => item.status !== "Draft")
            .map((item) => ({
              id: item.nomor || `LAP-${item.id}`,
              date: formatReportDate(item.created_at, locale),
              title: {
                id: item.barang || "Laporan kerusakan",
                en: item.barang || "Damage report",
              },
              location: {
                id: item.lokasi || "Lokasi belum diisi",
                en: item.lokasi || "Location not entered",
              },
              description: {
                id: item.deskripsi || "-",
                en: item.deskripsi || "-",
              },
              status: mapDatabaseStatus(item.status),
              image: item.foto_url || undefined,
            }));
        }
      }

      // Gabungkan laporan akun dan laporan anonim yang tersimpan pada browser.
      const combinedReports = [
        ...anonymousReports,
        ...databaseReports,
      ].filter((report) => !hiddenIds.includes(report.id));

      const uniqueReports = Array.from(
        new Map(combinedReports.map((report) => [report.id, report])).values()
      );

      setReports(uniqueReports);
    } catch (error) {
      console.error("Terjadi kesalahan saat memuat daftar laporan:", error);
      setReports([]);
    } finally {
      setLoading(false);
    }
  }

  function hideReportFromUserList(reportId: string) {
    setConfirmDeleteId(reportId);
  }

  function confirmHideReportFromUserList() {
    if (!confirmDeleteId) return;
    const reportId = confirmDeleteId;
    setConfirmDeleteId(null);

    try {
      const hiddenIds: string[] = JSON.parse(
        localStorage.getItem("sisarpras-hidden-user-reports") || "[]"
      );

      if (!hiddenIds.includes(reportId)) {
        hiddenIds.push(reportId);
      }

      localStorage.setItem(
        "sisarpras-hidden-user-reports",
        JSON.stringify(hiddenIds)
      );

      setReports((current) =>
        current.filter((report) => report.id !== reportId)
      );

      setNotification({
        message: tn("removed"),
        type: "success",
      });
    } catch (error) {
      console.error("Gagal menyembunyikan laporan:", error);
      setNotification({
        message: tn("removeFailed"),
        type: "error",
      });
    }
  }

  useEffect(() => {
    if (!notification) return;

    const timeoutId = window.setTimeout(() => {
      setNotification(null);
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, [notification]);

  useEffect(() => {
    void loadReports();

    const channel = supabase
      .channel("user-pengaduan-list")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pengaduan",
        },
        () => {
          void loadReports();
        }
      )
      .subscribe();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void loadReports(session?.user ? { id: session.user.id } : null, true);
    });

    const refreshOnFocus = () => {
      if (document.visibilityState === "visible") {
        void loadReports();
      }
    };

    window.addEventListener("focus", refreshOnFocus);
    document.addEventListener("visibilitychange", refreshOnFocus);

    return () => {
      window.removeEventListener("focus", refreshOnFocus);
      document.removeEventListener("visibilitychange", refreshOnFocus);
      supabase.removeChannel(channel);
      subscription.unsubscribe();
    };
  }, [locale]);

  const tabs: {
    label: ReportStatus;
    count: number;
  }[] = [
    {
      label: "All",
      count: reports.length,
    },
    {
      label: "Submitted",
      count: reports.filter(
        (report) => report.status === "Submitted"
      ).length,
    },
    {
      label: "Verified",
      count: reports.filter(
        (report) => report.status === "Verified"
      ).length,
    },
    {
      label: "Processed",
      count: reports.filter(
        (report) => report.status === "Processed"
      ).length,
    },
    {
      label: "Completed",
      count: reports.filter(
        (report) => report.status === "Completed"
      ).length,
    },
  ];

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const matchesTab =
        activeTab === "All" ||
        report.status === activeTab;

      const keyword = search
        .toLowerCase()
        .trim();

      const title =
        report.title[language].toLowerCase();

      const location =
        report.location[language].toLowerCase();

      const matchesSearch =
        report.id
          .toLowerCase()
          .includes(keyword) ||
        title.includes(keyword) ||
        location.includes(keyword);

      return matchesTab && matchesSearch;
    });
  }, [activeTab, search, language, reports]);

  // Kembali ke halaman pertama saat filter atau pencarian berubah.
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredReports.length / reportsPerPage)
  );

  const paginatedReports = filteredReports.slice(
    (currentPage - 1) * reportsPerPage,
    currentPage * reportsPerPage
  );

  const firstReportNumber =
    filteredReports.length === 0
      ? 0
      : (currentPage - 1) * reportsPerPage + 1;

  const lastReportNumber = Math.min(
    currentPage * reportsPerPage,
    filteredReports.length
  );

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  function getTabLabel(status: ReportStatus) {
    switch (status) {
      case "All":
        return t("all");

      case "Submitted":
        return t("submitted");

      case "Verified":
        return t("verified");

      case "Processed":
        return t("processed");

      case "Completed":
        return t("completed");

      default:
        return status;
    }
  }

  return (
    <main className={styles.page}>
      <Navbar />

      {notification && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: "fixed",
            top: 24,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 9999,
            width: "min(390px, calc(100vw - 28px))",
            minHeight: 52,
            boxSizing: "border-box",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: "12px 16px",
            borderRadius: 14,
            background: notification.type === "success" ? "#dcfce7" : "#fee2e2",
            border: `1px solid ${
              notification.type === "success" ? "#86efac" : "#fca5a5"
            }`,
            color: notification.type === "success" ? "#166534" : "#991b1b",
            boxShadow: "0 12px 32px rgba(15, 23, 42, 0.14)",
            fontSize: 14,
            lineHeight: 1.45,
            fontWeight: 600,
          }}
        >
          <span>{notification.message}</span>
          <button
            type="button"
            aria-label={tn("close")}
            onClick={() => setNotification(null)}
            style={{
              border: 0,
              background: "transparent",
              color: "inherit",
              fontSize: 20,
              lineHeight: 1,
              fontWeight: 700,
              cursor: "pointer",
              padding: "0 2px",
              flexShrink: 0,
            }}
          >
            ×
          </button>
        </div>
      )}

      {confirmDeleteId && (
        <div
          role="presentation"
          onClick={() => setConfirmDeleteId(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10000,
            background: "rgba(15, 23, 42, 0.36)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-report-title"
            aria-describedby="delete-report-description"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "min(420px, 100%)",
              boxSizing: "border-box",
              padding: "22px 24px",
              borderRadius: 16,
              background: "#ffffff",
              border: "1px solid #fecaca",
              boxShadow: "0 18px 48px rgba(15, 23, 42, 0.22)",
              color: "#1e293b",
            }}
          >
            <h2
              id="delete-report-title"
              style={{ margin: "0 0 10px", fontSize: 18, fontWeight: 700 }}
            >
              {t("removeFromList")}?
            </h2>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                marginTop: 22,
              }}
            >
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                style={{
                  height: 36,
                  padding: "0 15px",
                  border: "1px solid #dbe2ee",
                  borderRadius: 8,
                  background: "#f8fafc",
                  color: "#334155",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {tn("cancel")}
              </button>
              <button
                type="button"
                onClick={confirmHideReportFromUserList}
                style={{
                  height: 36,
                  padding: "0 15px",
                  border: "1px solid #fca5a5",
                  borderRadius: 8,
                  background: "#fff1f2",
                  color: "#b42318",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {t("removeFromList")}
              </button>
            </div>
          </section>
        </div>
      )}

      <div className={styles.container}>

        {/* =========================
            PAGE HEADER
        ========================= */}

        <section className={styles.pageHeader}>
          <h1>{t("title")}</h1>

          <p>{t("subtitle")}</p>
        </section>

        {/* =========================
            SEARCH
        ========================= */}

        <section className={styles.searchBox}>
          <div className={styles.searchInput}>
            <SearchIcon />

            <input
              type="text"
              placeholder={t("searchPlaceholder")}
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
            />
          </div>

          <Link
            href={`/${locale}/lapor`}
            className={styles.newReportButton}
          >
            <PlusIcon />
            {t("newReport")}
          </Link>
        </section>

        {/* =========================
            TABS
        ========================= */}

        <section className={styles.tabs}>
          {tabs.map((tab) => (
            <button
              key={tab.label}
              type="button"
              className={`${styles.tab} ${
                activeTab === tab.label
                  ? styles.activeTab
                  : ""
              }`}
              onClick={() =>
                setActiveTab(tab.label)
              }
            >
              <span>
                {getTabLabel(tab.label)}
              </span>

              {tab.count !== undefined && (
                <span
                  className={`${styles.tabCount} ${
                    activeTab === tab.label
                      ? styles.activeTabCount
                      : ""
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </section>

        {/* =========================
            REPORT LIST
        ========================= */}

        <section className={styles.reportList}>
          {loading ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>
                <ClockIcon />
              </div>
              <h3>{tn("loadingTitle")}</h3>
              <p>{tn("loadingDescription")}</p>
            </div>
          ) : filteredReports.length > 0 ? (
            paginatedReports.map((report) => (
              <ReportCard
                key={`${report.id}-${report.date}-${report.status}`}
                report={report}
                locale={locale}
                language={language}
                onHide={hideReportFromUserList}
              />
            ))
          ) : (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>
                <SearchIcon />
              </div>

              <h3>{t("emptyTitle")}</h3>

              <p>{t("emptyDescription")}</p>
            </div>
          )}
        </section>

        {/* =========================
            BOTTOM
        ========================= */}

        {filteredReports.length > 0 && (
          <div className={styles.bottomArea}>
            <p>
              {t("showing")}{" "}
              {firstReportNumber}-{lastReportNumber}{" "}
              {t("from")}{" "}
              {filteredReports.length}{" "}
              {t("reports")}
            </p>

            <div className={styles.pagination}>
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() =>
                  setCurrentPage((page) => Math.max(1, page - 1))
                }
              >
                {t("previous")}
              </button>

              {Array.from({ length: totalPages }, (_, index) => {
                const pageNumber = index + 1;

                return (
                  <button
                    key={pageNumber}
                    type="button"
                    className={
                      currentPage === pageNumber
                        ? styles.currentPage
                        : undefined
                    }
                    aria-current={
                      currentPage === pageNumber ? "page" : undefined
                    }
                    onClick={() => setCurrentPage(pageNumber)}
                  >
                    {pageNumber}
                  </button>
                );
              })}

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() =>
                  setCurrentPage((page) =>
                    Math.min(totalPages, page + 1)
                  )
                }
              >
                {t("next")}
              </button>
            </div>
          </div>
        )}
      </div>

      <Footer />
    </main>
  );
}

/* =========================
   REPORT CARD
========================= */

function ReportCard({
  report,
  locale,
  language,
  onHide,
}: {
  report: Report;
  locale: string;
  language: Language;
  onHide: (reportId: string) => void;
}) {
  const t = useTranslations("Reports");

  const isComplete =
    report.status === "Completed";

  const detailUrl = `/${locale}/laporan/${encodeURIComponent(report.id)}`;

  function getStatusLabel(status: ReportStatus) {
    switch (status) {
      case "Submitted":
        return t("submitted");

      case "Verified":
        return t("verified");

      case "Processed":
        return t("processed");

      case "Completed":
        return t("completed");

      default:
        return status;
    }
  }

  return (
    <article className={styles.reportCard}>

      {/* =========================
          CARD TOP
      ========================= */}

      <div className={styles.cardTop}>
        <div className={styles.reportMeta}>
          <span className={styles.reportId}>
            {report.id}
          </span>

          <span className={styles.dot}>•</span>

          <span>{report.date}</span>
        </div>

      </div>

      {/* =========================
          CARD MAIN
      ========================= */}

      <div className={styles.cardMain}>
        <div className={styles.photoBox}>
          {report.image ? (
            <img
              src={report.image}
              alt={report.title[language]}
            />
          ) : (
            <>
              <ImageIcon />

              <span>{t("photo")}</span>
            </>
          )}
        </div>

        <div className={styles.reportContent}>

          <h2>
            {report.title[language]}
          </h2>

          <div className={styles.location}>
            <LocationIcon />

            <span>
              {report.location[language]}
            </span>
          </div>

          <p>
            {report.description[language]}
          </p>

        </div>
      </div>

      {/* =========================
          CARD BOTTOM
      ========================= */}

      <div className={styles.cardBottom}>
        <div className={styles.progress}>

          <span
            className={`${styles.statusIcon} ${
              isComplete ? styles.completeStatus : ""
            }`}
          >
            {isComplete ? <CheckIcon /> : <ClockIcon />}
          </span>

          <span className={styles.progressLabel}>
            {t("currentProgress")}
          </span>

          <strong>
            {getStatusLabel(report.status)}
          </strong>

        </div>

        <div className={styles.cardActions}>
          <Link
            href={detailUrl}
            className={styles.detailButton}
          >
            {t("viewDetail")}
            <ArrowRightIcon />
          </Link>

          {isComplete && (
            <button
              type="button"
              onClick={() => onHide(report.id)}
              className={styles.removeButton}
            >
              {t("removeFromList")}
            </button>
          )}
        </div>
      </div>

    </article>
  );
}