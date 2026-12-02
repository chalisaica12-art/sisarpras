"use client";

import {
  ChangeEvent,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useLocale,
  useTranslations,
} from "next-intl";

import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { supabase } from "../../../lib/supabase";

import styles from "./page.module.css";

/* ICONS */

function UploadIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
    >
      <path d="M12 16V4" />
      <path d="m7 9 5-5 5 5" />
      <path d="M5 15v4h14v-4" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
    >
      <path d="M4 7h16" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="m9 7 1-3h4l1 3" />
      <path d="M6 7l1 14h10l1-14" />
    </svg>
  );
}

function ClipboardIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
    >
      <rect
        x="5"
        y="4"
        width="14"
        height="17"
        rx="2"
      />
      <path d="M9 4.5V3h6v1.5" />
      <path d="M9 10h6M9 14h6M9 18h4" />
    </svg>
  );
}

function ImageIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
    >
      <rect
        x="4"
        y="5"
        width="16"
        height="14"
        rx="2"
      />
      <circle
        cx="9"
        cy="10"
        r="1.5"
      />
      <path d="m5 17 4-4 3 3 2-2 5 4" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
    >
      <path d="M3 5L21 12L3 19V14L14 12L3 10V5Z" />
    </svg>
  );
}

function CheckSmall() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
    >
      <path d="m5 12 4 4L19 6" />
    </svg>
  );
}

/* UPLOAD CONFIG */

const PHOTO_BUCKET = "bukti-kerusakan";
const MAX_PHOTO_SIZE = 3 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png"];
const REPORT_DRAFT_KEY = "sisarpras-report-draft";

type ReportDraft = {
  nama: string;
  telepon: string;
  email: string;
  lokasi: string;
  barang: string;
  jenis: string;
  jenisLainnya: string;
  urgensi: string;
  deskripsi: string;
};

type ReporterHistory = {
  pelapor: string;
  kontak: string | null;
  email: string | null;
};

const PHOTO_DRAFT_DB = "sisarpras-report-photo-draft";
const PHOTO_DRAFT_STORE = "photos";
const PHOTO_DRAFT_ID = "current-report-photo";

type StoredPhotoDraft = {
  id: string;
  blob: Blob;
  name: string;
  type: string;
  lastModified: number;
};

function openPhotoDraftDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(PHOTO_DRAFT_DB, 1);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PHOTO_DRAFT_STORE)) {
        db.createObjectStore(PHOTO_DRAFT_STORE, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function savePhotoDraft(file: File): Promise<void> {
  const db = await openPhotoDraftDb();

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(PHOTO_DRAFT_STORE, "readwrite");
      transaction.objectStore(PHOTO_DRAFT_STORE).put({
        id: PHOTO_DRAFT_ID,
        blob: file.slice(0, file.size, file.type),
        name: file.name,
        type: file.type,
        lastModified: file.lastModified,
      } satisfies StoredPhotoDraft);

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

async function loadPhotoDraft(): Promise<File | null> {
  const db = await openPhotoDraftDb();

  try {
    return await new Promise<File | null>((resolve, reject) => {
      const transaction = db.transaction(PHOTO_DRAFT_STORE, "readonly");
      const request = transaction.objectStore(PHOTO_DRAFT_STORE).get(PHOTO_DRAFT_ID);

      request.onsuccess = () => {
        const stored = request.result as StoredPhotoDraft | undefined;

        if (!stored) {
          resolve(null);
          return;
        }

        resolve(
          new File([stored.blob], stored.name, {
            type: stored.type,
            lastModified: stored.lastModified,
          })
        );
      };

      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

async function removePhotoDraft(): Promise<void> {
  const db = await openPhotoDraftDb();

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(PHOTO_DRAFT_STORE, "readwrite");
      transaction.objectStore(PHOTO_DRAFT_STORE).delete(PHOTO_DRAFT_ID);

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

/* PAGE */

export default function LaporPage() {
  const locale = useLocale();
  const t = useTranslations("Report");
  const tn = useTranslations("ReportNotifications");
  const router = useRouter();

  const [nama, setNama] = useState("");
  const [telepon, setTelepon] = useState("");
  const [email, setEmail] = useState("");

  const [lokasi, setLokasi] = useState("");
  const [barang, setBarang] = useState("");

  const [jenis, setJenis] =
    useState("Tidak Berfungsi");

  const [jenisLainnya, setJenisLainnya] =
    useState("");

  const [urgensi, setUrgensi] =
    useState("Sedang");

  const [deskripsi, setDeskripsi] =
    useState("");
  const [draftLoaded, setDraftLoaded] = useState(false);

  const [file, setFile] =
    useState<File | null>(null);

  const [preview, setPreview] =
    useState("");

  const [notification, setNotification] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  const showNotification = (
    message: string,
    type: "success" | "error" = "error"
  ) => {
    setNotification({ message, type });
  };

  /*
Pulihkan draft teks dan foto saat halaman dibuka atau di-reload.
*/
  useEffect(() => {
    let cancelled = false;

    const restoreDraft = async () => {
      try {
        const savedDraft = sessionStorage.getItem(REPORT_DRAFT_KEY);

        if (savedDraft) {
          const draft = JSON.parse(savedDraft) as Partial<ReportDraft>;

          setNama(draft.nama ?? "");
          setTelepon(draft.telepon ?? "");
          setEmail(draft.email ?? "");
          setLokasi(draft.lokasi ?? "");
          setBarang(draft.barang ?? "");
          setJenis(draft.jenis ?? "Tidak Berfungsi");
          setJenisLainnya(draft.jenisLainnya ?? "");
          setUrgensi(draft.urgensi ?? "Sedang");
          setDeskripsi(draft.deskripsi ?? "");
        }

        const savedPhoto = await loadPhotoDraft();
        if (savedPhoto && !cancelled) {
          setFile(savedPhoto);
          setPreview(URL.createObjectURL(savedPhoto));
        }
      } catch (error) {
        console.error("Gagal memulihkan draft laporan:", error);
      } finally {
        if (!cancelled) {
          setDraftLoaded(true);
        }
      }
    };

    void restoreDraft();

    return () => {
      cancelled = true;
    };
  }, []);

  /*
Simpan perubahan form otomatis setelah draft selesai dipulihkan.
*/
  useEffect(() => {
    if (!draftLoaded) return;

    const draft: ReportDraft = {
      nama,
      telepon,
      email,
      lokasi,
      barang,
      jenis,
      jenisLainnya,
      urgensi,
      deskripsi,
    };

    try {
      sessionStorage.setItem(REPORT_DRAFT_KEY, JSON.stringify(draft));
    } catch (error) {
      console.error("Gagal menyimpan draft laporan:", error);
    }
  }, [
    draftLoaded,
    nama,
    telepon,
    email,
    lokasi,
    barang,
    jenis,
    jenisLainnya,
    urgensi,
    deskripsi,
  ]);

  useEffect(() => {
    if (!notification) return;

    const timeoutId = window.setTimeout(() => {
      setNotification(null);
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, [notification]);

  const [userId, setUserId] = useState<string | null>(null);
  const [reporterHistory, setReporterHistory] =
    useState<ReporterHistory[]>([]);

  /* AUTH & REPORTER HISTORY */

  useEffect(() => {
    let mounted = true;

    const loadSession = async () => {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (error) {
        console.error("Gagal memeriksa sesi:", error);
      }

      if (mounted) {
        setUserId(session?.user?.id ?? null);
      }
    };

    void loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setUserId(session?.user?.id ?? null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    const loadReporterHistory = async () => {
      if (!userId) {
        setReporterHistory([]);
        return;
      }

      const { data, error } = await supabase
        .from("pengaduan")
        .select("pelapor, kontak, email")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(30);

      if (error) {
        console.error("Gagal mengambil riwayat pelapor:", error);
        return;
      }

      const uniqueHistory = new Map<string, ReporterHistory>();

      (data ?? []).forEach((item) => {
        if (!item.pelapor) return;

        const historyItem: ReporterHistory = {
          pelapor: item.pelapor,
          kontak: item.kontak,
          email: item.email,
        };

        const key = [
          historyItem.pelapor,
          historyItem.kontak ?? "",
          historyItem.email ?? "",
        ].join("|");

        if (!uniqueHistory.has(key)) {
          uniqueHistory.set(key, historyItem);
        }
      });

      if (mounted) {
        setReporterHistory(Array.from(uniqueHistory.values()));
      }
    };

    void loadReporterHistory();

    return () => {
      mounted = false;
    };
  }, [userId]);

  const handleReporterNameChange = (value: string) => {
    setNama(value);

    const matched = reporterHistory.find(
      (item) => item.pelapor.trim().toLowerCase() === value.trim().toLowerCase()
    );

    if (matched) {
      setTelepon(matched.kontak ?? "");
      setEmail(matched.email ?? "");
    }
  };

  /* DAMAGE TYPES */

  const damageTypes = [
    {
      value: "Pecah / Patah",
      label: t("broken"),
    },
    {
      value: "Retak / Fisik",
      label: t("cracked"),
    },
    {
      value: "Tidak Berfungsi",
      label: t("notWorking"),
    },
  ];

  /* URGENCY */

  const urgencyOptions = [
    {
      value: "Rendah",
      label: t("low"),
      className: "low",
    },
    {
      value: "Sedang",
      label: t("medium"),
      className: "medium",
    },
    {
      value: "Tinggi / Darurat",
      label: t("high"),
      className: "high",
    },
  ];

  /* UPLOAD */

  const handleFile = async (
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const input = e.currentTarget;
    const selected = input.files?.[0];

    if (!selected) return;

    if (!ALLOWED_PHOTO_TYPES.includes(selected.type)) {
      showNotification(tn("photoFormat"));
      input.value = "";
      return;
    }

    if (selected.size > MAX_PHOTO_SIZE) {
      showNotification(tn("photoSize"));
      input.value = "";
      return;
    }

    if (preview) {
      URL.revokeObjectURL(preview);
    }

    /*
Tampilkan foto yang dipilih, lalu tunggu sampai IndexedDB selesai
menyimpan file sebelum memberi konfirmasi draft tersimpan.
*/
    setFile(selected);
    setPreview(URL.createObjectURL(selected));

    try {
      await savePhotoDraft(selected);
      showNotification(tn("photoSaved"), "success");
    } catch (error) {
      console.error("Gagal menyimpan draft foto ke IndexedDB:", error);
      showNotification(tn("photoSaveFailed"));
    }
  };

  const removeFile = () => {
    if (preview) {
      URL.revokeObjectURL(preview);
    }

    setFile(null);
    setPreview("");
    void removePhotoDraft().catch((error) => {
      console.error("Gagal menghapus draft foto:", error);
    });
  };

  /* KIRIM LAPORAN */

  const handleSubmit = async () => {
    /*
Data yang ditandai wajib harus terisi, dan foto bukti wajib disertakan.
*/
    if (
      !nama.trim() ||
      !lokasi.trim() ||
      !barang.trim() ||
      !deskripsi.trim() ||
      (jenis === "Lainnya..." && !jenisLainnya.trim())
    ) {
      showNotification(tn("requiredFields"));
      return;
    }

    if (!file) {
      showNotification(tn("photoRequired"));
      return;
    }

    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      showNotification(tn("photoFormat"));
      return;
    }

    if (file.size > MAX_PHOTO_SIZE) {
      showNotification(tn("photoSize"));
      return;
    }

    try {
      /*
Validasi user langsung ke Supabase Auth. Jika guest atau sesi tidak valid,
laporan tetap dikirim dengan user_id = null.
*/
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        console.warn("User tidak terautentikasi; laporan akan dikirim sebagai guest:", userError.message);
      }

      const validUser = user ?? null;

      /*
Nomor unik dibuat di browser agar pelapor tanpa login tidak
memerlukan izin membaca seluruh tabel untuk mencari nomor terakhir.
*/
      const randomSuffix = Math.floor(Math.random() * 9000) + 1000;
      const nomor = `LPR-${new Date().getFullYear()}-${Date.now()}-${randomSuffix}`;

      const prioritas =
        urgensi === "Tinggi / Darurat"
          ? "Tinggi"
          : urgensi;

      const jenisKerusakan =
        jenis === "Lainnya..."
          ? jenisLainnya.trim()
          : jenis;

      /*
Nama file aman dan path unik untuk menghindari nama yang bertabrakan.
*/
      const safeFileName = file.name
        .normalize("NFKD")
        .replace(/[^a-zA-Z0-9._-]/g, "-");

      const storagePath =
        `${validUser?.id ?? "guest"}/${Date.now()}-${safeFileName}`;

      const { error: uploadError } = await supabase.storage
        .from(PHOTO_BUCKET)
        .upload(storagePath, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        console.error("Gagal mengunggah foto:", uploadError);
        showNotification(
          tn("uploadFailed", { message: uploadError.message })
        );
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage
        .from(PHOTO_BUCKET)
        .getPublicUrl(storagePath);

      const { error: insertError } = await supabase
        .from("pengaduan")
        .insert({
          nomor,
          user_id: validUser?.id ?? null,

          pelapor: nama.trim(),
          kontak: telepon.trim() || null,
          email: email.trim() || null,

          lokasi: lokasi.trim(),
          barang: barang.trim(),
          jenis: jenisKerusakan,
          deskripsi: deskripsi.trim(),

          prioritas,
          status: "Pending",
          foto_url: publicUrl,
        });

      if (insertError) {
        console.error("Gagal menyimpan laporan:", insertError);

        showNotification(
          tn("insertFailed", { message: insertError.message })
        );
        return;
      }

      /*
Untuk pelapor tanpa login, simpan salinan ringkas di browser ini
agar laporan dapat tampil di Daftar Laporan tanpa membuka SELECT publik.
*/
      if (!user) {
        const anonymousReportsKey = "sisarpras-anonymous-reports";
        const parsedExisting = JSON.parse(
          localStorage.getItem(anonymousReportsKey) || "[]"
        );
        const existing = Array.isArray(parsedExisting)
          ? parsedExisting
          : [];

        const submittedAt = new Date().toISOString();

        existing.unshift({
          id: nomor,
          nomor,
          created_at: submittedAt,
          updated_at: submittedAt,
          pelapor: nama.trim(),
          kontak: telepon.trim() || null,
          email: email.trim() || null,
          barang: barang.trim(),
          lokasi: lokasi.trim(),
          jenis: jenisKerusakan,
          deskripsi: deskripsi.trim(),
          prioritas,
          status: "Pending",
          foto_url: publicUrl,
          user_id: null,
        });

        localStorage.setItem(
          anonymousReportsKey,
          JSON.stringify(existing.slice(0, 50))
        );
      }

      /*
Hapus draft teks dan foto setelah laporan berhasil tersimpan.
*/
      sessionStorage.removeItem(REPORT_DRAFT_KEY);
      try {
        await removePhotoDraft();
      } catch (draftCleanupError) {
        console.error("Laporan tersimpan, tetapi draft foto gagal dihapus:", draftCleanupError);
      }

      showNotification(
        tn("submitSuccess", { number: nomor }),
        "success"
      );
      window.setTimeout(() => {
        router.push(`/${locale}/laporan`);
      }, 1400);
    } catch (error) {
      console.error("Terjadi kesalahan:", error);
      showNotification(tn("genericError"));
    }
  };

  /* PROGRESS */

  const progress = useMemo(() => {
    const fields = [
      nama,
      telepon,
      email,
      lokasi,
      barang,
      jenis === "Lainnya..."
        ? jenisLainnya
        : jenis,
      urgensi,
      deskripsi,
      file,
    ];

    const filled =
      fields.filter(Boolean).length;

    return Math.round(
      (filled / fields.length) * 100
    );
  }, [
    nama,
    telepon,
    email,
    lokasi,
    barang,
    jenis,
    jenisLainnya,
    urgensi,
    deskripsi,
    file,
  ]);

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

      {/* PAGE HEADER */}

      <section className={styles.pageHeader}>
        <h1>{t("title")}</h1>

        <p>{t("subtitle")}</p>
      </section>

      {/* MAIN CONTENT */}

      <section className={styles.content}>
        <div className={styles.leftColumn}>

          {/* DATA PELAPOR */}

          <div className={styles.formCard}>
            <div className={styles.cardHeader}>

              <div className={styles.cardTitle}>
                <h2>
                  1. {t("reporterData")}
                </h2>
              </div>

              <span className={styles.headerBadge}>
                {t("reporterIdentity")}
              </span>

            </div>

            <div className={styles.formGridThree}>

              <div className={styles.field}>
                <label>
                  {t("reporter")}
                </label>

                <input
                  type="text"
                  placeholder={t(
                    "reporterPlaceholder"
                  )}
                  value={nama}
                  onChange={(e) =>
                    handleReporterNameChange(e.target.value)
                  }
                  list={userId && reporterHistory.length > 0 ? "reporter-history-options" : undefined}
                  autoComplete="off"
                  required
                />
                {userId && reporterHistory.length > 0 && (
                  <datalist id="reporter-history-options">
                    {reporterHistory.map((item, index) => (
                      <option
                        key={`${item.pelapor}-${index}`}
                        value={item.pelapor}
                      />
                    ))}
                  </datalist>
                )}
              </div>

              <div className={styles.field}>
                <label>
                  {t("phone")}
                </label>

                <input
                  type="text"
                  placeholder={t(
                    "phonePlaceholder"
                  )}
                  value={telepon}
                  onChange={(e) =>
                    setTelepon(e.target.value)
                  }
                />
              </div>

              <div className={styles.field}>
                <label>
                  {t("email")}
                </label>

                <input
                  type="email"
                  placeholder={t(
                    "emailPlaceholder"
                  )}
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                />
              </div>

            </div>

          </div>

          {/* DETAIL KERUSAKAN */}

          <div className={styles.formCard}>

            <div className={styles.cardHeader}>

              <div className={styles.cardTitle}>
                <h2>
                  2. {t("damageDetail")}
                </h2>
              </div>

              <span className={styles.required}>
                {t("required")}
              </span>

            </div>

            <div className={styles.formGridTwo}>

              <div className={styles.field}>
                <label>
                  {t("location")}
                </label>

                <input
                  type="text"
                  placeholder={t(
                    "locationPlaceholder"
                  )}
                  value={lokasi}
                  onChange={(e) =>
                    setLokasi(e.target.value)
                  }
                  required
                />
              </div>

              <div className={styles.field}>
                <label>
                  {t("damagedItem")}
                </label>

                <input
                  type="text"
                  placeholder={t(
                    "damagedItemPlaceholder"
                  )}
                  value={barang}
                  onChange={(e) =>
                    setBarang(e.target.value)
                  }
                  required
                />
              </div>

            </div>

            {/* JENIS KERUSAKAN */}

            <div className={styles.optionSection}>

              <label>
                {t("damageType")}
              </label>

              <div className={styles.damageOptions}>

                {damageTypes.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={
                      jenis === item.value
                        ? styles.optionActive
                        : styles.option
                    }
                    onClick={() => {
                      setJenis(item.value);
                      setJenisLainnya("");
                    }}
                  >
                    {item.label}
                  </button>
                ))}

                <button
                  type="button"
                  className={
                    jenis === "Lainnya..."
                      ? styles.optionActive
                      : styles.option
                  }
                  onClick={() =>
                    setJenis("Lainnya...")
                  }
                >
                  {t("other")}
                </button>

              </div>

              {jenis === "Lainnya..." && (
                <div
                  className={
                    styles.otherDamageField
                  }
                >
                  <input
                    type="text"
                    placeholder={t(
                      "otherPlaceholder"
                    )}
                    value={jenisLainnya}
                    onChange={(e) =>
                      setJenisLainnya(
                        e.target.value
                      )
                    }
                    autoFocus
                  />
                </div>
              )}

            </div>

            {/* URGENSI */}

            <div className={styles.optionSection}>

              <div className={styles.urgencyHeader}>

                <label>
                  {t("urgency")}
                </label>



              </div>

              <div className={styles.urgencyOptions}>

                {urgencyOptions.map(
                  (item) => (
                    <button
                      key={item.value}
                      type="button"
                      className={
                        urgensi === item.value
                          ? `${styles.urgencyOption} ${styles.urgencySelected}`
                          : styles.urgencyOption
                      }
                      onClick={() =>
                        setUrgensi(
                          item.value
                        )
                      }
                    >

                      <span
                        className={
                          item.className ===
                          "low"
                            ? styles.lowText
                            : item.className ===
                              "medium"
                            ? styles.mediumText
                            : styles.highText
                        }
                      >
                        {item.label}
                      </span>

                      <span
                        className={
                          urgensi ===
                          item.value
                            ? styles.radioSelected
                            : styles.radio
                        }
                      />

                    </button>
                  )
                )}

              </div>

            </div>

            {/* DESKRIPSI */}

            <div className={styles.field}>

              <div
                className={
                  styles.descriptionHeader
                }
              >

                <label>
                  {t("description")}
                </label>

                <span>
                  {deskripsi.length} / 300{" "}
                  {t("characterCount")}
                </span>

              </div>

              <textarea
                maxLength={300}
                placeholder={t(
                  "descriptionPlaceholder"
                )}
                value={deskripsi}
                onChange={(e) =>
                  setDeskripsi(
                    e.target.value
                  )
                }
              />

            </div>

          </div>

          {/* FOTO */}

          <div className={styles.formCard}>

            <div className={styles.cardHeader}>

              <div className={styles.cardTitle}>
                <h2>
                  3. {t("photoEvidence")} <span style={{ color: "#e24b4b" }}>*</span>
                </h2>
              </div>

              <span className={styles.headerBadge}>
                {tn("maxPhotoSize")}
              </span>

            </div>

            {!file ? (

              <label className={styles.uploadBox}>

                <div className={styles.uploadIcon}>
                  <UploadIcon />
                </div>

                <div className={styles.uploadText}>

                  <strong>
                    {t("uploadTitle")}
                  </strong>

                  <span>
                    {t("uploadDescription")}
                  </span>

                </div>

                <span
                  className={
                    styles.chooseFile
                  }
                >
                  {t("chooseFile")}
                </span>

                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleFile}
                  hidden
                />

              </label>

            ) : (

              <div className={styles.filePreview}>

                <div className={styles.fileLeft}>

                  <img
                    src={preview}
                    alt={t("photoEvidence")}
                  />

                  <div>

                    <strong>
                      {file.name}
                    </strong>

                    <span>
                      {(
                        file.size /
                        1024 /
                        1024
                      ).toFixed(1)}
                      MB •{" "}
                      {t("readyUpload")}
                    </span>

                  </div>

                </div>

                <button
                  type="button"
                  className={
                    styles.deleteButton
                  }
                  onClick={removeFile}
                  aria-label={t(
                    "deletePhoto"
                  )}
                >
                  <TrashIcon />
                </button>

              </div>

            )}

          </div>

          {/* ACTIONS */}

          <div className={styles.actions}>

            <Link
              href={`/${locale}`}
              className={
                styles.cancelButton
              }
            >
              {t("cancelBack")}
            </Link>

            <div
              className={
                styles.actionRight
              }
            >

              <button
                type="button"
                className={
                  styles.submitButton
                }
                onClick={handleSubmit}
              >
                {t("submit")}

                <SendIcon />
              </button>

            </div>

          </div>

        </div>

        {/* RIGHT COLUMN */}

        <aside
          className={styles.rightColumn}
        >

          {/* SUMMARY */}

          <div className={styles.summaryCard}>

            <div
              className={
                styles.summaryHeader
              }
            >

              <div
                className={
                  styles.summaryTitle
                }
              >
                <ClipboardIcon />

                <h2>
                  {t("summary")}
                </h2>
              </div>

              <span
                className={
                  styles.readyBadge
                }
              >
                {progress === 100
                  ? t("readyToSend")
                  : t("incomplete")}
              </span>

            </div>

            <div
              className={
                styles.summaryList
              }
            >

              <SummaryRow
                label={t("reporter")}
                value={nama || "–"}
              />

              <SummaryRow
                label={t("phoneSummary")}
                value={telepon || "–"}
              />

              <SummaryRow
                label={t("email")}
                value={email || "–"}
              />

              <SummaryRow
                label={t("locationSummary")}
                value={lokasi || "–"}
              />

              <SummaryRow
                label={t("itemSummary")}
                value={barang || "–"}
              />

              <SummaryRow
                label={t("typeSummary")}
                value={
                  jenis === "Lainnya..."
                    ? jenisLainnya ||
                      t("other")
                    : jenis ===
                      "Pecah / Patah"
                    ? t("broken")
                    : jenis ===
                      "Retak / Fisik"
                    ? t("cracked")
                    : t("notWorking")
                }
                badge
              />

              <SummaryRow
                label={t("urgencySummary")}
                value={
                  urgensi === "Rendah"
                    ? t("low")
                    : urgensi === "Sedang"
                    ? t("medium")
                    : t("high")
                }
                urgency
                urgencyType={urgensi}
              />

              <SummaryRow
                label={t("description")}
                value={deskripsi || "–"}
              />

              <SummaryRow
                label={t("photoSummary")}
                value={
                  file
                    ? t("photoAttached")
                    : t("noPhoto")
                }
                image
              />

            </div>

            <div
              className={
                styles.completeness
              }
            >

              <div
                className={
                  styles.completenessHeader
                }
              >

                <span>
                  {t("formCompleteness")}
                </span>

                <strong>
                  {progress}%
                </strong>

              </div>

              <div
                className={
                  styles.progressTrack
                }
              >
                <div
                  className={
                    styles.progressBar
                  }
                  style={{
                    width: `${progress}%`,
                  }}
                />
              </div>

            </div>

          </div>

          {/* GUIDE */}

          <div
            className={
              styles.guideCard
            }
          >

            <div
              className={
                styles.guideTitle
              }
            >
              <ClipboardIcon />

              <strong>
                {t("guide")}
              </strong>
            </div>

            <GuideItem>
              {t("guideReporter")}
            </GuideItem>

            <GuideItem>
              {t("guideLocation")}
            </GuideItem>

            <GuideItem>
              {t("guideDamage")}
            </GuideItem>

            <GuideItem>
              {t("guideUrgency")}
            </GuideItem>

          </div>

        </aside>

      </section>

      <Footer />
    </main>
  );
}

/* SUMMARY ROW */

function SummaryRow({
  label,
  value,
  badge,
  urgency,
  image,
  urgencyType,
}: {
  label: string;
  value: string;
  badge?: boolean;
  urgency?: boolean;
  image?: boolean;
  urgencyType?: string;
}) {
  return (
    <div className={styles.summaryRow}>

      <span
        className={
          styles.summaryLabel
        }
      >
        {label}
      </span>

      {badge ? (

        <span
          className={
            styles.summaryTypeBadge
          }
        >
          {value}
        </span>

      ) : urgency ? (

        <span
          className={`${styles.summaryUrgency} ${
            urgencyType === "Rendah"
              ? styles.summaryUrgencyLow
              : urgencyType ===
                "Tinggi / Darurat"
              ? styles.summaryUrgencyHigh
              : styles.summaryUrgencyMedium
          }`}
        >
          {value}
        </span>

      ) : image ? (

        <span
          className={
            styles.summaryImageValue
          }
        >
          <ImageIcon />

          {value}
        </span>

      ) : (

        <strong
          className={
            styles.summaryValue
          }
        >
          {value}
        </strong>

      )}

    </div>
  );
}

/* GUIDE ITEM */

function GuideItem({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={
        styles.guideItem
      }
    >

      <span
        className={
          styles.guideCheck
        }
      >
        <CheckSmall />
      </span>

      <p>{children}</p>

    </div>
  );
}