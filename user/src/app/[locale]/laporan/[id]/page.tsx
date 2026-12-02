"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  useLocale,
  useTranslations,
} from "next-intl";
import Footer from "../../../components/Footer";
import styles from "./page.module.css";
import { supabase } from "@/lib/supabase";
import ChatLaporan from "./ChatLaporan";

type Pengaduan = {
  id: number;
  nomor: string;
  user_id: string | null;
  pelapor: string;
  kontak: string | null;
  email: string | null;
  lokasi: string;
  barang: string;
  jenis: string | null;
  deskripsi: string | null;
  prioritas: "Tinggi" | "Sedang" | "Rendah";
  status: "Pending" | "Diverifikasi" | "Diproses" | "Selesai";
  foto_url: string | null;
  created_at: string;
  updated_at: string;
};


function Icon({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <svg
      width="20"
      height="20"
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

function ImageIcon() {
  return (
    <Icon>
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="2"
      />
      <circle
        cx="8.5"
        cy="8.5"
        r="1.5"
      />
      <path d="m21 15-5-5L5 21" />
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

export default function DetailLaporanPage() {
  const locale = useLocale();
  const t = useTranslations("Detail");
  const params = useParams();
  const reportId = String(params?.id ?? "");

  const [report, setReport] = useState<Pengaduan | null>(null);
  const [loadingReport, setLoadingReport] = useState(true);
  const [reportError, setReportError] = useState("");

  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    if (!reportId) return;

    let active = true;

    async function loadReport() {
      setLoadingReport(true);
      setReportError("");

      // Detail laporan dibuka melalui nomor laporan, jadi pengguna tidak
      // wajib login. RPC hanya mengembalikan laporan dengan nomor yang diminta.
      const { data, error } = await supabase.rpc(
        "get_public_report_detail",
        { p_nomor: reportId }
      );

      if (!active) return;

      if (error) {
        console.error("Gagal memuat detail laporan:", error);
        setReportError(
          locale === "id"
            ? "Gagal memuat detail laporan. Pastikan fungsi Supabase sudah dijalankan."
            : "Failed to load report details. Make sure the Supabase function has been applied."
        );
        setLoadingReport(false);
        return;
      }

      if (!data) {
        setReportError(
          locale === "id"
            ? "Nomor laporan tidak ditemukan. Buka detail melalui tombol Lihat Detail pada daftar laporan."
            : "Report number not found. Open the details using the View Details button in the report list."
        );
        setLoadingReport(false);
        return;
      }

      setReport(data as Pengaduan);
      setLoadingReport(false);
    }

    loadReport();

    const channel = supabase
      .channel(`detail-pengaduan-${reportId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pengaduan",
        },
        (payload) => {
          const changed = payload.new as Partial<Pengaduan>;

          if (
            changed?.nomor === reportId ||
            String(changed?.id ?? "") === reportId
          ) {
            loadReport();
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [reportId, locale]);

  const statusStep =
    report?.status === "Selesai"
      ? 4
      : report?.status === "Diproses"
      ? 3
      : report?.status === "Diverifikasi"
      ? 2
      : 1;

  const statusLabel =
    locale === "id"
      ? report?.status ?? "Pending"
      : report?.status === "Diverifikasi"
      ? "Verified"
      : report?.status === "Diproses"
      ? "Processed"
      : report?.status === "Selesai"
      ? "Completed"
      : "Pending";

  const createdDate = report
    ? new Date(report.created_at).toLocaleString(
        locale === "id" ? "id-ID" : "en-US",
        {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
          timeZone: "Asia/Jakarta",
        }
      ) + " WIB"
    : "";

  const updatedDate = report
    ? new Date(report.updated_at).toLocaleString(
        locale === "id" ? "id-ID" : "en-US",
        {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
          timeZone: "Asia/Jakarta",
        }
      ) + " WIB"
    : "";

  if (loadingReport) {
    return (
      <>
        <main className={styles.page}>
          <div className={styles.backContainer}>
            <Link
              href={`/${locale}/laporan`}
              className={styles.backButton}
            >
              <span className={styles.backIcon}>←</span>
              <span>{t("backToReports")}</span>
            </Link>
          </div>

          <section className={styles.reportHeader}>
            <p>{locale === "id" ? "Memuat detail laporan..." : "Loading report details..."}</p>
          </section>
        </main>
        <Footer />
      </>
    );
  }

  if (!report) {
    return (
      <>
        <main className={styles.page}>
          <div className={styles.backContainer}>
            <Link
              href={`/${locale}/laporan`}
              className={styles.backButton}
            >
              <span className={styles.backIcon}>←</span>
              <span>{t("backToReports")}</span>
            </Link>
          </div>

          <section className={styles.reportHeader}>
            <h1>{locale === "id" ? "Laporan tidak tersedia" : "Report unavailable"}</h1>
            <p>{reportError}</p>
          </section>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <main className={styles.page}>
        <div
          className={
            styles.backContainer
          }
        >
          <Link
            href={`/${locale}/laporan`}
            className={styles.backButton}
          >
            <span
              className={styles.backIcon}
            >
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
                <path d="M19 12H5" />
                <path d="m12 19-7-7 7-7" />
              </svg>
            </span>

            <span>
              {t("backToReports")}
            </span>
          </Link>
        </div>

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
                  {report.nomor}
                </h1>

                <span
                  className={
                    styles.status
                  }
                >
                  {statusLabel}
                </span>
              </div>

              <p>
                {locale === "id"
                  ? `Dibuat ${createdDate}`
                  : `Created ${createdDate}`}
              </p>
            </div>
          </div>

          <div
            className={
              styles.progressTitle
            }
          >
            <span>
              {t("progressTitle")}
            </span>

            <span
              className={
                styles.stepCounter
              }
            >
              {t("stepCounter", {
                current: statusStep,
                total: 4,
              })}
            </span>
          </div>

          <div
            className={styles.progress}
          >
            <ProgressItem
              number="01"
              label={t("submitted")}
              title={
                locale === "id"
                  ? "Laporan dikirim"
                  : "Report submitted"
              }
              date={createdDate}
              done={statusStep > 1}
              active={statusStep === 1}
            />

            <ProgressItem
              number="02"
              label={t("verified")}
              title={
                locale === "id"
                  ? "Laporan diverifikasi"
                  : "Report verified"
              }
              date={
                statusStep >= 3
                  ? updatedDate
                  : t("waitingAction")
              }
              done={statusStep >= 3}
              active={Number(statusStep) === 2}
              waiting={statusStep < 2}
            />

            <ProgressItem
              number="03"
              label={t("processed")}
              title={
                locale === "id"
                  ? "Laporan diproses"
                  : "Report processed"
              }
              date={
                statusStep >= 3
                  ? updatedDate
                  : t("waitingAction")
              }
              done={statusStep >= 4}
              active={statusStep === 3}
              waiting={statusStep < 3}
            />

            <ProgressItem
              number="04"
              label={t("completed")}
              title={
                locale === "id"
                  ? "Laporan selesai"
                  : "Report completed"
              }
              date={
                statusStep >= 4
                  ? updatedDate
                  : t("waitingAction")
              }
              done={statusStep >= 4}
              active={false}
              waiting={statusStep < 4}
            />
          </div>
        </section>

        <section
          className={styles.content}
        >
          <div
            className={styles.leftColumn}
          >
            <div
              className={
                styles.detailCard
              }
            >
              <div
                className={
                  styles.sectionTitle
                }
              >
                <Icon>
                  <rect
                    x="4"
                    y="5"
                    width="16"
                    height="15"
                    rx="2"
                  />
                  <path d="M8 5V3" />
                  <path d="M16 5V3" />
                  <path d="M8 10h8" />
                  <path d="M8 14h8" />
                </Icon>

                <h2>
                  {t("reportDetails")}
                </h2>
              </div>

              <div
                className={
                  styles.infoBox
                }
              >
                <InfoRow
                  label={t("reporter")}
                  value={report.pelapor}
                />

                <InfoRow
                  label={t("phone")}
                  value={report.kontak || "-"}
                />

                <InfoRow
                  label={t("email")}
                  value={report.email || "-"}
                />

                <InfoRow
                  label={t("location")}
                  value={report.lokasi}
                />

                <InfoRow
                  label={t("itemName")}
                  value={report.barang}
                />

                <div
                  className={
                    styles.infoRow
                  }
                >
                  <span>
                    {t("type")}
                  </span>

                  <strong
                    className={
                      styles.typeBadge
                    }
                  >
                    {report.jenis || "-"}
                  </strong>
                </div>

                <div
                  className={
                    styles.infoRow
                  }
                >
                  <span>
                    {t("urgency")}
                  </span>

                  <strong
                    className={
                      styles.urgentBadge
                    }
                  >
                    {report.prioritas}
                  </strong>
                </div>
              </div>

              <div
                className={
                  styles.description
                }
              >
                <h3>
                  {t("descriptionTitle")}
                </h3>

                <p>
                  {report.deskripsi || "-"}
                </p>
              </div>

              <div
                className={
                  styles.photoSection
                }
              >
                <h3>
                  {t("photoTitle")}
                </h3>

                {report.foto_url ? (
                  <div
                    className={
                      styles.photoBox
                    }
                    onClick={() =>
                      setSelectedImage(
                        report.foto_url!
                      )
                    }
                  >
                    <img
                      src={report.foto_url}
                      alt={t(
                        "photoAlt"
                      )}
                    />

                    <div
                      className={
                        styles.photoOverlay
                      }
                    >
                      <div>
                        <ImageIcon />

                        <span>
                          {locale === "id"
                            ? "Foto laporan"
                            : "Report photo"}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();

                          setSelectedImage(
                            report.foto_url!
                          );
                        }}
                      >
                        ⛶{" "}
                        {t("enlarge")}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    className={
                      styles.photoBox
                    }
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#7b8499",
                      cursor: "default",
                    }}
                  >
                    {locale === "id"
                      ? "Tidak ada foto laporan"
                      : "No report photo"}
                  </div>
                )}
              </div>
            </div>
          </div>

          <ChatLaporan reportId={reportId} onImageClick={setSelectedImage} />
        </section>

        {selectedImage && (
          <div
            className={
              styles.imageModal
            }
            onClick={() =>
              setSelectedImage(null)
            }
          >
            <button
              type="button"
              className={
                styles.closeImageButton
              }
              onClick={() =>
                setSelectedImage(null)
              }
              aria-label={t(
                "closePhoto"
              )}
            >
              <CloseIcon />
            </button>

            <img
              src={selectedImage}
              alt={t("largePhotoAlt")}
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

      <Footer />
    </>
  );
}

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
    <div
      className={
        styles.progressItem
      }
    >
      <div
        className={
          styles.progressTop
        }
      >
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
            done
              ? styles.doneLine
              : ""
          }`}
        />
      </div>

      <span
        className={`${styles.progressNumber} ${
          waiting
            ? styles.waitingText
            : ""
        }`}
      >
        {number}. {label}
      </span>

      <strong
        className={
          waiting
            ? styles.waitingText
            : ""
        }
      >
        {title}
      </strong>

      <small>{date}</small>
    </div>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div
      className={styles.infoRow}
    >
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}