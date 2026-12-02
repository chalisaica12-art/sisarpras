"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";
import styles from "./page.module.css";

/* =========================================================
   TYPE
========================================================= */

type DistributionItem = {
  id: number;
  barangId?: any;
  tanggal: string; // format dd-mm-yyyy
  bulan: number;
  tahun: number;
  nama: string;
  kode: string;
  lokasi?: string;
  lokasiAsal?: string;
  lokasiTujuan?: string;
  penerima?: string;
  jabatanPenerima?: string;
  nipPenerima?: string;
  jumlah?: number;
  keterangan?: string;
  kondisi?: string;
  jumlahBaik: number;
  jumlahRusakRingan: number;
  jumlahRusakBerat: number;
};

type BarangOption = {
  id: any;
  kode: string;
  nama: string;
  lokasi: string;
  jumlah: number;
  tahunPembelian?: string;
  kondisi?: string;
  asalPerolehan?: string;
  jumlahBaik?: number;
  jumlahRusakRingan?: number;
  jumlahRusakBerat?: number;
};

type SortKey = "tanggal" | "nama" | "kode" | "lokasi" | "penerima";
type SortDirection = "asc" | "desc";
type PerolehanOption = { id: number; nama: string };

/* =========================================================
   DATA TETAP UNTUK BERITA ACARA
========================================================= */

const PIHAK_PERTAMA = {
  nama: "Atik Rahmawati, S.Pd",
  jabatan: "Wakasarana",
  nip: "19740401 200903 2 001",
};

const KEPALA_SEKOLAH = {
  nama: "Dr. Drs. Gunawan Dwiyono, S.ST., M.Pd",
  nip: "19670930 199512 1 002",
};

const KOTA = "Malang";
const LOKASI_MASUK_DEFAULT = "";

async function generateKodeBarang(): Promise<string> {
  const { data, error } = await supabase.rpc("generate_kode_barang", {
    p_klasifikasi: "1.3.2.08.01.10.087",
  });
  if (error) throw new Error(`Gagal membuat kode barang: ${error.message}`);
  if (!data) throw new Error("Kode barang otomatis tidak berhasil dibuat.");
  return String(data);
}

function normalizeNamaBarang(value: string) {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");
}

function sameText(a: string, b: string) {
  return a.trim().toLocaleLowerCase("id-ID") === b.trim().toLocaleLowerCase("id-ID");
}

/* =========================================================
   BULAN
========================================================= */

const months = [
  { value: 1, label: "Januari" },
  { value: 2, label: "Februari" },
  { value: 3, label: "Maret" },
  { value: 4, label: "April" },
  { value: 5, label: "Mei" },
  { value: 6, label: "Juni" },
  { value: 7, label: "Juli" },
  { value: 8, label: "Agustus" },
  { value: 9, label: "September" },
  { value: 10, label: "Oktober" },
  { value: 11, label: "November" },
  { value: 12, label: "Desember" },
];

const dayNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

/* =========================================================
   HELPER
========================================================= */

function escapeHtml(value: string | number | undefined | null) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const satuan = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];

function terbilang(n: number): string {
  if (n < 12) return satuan[n];
  if (n < 20) return `${terbilang(n - 10)} belas`;
  if (n < 100) return `${terbilang(Math.floor(n / 10))} puluh${n % 10 ? " " + terbilang(n % 10) : ""}`;
  if (n < 200) return `seratus${n - 100 ? " " + terbilang(n - 100) : ""}`;
  if (n < 1000) return `${terbilang(Math.floor(n / 100))} ratus${n % 100 ? " " + terbilang(n % 100) : ""}`;
  if (n < 2000) return `seribu${n - 1000 ? " " + terbilang(n - 1000) : ""}`;
  if (n < 1000000) return `${terbilang(Math.floor(n / 1000))} ribu${n % 1000 ? " " + terbilang(n % 1000) : ""}`;
  return String(n);
}

function capitalizeFirst(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function todayInputValue() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function rowToItem(row: any): DistributionItem {
  const [year, month, day] = String(row.tanggal).slice(0, 10).split("-");
  const total = Number(row.jumlah ?? 0);

  let baik = Number(row.jumlah_baik ?? 0);
  let ringan = Number(row.jumlah_rusak_ringan ?? 0);
  let berat = Number(row.jumlah_rusak_berat ?? 0);

  // Fallback untuk data lama yang hanya punya kolom `kondisi`
  if (baik + ringan + berat === 0) {
    const k = String(row.kondisi ?? "Baik").toLowerCase();
    if (k.includes("berat")) berat = total;
    else if (k.includes("ringan")) ringan = total;
    else baik = total;
  }

  return {
    id: Number(row.id),
    barangId: row.barang_id ?? undefined,
    tanggal: `${day}-${month}-${year}`,
    bulan: Number(month),
    tahun: Number(year),
    nama: String(row.nama_barang ?? ""),
    kode: String(row.kode_barang ?? ""),
    lokasi: row.lokasi ?? row.lokasi_asal ?? undefined,
    lokasiAsal: row.lokasi_asal ?? undefined,
    lokasiTujuan: row.lokasi_tujuan ?? undefined,
    penerima: row.penerima ?? undefined,
    jabatanPenerima: row.jabatan_penerima ?? undefined,
    nipPenerima: row.nip_penerima ?? undefined,
    jumlah: row.jumlah ?? undefined,
    keterangan: row.keterangan ?? undefined,
    kondisi: row.kondisi ?? undefined,
    jumlahBaik: baik,
    jumlahRusakRingan: ringan,
    jumlahRusakBerat: berat,
  };
}

function itemTime(item: DistributionItem) {
  return new Date(item.tahun, item.bulan - 1, Number(item.tanggal.slice(0, 2))).getTime();
}

function sortItems(data: DistributionItem[], key: SortKey, direction: SortDirection) {
  const copy = [...data];
  copy.sort((a, b) => {
    let result = 0;
    if (key === "tanggal") {
      result = itemTime(a) - itemTime(b);
    } else {
      result = String(a[key] ?? "").localeCompare(String(b[key] ?? ""), "id", {
        numeric: true,
        sensitivity: "base",
      });
    }
    return direction === "asc" ? result : -result;
  });
  return copy;
}

/* =========================================================
   STYLE MODAL & NOTIFIKASI
========================================================= */

const overlayStyle: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 9998,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 20,
  background: "rgba(15, 23, 42, 0.5)",
  backdropFilter: "blur(3px)",
};

const cardStyle: React.CSSProperties = {
  width: "min(520px, 100%)",
  maxHeight: "92vh",
  overflowY: "auto",
  padding: "24px 26px",
  borderRadius: 18,
  background: "#ffffff",
  boxShadow: "0 24px 60px rgba(15, 23, 42, 0.3)",
  animation: "distribusiIn 0.2s ease-out",
};

const labelStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 6,
  color: "#63718a",
  fontSize: 12,
  fontWeight: 650,
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  height: 42,
  padding: "0 12px",
  outline: "none",
  color: "#243b63",
  background: "#ffffff",
  border: "1px solid #d9e0eb",
  borderRadius: 10,
  fontSize: 13,
  boxSizing: "border-box",
};

const gridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: 14,
  marginTop: 18,
};

const fullStyle: React.CSSProperties = { gridColumn: "1 / -1" };

const cancelButtonStyle: React.CSSProperties = {
  flex: 1,
  height: 42,
  borderRadius: 10,
  border: "1px solid #dce2ea",
  background: "#ffffff",
  color: "#526078",
  fontSize: 13,
  fontWeight: 650,
  cursor: "pointer",
};

const saveButtonStyle: React.CSSProperties = {
  flex: 1,
  height: 42,
  borderRadius: 10,
  border: "1px solid #2864e8",
  background: "#2864e8",
  color: "#ffffff",
  fontSize: 13,
  fontWeight: 650,
  cursor: "pointer",
};

function toastStyle(type: "success" | "error"): React.CSSProperties {
  return {
    position: "fixed",
    top: 24,
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: 9999,
    display: "flex",
    alignItems: "center",
    gap: 10,
    width: "max-content",
    minWidth: 0,
    maxWidth: "min(420px, calc(100vw - 32px))",
    padding: "10px 13px",
    borderRadius: 10,
    fontSize: 12,
    lineHeight: 1.45,
    fontWeight: 600,
    boxSizing: "border-box",
    boxShadow: "0 12px 32px rgba(15, 23, 42, 0.18)",
    background: type === "success" ? "#dcfce7" : "#fee2e2",
    color: type === "success" ? "#166534" : "#991b1b",
    border: type === "success" ? "1px solid #86efac" : "1px solid #fca5a5",
  };
}

const toastCloseStyle: React.CSSProperties = {
  marginLeft: "auto",
  border: "none",
  background: "transparent",
  color: "inherit",
  fontSize: 17,
  lineHeight: 1,
  padding: 2,
  cursor: "pointer",
};

/* =========================================================
   ICON
========================================================= */

function Icon({ children, size = 18 }: { children: React.ReactNode; size?: number }) {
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

function PrintIcon() {
  return (
    <Icon size={17}>
      <path d="M6 9V3h12v6" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <path d="M6 14h12v7H6z" />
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

/* =========================================================
   PAGE
========================================================= */

export default function DistribusiPage() {
  const [barangMasukData, setBarangMasukData] = useState<DistributionItem[]>([]);
  const [barangKeluarData, setBarangKeluarData] = useState<DistributionItem[]>([]);
  const [barangOptions, setBarangOptions] = useState<BarangOption[]>([]);
  const [perolehanOptions, setPerolehanOptions] = useState<PerolehanOption[]>([]);

  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function loadData() {
    const [masuk, keluar, barang, perolehan] = await Promise.all([
      supabase.from("barang_masuk").select("*").order("tanggal", { ascending: true }),
      supabase.from("barang_keluar").select("*").order("tanggal", { ascending: true }),
      supabase
        .from("barang")
        .select(
          "id, kode_barang, nama_barang, lokasi, jumlah, jumlah_baik, jumlah_rusak_ringan, jumlah_rusak_berat, tahun_pembelian, kondisi, asal_perolehan"
        )
        .eq("is_active", true)
        .order("nama_barang", { ascending: true }),
      supabase.from("data_perolehan").select("id, nama").order("nama", { ascending: true }),
    ]);

    if (masuk.error) {
      setErrorMessage(`Gagal memuat barang masuk: ${masuk.error.message}`);
    } else {
      setBarangMasukData((masuk.data ?? []).map(rowToItem));
    }

    if (keluar.error) {
      setErrorMessage(`Gagal memuat barang keluar: ${keluar.error.message}`);
    } else {
      setBarangKeluarData((keluar.data ?? []).map(rowToItem));
    }

    if (perolehan.error) {
      setErrorMessage(`Gagal memuat data perolehan: ${perolehan.error.message}`);
      setPerolehanOptions([]);
    } else {
      setPerolehanOptions(
        (perolehan.data ?? [])
          .map((item: any) => ({
            id: Number(item.id),
            nama: String(item.nama ?? "").trim(),
          }))
          .filter((item: PerolehanOption) => item.nama)
      );
    }

    if (!barang.error) {
      setBarangOptions(
        (barang.data ?? []).map((item: any) => ({
          id: item.id,
          kode: String(item.kode_barang ?? ""),
          nama: String(item.nama_barang ?? ""),
          lokasi: String(item.lokasi ?? ""),
          jumlah: Number(item.jumlah ?? 0),
          tahunPembelian: String(item.tahun_pembelian ?? ""),
          kondisi: String(item.kondisi ?? "Baik"),
          asalPerolehan: String(item.asal_perolehan ?? ""),
          jumlahBaik: Number(item.jumlah_baik ?? 0),
          jumlahRusakRingan: Number(item.jumlah_rusak_ringan ?? 0),
          jumlahRusakBerat: Number(item.jumlah_rusak_berat ?? 0),
        }))
      );
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  /* NOTIFIKASI OTOMATIS HILANG */

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(""), 4000);
    return () => clearTimeout(timer);
  }, [notification]);

  useEffect(() => {
    if (!errorMessage) return;
    const timer = setTimeout(() => setErrorMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [errorMessage]);

  /* TAHUN OTOMATIS */

  const currentYear = new Date().getFullYear();

  const availableYears = useMemo(() => {
    const years = [
      currentYear,
      ...barangMasukData.map((item) => item.tahun),
      ...barangKeluarData.map((item) => item.tahun),
    ];
    return [...new Set(years)].sort((a, b) => b - a);
  }, [barangMasukData, barangKeluarData, currentYear]);

  /* FILTER PERIODE */

  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [appliedMonth, setAppliedMonth] = useState(new Date().getMonth() + 1);
  const [appliedYear, setAppliedYear] = useState(currentYear);

  /* SEARCH */

  const [searchMasuk, setSearchMasuk] = useState("");
  const [searchKeluar, setSearchKeluar] = useState("");

  /* SORTING */

  const [sortMasuk, setSortMasuk] = useState<SortKey>("tanggal");
  const [sortMasukDirection, setSortMasukDirection] = useState<SortDirection>("asc");
  const [sortKeluar, setSortKeluar] = useState<SortKey>("tanggal");
  const [sortKeluarDirection, setSortKeluarDirection] = useState<SortDirection>("asc");

  /* PAGINATION */

  const rowsPerPage = 5;
  const [pageMasuk, setPageMasuk] = useState(1);
  const [pageKeluar, setPageKeluar] = useState(1);

  // Pilihan cetak dipertahankan meskipun admin berpindah halaman.
  const [selectedMasuk, setSelectedMasuk] = useState<number[]>([]);
  const [selectedKeluar, setSelectedKeluar] = useState<number[]>([]);
  const [printPickerType, setPrintPickerType] = useState<"masuk" | "keluar" | null>(null);

  const monthName = months.find((month) => month.value === appliedMonth)?.label ?? "";

  /* FILTER */

  const filteredMasuk = useMemo(() => {
    const search = searchMasuk.toLowerCase().trim();
    return barangMasukData.filter((item) => {
      const matchesPeriod = item.bulan === appliedMonth && item.tahun === appliedYear;
      const matchesSearch =
        search === "" ||
        item.nama.toLowerCase().includes(search) ||
        item.kode.toLowerCase().includes(search) ||
        item.lokasi?.toLowerCase().includes(search);
      return matchesPeriod && matchesSearch;
    });
  }, [barangMasukData, searchMasuk, appliedMonth, appliedYear]);

  const filteredKeluar = useMemo(() => {
    const search = searchKeluar.toLowerCase().trim();
    return barangKeluarData.filter((item) => {
      const matchesPeriod = item.bulan === appliedMonth && item.tahun === appliedYear;
      const matchesSearch =
        search === "" ||
        item.nama.toLowerCase().includes(search) ||
        item.kode.toLowerCase().includes(search) ||
        item.penerima?.toLowerCase().includes(search);
      return matchesPeriod && matchesSearch;
    });
  }, [barangKeluarData, searchKeluar, appliedMonth, appliedYear]);

  /* SORT */

  const sortedMasuk = useMemo(
    () => sortItems(filteredMasuk, sortMasuk, sortMasukDirection),
    [filteredMasuk, sortMasuk, sortMasukDirection]
  );

  const sortedKeluar = useMemo(
    () => sortItems(filteredKeluar, sortKeluar, sortKeluarDirection),
    [filteredKeluar, sortKeluar, sortKeluarDirection]
  );

  /* PAGINATION */

  const totalPagesMasuk = Math.max(1, Math.ceil(sortedMasuk.length / rowsPerPage));
  const currentMasuk = sortedMasuk.slice((pageMasuk - 1) * rowsPerPage, pageMasuk * rowsPerPage);

  const totalPagesKeluar = Math.max(1, Math.ceil(sortedKeluar.length / rowsPerPage));
  const currentKeluar = sortedKeluar.slice((pageKeluar - 1) * rowsPerPage, pageKeluar * rowsPerPage);

  function handleShow() {
    setAppliedMonth(selectedMonth);
    setAppliedYear(selectedYear);
    setPageMasuk(1);
    setPageKeluar(1);
    setSearchMasuk("");
    setSearchKeluar("");
  }

  /* =======================================================
     FORM BARANG MASUK
  ======================================================= */

  const [masukModalOpen, setMasukModalOpen] = useState(false);

  const initialMasukForm = () => ({
    nama: "",
    kode: "",
    barangId: "",
    tanggal: todayInputValue(),
    jumlahBaik: "0",
    jumlahRusakRingan: "0",
    jumlahRusakBerat: "0",
    lokasi: LOKASI_MASUK_DEFAULT,
    asalPerolehan: "",
  });

  const [masukForm, setMasukForm] = useState(initialMasukForm);

  function openMasukModal() {
    setMasukForm(initialMasukForm());
    setMasukModalOpen(true);
  }

  function showPeriodOf(tanggal: string) {
    const [year, month] = tanggal.split("-").map(Number);
    setSelectedMonth(month);
    setSelectedYear(year);
    setAppliedMonth(month);
    setAppliedYear(year);
    setPageMasuk(1);
    setPageKeluar(1);
    setSearchMasuk("");
    setSearchKeluar("");
  }

  async function resolveNamaMasuk(namaInput: string) {
    const nama = namaInput.trim().replace(/\s+/g, " ");
    if (!nama) {
      setMasukForm((previous) => ({ ...previous, kode: "", barangId: "" }));
      return;
    }
    const lokasi = masukForm.lokasi.trim();
    const existing = barangOptions.find(
      (item) => normalizeNamaBarang(item.nama) === normalizeNamaBarang(nama) && sameText(item.lokasi, lokasi)
    );
    if (existing) {
      setMasukForm((previous) => ({
        ...previous,
        nama,
        kode: existing.kode,
        barangId: String(existing.id),
      }));
      return;
    }
    try {
      const kode = await generateKodeBarang();
      setMasukForm((previous) => ({ ...previous, nama, kode, barangId: "" }));
    } catch (error: any) {
      setErrorMessage(error?.message || "Gagal membuat kode barang.");
    }
  }

  async function handleSubmitMasuk(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nama = masukForm.nama.trim().replace(/\s+/g, " ");
    const lokasi = masukForm.lokasi.trim();
    const jumlahBaik = Number(masukForm.jumlahBaik || 0);
    const jumlahRusakRingan = Number(masukForm.jumlahRusakRingan || 0);
    const jumlahRusakBerat = Number(masukForm.jumlahRusakBerat || 0);
    const jumlah = jumlahBaik + jumlahRusakRingan + jumlahRusakBerat;

    if (!nama || !masukForm.tanggal || !lokasi || !masukForm.asalPerolehan) {
      setErrorMessage("Mohon lengkapi nama barang, tanggal, lokasi, dan asal perolehan.");
      return;
    }
    if (!perolehanOptions.some((item) => item.nama === masukForm.asalPerolehan)) {
      setErrorMessage("Asal perolehan tidak valid. Silakan pilih sumber yang tersedia pada Data Perolehan.");
      return;
    }
    if (
      ![jumlahBaik, jumlahRusakRingan, jumlahRusakBerat].every((n) => Number.isInteger(n) && n >= 0) ||
      jumlah < 1
    ) {
      setErrorMessage("Isi minimal satu jumlah kondisi. Semua jumlah harus bilangan bulat minimal 0.");
      return;
    }

    setSaving(true);
    try {
      const existing = barangOptions.find(
        (item) => normalizeNamaBarang(item.nama) === normalizeNamaBarang(nama) && sameText(item.lokasi, lokasi)
      );
      const kode = existing?.kode || masukForm.kode || (await generateKodeBarang());

      const { error } = await supabase.rpc("catat_barang_masuk", {
        p_nama_barang: nama,
        p_kode_barang: kode,
        p_tanggal: masukForm.tanggal,
        p_jumlah_baik: jumlahBaik,
        p_jumlah_rusak_ringan: jumlahRusakRingan,
        p_jumlah_rusak_berat: jumlahRusakBerat,
        p_lokasi: lokasi,
        p_asal_perolehan: masukForm.asalPerolehan,
      });
      if (error) throw error;

      setMasukModalOpen(false);
      setNotification("Data barang masuk berhasil ditambahkan dan stok diperbarui.");
      showPeriodOf(masukForm.tanggal);
      await loadData();
    } catch (error: any) {
      setErrorMessage(`Gagal menyimpan barang masuk: ${error?.message || "Terjadi kesalahan."}`);
    } finally {
      setSaving(false);
    }
  }

  /* =======================================================
     FORM BARANG KELUAR
  ======================================================= */

  const [keluarModalOpen, setKeluarModalOpen] = useState(false);

  const initialKeluarForm = () => ({
    nama: "",
    kode: "",
    barangId: "",
    lokasiAsal: "",
    lokasiTujuan: "",
    tanggal: todayInputValue(),
    jumlah: "1",
    penerima: "",
    jabatan: "",
    nip: "",
  });

  const [keluarForm, setKeluarForm] = useState(initialKeluarForm);

  function openKeluarModal() {
    setKeluarForm(initialKeluarForm());
    setKeluarModalOpen(true);
  }

  async function handleSubmitKeluar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const penerima = keluarForm.penerima.trim();
    const jumlah = Number(keluarForm.jumlah);
    const lokasiAsal = keluarForm.lokasiAsal.trim();
    const lokasiTujuan = keluarForm.lokasiTujuan.trim();

    if (!keluarForm.barangId || !keluarForm.tanggal || !penerima || !lokasiAsal || !lokasiTujuan) {
      setErrorMessage("Mohon pilih barang, lokasi asal, lokasi tujuan, tanggal, jumlah, dan penerima.");
      return;
    }
    if (sameText(lokasiAsal, lokasiTujuan)) {
      setErrorMessage("Lokasi asal dan tujuan tidak boleh sama.");
      return;
    }
    if (!Number.isInteger(jumlah) || jumlah < 1) {
      setErrorMessage("Jumlah harus berupa angka minimal 1.");
      return;
    }

    const barang = barangOptions.find((item) => String(item.id) === String(keluarForm.barangId));
    if (!barang) {
      setErrorMessage("Barang pada lokasi asal tidak ditemukan. Muat ulang halaman dan coba lagi.");
      return;
    }
    if (!sameText(barang.lokasi, lokasiAsal)) {
      setErrorMessage("Lokasi asal tidak sesuai dengan data barang yang dipilih.");
      return;
    }
    if (jumlah > Number(barang.jumlah ?? 0)) {
      setErrorMessage(
        `Stok ${barang.nama} di ${barang.lokasi} tidak mencukupi. Stok tersedia: ${Number(barang.jumlah ?? 0)}.`
      );
      return;
    }

    setSaving(true);
    try {
      // Kode tujuan hanya dibuat jika barang dengan nama + lokasi tujuan belum ada.
      const target = barangOptions.find(
        (item) => normalizeNamaBarang(item.nama) === normalizeNamaBarang(barang.nama) && sameText(item.lokasi, lokasiTujuan)
      );
      const kodeTujuan = target ? null : await generateKodeBarang();

      const { error } = await supabase.rpc("proses_distribusi_barang", {
        p_barang_asal_id: Number(barang.id),
        p_jumlah: jumlah,
        p_tanggal: keluarForm.tanggal,
        p_lokasi_tujuan: lokasiTujuan,
        p_kode_tujuan: kodeTujuan,
        p_penerima: penerima,
        p_jabatan_penerima: keluarForm.jabatan.trim() || null,
        p_nip_penerima: keluarForm.nip.trim() || null,
        p_keterangan: null,
      });
      if (error) throw error;

      setKeluarModalOpen(false);
      setNotification(`Distribusi ${barang.nama} berhasil. ${jumlah} unit dipindahkan dari ${lokasiAsal} ke ${lokasiTujuan}.`);
      showPeriodOf(keluarForm.tanggal);
      await loadData();
    } catch (error: any) {
      setErrorMessage(`Gagal mendistribusikan barang: ${error?.message || "Terjadi kesalahan."}`);
    } finally {
      setSaving(false);
    }
  }

  /* =======================================================
     PRINT (iframe tersembunyi, tidak pindah halaman)
  ======================================================= */

  function printHtml(html: string) {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";

    document.body.appendChild(iframe);

    const frameWindow = iframe.contentWindow;
    const frameDocument = frameWindow?.document;

    if (!frameWindow || !frameDocument) {
      iframe.remove();
      setErrorMessage("Gagal menyiapkan halaman cetak.");
      return;
    }

    frameDocument.open();
    frameDocument.write(html);
    frameDocument.close();

    const cleanup = () => {
      if (document.body.contains(iframe)) {
        document.body.removeChild(iframe);
      }
    };

    frameWindow.onafterprint = cleanup;

    setTimeout(() => {
      frameWindow.focus();
      frameWindow.print();
      setTimeout(cleanup, 60000);
    }, 600);
  }

  function toggleSelection(id: number, selected: number[], setter: (value: number[]) => void) {
    setter(selected.includes(id) ? selected.filter((selectedId) => selectedId !== id) : [...selected, id]);
  }

  const kopHtml = `
    <header class="kop">
      <img class="logo" src="/logo-jatim.png" alt="Logo Jawa Timur" />
      <div class="identitas">
        <div class="provinsi">PEMERINTAH PROVINSI JAWA TIMUR</div>
        <div class="dinas">DINAS PENDIDIKAN</div>
        <div class="sekolah">SMK NEGERI 4 KOTA MALANG</div>
        <div class="alamat">Jalan Tanimbar Nomor 22, Kasin, Klojen, Malang, Jawa Timur 65117</div>
        <div class="kontak">Telepon (0341) 353798, Faksimile (0341) 363099, Laman www.smkn4malang.sch.id, Pos-el mail@smkn4malang.sch.id</div>
      </div><div class="kop-spacer" aria-hidden="true"></div>
    </header>
  `;

  const kopCss = `
    .kop { width: 100%; display: grid; grid-template-columns: 90px minmax(0,1fr) 90px; align-items: center; padding: 0 0 8px; border-bottom: 2px solid #222; margin-bottom: 16px; }
    .logo { width: 76px; height: 96px; object-fit: contain; display: block; justify-self: center; }
    .identitas { text-align: center; line-height: 1.22; padding: 0 4px; }
    .provinsi { font-size: 15px; font-weight: 400; letter-spacing: .1px; }
    .dinas { font-size: 14px; }
    .sekolah { font-size: 18px; font-weight: 700; margin: 1px 0; }
    .alamat { font-size: 9px; white-space: normal; }
    .kontak { font-size: 8px; white-space: normal; }
    .kop-spacer { width: 90px; }
  `;

  /* ---------- PRINT BARANG MASUK ---------- */

  function handlePrintMasuk() {
    const selectedItems = sortedMasuk.filter((item) => selectedMasuk.includes(item.id));
    if (selectedItems.length === 0) {
      setErrorMessage("Pilih minimal satu data barang masuk untuk dicetak.");
      return;
    }

    const rows = selectedItems
      .map(
        (item, index) => `
          <tr>
            <td>${index + 1}</td>
            <td>${escapeHtml(item.tanggal)}</td>
            <td>${escapeHtml(item.nama)}</td>
            <td>${escapeHtml(item.kode)}</td>
            <td>${item.jumlah ?? 1}</td>
            <td>${item.jumlahBaik}</td>
            <td>${item.jumlahRusakRingan}</td>
            <td>${item.jumlahRusakBerat}</td>
            <td>${escapeHtml(item.lokasi || "-")}</td>
          </tr>
        `
      )
      .join("");

    setPrintPickerType(null);
    printHtml(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>&nbsp;</title>
          <style>
            @page { size: A4 portrait; margin: 15mm; }
            * { box-sizing: border-box; }
            body { font-family: Arial, Helvetica, sans-serif; color: #222; margin: 0; padding: 0; }
            ${kopCss}
            h2 { text-align: center; font-size: 16px; margin: 0 0 5px; }
            p { text-align: center; font-size: 11px; margin: 0 0 6px; }
            p.periode { margin-bottom: 16px; font-weight: 600; }
            table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 8px; }
            th, td { border: 1px solid #999; padding: 5px 3px; text-align: center; vertical-align: middle; overflow-wrap: anywhere; }
            th { background: #f1f1f1; }
            th:first-child, td:first-child { width: 24px; }
            tr { page-break-inside: avoid; }
          </style>
        </head>
        <body>
          ${kopHtml}
          <h2>DATA BARANG MASUK</h2>
          <p>Sistem Informasi Sarana &amp; Prasarana Sekolah</p>
          <p class="periode">Periode ${escapeHtml(monthName)} ${appliedYear}</p>
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Tanggal</th>
                <th>Nama Barang</th>
                <th>Kode Barang</th>
                <th>Jumlah</th>
                <th>Baik</th>
                <th>Rusak Ringan</th>
                <th>Rusak Berat</th>
                <th>Lokasi</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </body>
      </html>
    `);
  }

  /* ---------- PRINT BARANG KELUAR (BERITA ACARA) ---------- */

  function buildBeritaAcara(items: DistributionItem[]) {
    const first = items[0];
    const day = Number(first.tanggal.slice(0, 2));
    const hari = dayNames[new Date(first.tahun, first.bulan - 1, day).getDay()];
    const bulanLabel = months.find((month) => month.value === first.bulan)?.label ?? "";

    const hariText = escapeHtml(hari);
    const tanggalText = escapeHtml(capitalizeFirst(terbilang(day)));
    const tahunText = escapeHtml(capitalizeFirst(terbilang(first.tahun)));

    const rows = items
      .map(
        (item, index) => `
          <tr>
            <td class="c">${index + 1}</td>
            <td class="c">${escapeHtml(item.nama)}</td>
            <td class="c">${escapeHtml(item.kode)}</td>
            <td class="c">${item.jumlah ?? 1}</td>
            <td class="c">${escapeHtml(item.lokasiTujuan || "-")}</td>
          </tr>
        `
      )
      .join("");

    return `
      <section class="ba">
        ${kopHtml}

        <h3>BERITA ACARA PENYERAHAN BARANG</h3>

        <p>
          Pada hari <i>${hariText}</i> Tanggal <i>${tanggalText}</i>
          Bulan <i>${escapeHtml(bulanLabel)}</i> Tahun <i>${tahunText}</i>
          yang bertanda tangan di bawah ini :
        </p>

        <table class="pihak">
          <tr><td class="no">1.</td><td class="lbl">Nama</td><td>: ${escapeHtml(PIHAK_PERTAMA.nama)}</td></tr>
          <tr><td></td><td class="lbl">Jabatan</td><td>: ${escapeHtml(PIHAK_PERTAMA.jabatan)}</td></tr>
          <tr><td></td><td colspan="2">Selanjutnya disebut sebagai pihak PERTAMA</td></tr>
          <tr><td class="no">2.</td><td class="lbl">Nama</td><td>: ${escapeHtml(first.penerima)}</td></tr>
          <tr><td></td><td class="lbl">Jabatan</td><td>: ${escapeHtml(first.jabatanPenerima || "-")}</td></tr>
          <tr><td></td><td colspan="2">Selanjutnya disebut sebagai pihak KEDUA</td></tr>
        </table>

        <p>
          Pihak Pertama menyerahkan peralatan seperangkat <b>Alat/Aset</b>
          kepada Pihak Kedua berupa :
        </p>

        <table class="barang">
          <thead>
            <tr>
              <th style="width:36px">No</th>
              <th>Nama Barang</th>
              <th>Nomor Barang</th>
              <th style="width:60px">Jumlah</th>
              <th>Keterangan</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>

        <ul>
          <li>Barang diterima Pihak Kedua sebagaimana mestinya</li>
          <li>Bila ada sesuatu di luar perjanjian ini diselesaikan secara baik - baik atau segera kembalikan ke Pihak Pertama</li>
        </ul>

        <p class="penutup">Demikian berita acara ini dibuat tanpa ada paksaan manapun.</p>

        <table class="ttd">
          <tr>
            <td></td>
            <td class="r">${escapeHtml(KOTA)}, ${day} ${escapeHtml(bulanLabel)} ${first.tahun}</td>
          </tr>
          <tr>
            <td>Pihak Kedua</td>
            <td class="r">Pihak Pertama</td>
          </tr>
          <tr><td class="space"></td><td class="space"></td></tr>
          <tr>
            <td><u>${escapeHtml(first.penerima)}</u></td>
            <td class="r"><u>${escapeHtml(PIHAK_PERTAMA.nama)}</u></td>
          </tr>
          <tr>
            <td>NIP. ${escapeHtml(first.nipPenerima || "-")}</td>
            <td class="r">NIP. ${escapeHtml(PIHAK_PERTAMA.nip)}</td>
          </tr>
        </table>

        <div class="mengetahui">
          <div>Mengetahui,</div>
          <div>Kepala SMK Negeri 4 Malang</div>
          <div class="space"></div>
          <div><u>${escapeHtml(KEPALA_SEKOLAH.nama)}</u></div>
          <div>NIP. ${escapeHtml(KEPALA_SEKOLAH.nip)}</div>
        </div>
      </section>
    `;
  }

  function handlePrintKeluar() {
    const selectedItems = sortedKeluar.filter((item) => selectedKeluar.includes(item.id));
    if (selectedItems.length === 0) {
      setErrorMessage("Pilih minimal satu data barang keluar untuk dicetak.");
      return;
    }

    // Satu Berita Acara untuk setiap penerima. Semua barang yang dipilih
    // untuk penerima yang sama digabung dalam satu dokumen (tanggal BA
    // mengikuti data pertama), penerima berbeda menjadi halaman terpisah.
    const groups = new Map<string, DistributionItem[]>();

    selectedItems.forEach((item) => {
      const key = (item.penerima ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");
      const list = groups.get(key) ?? [];
      list.push(item);
      groups.set(key, list);
    });

    const pages = [...groups.values()].map(buildBeritaAcara).join("");
    setPrintPickerType(null);

    printHtml(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>&nbsp;</title>
          <style>
            @page { size: A4 portrait; margin: 15mm; }
            * { box-sizing: border-box; }
            body { font-family: Arial, Helvetica, sans-serif; margin: 0; color: #111; font-size: 12px; line-height: 1.5; }
            .ba { padding: 0; page-break-after: always; break-after: page; }
            .ba:last-child { page-break-after: auto; break-after: auto; }
            ${kopCss}
            h3 { text-align: center; font-size: 13px; text-decoration: underline; margin: 0 0 18px; font-weight: normal; }
            p { margin: 0 0 10px; }
            table.pihak { margin: 0 0 10px 30px; border-collapse: collapse; }
            table.pihak td { padding: 0 4px 0 0; vertical-align: top; }
            table.pihak .no { width: 22px; }
            table.pihak .lbl { width: 70px; }
            table.barang { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
            table.barang th, table.barang td { border: 1px solid #000; padding: 2px 6px; font-weight: normal; }
            table.barang th { text-align: center; }
            .c { text-align: center; }
            ul { margin: 6px 0 4px; padding-left: 22px; }
            .penutup { margin-bottom: 26px; }
            table.ttd { width: 100%; border-collapse: collapse; font-size: 11px; }
            table.ttd td { padding: 0; vertical-align: top; }
            table.ttd .r { text-align: right; }
            .space { height: 48px; }
            .mengetahui { text-align: center; margin-top: 18px; font-size: 11px; }
          </style>
        </head>
        <body>${pages}</body>
      </html>
    `);
  }

  /* =======================================================
     PAGINATION UI
  ======================================================= */

  function renderPagination(
    page: number,
    setPage: React.Dispatch<React.SetStateAction<number>>,
    totalPages: number,
    visibleCount: number,
    totalCount: number
  ) {
    const start = visibleCount > 0 ? (page - 1) * rowsPerPage + 1 : 0;
    const end = (page - 1) * rowsPerPage + visibleCount;

    return (
      <div className={styles.pagination}>
        <span>
          Menampilkan {start}–{end} dari {totalCount} data
        </span>

        <div className={styles.pageButtons}>
          <button type="button" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
            ‹
          </button>

          {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
            <button
              type="button"
              key={number}
              className={page === number ? styles.activePage : ""}
              onClick={() => setPage(number)}
            >
              {number}
            </button>
          ))}

          <button type="button" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>
            ›
          </button>
        </div>
      </div>
    );
  }

  const pickerItems = printPickerType === "masuk" ? sortedMasuk : sortedKeluar;
  const pickerSelected = printPickerType === "masuk" ? selectedMasuk : selectedKeluar;
  const pickerSetter = printPickerType === "masuk" ? setSelectedMasuk : setSelectedKeluar;

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <main className={styles.page}>
      <style>{`
        @keyframes distribusiIn {
          from { opacity: 0; transform: translateY(10px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

      {/* NOTIFIKASI */}

      {notification && (
        <div style={toastStyle("success")} role="status">
          <span>{notification}</span>
          <button type="button" style={toastCloseStyle} onClick={() => setNotification("")} aria-label="Tutup">
            ×
          </button>
        </div>
      )}

      {errorMessage && (
        <div style={toastStyle("error")} role="alert">
          <span>{errorMessage}</span>
          <button type="button" style={toastCloseStyle} onClick={() => setErrorMessage("")} aria-label="Tutup">
            ×
          </button>
        </div>
      )}

      {/* HEADER */}

      <section className={styles.hero}>
        <h1>Distribusi Barang</h1>
        <p>Kelola dan pantau pergerakan barang masuk dan barang keluar sarana dan prasarana sekolah.</p>
      </section>

      {/* FILTER BULAN & TAHUN */}

      <section className={styles.filterPanel}>
        <div className={styles.filterField}>
          <label htmlFor="bulan">Bulan</label>
          <select id="bulan" value={selectedMonth} onChange={(event) => setSelectedMonth(Number(event.target.value))}>
            {months.map((month) => (
              <option key={month.value} value={month.value}>
                {month.label}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.filterField}>
          <label htmlFor="tahun">Tahun</label>
          <select id="tahun" value={selectedYear} onChange={(event) => setSelectedYear(Number(event.target.value))}>
            {availableYears.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>

        <button type="button" className={styles.showButton} onClick={handleShow}>
          <FilterIcon />
          Tampilkan
        </button>
      </section>

      {/* ACTION BAR */}

      <section className={styles.actionBar}>
        <div>
          <h2>
            Distribusi {monthName} {appliedYear}
          </h2>
          <p>Data transaksi barang pada periode yang dipilih.</p>
        </div>

        <div className={styles.actionButtons}>
          <button type="button" className={styles.primaryAction} onClick={openMasukModal}>
            <PlusIcon />
            Barang Masuk
          </button>

          <button type="button" className={styles.primaryAction} onClick={openKeluarModal}>
            <PlusIcon />
            Barang Keluar
          </button>

          <button type="button" className={styles.secondaryAction} onClick={() => setPrintPickerType("masuk")}>
            <PrintIcon />
            Pilih Print Masuk ({selectedMasuk.length})
          </button>

          <button type="button" className={styles.secondaryAction} onClick={() => setPrintPickerType("keluar")}>
            <PrintIcon />
            Pilih Print Keluar ({selectedKeluar.length})
          </button>
        </div>
      </section>

      {/* BARANG MASUK */}

      <section className={styles.tableCard}>
        <div className={styles.cardHeader}>
          <div>
            <h2>
              Barang Masuk {monthName} {appliedYear}
            </h2>
            <p>Riwayat barang yang masuk ke sarana sekolah.</p>
          </div>

          <span className={styles.countBadge}>{sortedMasuk.length} barang</span>
        </div>

        <div className={styles.tableTools}>
          <div className={styles.searchBox}>
            <SearchIcon />
            <input
              type="text"
              placeholder="Cari nama barang, kode, atau lokasi..."
              value={searchMasuk}
              onChange={(event) => {
                setSearchMasuk(event.target.value);
                setPageMasuk(1);
              }}
            />
          </div>

          <div className={styles.sortArea}>
            <label htmlFor="sort-masuk">Urutkan</label>

            <select
              id="sort-masuk"
              value={sortMasuk}
              onChange={(event) => {
                setSortMasuk(event.target.value as SortKey);
                setPageMasuk(1);
              }}
            >
              <option value="tanggal">Tanggal</option>
              <option value="nama">Nama Barang</option>
              <option value="kode">Kode</option>
              <option value="lokasi">Lokasi</option>
            </select>

            <select
              value={sortMasukDirection}
              onChange={(event) => {
                setSortMasukDirection(event.target.value as SortDirection);
                setPageMasuk(1);
              }}
            >
              <option value="asc">Terlama → Terbaru</option>
              <option value="desc">Terbaru → Terlama</option>
            </select>
          </div>

          <span className={styles.resultText}>{sortedMasuk.length} data</span>
        </div>

        <div className={styles.tableWrapper}>
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Tanggal</th>
                <th>Nama Barang</th>
                <th>Kode</th>
                <th>Jumlah</th>
                <th>Baik</th>
                <th>Rusak Ringan</th>
                <th>Rusak Berat</th>
                <th>Lokasi</th>
              </tr>
            </thead>

            <tbody>
              {currentMasuk.length > 0 ? (
                currentMasuk.map((item, index) => (
                  <tr key={item.id}>
                    <td className={styles.numberColumn}>{(pageMasuk - 1) * rowsPerPage + index + 1}</td>
                    <td>{item.tanggal}</td>
                    <td className={styles.itemName}>{item.nama}</td>
                    <td className={styles.code}>{item.kode}</td>
                    <td>{item.jumlah ?? 1}</td>
                    <td>{item.jumlahBaik}</td>
                    <td>{item.jumlahRusakRingan}</td>
                    <td>{item.jumlahRusakBerat}</td>
                    <td>{item.lokasi}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className={styles.empty}>
                    Tidak ada barang masuk pada periode yang dipilih.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {renderPagination(pageMasuk, setPageMasuk, totalPagesMasuk, currentMasuk.length, sortedMasuk.length)}
      </section>

      {/* BARANG KELUAR */}

      <section className={`${styles.tableCard} ${styles.outgoingCard}`}>
        <div className={styles.cardHeader}>
          <div>
            <h2>
              Barang Keluar {monthName} {appliedYear}
            </h2>
            <p>Riwayat distribusi barang kepada penerima atau tujuan.</p>
          </div>

          <span className={`${styles.countBadge} ${styles.outCount}`}>{sortedKeluar.length} barang</span>
        </div>

        <div className={styles.tableTools}>
          <div className={styles.searchBox}>
            <SearchIcon />
            <input
              type="text"
              placeholder="Cari nama barang, kode, atau penerima..."
              value={searchKeluar}
              onChange={(event) => {
                setSearchKeluar(event.target.value);
                setPageKeluar(1);
              }}
            />
          </div>

          <div className={styles.sortArea}>
            <label htmlFor="sort-keluar">Urutkan</label>

            <select
              id="sort-keluar"
              value={sortKeluar}
              onChange={(event) => {
                setSortKeluar(event.target.value as SortKey);
                setPageKeluar(1);
              }}
            >
              <option value="tanggal">Tanggal</option>
              <option value="nama">Nama Barang</option>
              <option value="kode">Kode</option>
              <option value="penerima">Penerima / Tujuan</option>
            </select>

            <select
              value={sortKeluarDirection}
              onChange={(event) => {
                setSortKeluarDirection(event.target.value as SortDirection);
                setPageKeluar(1);
              }}
            >
              <option value="asc">Terlama → Terbaru</option>
              <option value="desc">Terbaru → Terlama</option>
            </select>
          </div>

          <span className={styles.resultText}>{sortedKeluar.length} data</span>
        </div>

        <div className={styles.tableWrapper}>
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Tanggal</th>
                <th>Nama Barang</th>
                <th>Kode</th>
                <th>Jumlah</th>
                <th>Lokasi Asal</th>
                <th>Penerima / Tujuan</th>
              </tr>
            </thead>

            <tbody>
              {currentKeluar.length > 0 ? (
                currentKeluar.map((item, index) => (
                  <tr key={item.id}>
                    <td className={styles.numberColumn}>{(pageKeluar - 1) * rowsPerPage + index + 1}</td>
                    <td>{item.tanggal}</td>
                    <td className={styles.itemName}>{item.nama}</td>
                    <td className={styles.code}>{item.kode}</td>
                    <td>{item.jumlah ?? 1}</td>
                    <td>{item.lokasiAsal || "-"}</td>
                    <td>{item.penerima}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className={styles.empty}>
                    Tidak ada barang keluar pada periode yang dipilih.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {renderPagination(pageKeluar, setPageKeluar, totalPagesKeluar, currentKeluar.length, sortedKeluar.length)}
      </section>

      {/* MODAL BARANG MASUK */}

      {masukModalOpen && (
        <div style={overlayStyle} role="dialog" aria-modal="true" onClick={() => !saving && setMasukModalOpen(false)}>
          <form style={cardStyle} onClick={(event) => event.stopPropagation()} onSubmit={handleSubmitMasuk}>
            <h2 style={{ margin: 0, fontSize: 18, color: "#1e3560" }}>Tambah Barang Masuk</h2>
            <p style={{ margin: "4px 0 0", fontSize: 12, color: "#8a95a7" }}>Catat barang yang masuk ke sarana sekolah.</p>

            <div style={gridStyle}>
              <label style={labelStyle}>
                Tanggal *
                <input
                  style={inputStyle}
                  type="date"
                  value={masukForm.tanggal}
                  onChange={(event) => setMasukForm({ ...masukForm, tanggal: event.target.value })}
                  required
                />
              </label>

              <label style={{ ...labelStyle, ...fullStyle }}>
                Nama Barang *
                <input
                  style={inputStyle}
                  value={masukForm.nama}
                  onChange={(event) => setMasukForm({ ...masukForm, nama: event.target.value, kode: "", barangId: "" })}
                  onBlur={(event) => resolveNamaMasuk(event.target.value)}
                  placeholder="Ketik nama barang"
                  required
                />
              </label>

              <label style={labelStyle}>
                Kode Barang (Otomatis)
                <input
                  style={{ ...inputStyle, background: "#f5f7fb" }}
                  value={masukForm.kode || "Terbuat otomatis saat nama diisi"}
                  readOnly
                />
              </label>

              <label style={labelStyle}>
                Jumlah Baik
                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  step="1"
                  value={masukForm.jumlahBaik}
                  onChange={(event) => setMasukForm({ ...masukForm, jumlahBaik: event.target.value })}
                  required
                />
              </label>

              <label style={labelStyle}>
                Jumlah Rusak Ringan
                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  step="1"
                  value={masukForm.jumlahRusakRingan}
                  onChange={(event) => setMasukForm({ ...masukForm, jumlahRusakRingan: event.target.value })}
                  required
                />
              </label>

              <label style={labelStyle}>
                Jumlah Rusak Berat
                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  step="1"
                  value={masukForm.jumlahRusakBerat}
                  onChange={(event) => setMasukForm({ ...masukForm, jumlahRusakBerat: event.target.value })}
                  required
                />
              </label>

              <label style={labelStyle}>
                Total Stok
                <input
                  style={{ ...inputStyle, background: "#f5f7fb" }}
                  value={
                    Number(masukForm.jumlahBaik || 0) +
                    Number(masukForm.jumlahRusakRingan || 0) +
                    Number(masukForm.jumlahRusakBerat || 0)
                  }
                  readOnly
                />
              </label>

              <label style={labelStyle}>
                Lokasi *
                <input
                  style={inputStyle}
                  list="daftar-lokasi-masuk"
                  value={masukForm.lokasi}
                  onChange={(event) => setMasukForm({ ...masukForm, lokasi: event.target.value })}
                  placeholder="Ketik atau pilih lokasi"
                  required
                />
                <datalist id="daftar-lokasi-masuk">
                  {[...new Set(barangOptions.map((item) => item.lokasi).filter(Boolean))].map((lokasi) => (
                    <option key={lokasi} value={lokasi} />
                  ))}
                </datalist>
              </label>

              <label style={labelStyle}>
                Asal Perolehan *
                <select
                  style={inputStyle}
                  value={masukForm.asalPerolehan}
                  onChange={(event) => setMasukForm({ ...masukForm, asalPerolehan: event.target.value })}
                  required
                >
                  <option value="">Pilih asal perolehan</option>
                  {perolehanOptions.map((item) => (
                    <option key={item.id} value={item.nama}>
                      {item.nama}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div style={{ display: "flex", gap: 12, marginTop: 22 }}>
              <button type="button" style={cancelButtonStyle} onClick={() => setMasukModalOpen(false)} disabled={saving}>
                Batal
              </button>
              <button type="submit" style={saveButtonStyle} disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan Data"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL BARANG KELUAR */}

      {keluarModalOpen && (
        <div style={overlayStyle} role="dialog" aria-modal="true" onClick={() => !saving && setKeluarModalOpen(false)}>
          <form style={cardStyle} onClick={(event) => event.stopPropagation()} onSubmit={handleSubmitKeluar}>
            <h2 style={{ margin: 0, fontSize: 18, color: "#1e3560" }}>Tambah Barang Keluar</h2>
            <p style={{ margin: "4px 0 0", fontSize: 12, color: "#8a95a7" }}>
              Data ini juga dipakai untuk Berita Acara Penyerahan Barang.
            </p>

            <div style={gridStyle}>
              <label style={{ ...labelStyle, ...fullStyle }}>
                Barang *
                <select
                  style={inputStyle}
                  value={keluarForm.barangId}
                  onChange={(event) => {
                    const selected = barangOptions.find((item) => String(item.id) === event.target.value);
                    setKeluarForm({
                      ...keluarForm,
                      barangId: event.target.value,
                      nama: selected?.nama ?? "",
                      kode: selected?.kode ?? "",
                      lokasiAsal: selected?.lokasi ?? "",
                    });
                  }}
                  required
                >
                  <option value="">Pilih barang dan lokasi asal</option>
                  {barangOptions
                    .filter((item) => item.jumlah > 0)
                    .map((option) => (
                      <option key={String(option.id)} value={String(option.id)}>
                        {option.nama} — {option.lokasi} (Stok: {option.jumlah})
                      </option>
                    ))}
                </select>
              </label>

              <label style={labelStyle}>
                Lokasi Asal *
                <input style={{ ...inputStyle, background: "#f5f7fb" }} value={keluarForm.lokasiAsal} readOnly />
              </label>

              <label style={labelStyle}>
                Lokasi Tujuan *
                <input
                  style={inputStyle}
                  list="daftar-lokasi-tujuan"
                  value={keluarForm.lokasiTujuan}
                  onChange={(event) => setKeluarForm({ ...keluarForm, lokasiTujuan: event.target.value })}
                  placeholder="Contoh: Ruang Kelas X"
                  required
                />
                <datalist id="daftar-lokasi-tujuan">
                  {[...new Set(barangOptions.map((item) => item.lokasi).filter(Boolean))].map((lokasi) => (
                    <option key={lokasi} value={lokasi} />
                  ))}
                </datalist>
              </label>

              <label style={labelStyle}>
                Tanggal *
                <input
                  style={inputStyle}
                  type="date"
                  value={keluarForm.tanggal}
                  onChange={(event) => setKeluarForm({ ...keluarForm, tanggal: event.target.value })}
                  required
                />
              </label>

              <label style={labelStyle}>
                Jumlah *
                <input
                  style={inputStyle}
                  value={keluarForm.jumlah}
                  onChange={(event) => setKeluarForm({ ...keluarForm, jumlah: event.target.value.replace(/\D/g, "") })}
                  inputMode="numeric"
                  placeholder="1"
                  required
                />
              </label>

              <label style={{ ...labelStyle, ...fullStyle }}>
                Penerima (Pihak Kedua) *
                <input
                  style={inputStyle}
                  value={keluarForm.penerima}
                  onChange={(event) => setKeluarForm({ ...keluarForm, penerima: event.target.value })}
                  placeholder="Contoh: Muhammad Iqbal, S.Pd."
                  required
                />
              </label>

              <label style={labelStyle}>
                Jabatan Penerima
                <input
                  style={inputStyle}
                  value={keluarForm.jabatan}
                  onChange={(event) => setKeluarForm({ ...keluarForm, jabatan: event.target.value })}
                  placeholder="Contoh: Kepala Bengkel TKJ"
                />
              </label>

              <label style={labelStyle}>
                NIP Penerima
                <input
                  style={inputStyle}
                  value={keluarForm.nip}
                  onChange={(event) => setKeluarForm({ ...keluarForm, nip: event.target.value })}
                  placeholder="Opsional"
                />
              </label>

            </div>

            <div style={{ display: "flex", gap: 12, marginTop: 22 }}>
              <button type="button" style={cancelButtonStyle} onClick={() => setKeluarModalOpen(false)} disabled={saving}>
                Batal
              </button>
              <button type="submit" style={saveButtonStyle} disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan Data"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL PILIH DATA CETAK */}

      {printPickerType && (
        <div style={overlayStyle} role="dialog" aria-modal="true" onClick={() => setPrintPickerType(null)}>
          <div style={{ ...cardStyle, width: "min(620px, 100%)" }} onClick={(event) => event.stopPropagation()}>
            <h2 style={{ margin: "0 0 6px", fontSize: 18, color: "#1e3560" }}>
              Pilih Data {printPickerType === "masuk" ? "Barang Masuk" : "Barang Keluar"} untuk Dicetak
            </h2>
            <p style={{ margin: "0 0 16px", color: "#63718a", fontSize: 13 }}>
              Centang data yang ingin dicetak, seperti pilihan checkbox pada tabel.
            </p>

            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginBottom: 12 }}>
              <button type="button" style={cancelButtonStyle} onClick={() => pickerSetter(pickerItems.map((item) => item.id))}>
                Pilih Semua
              </button>
              <button type="button" style={cancelButtonStyle} onClick={() => pickerSetter([])}>
                Hapus Pilihan
              </button>
            </div>

            <div style={{ maxHeight: "48vh", overflowY: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
              {pickerItems.map((item) => (
                <label
                  key={item.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "11px 13px",
                    borderBottom: "1px solid #edf1f6",
                    cursor: "pointer",
                    color: "#243b63",
                    fontSize: 13,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={pickerSelected.includes(item.id)}
                    onChange={() => toggleSelection(item.id, pickerSelected, pickerSetter)}
                  />
                  <span style={{ flex: 1 }}>
                    <strong>{item.nama}</strong>
                    <br />
                    <span style={{ color: "#718096", fontSize: 12 }}>
                      {item.kode} · {item.tanggal} · Jumlah: {item.jumlah ?? 1}
                      {printPickerType === "keluar" && item.penerima ? ` · ${item.penerima}` : ""}
                    </span>
                  </span>
                </label>
              ))}

              {pickerItems.length === 0 && (
                <div style={{ padding: 18, textAlign: "center", color: "#718096" }}>Belum ada data untuk dipilih.</div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 18 }}>
              <button type="button" style={cancelButtonStyle} onClick={() => setPrintPickerType(null)}>
                Batal
              </button>
              <button
                type="button"
                style={saveButtonStyle}
                disabled={pickerSelected.length === 0}
                onClick={printPickerType === "masuk" ? handlePrintMasuk : handlePrintKeluar}
              >
                Cetak Data Terpilih
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}