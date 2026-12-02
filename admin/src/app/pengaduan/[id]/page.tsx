"use client";

import {
  ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import styles from "./page.module.css";
import ChatLaporan from "./ChatLaporan";

/* =========================================================
   TYPE
========================================================= */

type Status = "Pending" | "Diverifikasi" | "Diproses" | "Selesai";

type ReportData = {
  id: string;
  pelapor: string;
  telepon: string;
  email: string;
  lokasi: string;
  barang: string;
  jenis: string;
  urgensi: string;
  createdAt: string;
  updatedAt: string;
  description: string;
  photo: string | null;
  photoName: string;
  photoSize: string;
};

/* =========================================================
   DATA LAPORAN
========================================================= */

/* =========================================================
   ICON
========================================================= */

function Icon({
  children,
  size = 20,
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

function CheckIcon() {
  return (
    <Icon>
      <path d="m5 12 4 4L19 6" />
    </Icon>
  );
}

function SendIcon() {
  return (
    <Icon>
      <path d="M4 5.5 20 12 4 18l3.2-6L4 5.5Z" />
      <path d="M7.2 12H20" />
    </Icon>
  );
}

function WrenchIcon() {
  return (
    <Icon>
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    </Icon>
  );
}

function CompleteIcon() {
  return (
    <Icon>
      <path d="M12 3.5 14 5l2.5-.2.9 2.3 2.1 1.3-.6 2.4 1 2.2-1.8 1.7-.1 2.5-2.5.5-1.5 2-2.3-.8-2.3.8-1.5-2-2.5-.5-.1-2.5-1.8-1.7 1-2.2-.6-2.4 2.1-1.3.9-2.3L10 5l2-1.5Z" />
      <path d="m9 12 2 2 4-4" />
    </Icon>
  );
}

function PaperclipIcon() {
  return (
    <Icon>
      <path d="m21.44 11.05-8.49 8.49a5 5 0 0 1-7.07-7.07l9.19-9.19a3.5 3.5 0 0 1 4.95 4.95l-9.2 9.19a2 2 0 1 1-2.83-2.83l8.49-8.48" />
    </Icon>
  );
}

function ImageIcon() {
  return (
    <Icon>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="m21 15-5-5L5 21" />
    </Icon>
  );
}

function TrashIcon() {
  return (
    <Icon>
      <path d="M4 7h16" />
      <path d="M9 7V4h6v3" />
      <path d="M18 7v13H6V7" />
      <path d="M10 11v5" />
      <path d="M14 11v5" />
    </Icon>
  );
}

function CloseIcon() {
  return (
    <Icon>
      <path d="m6 6 12 12" />
      <path d="m18 6-12 12" />
    </Icon>
  );
}

function ArrowLeftIcon() {
  return (
    <Icon size={17}>
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </Icon>
  );
}

function InfoIcon() {
  return (
    <Icon>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 8h8" />
      <path d="M8 12h8" />
      <path d="M8 16h5" />
    </Icon>
  );
}

/* =========================================================
   PROGRESS ITEM
========================================================= */

function ProgressItem({
  number,
  label,
  title,
  date,
  done,
  active,
  waiting,
}: {
  number: string;
  label: string;
  title: string;
  date: string;
  done?: boolean;
  active?: boolean;
  waiting?: boolean;
}) {
  return (
    <div className={styles.progressItem}>
      <div className={styles.progressTop}>
        <div
          className={`${styles.progressCircle} ${
            done
              ? styles.done
              : active
                ? styles.active
                : styles.waiting
          }`}
        >
          {done ? (
            <CheckIcon />
          ) : active ? (
            <WrenchIcon />
          ) : (
            <CompleteIcon />
          )}
        </div>

        <div
          className={`${styles.progressLine} ${
            done ? styles.doneLine : ""
          }`}
        />
      </div>

      <span
        className={`${styles.progressNumber} ${
          waiting ? styles.waitingText : ""
        }`}
      >
        {number}. {label}
      </span>

      <strong className={waiting ? styles.waitingText : ""}>
        {title}
      </strong>

      <small>{date}</small>
    </div>
  );
}

/* =========================================================
   PROGRESS STEP
========================================================= */

function getCurrentStep(status: Status): number {
  if (status === "Pending") return 1;
  if (status === "Diverifikasi") return 2;
  if (status === "Diproses") return 3;
  return 4;
}

/* =========================================================
   PAGE
========================================================= */

function formatDateTime(value: string | null | undefined) {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return (
    new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date) + " WIB"
  );
}

export default function DetailPengaduanPage() {
  const params = useParams();

  const reportId =
    typeof params.id === "string"
      ? params.id
      : "";

  // State khusus untuk modal foto laporan.
  const [selectedImage, setSelectedImage] =
    useState<string | null>(null);

  /* =======================================================
     DATA LAPORAN DARI SUPABASE
  ======================================================= */

  const [reportData, setReportData] =
    useState<ReportData | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [loadError, setLoadError] =
    useState("");

  /* =======================================================
     STATUS
  ======================================================= */

  const [status, setStatus] =
    useState<Status>("Pending");

  const [savedStatus, setSavedStatus] =
    useState<Status>("Pending");

  const [savingStatus, setSavingStatus] =
    useState(false);

  /* =======================================================
     LOAD LAPORAN DARI SUPABASE + REALTIME
  ======================================================= */

  useEffect(() => {
    if (!reportId) {
      setLoadError("Nomor laporan tidak ditemukan.");
      setLoading(false);
      return;
    }

    let active = true;

    async function loadReport() {
      const { data, error } = await supabase
        .from("pengaduan")
        .select("*")
        .eq("nomor", reportId)
        .maybeSingle();

      if (!active) return;

      if (error) {
        console.error("Gagal mengambil laporan:", error);
        setLoadError(error.message);
        setLoading(false);
        return;
      }

      if (!data) {
        setLoadError("Laporan tidak ditemukan.");
        setLoading(false);
        return;
      }

      const mapped: ReportData = {
        id: data.nomor,
        pelapor: data.pelapor ?? "-",
        telepon: data.kontak ?? "-",
        email: data.email ?? "-",
        lokasi: data.lokasi ?? "-",
        barang: data.barang ?? "-",
        jenis: data.jenis ?? "-",
        urgensi: data.prioritas ?? "-",
        createdAt: formatDateTime(data.created_at),
        updatedAt: formatDateTime(data.updated_at ?? data.created_at),
        description: data.deskripsi ?? "-",
        photo: data.foto_url ?? null,
        photoName: data.foto_url ? "Foto laporan" : "Tidak ada foto laporan",
        photoSize: data.foto_url ? "Tersimpan di Supabase Storage" : "-",
      };

      setReportData(mapped);
      setStatus(data.status as Status);
      setSavedStatus(data.status as Status);

      // Laporan otomatis ditandai dibaca saat detail berhasil dimuat.
      markAsRead();

      setLoading(false);
    }

    setLoading(true);
    loadReport();

    const channel = supabase
      .channel(`admin-pengaduan-${reportId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pengaduan",
          filter: `nomor=eq.${reportId}`,
        },
        () => {
          loadReport();
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [reportId]);

  /* =======================================================
     SAVE STATUS KE SUPABASE
  ======================================================= */

  async function saveStatus() {
    if (!reportId || !reportData || status === savedStatus) {
      return;
    }

    setSavingStatus(true);

    const { data, error } = await supabase
      .from("pengaduan")
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("nomor", reportId)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("Gagal mengubah status:", error);
      alert(`Gagal mengubah status: ${error.message}`);
      setSavingStatus(false);
      return;
    }

    if (data) {
      setSavedStatus(data.status as Status);
      setStatus(data.status as Status);
    }

    setSavingStatus(false);
  }

  /* =======================================================
     MARK AS READ
  ======================================================= */

  function markAsRead() {
    const key =
      "sisarpras_pengaduan_dibaca";

    try {
      const saved =
        localStorage.getItem(key);

      const list = saved
        ? JSON.parse(saved)
        : [];

      const ids =
        Array.isArray(list)
          ? list
          : [];

      if (!ids.includes(reportId)) {
        ids.push(reportId);
      }

      localStorage.setItem(
        key,
        JSON.stringify(ids)
      );

      // Sinkronkan badge sidebar pada tab yang sama.
      window.dispatchEvent(
        new Event("pengaduan-read-change")
      );
    } catch (error) {
      console.error(error);
    }
  }

  /* =======================================================
     RENDER
  ======================================================= */

  /* =====================================================
     LOADING / ERROR
  ===================================================== */

  if (loading) {
    return (
      <main className={styles.page}>
        <div className={styles.backContainer}>
          <Link href="/pengaduan" className={styles.backButton}>
            <span className={styles.backIcon}>
              <ArrowLeftIcon />
            </span>
            Kembali ke Pengaduan Kerusakan
          </Link>
        </div>
        <section className={styles.reportHeader}>
          <p>Memuat detail laporan...</p>
        </section>
      </main>
    );
  }

  if (loadError || !reportData) {
    return (
      <main className={styles.page}>
        <div className={styles.backContainer}>
          <Link href="/pengaduan" className={styles.backButton}>
            <span className={styles.backIcon}>
              <ArrowLeftIcon />
            </span>
            Kembali ke Pengaduan Kerusakan
          </Link>
        </div>
        <section className={styles.reportHeader}>
          <h1>Laporan tidak ditemukan</h1>
          <p>{loadError || "Data laporan tidak tersedia."}</p>
        </section>
      </main>
    );
  }

  return (
    <>
      <main className={styles.page}>
        {/* =================================================
            BACK
        ================================================= */}

        <div
          className={
            styles.backContainer
          }
        >
          <Link
            href="/pengaduan"
            className={
              styles.backButton
            }
          >
            <span
              className={
                styles.backIcon
              }
            >
              <ArrowLeftIcon />
            </span>

            Kembali ke Pengaduan
            Kerusakan
          </Link>
        </div>

        {/* =================================================
            HEADER
        ================================================= */}

        <section
          className={
            styles.reportHeader
          }
        >
          <div
            className={
              styles.reportTitle
            }
          >
            <div>
              <div
                className={
                  styles.titleRow
                }
              >
                <h1>
                  Laporan #
                  {reportData.id}
                </h1>

                <span
                  className={
                    styles.status
                  }
                >
                  {savedStatus}
                </span>
              </div>

              <p>
                Dibuat pada{" "}
                {reportData.createdAt}
              </p>
            </div>

            <button
              type="button"
              className={
                styles.readButton
              }
              onClick={
                markAsRead
              }
            >
              <CheckIcon />
              Sudah Dibaca
            </button>
          </div>

          {/* =================================================
              PROGRESS
          ================================================= */}

          <div
            className={
              styles.progressTitle
            }
          >
            <span>
              PROGRES PENANGANAN
            </span>

            <span
              className={
                styles.stepCounter
              }
            >
              Langkah{" "}
              {getCurrentStep(savedStatus)} dari 4
            </span>
          </div>

          <div
            className={
              styles.progress
            }
          >
            <ProgressItem
              number="01"
              label="TERKIRIM"
              title="Laporan Terkirim"
              date={reportData.createdAt}
              done
            />

            <ProgressItem
              number="02"
              label="DIVERIFIKASI"
              title="Diverifikasi Admin"
              date={
                getCurrentStep(savedStatus) >= 2
                  ? reportData.updatedAt
                  : "Menunggu Tindakan"
              }
              done={
                getCurrentStep(savedStatus) > 2
              }
              active={
                getCurrentStep(savedStatus) === 2
              }
              waiting={
                getCurrentStep(savedStatus) < 2
              }
            />

            <ProgressItem
              number="03"
              label="DIPROSES"
              title="Sedang Diproses"
              date={
                getCurrentStep(savedStatus) >= 3
                  ? reportData.updatedAt
                  : "Menunggu Tindakan"
              }
              done={
                getCurrentStep(savedStatus) > 3
              }
              active={
                getCurrentStep(savedStatus) === 3
              }
              waiting={
                getCurrentStep(savedStatus) < 3
              }
            />

            <ProgressItem
              number="04"
              label="SELESAI"
              title="Selesai & Diuji"
              date={
                getCurrentStep(savedStatus) === 4
                  ? reportData.updatedAt
                  : "Menunggu Tindakan"
              }
              done={
                getCurrentStep(savedStatus) === 4
              }
              waiting={
                getCurrentStep(savedStatus) < 4
              }
            />
          </div>

          {/* =================================================
              ADMIN PROGRESS
          ================================================= */}

          <div
            className={
              styles.adminProgress
            }
          >
            <div>
              <strong>
                Ubah Progres Laporan
              </strong>

              <span>
                Hanya administrator yang
                dapat mengubah status.
              </span>
            </div>

            <div
              className={
                styles.progressControl
              }
            >
              <select
                value={status}
                onChange={(event) =>
                  setStatus(
                    event.target
                      .value as Status
                  )
                }
              >
                <option value="Pending">
                  Pending
                </option>

                <option value="Diverifikasi">
                  Diverifikasi
                </option>

                <option value="Diproses">
                  Diproses
                </option>

                <option value="Selesai">
                  Selesai
                </option>
              </select>

              <button
                type="button"
                onClick={saveStatus}
                disabled={savingStatus || status === savedStatus}
              >
                {savingStatus ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </div>
        </section>

        {/* =================================================
            CONTENT
        ================================================= */}

        <section
          className={
            styles.content
          }
        >
          {/* =================================================
              DETAIL LAPORAN
          ================================================= */}

          <section
            className={
              styles.detailCard
            }
          >
            <div
              className={
                styles.sectionTitle
              }
            >
              <InfoIcon />

              <h2>
                Detail Informasi
                Laporan
              </h2>
            </div>

            <div
              className={
                styles.infoBox
              }
            >
              <div
                className={
                  styles.infoRow
                }
              >
                <span>
                  Pelapor:
                </span>

                <strong>
                  {reportData.pelapor}
                </strong>
              </div>

              <div
                className={
                  styles.infoRow
                }
              >
                <span>
                  Telepon/WhatsApp
                </span>

                <strong>
                  {reportData.telepon}
                </strong>
              </div>

              <div
                className={
                  styles.infoRow
                }
              >
                <span>
                  Email
                </span>

                <strong>
                  {reportData.email}
                </strong>
              </div>

              <div
                className={
                  styles.infoRow
                }
              >
                <span>
                  Lokasi/Ruangan:
                </span>

                <strong>
                  {reportData.lokasi}
                </strong>
              </div>

              <div
                className={
                  styles.infoRow
                }
              >
                <span>
                  Barang yang Rusak
                </span>

                <strong>
                  {reportData.barang}
                </strong>
              </div>

              <div
                className={
                  styles.infoRow
                }
              >
                <span>
                  Jenis:
                </span>

                <strong
                  className={
                    styles.typeBadge
                  }
                >
                  {reportData.jenis}
                </strong>
              </div>

              <div
                className={
                  styles.infoRow
                }
              >
                <span>
                  Urgensi:
                </span>

                <strong
                  className={
                    styles.urgentBadge
                  }
                >
                  {reportData.urgensi}
                </strong>
              </div>
            </div>

            {/* =================================================
                DESCRIPTION
            ================================================= */}

            <div
              className={
                styles.description
              }
            >
              <h3>
                DESKRIPSI LENGKAP
                KERUSAKAN
              </h3>

              <p>
                {reportData.description}
              </p>
            </div>

            {/* =================================================
                FOTO BARANG RUSAK
            ================================================= */}

            <div
              className={
                styles.photoSection
              }
            >
              <h3>
                FOTO BARANG YANG
                RUSAK
              </h3>

              <div
                className={
                  styles.photoBox
                }
              >
                {/* FOTO */}

                {reportData.photo ? (
                  <button
                    type="button"
                    className={
                      styles.photoImageButton
                    }
                    onClick={() =>
                      setSelectedImage(
                        reportData.photo
                      )
                    }
                    aria-label="Perbesar foto barang yang rusak"
                  >
                    <img
                      src={
                        reportData.photo
                      }
                      alt="Foto barang yang rusak"
                    />
                  </button>
                ) : (
                  <div
                    className={
                      styles.emptyPhoto
                    }
                  >
                    <ImageIcon />

                    <span>
                      Foto barang yang
                      rusak
                    </span>
                  </div>
                )}

                {/* OVERLAY */}

                <div
                  className={
                    styles.photoOverlay
                  }
                >
                  <div>
                    <ImageIcon />

                    <div>
                      <span>
                        {
                          reportData.photoName
                        }
                      </span>

                      <small>
                        {
                          reportData.photoSize
                        }
                      </small>
                    </div>
                  </div>

                  {/* =================================================
                      TOMBOL PERBESAR
                  ================================================= */}

                  <button
                    type="button"
                    onClick={() => {
                      if (
                        reportData.photo
                      ) {
                        setSelectedImage(
                          reportData.photo
                        );
                      }
                    }}
                  >
                    ⛶ Perbesar
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* =================================================
              CHAT PELAPOR
          ================================================= */}

          <ChatLaporan reportId={reportId} pelapor={reportData.pelapor} />
        </section>

        {/* =====================================================
            MODAL PERBESAR FOTO
        ===================================================== */}

        {selectedImage && (
          <div
            className={
              styles.imageModal
            }
            onClick={() =>
              setSelectedImage(
                null
              )
            }
          >
            <button
              type="button"
              className={
                styles.closeImageButton
              }
              onClick={() =>
                setSelectedImage(
                  null
                )
              }
              aria-label="Tutup foto"
            >
              <CloseIcon />
            </button>

            <img
              src={selectedImage}
              alt="Foto diperbesar"
              className={
                styles.largeImage
              }
              onClick={(event) =>
                event.stopPropagation()
              }
            />
          </div>
        )}
      </main>
    </>
  );
}