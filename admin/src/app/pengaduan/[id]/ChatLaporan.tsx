"use client";

import { ChangeEvent, ReactNode, useEffect, useRef, useState } from "react";
import styles from "./page.module.css";
import { supabase } from "../../../lib/supabase";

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

type ChatMessage = {
  id: string;
  sender: string;
  time: string;
  dateKey: string;
  dateLabel: string;
  text?: string;
  image?: string;
  admin: boolean;
  senderId: string;
};
type AttachedImage = { url: string; dataUrl: string; name: string; size: string };

export default function ChatLaporan({
  reportId,
  pelapor,
}: {
  reportId: string;
  pelapor: string;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState("");
  const [selectedChatImage, setSelectedChatImage] = useState<string | null>(null);
  const [attachedImage, setAttachedImage] = useState<AttachedImage | null>(null);
  const [deleteMenu, setDeleteMenu] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedMessages, setSelectedMessages] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [sending, setSending] = useState(false);
  const [reportDbId, setReportDbId] = useState<number | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("Administrator");
  const [loadError, setLoadError] = useState("");
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const deleteMenuRef = useRef<HTMLDivElement>(null);
  const chatBodyRef = useRef<HTMLDivElement>(null);

  function formatSize(bytes: number) {
    const mb = bytes / (1024 * 1024);
    return mb < 1 ? `${Math.round(bytes / 1024)} KB` : `${mb.toFixed(1)} MB`;
  }

  function formatMessageDate(value: string) {
    const date = new Date(value);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const dateKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    const todayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
    const yesterdayKey = `${yesterday.getFullYear()}-${yesterday.getMonth()}-${yesterday.getDate()}`;

    const dateLabel =
      dateKey === todayKey
        ? "Hari ini"
        : dateKey === yesterdayKey
          ? "Kemarin"
          : date.toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            });

    return { dateKey, dateLabel };
  }

  async function loadMessages(dbReportId: number) {
    const { data, error } = await supabase
      .from("chat_pesan")
      .select("id, sender_id, isi, foto_url, created_at")
      .eq("pengaduan_id", dbReportId)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Gagal memuat pesan chat:", error);
      setLoadError(error.message);
      return;
    }

    const rows = data ?? [];
    const senderIds = [...new Set(rows.map((row) => row.sender_id))];

    let profiles: { id: string; nama: string | null; role: string | null }[] = [];
    if (senderIds.length > 0) {
      const { data: profileRows, error: profileError } = await supabase
        .from("profiles")
        .select("id, nama, role")
        .in("id", senderIds);

      if (profileError) {
        console.error("Gagal memuat profil pengirim:", profileError);
      }
      profiles = profileRows ?? [];
    }

    const profileMap = new Map(profiles.map((profile) => [profile.id, profile]));

    const mapped: ChatMessage[] = await Promise.all(
      rows.map(async (row) => {
        let image: string | undefined;

        if (row.foto_url) {
          const { data: signedData, error: signedError } = await supabase.storage
            .from("chat-attachments")
            .createSignedUrl(row.foto_url, 60 * 60);

          if (signedError) {
            console.error("Gagal membuat URL foto chat:", signedError);
          }
          image = signedData?.signedUrl;
        }

        const senderProfile = profileMap.get(row.sender_id);
        const dateInfo = formatMessageDate(row.created_at);
        const role = String(senderProfile?.role ?? "").trim().toLowerCase();

        return {
          id: row.id,
          sender: senderProfile?.nama || (row.sender_id === currentUserId ? displayName : "Pelapor"),
          time: new Date(row.created_at).toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          ...dateInfo,
          text: row.isi || undefined,
          image,
          admin: role === "admin" || role === "administrator",
          senderId: row.sender_id,
        };
      })
    );

    setMessages(mapped);
    setLoadError("");
  }

  useEffect(() => {
    const chatBody = chatBodyRef.current;
    if (chatBody) {
      chatBody.scrollTop = chatBody.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function initialize() {
      setHydrated(false);
      setLoadError("");
      setMessages([]);
      setReportDbId(null);

      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (!active) return;

      if (authError || !authData.user) {
        setLoadError("Sesi Administrator tidak ditemukan. Silakan login kembali.");
        setHydrated(true);
        return;
      }

      const user = authData.user;
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("nama, role")
        .eq("id", user.id)
        .maybeSingle();

      if (!active) return;

      if (profileError) {
        console.error("Gagal memeriksa role Administrator:", profileError);
        setLoadError(profileError.message);
        setHydrated(true);
        return;
      }

      const role = String(profile?.role ?? "").trim().toLowerCase();
      if (role !== "admin" && role !== "administrator") {
        setLoadError("Akses chat hanya tersedia untuk Administrator.");
        setHydrated(true);
        return;
      }

      setCurrentUserId(user.id);
      setDisplayName(profile?.nama || user.email || "Administrator");

      const { data: report, error: reportError } = await supabase
        .from("pengaduan")
        .select("id")
        .eq("nomor", reportId)
        .maybeSingle();

      if (!active) return;

      if (reportError || !report) {
        setLoadError(reportError?.message || "Data laporan tidak ditemukan.");
        setHydrated(true);
        return;
      }

      const dbId = Number(report.id);
      setReportDbId(dbId);

      await loadMessages(dbId);
      if (!active) return;

      channel = supabase
        .channel(`admin-chat-pesan-${dbId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "chat_pesan",
            filter: `pengaduan_id=eq.${dbId}`,
          },
          () => {
            void loadMessages(dbId);
          }
        )
        .subscribe();

      setHydrated(true);
    }

    void initialize().catch((error) => {
      console.error("Gagal menyiapkan chat Admin:", error);
      if (active) {
        setLoadError(error instanceof Error ? error.message : "Chat gagal dimuat.");
        setHydrated(true);
      }
    });

    return () => {
      active = false;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [reportId]);

  useEffect(() => {
    const closeMenu = (event: MouseEvent) => {
      if (
        deleteMenuRef.current &&
        !deleteMenuRef.current.contains(event.target as Node)
      ) {
        setDeleteMenu(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedChatImage(null);
    };

    document.addEventListener("mousedown", closeMenu);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", closeMenu);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function handleImageSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      alert("File harus berupa JPG, PNG, atau WEBP.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Ukuran gambar maksimal 2 MB.");
      event.target.value = "";
      return;
    }

    if (attachedImage?.url) URL.revokeObjectURL(attachedImage.url);

    setAttachedImage({
      url: URL.createObjectURL(file),
      dataUrl: "",
      name: file.name,
      size: formatSize(file.size),
    });

    (window as Window & { __sisarprasAdminChatFile?: File }).__sisarprasAdminChatFile = file;
    event.target.value = "";
  }

  function removeAttachedImage() {
    if (attachedImage?.url) URL.revokeObjectURL(attachedImage.url);
    setAttachedImage(null);
    delete (window as Window & { __sisarprasAdminChatFile?: File }).__sisarprasAdminChatFile;
  }

  async function sendMessage() {
    if (!reportDbId || !currentUserId || sending) return;

    const text = message.trim();
    const file = (window as Window & { __sisarprasAdminChatFile?: File }).__sisarprasAdminChatFile;

    if (!text && !file) return;

    setSending(true);
    try {
      let fotoPath: string | null = null;

      if (file) {
        const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
        fotoPath = `${reportDbId}/${currentUserId}/${crypto.randomUUID()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from("chat-attachments")
          .upload(fotoPath, file, {
            contentType: file.type,
            upsert: false,
          });

        if (uploadError) throw uploadError;
      }

      const { error: insertError } = await supabase.from("chat_pesan").insert({
        pengaduan_id: reportDbId,
        sender_id: currentUserId,
        isi: text || null,
        foto_url: fotoPath,
      });

      if (insertError) {
        if (fotoPath) {
          await supabase.storage.from("chat-attachments").remove([fotoPath]);
        }
        throw insertError;
      }

      setMessage("");
      removeAttachedImage();
      await loadMessages(reportDbId);
    } catch (error) {
      console.error("Gagal mengirim pesan Admin:", error);
      alert(error instanceof Error ? error.message : "Pesan gagal dikirim.");
    } finally {
      setSending(false);
    }
  }

  async function deleteMessageIds(ids: string[]) {
    if (!ids.length || !reportDbId) return;

    const { error } = await supabase
      .from("chat_pesan")
      .delete()
      .eq("pengaduan_id", reportDbId)
      .in("id", ids);

    if (error) {
      console.error("Gagal menghapus pesan:", error);
      alert(error.message);
      return;
    }

    setSelectedMessages([]);
    setSelectMode(false);
    await loadMessages(reportDbId);
  }

  async function deleteAllMessages() {
    if (!reportDbId) return;
    if (!window.confirm("Hapus semua pesan dalam chat laporan ini?")) return;

    const { error } = await supabase
      .from("chat_pesan")
      .delete()
      .eq("pengaduan_id", reportDbId);

    if (error) {
      console.error("Gagal menghapus semua pesan:", error);
      alert(error.message);
      return;
    }

    setMessages([]);
    setSelectedMessages([]);
    setSelectMode(false);
    setDeleteMenu(false);
  }

  function startSelectMode() {
    setSelectMode(true);
    setDeleteMenu(false);
  }

  function cancelSelectMode() {
    setSelectMode(false);
    setSelectedMessages([]);
  }

  function selectAllMessages() {
    setSelectedMessages(messages.map((item) => item.id));
  }

  function toggleMessageSelection(id: string) {
    setSelectedMessages((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  async function deleteSelectedMessages() {
    if (!selectedMessages.length) return;
    if (!window.confirm(`Hapus ${selectedMessages.length} pesan terpilih?`)) return;
    await deleteMessageIds(selectedMessages);
  }

  return (
    <>
      <aside className={styles.chatCard}>
        {/* HEADER CHAT */}

        <div className={styles.chatHeader}>
          <div className={styles.chatProfile}>
            <div className={styles.adminAvatar}>
              <span>BP</span>
              <i />
            </div>

            <div>
              <h2>Chat Pelapor</h2>
              <small>{pelapor}</small>
            </div>
          </div>

          <div className={styles.deleteMenuWrap} ref={deleteMenuRef}>
            <button
              type="button"
              className={styles.trashButton}
              onClick={() => setDeleteMenu((value) => !value)}
            >
              <TrashIcon />
            </button>

            {deleteMenu && (
              <div className={styles.deleteMenu}>
                <button type="button" onClick={deleteAllMessages}>
                  <TrashIcon />
                  Hapus semua pesan
                </button>

                <button type="button" onClick={startSelectMode}>
                  <CheckIcon />
                  Pilih pesan
                </button>
              </div>
            )}
          </div>
        </div>

        {/* SELECTION BAR */}

        {selectMode && (
          <div className={styles.selectionBar}>
            <span>{selectedMessages.length} dipilih</span>

            <div>
              <button type="button" onClick={selectAllMessages}>
                Pilih semua
              </button>

              <button type="button" onClick={cancelSelectMode}>
                Batal
              </button>

              <button
                type="button"
                className={styles.deleteSelectedButton}
                disabled={!selectedMessages.length}
                onClick={deleteSelectedMessages}
              >
                Hapus
              </button>
            </div>
          </div>
        )}

        {/* CHAT BODY */}

        <div ref={chatBodyRef} className={styles.chatBody}>
          {messages.map((item, index) => {
            const showDate =
              index === 0 || messages[index - 1].dateKey !== item.dateKey;
            const selected = selectedMessages.includes(item.id);

            return (
              <div key={item.id}>
                {showDate && (
                  <div className={styles.dateLabel}>{item.dateLabel}</div>
                )}

                <div
                  className={[
                    styles.messageGroup,
                    item.admin ? styles.adminMessage : styles.userMessage,
                    selected ? styles.selectedMessage : "",
                  ].join(" ")}
                  style={{
                    alignSelf: item.admin ? "flex-end" : "flex-start",
                    marginLeft: item.admin ? "auto" : "0",
                    marginRight: item.admin ? "0" : "auto",
                  }}
                >
                  <div className={styles.messageMetaRow}>
                    {selectMode && (
                      <button
                        type="button"
                        className={[
                          styles.messageCheckbox,
                          selected ? styles.checked : "",
                        ].join(" ")}
                        onClick={() => toggleMessageSelection(item.id)}
                      >
                        {selected && <CheckIcon />}
                      </button>
                    )}

                    <span className={styles.messageMeta}>
                      {item.sender} • {item.time}
                    </span>
                  </div>

                  <div className={styles.messageRow}>
                    {/* USER / PELAPOR = KIRI */}

                    {!item.admin && (
                      <div className={styles.smallAvatar}>BP</div>
                    )}

                    <div className={styles.messageContent}>
                      {/* FOTO CHAT */}

                      {item.image && (
                        <button
                          type="button"
                          className={styles.chatImageButton}
                          onClick={() => setSelectedChatImage(item.image!)}
                        >
                          <img
                            src={item.image}
                            alt="Foto dari chat"
                            className={styles.chatImage}
                          />

                          <span className={styles.chatImageZoom}>
                            ⛶ Perbesar
                          </span>
                        </button>
                      )}

                      {/* PESAN */}

                      {item.text && (
                        <div className={styles.messageBubble}>{item.text}</div>
                      )}
                    </div>
                  </div>

                  {/* ADMIN = KANAN */}

                  {item.admin && (
                    <small className={styles.readStatus}>✓✓ Dibaca</small>
                  )}
                </div>
              </div>
            );
          })}

        </div>

        {/* ATTACHMENT PREVIEW */}

        {attachedImage && (
          <div className={styles.attachmentPreview}>
            <div className={styles.attachmentImageWrap}>
              <img src={attachedImage.url} alt="Preview gambar" />
            </div>

            <div className={styles.attachmentInfo}>
              <strong>{attachedImage.name}</strong>
              <small>{attachedImage.size}</small>
            </div>

            <button
              type="button"
              className={styles.removeAttachment}
              onClick={removeAttachedImage}
            >
              <CloseIcon />
            </button>
          </div>
        )}

        {/* INPUT CHAT */}

        <div className={styles.chatInput}>
          <div className={styles.attachWrap}>
            <button
              type="button"
              className={styles.attachButton}
              onClick={() => galleryInputRef.current?.click()}
              title="Lampirkan foto"
            >
              <PaperclipIcon />
            </button>

            {/* LANGSUNG EXPLORER */}

            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              className={styles.hiddenFileInput}
              onChange={handleImageSelected}
            />
          </div>

          <input
            type="text"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                sendMessage();
              }
            }}
            placeholder="Tulis pesan kepada pelapor..."
          />

          <button
            type="button"
            className={styles.sendButton}
            onClick={sendMessage}
          >
            <SendIcon />
          </button>
        </div>
      </aside>

      {selectedChatImage && (
        <div className={styles.imageModal} onClick={() => setSelectedChatImage(null)}>
          <button type="button" className={styles.closeImageButton} onClick={() => setSelectedChatImage(null)} aria-label="Tutup foto">
            <CloseIcon />
          </button>
          <img src={selectedChatImage ?? undefined} alt="Foto diperbesar" className={styles.largeImage} onClick={(event) => event.stopPropagation()} />
        </div>
      )}
    </>
  );
}