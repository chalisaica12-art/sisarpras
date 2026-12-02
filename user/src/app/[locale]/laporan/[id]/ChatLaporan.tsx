"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { supabase } from "@/lib/supabase";
import styles from "./page.module.css";

type ChatLaporanProps = { reportId: string; onImageClick: (image: string) => void };
type ChatMessage = { id: string; sender: string; time: string; dateKey: string; dateLabel: string; text?: string; image?: string; admin: boolean; senderId?: string };
type AttachedImage = { url: string; dataUrl: string; name: string; size: string };

function Icon({ children }: { children: React.ReactNode }) {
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

function SendIcon() {
  return (
    <Icon>
      <path d="M4 5.5 20 12 4 18l3.2-6L4 5.5Z" />
      <path d="M7.2 12H20" />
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

function CameraIcon() {
  return (
    <Icon>
      <path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.5" />
    </Icon>
  );
}

function HeadsetIcon() {
  return (
    <Icon>
      <path d="M4 13a8 8 0 0 1 16 0" />
      <path d="M4 13v3a2 2 0 0 0 2 2h1v-6H6a2 2 0 0 0-2 2Z" />
      <path d="M20 13v3a2 2 0 0 1-2 2h-1v-6h1a2 2 0 0 1 2 2Z" />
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

export default function ChatLaporan({ reportId, onImageClick }: ChatLaporanProps) {
  const t = useTranslations("Detail");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState("");
  const [attachedImage, setAttachedImage] = useState<AttachedImage | null>(null);
  const [attachmentMenu, setAttachmentMenu] = useState(false);
  const [deleteMenu, setDeleteMenu] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedMessages, setSelectedMessages] = useState<string[]>([]);
  const [isMobile, setIsMobile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [locked, setLocked] = useState(false);
  const [lockReason, setLockReason] = useState("login");
  const [reportDbId, setReportDbId] = useState<number | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const deleteMenuRef = useRef<HTMLDivElement>(null);
  const chatBodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 650px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  function formatFileSize(bytes: number) {
    const mb = bytes / (1024 * 1024);
    return mb < 1 ? `${Math.round(bytes / 1024)} KB` : `${mb.toFixed(1)} MB`;
  }

  useEffect(() => {
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function initialize() {
      setLoading(true);
      setLocked(false);
      setMessages([]);
      setReportDbId(null);
      const { data: authData, error: authError } = await supabase.auth.getUser();
      console.log("STATUS LOGIN CHAT:", {
        user: authData.user?.id ?? null,
        email: authData.user?.email ?? null,
        error: authError?.message ?? null,
      });
      if (!active) return;
      if (authError || !authData.user) {
        setLocked(true);
        setLockReason("login");
        setLoading(false);
        return;
      }

      const user = authData.user;
      setCurrentUserId(user.id);
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("nama, role")
        .eq("id", user.id)
        .maybeSingle();
      if (!active) return;
      if (profileError) console.error("Gagal memuat profil chat:", profileError);
      setDisplayName(profile?.nama || user.email || t("userName"));

      const { data: report, error: reportError } = await supabase
        .from("pengaduan")
        .select("id, user_id")
        .eq("nomor", reportId)
        .maybeSingle();
      if (!active) return;
      console.log("PEMERIKSAAN LAPORAN CHAT:", {
        reportIdDariHalaman: reportId,
        reportDbId: report?.id ?? null,
        pemilikLaporan: report?.user_id ?? null,
        userLogin: user.id,
        error: reportError?.message ?? null,
      });
      if (reportError || !report) {
        console.error("Laporan untuk chat tidak ditemukan:", reportError);
        setLocked(true);
        setLockReason("report");
        setLoading(false);
        return;
      }

      const isAdmin = ["admin", "administrator"].includes(String(profile?.role || "").trim().toLowerCase());
      console.log("HASIL AKSES CHAT:", {
        role: profile?.role ?? null,
        isAdmin,
        pemilikSamaDenganUserLogin: report.user_id === user.id,
      });
      if (report.user_id !== user.id && !isAdmin) {
        setLocked(true);
        setLockReason("owner");
        setLoading(false);
        return;
      }

      setReportDbId(Number(report.id));
      await loadMessages(Number(report.id), user.id);
      if (!active) return;

      channel = supabase
        .channel(`chat-pesan-${report.id}`)
        .on("postgres_changes", {
          event: "*",
          schema: "public",
          table: "chat_pesan",
          filter: `pengaduan_id=eq.${report.id}`,
        }, () => {
          void loadMessages(Number(report.id), user.id);
        })
        .subscribe();
      setLoading(false);
    }

    initialize().catch((error) => {
      console.error("Gagal menyiapkan chat:", error);
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [reportId]);

  function formatMessageDate(value: string) {
    const date = new Date(value);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    const todayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
    const yesterdayKey = `${yesterday.getFullYear()}-${yesterday.getMonth()}-${yesterday.getDate()}`;
    const label = key === todayKey
      ? "Hari ini"
      : key === yesterdayKey
        ? "Kemarin"
        : date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    return { dateKey: key, dateLabel: label };
  }

  async function loadMessages(dbReportId: number, userId: string) {
    const { data, error } = await supabase
      .from("chat_pesan")
      .select("id, sender_id, isi, foto_url, created_at")
      .eq("pengaduan_id", dbReportId)
      .order("created_at", { ascending: true });
    if (error) {
      console.error("Gagal memuat pesan chat:", error);
      return;
    }
    const rows = data || [];
    const senderIds = [...new Set(rows.map((row) => row.sender_id))];
    let profiles: { id: string; nama: string | null; role: string | null }[] = [];
    if (senderIds.length) {
      const result = await supabase.from("profiles").select("id, nama, role").in("id", senderIds);
      if (result.error) console.error("Gagal memuat nama pengirim:", result.error);
      profiles = result.data || [];
    }
    const profileMap = new Map(profiles.map((p) => [p.id, p]));
    const mapped = await Promise.all(rows.map(async (row) => {
      let image: string | undefined;
      if (row.foto_url) {
        const { data: signed, error: signedError } = await supabase.storage
          .from("chat-attachments")
          .createSignedUrl(row.foto_url, 60 * 60);
        if (signedError) console.error("Gagal membuat URL foto chat:", signedError);
        image = signed?.signedUrl;
      }
      const senderProfile = profileMap.get(row.sender_id);
      const formattedDate = formatMessageDate(row.created_at);
      return {
        id: row.id,
        sender: senderProfile?.nama || (row.sender_id === userId ? displayName : t("adminName")),
        time: new Date(row.created_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
        ...formattedDate,
        text: row.isi || undefined,
        image,
        admin: ["admin", "administrator"].includes(String(senderProfile?.role || "").toLowerCase()),
        senderId: row.sender_id,
      } as ChatMessage & { senderId: string };
    }));
    setMessages(mapped);
  }

  useEffect(() => {
    const chatBody = chatBodyRef.current;
    if (chatBody) {
      chatBody.scrollTop = chatBody.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (deleteMenuRef.current && !deleteMenuRef.current.contains(event.target as Node)) setDeleteMenu(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function handleImageSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert(t("imageTooLarge"));
      event.target.value = "";
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      alert(t("imageOnly"));
      event.target.value = "";
      return;
    }
    if (attachedImage?.url) URL.revokeObjectURL(attachedImage.url);
    setAttachedImage({
      url: URL.createObjectURL(file),
      dataUrl: "",
      name: file.name,
      size: formatFileSize(file.size),
    });
    // Simpan File secara terpisah pada properti non-serialisasi.
    (window as Window & { __sisarprasChatFile?: File }).__sisarprasChatFile = file;
    setAttachmentMenu(false);
    event.target.value = "";
  }

  function handlePaperclipClick() {
    if (!isMobile) galleryInputRef.current?.click();
    else setAttachmentMenu((value) => !value);
  }

  function removeAttachedImage() {
    if (attachedImage?.url) URL.revokeObjectURL(attachedImage.url);
    setAttachedImage(null);
    delete (window as Window & { __sisarprasChatFile?: File }).__sisarprasChatFile;
  }

  async function sendMessage() {
    if (!reportDbId || !currentUserId || sending) return;
    const text = message.trim();
    const file = (window as Window & { __sisarprasChatFile?: File }).__sisarprasChatFile;
    if (!text && !file) return;
    setSending(true);
    try {
      let fotoPath: string | null = null;
      if (file) {
        const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
        fotoPath = `${reportDbId}/${currentUserId}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("chat-attachments")
          .upload(fotoPath, file, { contentType: file.type, upsert: false });
        if (uploadError) throw uploadError;
      }
      const { error } = await supabase.from("chat_pesan").insert({
        pengaduan_id: reportDbId,
        sender_id: currentUserId,
        isi: text || null,
        foto_url: fotoPath,
      });
      if (error) {
        if (fotoPath) await supabase.storage.from("chat-attachments").remove([fotoPath]);
        throw error;
      }
      setMessage("");
      removeAttachedImage();
      setAttachmentMenu(false);
      await loadMessages(reportDbId, currentUserId);
    } catch (error) {
      console.error("Gagal mengirim pesan:", error);
      alert("Pesan gagal dikirim. Periksa koneksi dan izin Supabase, lalu coba lagi.");
    } finally {
      setSending(false);
    }
  }

  async function deleteMessageIds(ids: string[]) {
    if (!ids.length) return;
    const { error } = await supabase.from("chat_pesan").delete().in("id", ids);
    if (error) {
      console.error("Gagal menghapus pesan:", error);
      alert("Pesan gagal dihapus. Kamu hanya dapat menghapus pesan milikmu sendiri.");
      return;
    }
    setSelectedMessages([]);
    setSelectMode(false);
    if (reportDbId && currentUserId) await loadMessages(reportDbId, currentUserId);
  }

  async function deleteAllMessages() {
    if (!window.confirm(t("deleteAllConfirm"))) return;
    // RLS hanya mengizinkan penghapusan pesan sendiri (atau administrator).
    await deleteMessageIds(messages.filter((item) => (item as ChatMessage & { senderId?: string }).senderId === currentUserId).map((item) => item.id));
    setDeleteMenu(false);
  }

  function toggleMessageSelection(id: string) {
    setSelectedMessages((previous) => previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]);
  }
  function startSelectMode() { setSelectMode(true); setDeleteMenu(false); }
  function cancelSelectMode() { setSelectMode(false); setSelectedMessages([]); }
  function selectAllMessages() {
    setSelectedMessages(messages.filter((item) => (item as ChatMessage & { senderId?: string }).senderId === currentUserId).map((item) => item.id));
  }
  async function deleteSelectedMessages() {
    if (!selectedMessages.length) return;
    if (!window.confirm(t("deleteSelectedConfirm", { count: selectedMessages.length }))) return;
    const ownIds = messages.filter((item) => selectedMessages.includes(item.id) && (item as ChatMessage & { senderId?: string }).senderId === currentUserId).map((item) => item.id);
    await deleteMessageIds(ownIds);
  }

  return (
    <aside className={styles.chatCard}>
      <div className={styles.chatHeader}>
        <div className={styles.chatProfile}>
          <div className={styles.adminAvatar}><HeadsetIcon /><span /></div>
          <div><h2>{t("chatTitle")}</h2><small>{locked ? "Tidak dapat mengirim pesan" : t("active")}</small></div>
        </div>
        {!locked && !loading && <div className={styles.deleteMenuWrap} ref={deleteMenuRef}>
          <button type="button" className={styles.trashButton} onClick={() => setDeleteMenu((v) => !v)} aria-label={t("manageMessages")}><TrashIcon /></button>
          {deleteMenu && <div className={styles.deleteMenu}>
            <button type="button" onClick={deleteAllMessages}><TrashIcon /><span>{t("deleteAll")}</span></button>
            <button type="button" onClick={startSelectMode}><CheckIcon /><span>{t("selectMessages")}</span></button>
          </div>}
        </div>}
      </div>

      {locked ? (
        <div style={{ position: "relative", overflow: "hidden", borderRadius: "inherit", minHeight: 390 }}>
          {/* Pratinjau tampilan chat di belakang lapisan blur. Tidak memuat pesan privat. */}
          <div
            className={styles.chatBody}
            aria-hidden="true"
            style={{
              minHeight: 390,
              filter: "blur(5px)",
              opacity: 0.62,
              pointerEvents: "none",
              userSelect: "none",
            }}
          >
            <div className={styles.dateLabel}>Hari ini</div>
            <div className={`${styles.messageGroup} ${styles.adminMessage}`}>
              <div className={styles.messageMetaRow}><span className={styles.messageMeta}>Administrator • 09:12</span></div>
              <div className={styles.messageRow}>
                <div className={styles.smallAvatar}>ADM</div>
                <div className={styles.messageContent}><div className={styles.messageBubble}>Pesan percakapan akan ditampilkan di sini.</div></div>
              </div>
            </div>
            <div className={`${styles.messageGroup} ${styles.userMessage}`}>
              <div className={styles.messageMetaRow}><span className={styles.messageMeta}>Pelapor • 09:15</span></div>
              <div className={styles.messageRow}><div className={styles.messageContent}><div className={styles.messageBubble}>Silakan masuk untuk mengakses percakapan laporan.</div></div></div>
            </div>
            <div className={styles.dateLabel}>Pesan terbaru</div>
          </div>

          <div
            role="status"
            aria-live="polite"
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 5,
              display: "grid",
              placeItems: "center",
              padding: 24,
              textAlign: "center",
              background: "rgba(255, 255, 255, 0.38)",
              backdropFilter: "blur(9px)",
              WebkitBackdropFilter: "blur(9px)",
              borderRadius: "inherit",
            }}
          >
            <div style={{ maxWidth: 320, padding: "22px 24px", borderRadius: 18, background: "rgba(255, 255, 255, 0.42)", border: "1px solid rgba(255, 255, 255, 0.55)", boxShadow: "0 8px 30px rgba(15, 23, 42, 0.08)" }}>
              <div style={{ display: "grid", placeItems: "center", marginBottom: 12, color: "#475569" }}>
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="4" y="10" width="16" height="11" rx="2" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </svg>
              </div>
              <strong style={{ display: "block", marginBottom: 8, color: "#334155" }}>Chat terkunci</strong>
              <p style={{ margin: 0, lineHeight: 1.6, color: "#475569", fontSize: 13 }}>
                {lockReason === "login" ? "Silakan login terlebih dahulu untuk mengakses percakapan laporan ini." : lockReason === "owner" ? "Chat ini hanya dapat diakses oleh pelapor dan Administrator." : "Data laporan tidak ditemukan atau tidak dapat diakses."}
              </p>
            </div>
          </div>
        </div>
      ) : loading ? (
        <div className={styles.chatBody} style={{ minHeight: 220, display: "grid", placeItems: "center" }}>Memuat percakapan...</div>
      ) : (
        <>
          {selectMode && <div className={styles.selectionBar}>
            <span>{t("selectedCount", { count: selectedMessages.length })}</span>
            <div>
              <button type="button" onClick={selectAllMessages}>{t("selectAll")}</button>
              <button type="button" onClick={cancelSelectMode}>{t("cancel")}</button>
              <button type="button" className={styles.deleteSelectedButton} disabled={!selectedMessages.length} onClick={deleteSelectedMessages}>{t("delete")}</button>
            </div>
          </div>}
          <div ref={chatBodyRef} className={styles.chatBody}>
            {messages.length === 0 ? <div className={styles.dateLabel}>Belum ada pesan. Mulai percakapan dengan Administrator.</div> : messages.map((item, index) => {
              const selected = selectedMessages.includes(item.id);
              const ownMessage = item.senderId === currentUserId;
              const showDate = index === 0 || messages[index - 1].dateKey !== item.dateKey;
              return <div key={item.id}>
                {showDate && <div className={styles.dateLabel}>{item.dateLabel}</div>}
                <div
                  className={`${styles.messageGroup} ${ownMessage ? styles.adminMessage : styles.userMessage} ${selected ? styles.selectedMessage : ""}`}
                  style={{
                    alignSelf: ownMessage ? "flex-end" : "flex-start",
                    marginLeft: ownMessage ? "auto" : "0",
                    marginRight: ownMessage ? "0" : "auto",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: ownMessage ? "flex-end" : "flex-start",
                  }}
                >
                <div className={styles.messageMetaRow} style={{ justifyContent: ownMessage ? "flex-end" : "flex-start" }}>
                  {selectMode && ownMessage && <button type="button" className={`${styles.messageCheckbox} ${selected ? styles.checked : ""}`} onClick={() => toggleMessageSelection(item.id)} aria-label={t("selectMessage")}>{selected && <CheckIcon />}</button>}
                  <span className={styles.messageMeta}>{item.sender} • {item.time}</span>
                </div>
                <div className={styles.messageRow} style={{ flexDirection: "row", justifyContent: ownMessage ? "flex-end" : "flex-start" }}>
                  {!ownMessage && <div className={styles.smallAvatar}>{item.admin ? "ADM" : "BP"}</div>}
                  <div className={styles.messageContent} style={{ alignItems: ownMessage ? "flex-end" : "flex-start" }}>
                    {item.image && <button type="button" className={styles.chatImageButton} onClick={() => onImageClick(item.image!)}><img src={item.image} alt={t("chatImageAlt")} className={styles.chatImage} /></button>}
                    {item.text && <div className={styles.messageBubble}>{item.text}</div>}
                  </div>
                </div>
                {ownMessage && <small className={styles.readStatus} style={{ alignSelf: "flex-end", textAlign: "right" }}>✓✓ {t("read")}</small>}
                </div>
              </div>;
            })}
          </div>
          {attachedImage && <div className={styles.attachmentPreview}>
            <div className={styles.attachmentImageWrap}><img src={attachedImage.url} alt={t("attachmentPreview")} /></div>
            <div className={styles.attachmentInfo}><strong>{attachedImage.name}</strong><small>{attachedImage.size}</small></div>
            <button type="button" className={styles.removeAttachment} onClick={removeAttachedImage} aria-label={t("removePhoto")}><CloseIcon /></button>
          </div>}
          <div className={styles.chatInput}>
            <input ref={cameraInputRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className={styles.hiddenFileInput} onChange={handleImageSelected} />
            <input ref={galleryInputRef} type="file" accept="image/jpeg,image/png,image/webp" className={styles.hiddenFileInput} onChange={handleImageSelected} />
            <div className={styles.attachWrap}>
              <button type="button" className={styles.attachButton} onClick={handlePaperclipClick} aria-label={t("attachPhoto")}><PaperclipIcon /></button>
              {isMobile && attachmentMenu && <div className={styles.attachmentMenu}>
                <button type="button" onClick={() => cameraInputRef.current?.click()}><CameraIcon /><span>{t("camera")}</span></button>
                <button type="button" onClick={() => galleryInputRef.current?.click()}><ImageIcon /><span>{t("gallery")}</span></button>
              </div>}
            </div>
            <input type="text" value={message} onChange={(event) => setMessage(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void sendMessage(); } }} placeholder={t("messagePlaceholder")} disabled={sending} />
            <button type="button" className={styles.sendButton} onClick={() => void sendMessage()} aria-label={t("sendMessage")} disabled={sending}><SendIcon /></button>
          </div>
        </>
      )}
    </aside>
  );
}