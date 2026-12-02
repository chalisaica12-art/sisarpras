"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import { supabase } from "../../lib/supabase";
import styles from "./page.module.css";

/* =========================
   TYPE
========================= */

type Kondisi = "Baik" | "Rusak Ringan" | "Rusak Berat";

type Perolehan = string;

type Barang = {
  id: string;
  kode: string;
  nama: string;
  tahun: string;
  kondisi: Kondisi;
  lokasi: string;
  perolehan: Perolehan;
  jumlah: number;
  jumlahBaik: number;
  jumlahRusakRingan: number;
  jumlahRusakBerat: number;
};

type FormBarang = {
  kode: string;
  nama: string;
  tahun: string;
  kondisi: Kondisi;
  lokasi: string;
  perolehan: Perolehan;
  jumlahBaik: string;
  jumlahRusakRingan: string;
  jumlahRusakBerat: string;
};

type SortKey = "kode" | "nama" | "tahun" | "kondisi" | "lokasi" | "perolehan";

type SortDirection = "asc" | "desc";

const kondisiOptions: Kondisi[] = ["Baik", "Rusak Ringan", "Rusak Berat"];

const initialForm: FormBarang = {
  kode: "",
  nama: "",
  tahun: "",
  kondisi: "Baik",
  lokasi: "",
  perolehan: "",
  jumlahBaik: "0",
  jumlahRusakRingan: "0",
  jumlahRusakBerat: "0",
};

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

function PlusIcon() {
  return (
    <Icon size={17}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </Icon>
  );
}

function ImportIcon() {
  return (
    <Icon size={16}>
      <path d="M12 15V3" />
      <path d="m7 8 5-5 5 5" />
      <path d="M5 21h14" />
    </Icon>
  );
}

function ExportIcon() {
  return (
    <Icon size={16}>
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </Icon>
  );
}

function PrintIcon() {
  return (
    <Icon size={16}>
      <path d="M6 9V3h12v6" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <path d="M6 14h12v7H6z" />
    </Icon>
  );
}

function EyeIcon() {
  return (
    <Icon size={16}>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="2.5" />
    </Icon>
  );
}

function EditIcon() {
  return (
    <Icon size={16}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
    </Icon>
  );
}

function DeleteIcon() {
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

/* =========================
   STAT CARD
========================= */

function StatCard({
  title,
  value,
  description,
  type,
}: {
  title: string;
  value: number;
  description: string;
  type: "blue" | "green" | "yellow" | "red";
}) {
  return (
    <div className={`${styles.statCard} ${styles[`${type}Card`]}`}>
      <div className={styles.statTop}>
        <span className={styles.statLabel}>{title}</span>

        <div className={`${styles.statIcon} ${styles[`${type}Icon`]}`}>
          {type === "blue" && <BoxIcon />}
          {type === "green" && <CheckIcon />}
          {type === "yellow" && <WarningIcon />}
          {type === "red" && <AlertIcon />}
        </div>
      </div>

      <h2>{value}</h2>

      <p className={styles.statInfo}>{description}</p>
    </div>
  );
}

/* =========================
   HELPER
========================= */

function escapeHtml(value: string | number) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* =========================
   PAGE
========================= */

export default function BarangPage() {
  /* =========================
     STATE DATA + CRUD
  ========================= */

  const [barangData, setBarangData] = useState<Barang[]>([]);
  const [perolehanOptions, setPerolehanOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormBarang>(initialForm);

  const [deleteTarget, setDeleteTarget] = useState<Barang | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [detailTarget, setDetailTarget] = useState<Barang | null>(null);

  const [notification, setNotification] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  /* =========================
     STATE FILTER
  ========================= */

  const [keyword, setKeyword] = useState("");
  const [lokasi, setLokasi] = useState("");
  const [perolehan, setPerolehan] = useState("");
  const [kondisi, setKondisi] = useState("");
  const [tahun, setTahun] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);

  /* =========================
     STATE PAGINATION
  ========================= */

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  /* =========================
     STATE SORT
  ========================= */

  const [sortKey, setSortKey] = useState<SortKey>("kode");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  /* =========================
     FETCH DATA
  ========================= */

  async function loadBarang() {
    setLoading(true);

    const { data: sumberPerolehan, error: errorPerolehan } = await supabase
      .from("data_perolehan")
      .select("id, nama")
      .order("nama", { ascending: true });

    if (errorPerolehan) {
      setPerolehanOptions([]);
      setErrorMessage(`Gagal memuat data perolehan: ${errorPerolehan.message}`);
    } else {
      const opsi = (sumberPerolehan ?? [])
        .map((item: any) => String(item.nama ?? "").trim())
        .filter(Boolean);
      setPerolehanOptions(opsi);
    }

    const { data, error } = await supabase
      .from("barang")
      .select("*")
      .eq("is_active", true)
      .order("kode_barang", { ascending: true });

    if (error) {
      setErrorMessage(error.message);
      setBarangData([]);
      setLoading(false);
      return;
    }

    const mapped: Barang[] = (data ?? []).map((item: any) => ({
      id: String(item.id),
      kode: String(item.kode_barang ?? ""),
      nama: String(item.nama_barang ?? ""),
      tahun: String(item.tahun_pembelian ?? ""),
      kondisi: (item.kondisi ?? "Baik") as Kondisi,
      lokasi: String(item.lokasi ?? ""),
      perolehan: (item.asal_perolehan ?? "Lainnya") as Perolehan,
      jumlah: Number(item.jumlah ?? 0),
      jumlahBaik: Number(item.jumlah_baik ?? (item.kondisi === "Baik" ? item.jumlah : 0)),
      jumlahRusakRingan: Number(item.jumlah_rusak_ringan ?? (item.kondisi === "Rusak Ringan" ? item.jumlah : 0)),
      jumlahRusakBerat: Number(item.jumlah_rusak_berat ?? (item.kondisi === "Rusak Berat" ? item.jumlah : 0)),
    }));

    setBarangData(mapped);
    setLoading(false);
  }

  useEffect(() => {
    loadBarang();

    // Refresh inventaris ketika pengguna kembali ke tab Data Barang.
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") loadBarang();
    };
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    // Perbarui tampilan saat tabel barang berubah dari halaman Distribusi.
    const channel = supabase
      .channel("data-barang-inventory-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "barang" },
        () => loadBarang()
      )
      .subscribe();

    return () => {
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      supabase.removeChannel(channel);
    };
  }, []);

  /* =========================
     NOTIFIKASI OTOMATIS HILANG
  ========================= */

  useEffect(() => {
    if (!notification) return;

    const timer = setTimeout(() => setNotification(""), 4000);

    return () => clearTimeout(timer);
  }, [notification]);

  useEffect(() => {
    if (!errorMessage || modalOpen) return;

    const timer = setTimeout(() => setErrorMessage(""), 5000);

    return () => clearTimeout(timer);
  }, [errorMessage, modalOpen]);

  /* =========================
     KODE BARANG OTOMATIS
  ========================= */

  async function generateKodeBarang(): Promise<string> {
    const { data: kode, error } = await supabase.rpc("generate_kode_barang", {
      p_klasifikasi: "1.3.2.08.01.10.087",
    });

    if (error) {
      throw new Error(`Gagal membuat kode barang: ${error.message}`);
    }

    if (!kode) {
      throw new Error("Kode barang otomatis tidak berhasil dibuat.");
    }

    return String(kode);
  }

  /* =========================
     MODAL TAMBAH / EDIT
  ========================= */

  function openAddModal() {
    setEditingId(null);
    setForm({
      ...initialForm,
      perolehan: perolehanOptions[0] ?? "",
    });
    setErrorMessage("");
    setModalOpen(true);
  }

  function openEditModal(item: Barang) {
    setEditingId(item.id);
    setForm({
      kode: item.kode,
      nama: item.nama,
      tahun: item.tahun,
      kondisi: item.kondisi,
      lokasi: item.lokasi,
      perolehan: item.perolehan,
      jumlahBaik: String(item.jumlahBaik),
      jumlahRusakRingan: String(item.jumlahRusakRingan),
      jumlahRusakBerat: String(item.jumlahRusakBerat),
    });
    setErrorMessage("");
    setModalOpen(true);
  }

  function closeModal() {
    if (!saving) {
      setModalOpen(false);
      setEditingId(null);
      setForm(initialForm);
    }
  }

  /* =========================
     CREATE / UPDATE
  ========================= */

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErrorMessage("");
    setNotification("");

    const nama = form.nama.trim();
    const tahunForm = form.tahun.trim();
    const lokasiForm = form.lokasi.trim();
    const jumlahBaik = Number(form.jumlahBaik || 0);
    const jumlahRusakRingan = Number(form.jumlahRusakRingan || 0);
    const jumlahRusakBerat = Number(form.jumlahRusakBerat || 0);

    if (!nama || !tahunForm || !lokasiForm || !form.perolehan) {
      setErrorMessage("Mohon lengkapi semua data barang.");
      return;
    }

    const tahunNumber = Number(tahunForm);

    if (
      !Number.isInteger(tahunNumber) ||
      tahunNumber < 1900 ||
      tahunNumber > new Date().getFullYear()
    ) {
      setErrorMessage("Tahun pembelian tidak valid.");
      return;
    }

    if (![jumlahBaik, jumlahRusakRingan, jumlahRusakBerat].every((n) => Number.isInteger(n) && n >= 0)) {
      setErrorMessage("Jumlah stok setiap kondisi harus berupa bilangan bulat minimal 0.");
      return;
    }
    if (jumlahBaik + jumlahRusakRingan + jumlahRusakBerat < 1) {
      setErrorMessage("Total stok minimal harus 1 barang.");
      return;
    }

    setSaving(true);

    try {
      const kode = editingId ? form.kode.trim() : await generateKodeBarang();

      const payload = {
        kode_barang: kode,
        nama_barang: nama,
        tahun_pembelian: String(tahunNumber),
        lokasi: lokasiForm,
        asal_perolehan: form.perolehan,
        jumlah_baik: jumlahBaik,
        jumlah_rusak_ringan: jumlahRusakRingan,
        jumlah_rusak_berat: jumlahRusakBerat,
        jumlah: jumlahBaik + jumlahRusakRingan + jumlahRusakBerat,
        kondisi: jumlahBaik > 0
          ? "Baik"
          : jumlahRusakRingan > 0
          ? "Rusak Ringan"
          : "Rusak Berat",
      };

      if (editingId) {
        const { error } = await supabase
          .from("barang")
          .update(payload)
          .eq("id", editingId);

        if (error) throw error;

        setNotification("Data barang berhasil diperbarui.");
      } else {
        const { error } = await supabase.from("barang").insert(payload);

        if (error) throw error;

        setNotification("Data barang berhasil ditambahkan.");
      }

      setModalOpen(false);
      setEditingId(null);
      setForm(initialForm);

      await loadBarang();
    } catch (error: any) {
      setErrorMessage(
        error?.message || "Terjadi kesalahan saat menyimpan data."
      );
    } finally {
      setSaving(false);
    }
  }

  /* =========================
     DELETE
  ========================= */

  function openDetailModal(item: Barang) {
    setDetailTarget(item);
  }

  function handleDelete(item: Barang) {
    setDeleteTarget(item);
    setDeleteModalOpen(true);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;

    setErrorMessage("");
    setNotification("");

    const { error } = await supabase
      .from("barang")
      .update({ is_active: false })
      .eq("id", deleteTarget.id);

    if (error) {
      setDeleteModalOpen(false);
      setDeleteTarget(null);
      setErrorMessage(error.message);
      return;
    }

    setDeleteModalOpen(false);
    setDeleteTarget(null);
    setNotification("Data barang berhasil dihapus.");
    setPage(1);

    await loadBarang();
  }

  /* =========================
     IMPORT EXCEL
  ========================= */

  function openImport() {
    fileInputRef.current?.click();
  }

  async function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    setErrorMessage("");
    setNotification("");

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });

      const sheetName = workbook.SheetNames[0];

      if (!sheetName) {
        throw new Error("File Excel tidak memiliki sheet.");
      }

      const worksheet = workbook.Sheets[sheetName];

      const rows = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, {
        defval: "",
      });

      if (rows.length === 0) {
        throw new Error("File Excel tidak memiliki data.");
      }

      const imported: any[] = [];

      for (const row of rows) {
        const normalized: Record<string, any> = {};

        Object.keys(row).forEach((key) => {
          normalized[key.trim().toLowerCase()] = row[key];
        });

        const kode =
          normalized["kode barang"] ??
          normalized["kode_barang"] ??
          normalized["kode"] ??
          "";

        const nama =
          normalized["nama barang"] ??
          normalized["nama_barang"] ??
          normalized["nama"] ??
          "";

        const tahunImport =
          normalized["tahun pembelian"] ??
          normalized["tahun_pembelian"] ??
          normalized["tahun"] ??
          "";

        const kondisiImport = normalized["kondisi"] ?? "Baik";

        const lokasiImport = normalized["lokasi"] ?? "";

        const perolehanImport =
          normalized["asal perolehan"] ??
          normalized["asal_perolehan"] ??
          normalized["perolehan"] ??
          "Lainnya";

        if (!nama || !tahunImport || !lokasiImport) {
          continue;
        }

        const kondisiValue = String(kondisiImport).trim();
        const jumlahImport = Number(normalized["stok"] ?? normalized["jumlah"] ?? 1) || 1;
        imported.push({
          kode_barang: String(kode).trim(),
          nama_barang: String(nama).trim(),
          tahun_pembelian: String(tahunImport).trim(),
          kondisi: kondisiValue,
          jumlah: jumlahImport,
          jumlah_baik: kondisiValue === "Baik" ? jumlahImport : 0,
          jumlah_rusak_ringan: kondisiValue === "Rusak Ringan" ? jumlahImport : 0,
          jumlah_rusak_berat: kondisiValue === "Rusak Berat" ? jumlahImport : 0,
          lokasi: String(lokasiImport).trim(),
          asal_perolehan: String(perolehanImport).trim(),
        });
      }

      if (imported.length === 0) {
        throw new Error("Tidak ada baris valid. Periksa nama kolom Excel.");
      }

      // Isi kode barang otomatis dari fungsi SQL Supabase jika kolom kode kosong.
      const itemsWithoutCode = imported.filter(
        (item) => !String(item.kode_barang ?? "").trim()
      );

      if (itemsWithoutCode.length > 0) {
        const firstCode = await generateKodeBarang();
        const prefix = "1.3.2.08.01.10.087.";
        const firstNumber = Number(firstCode.split(".").pop());

        if (!Number.isInteger(firstNumber)) {
          throw new Error(
            "Format kode barang otomatis dari database tidak valid."
          );
        }

        itemsWithoutCode.forEach((item, index) => {
          item.kode_barang = `${prefix}${String(firstNumber + index).padStart(
            4,
            "0"
          )}`;
        });
      }

      const { error } = await supabase.from("barang").insert(imported);

      if (error) throw error;

      setNotification(`${imported.length} data barang berhasil diimport.`);

      await loadBarang();
    } catch (error: any) {
      setErrorMessage(error?.message || "Import Excel gagal.");
    } finally {
      event.target.value = "";
    }
  }

  /* =========================
     FILTER DATA
  ========================= */

  const filteredData = useMemo(() => {
    const search = keyword.toLowerCase().trim();

    return barangData.filter((item) => {
      const keywordMatch =
        search === "" ||
        item.kode.toLowerCase().includes(search) ||
        item.nama.toLowerCase().includes(search) ||
        item.lokasi.toLowerCase().includes(search);

      const lokasiMatch = lokasi === "" || item.lokasi === lokasi;
      const perolehanMatch = perolehan === "" || item.perolehan === perolehan;
      const kondisiMatch = kondisi === "" || (kondisi === "Baik" ? item.jumlahBaik > 0 : kondisi === "Rusak Ringan" ? item.jumlahRusakRingan > 0 : item.jumlahRusakBerat > 0);
      const tahunMatch = tahun === "" || item.tahun === tahun;

      return (
        keywordMatch &&
        lokasiMatch &&
        perolehanMatch &&
        kondisiMatch &&
        tahunMatch
      );
    });
  }, [barangData, keyword, lokasi, perolehan, kondisi, tahun]);

  /* =========================
     SORT DATA
  ========================= */

  const sortedData = useMemo(() => {
    const data = [...filteredData];

    data.sort((a, b) => {
      let result = 0;

      if (sortKey === "tahun") {
        result = Number(a.tahun) - Number(b.tahun);
      } else {
        result = String(a[sortKey]).localeCompare(String(b[sortKey]), "id", {
          numeric: true,
          sensitivity: "base",
        });
      }

      return sortDirection === "asc" ? result : -result;
    });

    return data;
  }, [filteredData, sortKey, sortDirection]);

  /* =========================
     OPSI FILTER DINAMIS
  ========================= */

  const lokasiOptions = useMemo(
    () =>
      [...new Set(barangData.map((item) => item.lokasi))]
        .filter(Boolean)
        .sort(),
    [barangData]
  );

  const tahunOptions = useMemo(
    () =>
      [...new Set(barangData.map((item) => item.tahun))]
        .filter(Boolean)
        .sort((a, b) => Number(b) - Number(a)),
    [barangData]
  );

  /* =========================
     STATISTIK
  ========================= */

  const totalBarang = barangData.reduce(
    (total, item) => total + Math.max(0, Number(item.jumlah ?? 0)),
    0
  );

  const kondisiBaik = barangData.reduce((total, item) => total + item.jumlahBaik, 0);

  const kondisiRingan = barangData.reduce((total, item) => total + item.jumlahRusakRingan, 0);

  const kondisiBerat = barangData.reduce((total, item) => total + item.jumlahRusakBerat, 0);

  const persentaseBaik =
    totalBarang > 0 ? Math.round((kondisiBaik / totalBarang) * 100) : 0;

  /* =========================
     PAGINATION
  ========================= */

  const totalPages = Math.max(1, Math.ceil(sortedData.length / rowsPerPage));

  const startIndex = (page - 1) * rowsPerPage;

  const currentData = sortedData.slice(startIndex, startIndex + rowsPerPage);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  /* =========================
     SORT HANDLER
  ========================= */

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDirection((previous) => (previous === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }

    setPage(1);
  }

  /* =========================
     RESET FILTER
  ========================= */

  function resetFilter() {
    setKeyword("");
    setLokasi("");
    setPerolehan("");
    setKondisi("");
    setTahun("");
    setPage(1);
  }

  /* =========================
     EXPORT EXCEL
  ========================= */

  function handleExport() {
    const exportRows = sortedData.map((item, index) => ({
      No: index + 1,
      "Kode Barang": item.kode,
      "Nama Barang": item.nama,
      "Tahun Pembelian": Number(item.tahun),
      "Baik": item.jumlahBaik,
      "Rusak Ringan": item.jumlahRusakRingan,
      "Rusak Berat": item.jumlahRusakBerat,
      Lokasi: item.lokasi,
      "Asal Perolehan": item.perolehan,
      "Stok": item.jumlah,
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Data Barang");

    XLSX.writeFile(
      workbook,
      `Data_Barang_${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  }

  /* =========================
     PRINT (iframe tersembunyi,
     tidak pindah halaman)
  ========================= */

  function handlePrint(item?: Barang) {
    const printData = item ? [item] : sortedData;

    if (printData.length === 0) {
      setErrorMessage("Tidak ada data untuk dicetak.");
      return;
    }

    const rows = printData
      .map(
        (barang, index) => `
          <tr>
            <td>${index + 1}</td>
            <td>${escapeHtml(barang.kode)}</td>
            <td>${escapeHtml(barang.nama)}</td>
            <td>${escapeHtml(barang.tahun)}</td>
            <td>${barang.jumlahBaik}</td>
            <td>${barang.jumlahRusakRingan}</td>
            <td>${barang.jumlahRusakBerat}</td>
            <td>${escapeHtml(barang.lokasi)}</td>
            <td>${escapeHtml(barang.perolehan)}</td>
            <td>${escapeHtml(barang.jumlah)}</td>
          </tr>
        `
      )
      .join("");

    const html = `
      <!DOCTYPE html>
      <html lang="id">
        <head>
          <meta charset="UTF-8" />
          <title>Data Barang</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 15mm;
            }

            * {
              box-sizing: border-box;
            }

            body {
              font-family: Arial, Helvetica, sans-serif;
              color: #222;
              margin: 0;
              padding: 0;
            }

            .kop {
              width: 100%;
              display: grid;
              grid-template-columns: 90px minmax(0, 1fr) 90px;
              align-items: center;
              padding: 0 0 8px;
              border-bottom: 2px solid #222;
              margin-bottom: 16px;
            }

            .logo {
              width: 76px;
              height: 96px;
              object-fit: contain;
              display: block;
              justify-self: center;
            }

            .identitas {
              text-align: center;
              line-height: 1.22;
              padding: 0 4px;
            }

            .provinsi {
              font-size: 15px;
              font-weight: 400;
              letter-spacing: 0.1px;
            }

            .dinas {
              font-size: 14px;
              font-weight: 400;
            }

            .sekolah {
              font-size: 18px;
              font-weight: 700;
              margin-top: 1px;
              margin-bottom: 1px;
            }

            .alamat {
              font-size: 9px;
              white-space: normal;
            }

            .kontak {
              font-size: 8px;
              white-space: normal;
            }

            .kop-spacer {
              width: 90px;
            }

            h2 {
              text-align: center;
              font-size: 16px;
              margin: 0 0 5px;
            }

            .subjudul {
              text-align: center;
              font-size: 11px;
              margin: 0 0 16px;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              table-layout: fixed;
              font-size: 8px;
              overflow-wrap: anywhere;
            }

            th, td {
              border: 1px solid #999;
              padding: 5px 4px;
              text-align: center;
              vertical-align: middle;
            }

            th {
              background: #f1f1f1;
              font-weight: 700;
            }

            tr {
              page-break-inside: avoid;
            }

          </style>
        </head>
        <body>
          <header class="kop">
            <img class="logo" src="/logo-jatim.png" alt="Logo Jawa Timur" />
            <div class="identitas">
              <div class="provinsi">PEMERINTAH PROVINSI JAWA TIMUR</div>
              <div class="dinas">DINAS PENDIDIKAN</div>
              <div class="sekolah">SMK NEGERI 4 KOTA MALANG</div>
              <div class="alamat">
                Jalan Tanimbar Nomor 22, Kasin, Klojen, Malang, Jawa Timur 65117
              </div>
              <div class="kontak">
                Telepon (0341) 353798, Faksimile (0341) 363099,
                Laman www.smkn4malang.sch.id, Pos-el mail@smkn4malang.sch.id
              </div>
            </div>
            <div class="kop-spacer" aria-hidden="true"></div>
          </header>

          <h2>DATA BARANG</h2>
          <p class="subjudul">Sistem Informasi Sarana &amp; Prasarana Sekolah</p>

          <table>
            <thead>
              <tr>
                <th style="width: 4%;">No</th>
                <th style="width: 23%;">Kode Barang</th>
                <th style="width: 17%;">Nama Barang</th>
                <th style="width: 8%;">Tahun</th>
                <th style="width: 8%;">Baik</th>
                <th style="width: 10%;">Rusak Ringan</th>
                <th style="width: 10%;">Rusak Berat</th>
                <th style="width: 13%;">Lokasi</th>
                <th style="width: 15%;">Asal Perolehan</th>
                <th style="width: 9%;">Stok</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </body>
      </html>
    `;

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
    }, 300);
  }

  /* =========================
     SORT BUTTON
     TANPA PANAH
  ========================= */

  function SortButton({ label, column }: { label: string; column: SortKey }) {
    return (
      <button
        type="button"
        className={`${styles.sortButton} ${
          sortKey === column ? styles.sortActive : ""
        }`}
        onClick={() => handleSort(column)}
      >
        {label}
      </button>
    );
  }

  /* =========================
     UI
  ========================= */

  return (
    <main className={styles.page}>
      {/* =========================
          NOTIFIKASI (POP-UP)
      ========================= */}

      {notification && (
        <div
          className={`${styles.toast} ${styles.toastSuccess}`}
          role="status"
          style={{
            width: "max-content",
            minWidth: 0,
            maxWidth: "min(420px, calc(100vw - 32px))",
            padding: "10px 13px",
            gap: 10,
            borderRadius: 10,
            fontSize: 12,
            lineHeight: 1.45,
            boxSizing: "border-box",
          }}
        >
          <span>{notification}</span>
          <button
            type="button"
            className={styles.toastClose}
            onClick={() => setNotification("")}
            aria-label="Tutup"
            style={{ width: 20, height: 20, minWidth: 20, fontSize: 16, lineHeight: 1 }}
          >
            ×
          </button>
        </div>
      )}

      {errorMessage && !modalOpen && (
        <div
          className={`${styles.toast} ${styles.toastError}`}
          role="alert"
          style={{
            width: "max-content",
            minWidth: 0,
            maxWidth: "min(420px, calc(100vw - 32px))",
            padding: "10px 13px",
            gap: 10,
            borderRadius: 10,
            fontSize: 12,
            lineHeight: 1.45,
            boxSizing: "border-box",
          }}
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            className={styles.toastClose}
            onClick={() => setErrorMessage("")}
            aria-label="Tutup"
            style={{ width: 20, height: 20, minWidth: 20, fontSize: 16, lineHeight: 1 }}
          >
            ×
          </button>
        </div>
      )}

      {/* =========================
          HEADER
      ========================= */}

      <section className={styles.topArea}>
        <header className={styles.header}>
          <div className={styles.headerText}>
            <h1>Data Barang</h1>

            <p className={styles.subtitle}>
              Kelola dan pantau seluruh data barang sarana dan prasarana
              sekolah.
            </p>
          </div>
        </header>
      </section>

      {/* =========================
          STATISTIC CARDS
      ========================= */}

      <section className={styles.statsGrid}>
        <StatCard
          title="Total Barang"
          value={totalBarang}
          description="Total unit barang di seluruh lokasi"
          type="blue"
        />

        <StatCard
          title="Kondisi Baik"
          value={kondisiBaik}
          description={`${persentaseBaik}% dari total unit barang`}
          type="green"
        />

        <StatCard
          title="Rusak Ringan"
          value={kondisiRingan}
          description="Perlu pemeliharaan berkala"
          type="yellow"
        />

        <StatCard
          title="Rusak Berat"
          value={kondisiBerat}
          description="Perlu penanganan lebih lanjut"
          type="red"
        />
      </section>

      {/* =========================
          TOOLBAR
      ========================= */}

      <section className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={openImport}
          >
            <ImportIcon />
            Import Excel
          </button>

          <button
            type="button"
            className={styles.secondaryButton}
            onClick={handleExport}
          >
            <ExportIcon />
            Export
          </button>

          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => handlePrint()}
          >
            <PrintIcon />
            Print
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            hidden
            onChange={handleImport}
          />
        </div>


      </section>

      {/* =========================
          SEARCH + FILTER
      ========================= */}

      <section className={styles.filterCard}>
        <div className={styles.searchRow}>
          <div className={styles.searchBox}>
            <SearchIcon />

            <input
              type="text"
              value={keyword}
              placeholder="Cari kode atau nama barang..."
              onChange={(event) => {
                setKeyword(event.target.value);
                setPage(1);
              }}
            />
          </div>

          <button
            type="button"
            className={styles.filterButton}
            onClick={() => setFilterOpen((previous) => !previous)}
          >
            <FilterIcon />
            Filter
          </button>

          <button
            type="button"
            className={styles.resetButton}
            onClick={resetFilter}
          >
            Reset
          </button>
        </div>

        {filterOpen && (
          <div className={styles.filterGrid}>
            <select
              value={lokasi}
              onChange={(event) => {
                setLokasi(event.target.value);
                setPage(1);
              }}
            >
              <option value="">Semua Lokasi</option>

              {lokasiOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>

            <select
              value={perolehan}
              onChange={(event) => {
                setPerolehan(event.target.value);
                setPage(1);
              }}
            >
              <option value="">Semua Perolehan</option>

              {perolehanOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>

            <select
              value={kondisi}
              onChange={(event) => {
                setKondisi(event.target.value);
                setPage(1);
              }}
            >
              <option value="">Semua Kondisi</option>

              {kondisiOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>

            <select
              value={tahun}
              onChange={(event) => {
                setTahun(event.target.value);
                setPage(1);
              }}
            >
              <option value="">Semua Tahun</option>

              {tahunOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      {/* =========================
          TABLE
      ========================= */}

      <section className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <div>
            <h2>Daftar Barang</h2>

            <p>
              Menampilkan <strong>{sortedData.length}</strong> data barang
            </p>
          </div>

          <label className={styles.rowsSelect}>
            Baris:
            <select
              value={rowsPerPage}
              onChange={(event) => {
                setRowsPerPage(Number(event.target.value));
                setPage(1);
              }}
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
            </select>
          </label>
        </div>

        <div className={styles.tableWrapper}>
          <table>
            <thead>
              <tr>
                <th>No</th>

                <th>
                  <SortButton label="Kode Barang" column="kode" />
                </th>

                <th>
                  <SortButton label="Nama Barang" column="nama" />
                </th>

                <th>
                  <SortButton label="Tahun Pembelian" column="tahun" />
                </th>

                <th>Baik</th>
                <th>Rusak Ringan</th>
                <th>Rusak Berat</th>

                <th>
                  <SortButton label="Lokasi" column="lokasi" />
                </th>

                <th>
                  <SortButton label="Asal Perolehan" column="perolehan" />
                </th>

                <th>Total Stok</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} className={styles.empty}>
                    Memuat data barang...
                  </td>
                </tr>
              ) : currentData.length > 0 ? (
                currentData.map((item, index) => (
                  <tr key={item.id}>
                    <td>{startIndex + index + 1}</td>

                    <td className={styles.code}>{item.kode}</td>

                    <td className={styles.itemName}>{item.nama}</td>

                    <td>{item.tahun}</td>

                    <td><span className={`${styles.badge} ${styles.baik}`}>{item.jumlahBaik}</span></td>
                    <td><span className={`${styles.badge} ${styles.ringan}`}>{item.jumlahRusakRingan}</span></td>
                    <td><span className={`${styles.badge} ${styles.berat}`}>{item.jumlahRusakBerat}</span></td>

                    <td>{item.lokasi}</td>

                    <td>
                      <span className={styles.source}>{item.perolehan}</span>
                    </td>

                    <td>{item.jumlah}</td>

                    <td>
                      <div className={styles.actionGroup}>
                        <button
                          type="button"
                          className={`${styles.actionButton} ${styles.actionView}`}
                          title="Lihat detail"
                          onClick={() => openDetailModal(item)}
                        >
                          <EyeIcon />
                        </button>

                        <button
                          type="button"
                          className={`${styles.actionButton} ${styles.actionEdit}`}
                          title="Edit barang"
                          onClick={() => openEditModal(item)}
                        >
                          <EditIcon />
                        </button>

                        <button
                          type="button"
                          className={`${styles.actionButton} ${styles.actionPrint}`}
                          title="Print barang"
                          onClick={() => handlePrint(item)}
                        >
                          <PrintIcon />
                        </button>

                        <button
                          type="button"
                          className={`${styles.actionButton} ${styles.actionDelete}`}
                          title="Hapus barang"
                          onClick={() => handleDelete(item)}
                        >
                          <DeleteIcon />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={11} className={styles.empty}>
                    Data barang tidak ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* =========================
            PAGINATION
        ========================= */}

        <div className={styles.pagination}>
          <span>
            Menampilkan{" "}
            <strong>{sortedData.length === 0 ? 0 : startIndex + 1}</strong> -{" "}
            <strong>
              {Math.min(startIndex + rowsPerPage, sortedData.length)}
            </strong>{" "}
            dari <strong>{sortedData.length}</strong> data
          </span>

          <div className={styles.pageButtons}>
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((previous) => previous - 1)}
            >
              ‹
            </button>

            {Array.from({ length: totalPages }, (_, index) => index + 1).map(
              (number) => (
                <button
                  type="button"
                  key={number}
                  className={page === number ? styles.activePage : ""}
                  onClick={() => setPage(number)}
                >
                  {number}
                </button>
              )
            )}

            <button
              type="button"
              disabled={page === totalPages}
              onClick={() => setPage((previous) => previous + 1)}
            >
              ›
            </button>
          </div>
        </div>
      </section>

      {/* =========================
          MODAL DETAIL BARANG
      ========================= */}

      {detailTarget && (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true">
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <div>
                <h2>Detail Barang</h2>
                <p>Informasi lengkap barang yang dipilih.</p>
              </div>

              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setDetailTarget(null)}
                aria-label="Tutup"
              >
                ×
              </button>
            </div>

            <div className={styles.formGrid}>
              <label>
                <span>Kode Barang</span>
                <input value={detailTarget.kode} readOnly />
              </label>

              <label>
                <span>Nama Barang</span>
                <input value={detailTarget.nama} readOnly />
              </label>

              <label>
                <span>Tahun Pembelian</span>
                <input value={detailTarget.tahun} readOnly />
              </label>

              <label><span>Baik</span><input value={`${detailTarget.jumlahBaik} unit`} readOnly /></label>
              <label><span>Rusak Ringan</span><input value={`${detailTarget.jumlahRusakRingan} unit`} readOnly /></label>
              <label><span>Rusak Berat</span><input value={`${detailTarget.jumlahRusakBerat} unit`} readOnly /></label>

              <label>
                <span>Lokasi</span>
                <input value={detailTarget.lokasi} readOnly />
              </label>

              <label>
                <span>Asal Perolehan</span>
                <input value={detailTarget.perolehan} readOnly />
              </label>

              <label>
                <span>Stok</span>
                <input value={`${detailTarget.jumlah} unit`} readOnly />
              </label>

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.modalCancel}
                  onClick={() => setDetailTarget(null)}
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================
          MODAL TAMBAH / EDIT
      ========================= */}

      {modalOpen && (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true">
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <div>
                <h2>
                  {editingId === null ? "Tambah Data Barang" : "Edit Data Barang"}
                </h2>
                <p>Lengkapi data barang berikut.</p>
              </div>

              <button
                type="button"
                className={styles.modalClose}
                onClick={closeModal}
                disabled={saving}
                aria-label="Tutup"
              >
                ×
              </button>
            </div>

            {errorMessage && (
              <div
                style={{
                  margin: "0 0 12px",
                  padding: "10px 14px",
                  borderRadius: 10,
                  background: "#fee2e2",
                  color: "#991b1b",
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {errorMessage}
              </div>
            )}

            <form className={styles.formGrid} onSubmit={handleSubmit}>
              <label>
                <span>
                  Kode Barang <b>*</b>
                </span>
                <input
                  value={
                    editingId === null
                      ? "Kode dibuat otomatis saat disimpan"
                      : form.kode
                  }
                  readOnly
                  placeholder="Kode barang otomatis"
                />
              </label>

              <label>
                <span>
                  Nama Barang <b>*</b>
                </span>
                <input
                  value={form.nama}
                  onChange={(event) =>
                    setForm({ ...form, nama: event.target.value })
                  }
                  placeholder="Nama barang"
                  required
                />
              </label>

              <label>
                <span>
                  Tahun Pembelian <b>*</b>
                </span>
                <input
                  value={form.tahun}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      tahun: event.target.value.replace(/\D/g, "").slice(0, 4),
                    })
                  }
                  placeholder="2026"
                  inputMode="numeric"
                  maxLength={4}
                  required
                />
              </label>

              <label>
                <span>Jumlah Baik</span>
                <input type="number" min="0" step="1" value={form.jumlahBaik}
                  onChange={(event) => setForm({ ...form, jumlahBaik: event.target.value })} required />
              </label>
              <label>
                <span>Jumlah Rusak Ringan</span>
                <input type="number" min="0" step="1" value={form.jumlahRusakRingan}
                  onChange={(event) => setForm({ ...form, jumlahRusakRingan: event.target.value })} required />
              </label>
              <label>
                <span>Jumlah Rusak Berat</span>
                <input type="number" min="0" step="1" value={form.jumlahRusakBerat}
                  onChange={(event) => setForm({ ...form, jumlahRusakBerat: event.target.value })} required />
              </label>
              <label>
                <span>Total Stok</span>
                <input value={Number(form.jumlahBaik || 0) + Number(form.jumlahRusakRingan || 0) + Number(form.jumlahRusakBerat || 0)} readOnly />
              </label>

              <label>
                <span>
                  Lokasi <b>*</b>
                </span>
                <input
                  value={form.lokasi}
                  onChange={(event) =>
                    setForm({ ...form, lokasi: event.target.value })
                  }
                  placeholder="Contoh: Gudang Sarpras"
                  required
                />
              </label>

              <label>
                <span>
                  Asal Perolehan <b>*</b>
                </span>
                <select
                  value={form.perolehan}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      perolehan: event.target.value as Perolehan,
                    })
                  }
                  required
                >
                  {perolehanOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.modalCancel}
                  onClick={closeModal}
                  disabled={saving}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className={styles.modalSave}
                  disabled={saving}
                >
                  {saving
                    ? "Menyimpan..."
                    : editingId === null
                    ? "Simpan Data"
                    : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================
          MODAL HAPUS
      ========================= */}

      {deleteModalOpen && deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setDeleteModalOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9998,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
            background: "rgba(15, 23, 42, 0.55)",
            backdropFilter: "blur(4px)",
          }}
        >
          <style>{`
            @keyframes deleteIn {
              from { opacity: 0; transform: translateY(12px) scale(0.96); }
              to { opacity: 1; transform: translateY(0) scale(1); }
            }
          `}</style>

          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "min(340px, 100%)",
              padding: "24px 22px 20px",
              borderRadius: 18,
              background: "#ffffff",
              textAlign: "center",
              boxShadow: "0 30px 70px rgba(15, 23, 42, 0.35)",
              animation: "deleteIn 0.22s ease-out",
            }}
          >
            <div
              style={{
                width: 52,
                height: 52,
                margin: "0 auto 12px",
                borderRadius: "50%",
                background: "#fee2e2",
                border: "6px solid #fef2f2",
                boxSizing: "border-box",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#dc2626",
              }}
            >
              <Icon size={20}>
                <path d="M4 7h16" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
                <path d="M6 7l1 14h10l1-14" />
                <path d="M9 7V4h6v3" />
              </Icon>
            </div>

            <h2
              style={{
                margin: "0 0 6px",
                fontSize: 17,
                fontWeight: 700,
                color: "#1e293b",
              }}
            >
              Hapus Data Barang?
            </h2>

            <p
              style={{
                margin: 0,
                fontSize: 13,
                lineHeight: 1.55,
                color: "#64748b",
              }}
            >
              Barang{" "}
              <strong style={{ color: "#1e293b" }}>{deleteTarget.nama}</strong>{" "}
              akan dihapus permanen dan tidak dapat dikembalikan.
            </p>

            <div
              style={{
                display: "inline-block",
                marginTop: 10,
                padding: "4px 10px",
                borderRadius: 8,
                background: "#f1f5f9",
                color: "#475569",
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: 0.3,
              }}
            >
              {deleteTarget.kode}
            </div>

            <div
              style={{
                display: "flex",
                gap: 12,
                marginTop: 20,
              }}
            >
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                style={{
                  flex: 1,
                  height: 40,
                  borderRadius: 11,
                  border: "1px solid #e2e8f0",
                  background: "#ffffff",
                  color: "#475569",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Batal
              </button>

              <button
                type="button"
                onClick={confirmDelete}
                style={{
                  flex: 1,
                  height: 40,
                  borderRadius: 11,
                  border: "none",
                  background: "#dc2626",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  boxShadow: "0 6px 14px rgba(220, 38, 38, 0.28)",
                }}
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}