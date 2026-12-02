"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { formatDateBM, initials } from "@/lib/format";
import type {
  Achievement,
  Announcement,
  GalleryItem,
  Message,
  PortalLink,
  SchoolDocument,
  SchoolEvent,
  Staff,
  Writing,
} from "@/lib/types";

type Tab = "makluman" | "galeri" | "acara" | "kejayaan" | "tulisan" | "warga" | "dokumen" | "mesej" | "tetapan";

const ACHV_LEVELS = ["Sekolah", "Daerah", "Negeri", "Kebangsaan", "Antarabangsa"];

const STAFF_CATEGORIES: { value: Staff["category"]; label: string }[] = [
  { value: "gb", label: "Guru Besar" },
  { value: "pk", label: "Penolong Kanan" },
  { value: "guru", label: "Guru" },
  { value: "staf", label: "Staf Sokongan" },
];

// Jana slug mesra-URL dari tajuk: kecilkan, buang simbol, ruang → "-".
function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80) || "tulisan";
}

const GRADIENTS = [
  "linear-gradient(145deg,#3b82f6,#1d4ed8)",
  "linear-gradient(145deg,#38bdf8,#0284c7)",
  "linear-gradient(145deg,#6366f1,#4338ca)",
  "linear-gradient(145deg,#1e3a8a,#172554)",
  "linear-gradient(155deg,#60a5fa,#2563eb)",
  "linear-gradient(155deg,#818cf8,#4f46e5)",
];

// Resize/compress an image in the browser before upload so staff can snap &
// upload phone photos without worrying about size. Falls back to the original
// file if anything goes wrong (e.g. unsupported format).
// keepAlpha: PNG/WebP berlatar telus kekal PNG (latar tidak bertukar putih) —
// digunakan untuk gambar warga supaya hero laman utama nampak "potongan".
async function compressImage(file: File, maxW = 1600, quality = 0.82, keepAlpha = false): Promise<Blob> {
  if (!file.type.startsWith("image/")) return file;
  const asPng = keepAlpha && /image\/(png|webp)/.test(file.type);
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxW / bitmap.width);
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, w, h);
    const blob: Blob | null = await new Promise((res) =>
      asPng ? canvas.toBlob((b) => res(b), "image/png") : canvas.toBlob((b) => res(b), "image/jpeg", quality)
    );
    return blob ?? file;
  } catch {
    return file;
  }
}

export default function AdminDashboard({ userEmail }: { userEmail: string }) {
  const router = useRouter();
  const sb = useMemo(() => createSupabaseBrowser(), []);
  const [tab, setTab] = useState<Tab>("makluman");

  const [anns, setAnns] = useState<Announcement[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [writings, setWritings] = useState<Writing[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [docs, setDocs] = useState<SchoolDocument[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [portal, setPortal] = useState<PortalLink[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [toast, setToast] = useState("");

  const flash = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(""), 2500);
  };

  const loadAll = useCallback(async () => {
    const [a, g, ev, w, st, d, m, p, s, ac] = await Promise.all([
      sb.from("announcements").select("*").order("date", { ascending: false }),
      sb.from("gallery").select("*").order("sort_order", { ascending: true }),
      sb.from("events").select("*").order("date", { ascending: true }),
      sb.from("writings").select("*").order("publish_date", { ascending: false }),
      sb.from("staff").select("*").order("sort_order", { ascending: true }),
      sb.from("documents").select("*").order("created_at", { ascending: false }),
      sb.from("messages").select("*").order("created_at", { ascending: false }),
      sb.from("portal_links").select("*").order("sort_order", { ascending: true }),
      sb.from("site_settings").select("key,value"),
      sb.from("achievements").select("*").order("sort_order", { ascending: true }),
    ]);
    if (a.data) setAnns(a.data as Announcement[]);
    if (g.data) setGallery(g.data as GalleryItem[]);
    if (ev.data) setEvents(ev.data as SchoolEvent[]);
    if (w.data) setWritings(w.data as Writing[]);
    if (st.data) setStaff(st.data as Staff[]);
    if (ac.data) setAchievements(ac.data as Achievement[]);
    if (d.data) setDocs(d.data as SchoolDocument[]);
    if (m.data) setMessages(m.data as Message[]);
    if (p.data) setPortal(p.data as PortalLink[]);
    if (s.data) {
      const map: Record<string, string> = {};
      for (const row of s.data) map[row.key] = row.value;
      setSettings(map);
    }
  }, [sb]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function logout() {
    await sb.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  }

  const unread = messages.filter((m) => !m.is_read).length;

  return (
    <div className="admin-shell">
      <div className="admin-top">
        <div className="admin-brand">
          <div className="ab-logo">SK</div>
          <div>
            <div className="ab-name">Panel Admin</div>
            <div className="ab-sub">SK DARAU · KOTA KINABALU</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <span className="al-sub">{userEmail}</span>
          <button className="btn btn-sm btn-ghost" onClick={logout}>Log Keluar</button>
        </div>
      </div>
      {toast && <div className="form-msg ok">{toast}</div>}

      <div className="admin-tabs">
        <button className={`admin-tab${tab === "makluman" ? " active" : ""}`} onClick={() => setTab("makluman")}>📢 Makluman</button>
        <button className={`admin-tab${tab === "galeri" ? " active" : ""}`} onClick={() => setTab("galeri")}>🖼️ Galeri</button>
        <button className={`admin-tab${tab === "acara" ? " active" : ""}`} onClick={() => setTab("acara")}>📅 Acara</button>
        <button className={`admin-tab${tab === "kejayaan" ? " active" : ""}`} onClick={() => setTab("kejayaan")}>🏆 Kejayaan</button>
        <button className={`admin-tab${tab === "tulisan" ? " active" : ""}`} onClick={() => setTab("tulisan")}>✍️ Tulisan</button>
        <button className={`admin-tab${tab === "warga" ? " active" : ""}`} onClick={() => setTab("warga")}>👥 Warga</button>
        <button className={`admin-tab${tab === "dokumen" ? " active" : ""}`} onClick={() => setTab("dokumen")}>📄 Dokumen</button>
        <button className={`admin-tab${tab === "mesej" ? " active" : ""}`} onClick={() => setTab("mesej")}>✉️ Mesej{unread ? ` (${unread})` : ""}</button>
        <button className={`admin-tab${tab === "tetapan" ? " active" : ""}`} onClick={() => setTab("tetapan")}>⚙️ Tetapan</button>
      </div>

      {tab === "makluman" && <MaklumanTab sb={sb} anns={anns} reload={loadAll} flash={flash} />}
      {tab === "galeri" && <GaleriTab sb={sb} gallery={gallery} reload={loadAll} flash={flash} />}
      {tab === "acara" && <AcaraTab sb={sb} events={events} reload={loadAll} flash={flash} />}
      {tab === "kejayaan" && <KejayaanTab sb={sb} achievements={achievements} reload={loadAll} flash={flash} />}
      {tab === "tulisan" && <TulisanTab sb={sb} writings={writings} reload={loadAll} flash={flash} />}
      {tab === "warga" && <WargaTab sb={sb} staff={staff} reload={loadAll} flash={flash} />}
      {tab === "dokumen" && <DokumenTab sb={sb} docs={docs} reload={loadAll} flash={flash} />}
      {tab === "mesej" && <MesejTab sb={sb} messages={messages} reload={loadAll} flash={flash} />}
      {tab === "tetapan" && <TetapanTab sb={sb} portal={portal} settings={settings} reload={loadAll} flash={flash} />}
    </div>
  );
}

type SB = ReturnType<typeof createSupabaseBrowser>;

/* ---------------- MAKLUMAN ---------------- */
function MaklumanTab({ sb, anns, reload, flash }: {
  sb: SB; anns: Announcement[]; reload: () => Promise<void>; flash: (t: string) => void;
}) {
  const empty = {
    audience: "ibu_bapa" as Announcement["audience"],
    title: "", chip_label: "Makluman", chip_color: "#2563eb", bar_color: "#2563eb",
    date: new Date().toISOString().slice(0, 10), expires_at: "",
  };
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const applyPreset = (label: string, color: string) =>
    setForm((f) => ({ ...f, chip_label: label, chip_color: color, bar_color: color }));

  async function save() {
    if (!form.title.trim()) return flash("Sila isi tajuk.");
    // Only send expires_at when actually set. Keeps add/edit working even
    // before the expires_at column migration is run; sending the key for a
    // missing column would error.
    const payload: Record<string, unknown> = { ...form };
    if (form.expires_at) payload.expires_at = form.expires_at;
    else delete payload.expires_at;
    if (editId) {
      const { error } = await sb.from("announcements").update(payload).eq("id", editId);
      if (error) return flash("Gagal kemaskini.");
      flash("Makluman dikemaskini.");
    } else {
      const { error } = await sb.from("announcements").insert(payload);
      if (error) return flash("Gagal tambah.");
      flash("Makluman ditambah.");
    }
    setForm(empty); setEditId(null); await reload();
  }
  function edit(a: Announcement) {
    setEditId(a.id);
    setForm({ audience: a.audience, title: a.title, chip_label: a.chip_label, chip_color: a.chip_color, bar_color: a.bar_color, date: a.date, expires_at: a.expires_at ?? "" });
  }
  async function del(id: string) {
    if (!confirm("Padam makluman ini?")) return;
    const { error } = await sb.from("announcements").delete().eq("id", id);
    if (error) return flash("Gagal padam.");
    flash("Makluman dipadam."); await reload();
  }

  return (
    <>
      <div className="admin-card">
        <h2>{editId ? "Edit Makluman" : "Tambah Makluman"}</h2>
        <div className="admin-row">
          <div className="field">
            <label>Untuk Siapa</label>
            <select value={form.audience} onChange={(e) => set("audience", e.target.value)}>
              <option value="ibu_bapa">Ibu Bapa</option>
              <option value="awam">Awam</option>
            </select>
          </div>
          <div className="field">
            <label>Tarikh</label>
            <input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label>Tajuk Makluman</label>
          <input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="cth: Mesyuarat Agung PIBG 2024" />
        </div>
        <div className="field">
          <label>Templat Pantas (klik untuk isi label + warna)</label>
          <div className="preset-row">
            {[
              { label: "Takziah", color: "#475569" },
              { label: "Hari Lahir", color: "#db2777" },
              { label: "Cuti", color: "#0ea5e9" },
              { label: "Mesyuarat", color: "#6366f1" },
              { label: "Pembayaran", color: "#d4af37" },
              { label: "Pendaftaran", color: "#38bdf8" },
              { label: "Penting", color: "#ef4444" },
            ].map((p) => (
              <button
                type="button"
                key={p.label}
                className="preset-chip"
                style={{ background: p.color }}
                onClick={() => applyPreset(p.label, p.color)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
        <div className="admin-row">
          <div className="field">
            <label>Label (chip)</label>
            <input value={form.chip_label} onChange={(e) => set("chip_label", e.target.value)} placeholder="Penting / Pembayaran / Tender" />
          </div>
          <div className="field">
            <label>Warna Chip</label>
            <input type="color" value={form.chip_color} onChange={(e) => { set("chip_color", e.target.value); set("bar_color", e.target.value); }} />
          </div>
        </div>
        <div className="field">
          <label>Tarikh Tamat (pilihan — auto-sorok lepas tarikh ini)</label>
          <input type="date" value={form.expires_at} onChange={(e) => set("expires_at", e.target.value)} />
          <div className="muted-note">Biar kosong = kekal selamanya. Berguna untuk makluman sementara (cuti, pendaftaran).</div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-submit btn-sm" onClick={save}>{editId ? "Simpan Perubahan" : "Tambah Makluman"}</button>
          {editId && <button className="btn btn-ghost btn-sm" onClick={() => { setEditId(null); setForm(empty); }}>Batal</button>}
        </div>
      </div>

      <div className="admin-card">
        <h2>Senarai Makluman ({anns.length})</h2>
        {anns.length === 0 ? <div className="admin-empty">Tiada makluman.</div> : (
          <ul className="admin-list">
            {anns.map((a) => (
              <li key={a.id}>
                <div>
                  <div className="al-main">
                    <span className="ann-chip" style={{ background: a.chip_color, marginRight: 8 }}>{a.chip_label}</span>
                    {a.title}
                  </div>
                  <div className="al-sub">
                    {a.audience === "ibu_bapa" ? "Ibu Bapa" : "Awam"} · {formatDateBM(a.date)}
                    {a.expires_at && (a.expires_at < new Date().toISOString().slice(0, 10)
                      ? <span style={{ color: "#b91c1c", fontWeight: 700 }}> · ⚠ Tamat (disorok)</span>
                      : <span style={{ color: "#92733a" }}> · Tamat {formatDateBM(a.expires_at)}</span>)}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-sm btn-ghost" onClick={() => edit(a)}>Edit</button>
                  <button className="btn btn-sm btn-danger" onClick={() => del(a.id)}>Padam</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <PushSender flash={flash} />
    </>
  );
}

/* ---------------- PUSH NOTIFICATION SENDER ---------------- */
function PushSender({ flash }: { flash: (t: string) => void }) {
  const vapidSet = !!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const [title, setTitle] = useState("SK Darau");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("/");
  const [busy, setBusy] = useState(false);

  async function send() {
    if (!body.trim()) return flash("Sila isi mesej notifikasi.");
    if (!confirm("Hantar notifikasi ke SEMUA peranti yang melanggan?")) return;
    setBusy(true);
    try {
      const res = await fetch("/api/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), body: body.trim(), url: url.trim() || "/" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data?.error === "vapid_missing") return flash("Kunci VAPID belum diset (lihat schema-push.sql).");
        return flash("Gagal hantar notifikasi.");
      }
      flash(`Notifikasi dihantar: ${data.sent ?? 0} berjaya, ${data.failed ?? 0} gagal.`);
      setBody("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-card">
      <h2>🔔 Hantar Notifikasi Push</h2>
      <div className="muted-note" style={{ marginBottom: 12 }}>
        Hantar notifikasi serta-merta ke peranti ibu bapa yang telah klik &quot;Aktifkan Notifikasi&quot;.
        {!vapidSet && <span style={{ color: "#b91c1c", fontWeight: 700 }}> Kunci VAPID belum diset — lihat <strong>supabase/schema-push.sql</strong> untuk arahan.</span>}
      </div>
      <div className="field">
        <label>Tajuk</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="SK Darau" />
      </div>
      <div className="field">
        <label>Mesej</label>
        <input value={body} onChange={(e) => setBody(e.target.value)} placeholder="cth: Makluman baru: Mesyuarat PIBG esok 8 pagi" />
      </div>
      <div className="field">
        <label>Pautan bila diklik (pilihan)</label>
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="/" />
      </div>
      <button className="btn btn-submit btn-sm" onClick={send} disabled={busy}>{busy ? "Menghantar..." : "Hantar ke Semua"}</button>
    </div>
  );
}

/* ---------------- GALERI ---------------- */
function GaleriTab({ sb, gallery, reload, flash }: {
  sb: SB; gallery: GalleryItem[]; reload: () => Promise<void>; flash: (t: string) => void;
}) {
  const empty = { title: "", subtitle: "", tag: "Aktiviti", emoji: "📸", gradient: GRADIENTS[0] };
  const [form, setForm] = useState(empty);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function add() {
    if (!form.title.trim()) return flash("Sila isi tajuk.");
    setBusy(true);
    try {
      let image_url: string | null = null;
      if (file) {
        const compressed = await compressImage(file); // shrink phone photos before upload
        const path = `${Date.now()}-${Math.round(Math.random() * 1e6)}.jpg`;
        const up = await sb.storage.from("gallery").upload(path, compressed, { upsert: false, contentType: "image/jpeg" });
        if (up.error) { flash("Gagal muat naik gambar."); setBusy(false); return; }
        image_url = sb.storage.from("gallery").getPublicUrl(path).data.publicUrl;
      }
      const sort_order = (gallery.at(-1)?.sort_order ?? 0) + 1;
      const { error } = await sb.from("gallery").insert({ ...form, image_url, sort_order });
      if (error) { flash("Gagal tambah."); setBusy(false); return; }
      flash("Gambar/aktiviti ditambah.");
      setForm(empty); setFile(null); await reload();
    } finally {
      setBusy(false);
    }
  }
  async function del(g: GalleryItem) {
    if (!confirm("Padam item galeri ini?")) return;
    if (g.image_url) {
      const path = g.image_url.split("/gallery/")[1];
      if (path) await sb.storage.from("gallery").remove([path]);
    }
    const { error } = await sb.from("gallery").delete().eq("id", g.id);
    if (error) return flash("Gagal padam.");
    flash("Item dipadam."); await reload();
  }

  return (
    <>
      <div className="admin-card">
        <h2>Tambah Aktiviti / Gambar</h2>
        <div className="field">
          <label>Tajuk</label>
          <input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="cth: Kelab Robotik" />
        </div>
        <div className="field">
          <label>Subtajuk</label>
          <input value={form.subtitle} onChange={(e) => set("subtitle", e.target.value)} placeholder="cth: Juara peringkat daerah 2024" />
        </div>
        <div className="admin-row">
          <div className="field">
            <label>Tag</label>
            <input value={form.tag} onChange={(e) => set("tag", e.target.value)} placeholder="Inovasi / Sukan / STEM" />
          </div>
          <div className="field">
            <label>Emoji (jika tiada gambar)</label>
            <input value={form.emoji} onChange={(e) => set("emoji", e.target.value)} placeholder="🤖" />
          </div>
        </div>
        <div className="field">
          <label>Gambar (pilihan — JPG/PNG)</label>
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <div className="muted-note">Jika tiada gambar dimuat naik, emoji + warna latar akan digunakan.</div>
        </div>
        <button className="btn btn-submit btn-sm" onClick={add} disabled={busy}>{busy ? "Memuat naik..." : "Tambah ke Galeri"}</button>
      </div>

      <div className="admin-card">
        <h2>Galeri Semasa ({gallery.length})</h2>
        {gallery.length === 0 ? <div className="admin-empty">Tiada item.</div> : (
          <ul className="admin-list">
            {gallery.map((g) => (
              <li key={g.id}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 46, height: 46, borderRadius: 10, background: g.gradient, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, overflow: "hidden", flexShrink: 0 }}>
                    {g.image_url ? <img src={g.image_url} alt={g.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : g.emoji}
                  </div>
                  <div>
                    <div className="al-main">{g.title}</div>
                    <div className="al-sub">{g.tag} · {g.subtitle}</div>
                  </div>
                </div>
                <button className="btn btn-sm btn-danger" onClick={() => del(g)}>Padam</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/* ---------------- ACARA ---------------- */
function AcaraTab({ sb, events, reload, flash }: {
  sb: SB; events: SchoolEvent[]; reload: () => Promise<void>; flash: (t: string) => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const empty = { title: "", date: today, end_date: "", location: "", descr: "", is_active: true };
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    if (!form.title.trim()) return flash("Sila isi tajuk acara.");
    if (!form.date) return flash("Sila pilih tarikh.");
    const payload = {
      title: form.title,
      date: form.date,
      end_date: form.end_date || null,
      location: form.location,
      descr: form.descr,
      is_active: form.is_active,
    };
    if (editId) {
      const { error } = await sb.from("events").update(payload).eq("id", editId);
      if (error) return flash("Gagal kemaskini.");
      flash("Acara dikemaskini.");
    } else {
      const { error } = await sb.from("events").insert(payload);
      if (error) return flash("Gagal tambah.");
      flash("Acara ditambah.");
    }
    setForm(empty); setEditId(null); await reload();
  }
  function edit(ev: SchoolEvent) {
    setEditId(ev.id);
    setForm({ title: ev.title, date: ev.date, end_date: ev.end_date ?? "", location: ev.location, descr: ev.descr, is_active: ev.is_active });
  }
  async function del(id: string) {
    if (!confirm("Padam acara ini?")) return;
    const { error } = await sb.from("events").delete().eq("id", id);
    if (error) return flash("Gagal padam.");
    flash("Acara dipadam."); await reload();
  }

  return (
    <>
      <div className="admin-card">
        <h2>{editId ? "Edit Acara" : "Tambah Acara"}</h2>
        <div className="field">
          <label>Tajuk Acara</label>
          <input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="cth: Mesyuarat Agung PIBG 2026" />
        </div>
        <div className="admin-row">
          <div className="field">
            <label>Tarikh Mula</label>
            <input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
          </div>
          <div className="field">
            <label>Tarikh Akhir (pilihan)</label>
            <input type="date" value={form.end_date} onChange={(e) => set("end_date", e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label>Lokasi</label>
          <input value={form.location} onChange={(e) => set("location", e.target.value)} placeholder="cth: Dewan Sekolah" />
        </div>
        <div className="field">
          <label>Penerangan (pilihan)</label>
          <input value={form.descr} onChange={(e) => set("descr", e.target.value)} placeholder="Maklumat tambahan..." />
        </div>
        <div className="field">
          <label>Status</label>
          <select value={form.is_active ? "true" : "false"} onChange={(e) => set("is_active", e.target.value === "true")}>
            <option value="true">Aktif (papar di website)</option>
            <option value="false">Tidak Aktif (sorok)</option>
          </select>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-submit btn-sm" onClick={save}>{editId ? "Simpan Perubahan" : "Tambah Acara"}</button>
          {editId && <button className="btn btn-ghost btn-sm" onClick={() => { setEditId(null); setForm(empty); }}>Batal</button>}
        </div>
      </div>

      <div className="admin-card">
        <h2>Senarai Acara ({events.length})</h2>
        {events.length === 0 ? <div className="admin-empty">Tiada acara.</div> : (
          <ul className="admin-list">
            {events.map((ev) => (
              <li key={ev.id}>
                <div>
                  <div className="al-main">
                    {!ev.is_active && <span className="pill-unread" style={{ background: "#94a3b8" }}></span>}
                    {ev.title}
                  </div>
                  <div className="al-sub">{ev.date}{ev.location ? ` · ${ev.location}` : ""}</div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-sm btn-ghost" onClick={() => edit(ev)}>Edit</button>
                  <button className="btn btn-sm btn-danger" onClick={() => del(ev.id)}>Padam</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/* ---------------- KEJAYAAN ---------------- */
const ACHV_GRADIENTS = [
  "linear-gradient(145deg,#d4af37,#b8860b)",
  "linear-gradient(145deg,#f59e0b,#d97706)",
  "linear-gradient(145deg,#3b82f6,#1d4ed8)",
  "linear-gradient(145deg,#10b981,#047857)",
  "linear-gradient(145deg,#8b5cf6,#6d28d9)",
  "linear-gradient(145deg,#ef4444,#b91c1c)",
];

function KejayaanTab({ sb, achievements, reload, flash }: {
  sb: SB; achievements: Achievement[]; reload: () => Promise<void>; flash: (t: string) => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const empty = {
    title: "", recipient: "", level: "Daerah", descr: "",
    emoji: "🏆", gradient: ACHV_GRADIENTS[0], date: today, is_active: true,
  };
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    if (!form.title.trim()) return flash("Sila isi tajuk kejayaan.");
    setBusy(true);
    try {
      let image_url: string | null = editId
        ? (achievements.find((x) => x.id === editId)?.image_url ?? null)
        : null;
      if (file) {
        const compressed = await compressImage(file);
        const path = `${Date.now()}-${Math.round(Math.random() * 1e6)}.jpg`;
        const up = await sb.storage.from("achievements").upload(path, compressed, { upsert: false, contentType: "image/jpeg" });
        if (up.error) { flash("Gagal muat naik gambar."); setBusy(false); return; }
        image_url = sb.storage.from("achievements").getPublicUrl(path).data.publicUrl;
      }
      const payload = {
        title: form.title.trim(), recipient: form.recipient.trim(), level: form.level,
        descr: form.descr.trim(), image_url, emoji: form.emoji || "🏆",
        gradient: form.gradient, date: form.date, is_active: form.is_active,
      };
      if (editId) {
        const { error } = await sb.from("achievements").update(payload).eq("id", editId);
        if (error) { flash("Gagal kemaskini."); setBusy(false); return; }
        flash("Kejayaan dikemaskini.");
      } else {
        const sort_order = (achievements.at(-1)?.sort_order ?? 0) + 1;
        const { error } = await sb.from("achievements").insert({ ...payload, sort_order });
        if (error) { flash("Gagal tambah."); setBusy(false); return; }
        flash("Kejayaan ditambah.");
      }
      setForm(empty); setEditId(null); setFile(null);
      const inp = document.getElementById("kejayaan-file-input") as HTMLInputElement;
      if (inp) inp.value = "";
      await reload();
    } finally {
      setBusy(false);
    }
  }

  function edit(x: Achievement) {
    setEditId(x.id);
    setFile(null);
    setForm({
      title: x.title, recipient: x.recipient, level: x.level, descr: x.descr,
      emoji: x.emoji || "🏆", gradient: x.gradient || ACHV_GRADIENTS[0],
      date: x.date, is_active: x.is_active,
    });
  }

  async function del(x: Achievement) {
    if (!confirm("Padam kejayaan ini?")) return;
    if (x.image_url) {
      const path = x.image_url.split("/achievements/")[1];
      if (path) await sb.storage.from("achievements").remove([decodeURIComponent(path)]);
    }
    const { error } = await sb.from("achievements").delete().eq("id", x.id);
    if (error) return flash("Gagal padam.");
    flash("Kejayaan dipadam."); await reload();
  }

  return (
    <>
      <div className="admin-card">
        <h2>{editId ? "Edit Kejayaan" : "Tambah Kejayaan"}</h2>
        <div className="muted-note" style={{ marginBottom: 12 }}>Dipapar di <strong>/kejayaan</strong> (Dinding Kejayaan). Pamer pencapaian murid, guru atau pasukan.</div>
        <div className="field">
          <label>Tajuk Kejayaan</label>
          <input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="cth: Johan Pertandingan Robotik" />
        </div>
        <div className="admin-row">
          <div className="field">
            <label>Penerima (nama murid/guru/pasukan)</label>
            <input value={form.recipient} onChange={(e) => set("recipient", e.target.value)} placeholder="cth: Pasukan Robotik SK Darau" />
          </div>
          <div className="field">
            <label>Peringkat</label>
            <select value={form.level} onChange={(e) => set("level", e.target.value)}>
              {ACHV_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </div>
        <div className="field">
          <label>Penerangan (pilihan)</label>
          <input value={form.descr} onChange={(e) => set("descr", e.target.value)} placeholder="Maklumat ringkas pencapaian..." />
        </div>
        <div className="admin-row">
          <div className="field">
            <label>Tarikh</label>
            <input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
          </div>
          <div className="field" style={{ maxWidth: 120 }}>
            <label>Emoji</label>
            <input value={form.emoji} onChange={(e) => set("emoji", e.target.value)} placeholder="🏆" />
          </div>
        </div>
        <div className="admin-row">
          <div className="field">
            <label>Gambar (pilihan — JPG/PNG)</label>
            <input id="kejayaan-file-input" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            <div className="muted-note">Tiada gambar → emoji + warna digunakan.</div>
          </div>
          <div className="field">
            <label>Warna Kad</label>
            <GradientPicker value={form.gradient} onChange={(g) => set("gradient", g)} />
          </div>
        </div>
        <div className="field">
          <label>Status</label>
          <select value={form.is_active ? "true" : "false"} onChange={(e) => set("is_active", e.target.value === "true")}>
            <option value="true">Aktif (papar di website)</option>
            <option value="false">Tidak Aktif (sorok)</option>
          </select>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-submit btn-sm" onClick={save} disabled={busy}>{busy ? "Menyimpan..." : editId ? "Simpan Perubahan" : "Tambah Kejayaan"}</button>
          {editId && <button className="btn btn-ghost btn-sm" onClick={() => { setEditId(null); setForm(empty); setFile(null); }}>Batal</button>}
        </div>
      </div>

      <div className="admin-card">
        <h2>Senarai Kejayaan ({achievements.length})</h2>
        {achievements.length === 0 ? <div className="admin-empty">Tiada kejayaan.</div> : (
          <ul className="admin-list">
            {achievements.map((x) => (
              <li key={x.id}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 46, height: 46, borderRadius: 10, background: x.gradient, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, overflow: "hidden", flexShrink: 0 }}>
                    {x.image_url ? <img src={x.image_url} alt={x.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : x.emoji}
                  </div>
                  <div>
                    <div className="al-main">
                      {!x.is_active && <span className="pill-unread" style={{ background: "#94a3b8" }}></span>}
                      {x.title}
                    </div>
                    <div className="al-sub">
                      {x.level}{x.recipient ? ` · ${x.recipient}` : ""} · {formatDateBM(x.date)}
                      {!x.is_active && <span style={{ color: "#b91c1c", fontWeight: 700 }}> · Disorok</span>}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-sm btn-ghost" onClick={() => edit(x)}>Edit</button>
                  <button className="btn btn-sm btn-danger" onClick={() => del(x)}>Padam</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/* ---------------- TULISAN ---------------- */
function TulisanTab({ sb, writings, reload, flash }: {
  sb: SB; writings: Writing[]; reload: () => Promise<void>; flash: (t: string) => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const empty = {
    author: "", title: "", excerpt: "",
    type: "teks" as "teks" | "pautan",
    content: "", external_url: "",
    emoji: "✍️", gradient: GRADIENTS[0],
    publish_date: today, is_published: true,
  };
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    if (!form.author.trim()) return flash("Sila isi nama penulis.");
    if (!form.title.trim()) return flash("Sila isi tajuk.");
    if (form.type === "teks" && !form.content.trim()) return flash("Sila isi kandungan tulisan.");
    if (form.type === "pautan") {
      const u = form.external_url.trim();
      if (!u) return flash("Sila isi pautan luar.");
      if (!/^https?:\/\//i.test(u)) return flash("Pautan mesti bermula dengan http:// atau https://");
    }
    setBusy(true);
    try {
      // Gambar pilihan — muat naik & compress macam galeri.
      let image_url: string | null = editId
        ? (writings.find((w) => w.id === editId)?.image_url ?? null)
        : null;
      if (file) {
        const compressed = await compressImage(file);
        const path = `${Date.now()}-${Math.round(Math.random() * 1e6)}.jpg`;
        const up = await sb.storage.from("writings").upload(path, compressed, { upsert: false, contentType: "image/jpeg" });
        if (up.error) { flash("Gagal muat naik gambar."); setBusy(false); return; }
        image_url = sb.storage.from("writings").getPublicUrl(path).data.publicUrl;
      }
      const isLink = form.type === "pautan";
      const payload = {
        author: form.author.trim(),
        title: form.title.trim(),
        excerpt: form.excerpt.trim(),
        content: isLink ? "" : form.content,
        external_url: isLink ? form.external_url.trim() : null,
        image_url,
        emoji: form.emoji || "✍️",
        gradient: form.gradient,
        is_published: form.is_published,
        publish_date: form.publish_date,
      };
      if (editId) {
        const { error } = await sb.from("writings").update(payload).eq("id", editId);
        if (error) { flash("Gagal kemaskini."); setBusy(false); return; }
        flash("Tulisan dikemaskini.");
      } else {
        // Jana slug unik dari tajuk (tambah suffix jika berlaga).
        const base = slugify(form.title);
        const taken = new Set(writings.map((w) => w.slug));
        let slug = base;
        let n = 2;
        while (taken.has(slug)) slug = `${base}-${n++}`;
        const sort_order = (writings.at(0)?.sort_order ?? 0) + 1;
        const { error } = await sb.from("writings").insert({ ...payload, slug, sort_order });
        if (error) { flash("Gagal tambah."); setBusy(false); return; }
        flash("Tulisan ditambah.");
      }
      setForm(empty); setEditId(null); setFile(null);
      const inp = document.getElementById("tulisan-file-input") as HTMLInputElement;
      if (inp) inp.value = "";
      await reload();
    } finally {
      setBusy(false);
    }
  }

  function edit(w: Writing) {
    setEditId(w.id);
    setFile(null);
    setForm({
      author: w.author, title: w.title, excerpt: w.excerpt,
      type: w.external_url ? "pautan" : "teks",
      content: w.content ?? "", external_url: w.external_url ?? "",
      emoji: w.emoji || "✍️", gradient: w.gradient || GRADIENTS[0],
      publish_date: w.publish_date, is_published: w.is_published,
    });
  }

  async function del(w: Writing) {
    if (!confirm("Padam tulisan ini?")) return;
    if (w.image_url) {
      const path = w.image_url.split("/writings/")[1];
      if (path) await sb.storage.from("writings").remove([decodeURIComponent(path)]);
    }
    const { error } = await sb.from("writings").delete().eq("id", w.id);
    if (error) return flash("Gagal padam.");
    flash("Tulisan dipadam."); await reload();
  }

  return (
    <>
      <div className="admin-card">
        <h2>{editId ? "Edit Tulisan" : "Tambah Tulisan"}</h2>
        <div className="muted-note" style={{ marginBottom: 12 }}>Tulisan tersiar di halaman <strong>/tulisan</strong>. Pilih taip teks penuh, atau kongsi pautan ke blog/website luar.</div>
        <div className="admin-row">
          <div className="field">
            <label>Nama Penulis</label>
            <input value={form.author} onChange={(e) => set("author", e.target.value)} placeholder="cth: Cikgu Aminah" />
          </div>
          <div className="field">
            <label>Tarikh Siar</label>
            <input type="date" value={form.publish_date} onChange={(e) => set("publish_date", e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label>Tajuk</label>
          <input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="cth: Pengalaman Mengajar di Pedalaman" />
        </div>
        <div className="field">
          <label>Ringkasan (kad — pilihan)</label>
          <input value={form.excerpt} onChange={(e) => set("excerpt", e.target.value)} placeholder="Ayat pendek tarik perhatian pembaca" />
        </div>
        <div className="field">
          <label>Jenis Tulisan</label>
          <select value={form.type} onChange={(e) => set("type", e.target.value)}>
            <option value="teks">Teks penuh (taip di sini)</option>
            <option value="pautan">Pautan luar (blog / website lain)</option>
          </select>
        </div>
        {form.type === "teks" ? (
          <div className="field">
            <label>Kandungan</label>
            <textarea
              value={form.content}
              onChange={(e) => set("content", e.target.value)}
              rows={10}
              placeholder="Taip atau tampal tulisan penuh di sini. Tekan Enter untuk perenggan baru."
              style={{ width: "100%", resize: "vertical", fontFamily: "inherit", fontSize: 14, lineHeight: 1.6, padding: 10 }}
            />
            <div className="muted-note">Setiap baris kosong jadi perenggan baru di website.</div>
          </div>
        ) : (
          <div className="field">
            <label>Pautan Luar (URL)</label>
            <input value={form.external_url} onChange={(e) => set("external_url", e.target.value)} placeholder="https://blog-cikgu.com/artikel-saya" />
            <div className="muted-note">Kad tulisan akan terus lompat ke pautan ini bila diklik.</div>
          </div>
        )}
        <div className="admin-row">
          <div className="field">
            <label>Gambar Utama (pilihan — JPG/PNG)</label>
            <input id="tulisan-file-input" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            <div className="muted-note">Jika tiada gambar, emoji + warna latar digunakan.</div>
          </div>
          <div className="field" style={{ maxWidth: 120 }}>
            <label>Emoji</label>
            <input value={form.emoji} onChange={(e) => set("emoji", e.target.value)} placeholder="✍️" />
          </div>
        </div>
        <div className="field">
          <label>Warna Kad</label>
          <GradientPicker value={form.gradient} onChange={(g) => set("gradient", g)} />
        </div>
        <div className="field">
          <label>Status</label>
          <select value={form.is_published ? "true" : "false"} onChange={(e) => set("is_published", e.target.value === "true")}>
            <option value="true">Siar (papar di website)</option>
            <option value="false">Draf (sorok)</option>
          </select>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-submit btn-sm" onClick={save} disabled={busy}>{busy ? "Menyimpan..." : editId ? "Simpan Perubahan" : "Tambah Tulisan"}</button>
          {editId && <button className="btn btn-ghost btn-sm" onClick={() => { setEditId(null); setForm(empty); setFile(null); }}>Batal</button>}
        </div>
      </div>

      <div className="admin-card">
        <h2>Senarai Tulisan ({writings.length})</h2>
        {writings.length === 0 ? <div className="admin-empty">Tiada tulisan.</div> : (
          <ul className="admin-list">
            {writings.map((w) => (
              <li key={w.id}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 46, height: 46, borderRadius: 10, background: w.gradient, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, overflow: "hidden", flexShrink: 0 }}>
                    {w.image_url ? <img src={w.image_url} alt={w.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : w.emoji}
                  </div>
                  <div>
                    <div className="al-main">
                      {!w.is_published && <span className="pill-unread" style={{ background: "#94a3b8" }}></span>}
                      {w.title}
                    </div>
                    <div className="al-sub">
                      {w.author} · {formatDateBM(w.publish_date)}
                      {w.external_url ? " · 🔗 Pautan luar" : " · 📝 Teks"}
                      {!w.is_published && <span style={{ color: "#b91c1c", fontWeight: 700 }}> · Draf</span>}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-sm btn-ghost" onClick={() => edit(w)}>Edit</button>
                  <button className="btn btn-sm btn-danger" onClick={() => del(w)}>Padam</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/* ---------------- WARGA ---------------- */
function WargaTab({ sb, staff, reload, flash }: {
  sb: SB; staff: Staff[]; reload: () => Promise<void>; flash: (t: string) => void;
}) {
  const empty = {
    name: "", position: "", category: "guru" as Staff["category"],
    subject: "", gradient: GRADIENTS[0], is_active: true,
  };
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    if (!form.name.trim()) return flash("Sila isi nama.");
    setBusy(true);
    try {
      let image_url: string | null = editId
        ? (staff.find((s) => s.id === editId)?.image_url ?? null)
        : null;
      if (file) {
        // PNG berlatar telus dikekalkan (untuk hero laman utama); lain → JPEG.
        const compressed = await compressImage(file, 1200, 0.82, true);
        const isPng = compressed.type === "image/png";
        const path = `${Date.now()}-${Math.round(Math.random() * 1e6)}.${isPng ? "png" : "jpg"}`;
        const up = await sb.storage.from("staff").upload(path, compressed, { upsert: false, contentType: isPng ? "image/png" : "image/jpeg" });
        if (up.error) { flash("Gagal muat naik gambar."); setBusy(false); return; }
        image_url = sb.storage.from("staff").getPublicUrl(path).data.publicUrl;
      }
      const payload = {
        name: form.name.trim(),
        position: form.position.trim(),
        category: form.category,
        subject: form.subject.trim(),
        image_url,
        gradient: form.gradient,
        is_active: form.is_active,
      };
      if (editId) {
        const { error } = await sb.from("staff").update(payload).eq("id", editId);
        if (error) { flash("Gagal kemaskini."); setBusy(false); return; }
        flash("Warga dikemaskini.");
      } else {
        const sort_order = (staff.at(-1)?.sort_order ?? 0) + 1;
        const { error } = await sb.from("staff").insert({ ...payload, sort_order });
        if (error) { flash("Gagal tambah."); setBusy(false); return; }
        flash("Warga ditambah.");
      }
      setForm(empty); setEditId(null); setFile(null);
      const inp = document.getElementById("warga-file-input") as HTMLInputElement;
      if (inp) inp.value = "";
      await reload();
    } finally {
      setBusy(false);
    }
  }

  function edit(s: Staff) {
    setEditId(s.id);
    setFile(null);
    setForm({
      name: s.name, position: s.position, category: s.category,
      subject: s.subject, gradient: s.gradient || GRADIENTS[0], is_active: s.is_active,
    });
  }

  async function del(s: Staff) {
    if (!confirm("Padam warga ini?")) return;
    if (s.image_url) {
      const path = s.image_url.split("/staff/")[1];
      if (path) await sb.storage.from("staff").remove([decodeURIComponent(path)]);
    }
    const { error } = await sb.from("staff").delete().eq("id", s.id);
    if (error) return flash("Gagal padam.");
    flash("Warga dipadam."); await reload();
  }

  const catLabel = (c: Staff["category"]) => STAFF_CATEGORIES.find((x) => x.value === c)?.label ?? c;

  return (
    <>
      <div className="admin-card">
        <h2>{editId ? "Edit Warga" : "Tambah Warga"}</h2>
        <div className="muted-note" style={{ marginBottom: 12 }}>Dipapar di halaman <strong>/guru</strong>, dikumpul ikut kategori. Gambar pilihan — jika tiada, huruf awalan nama digunakan.<br />Guru Besar &amp; Penolong Kanan juga dipapar di <strong>hero laman utama</strong> (tab ikut jawatan: Pentadbiran, HEM, Kokurikulum, Pendidikan Khas). Untuk kesan &ldquo;potongan&rdquo; paling cantik, muat naik <strong>PNG berlatar telus</strong> (buang latar dahulu, cth. dengan remove.bg atau Canva). Foto JPG biasa dipapar dalam bingkai.</div>
        <div className="field">
          <label>Nama Penuh</label>
          <input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="cth: Tn. Hj. Ahmad bin Ismail" />
        </div>
        <div className="admin-row">
          <div className="field">
            <label>Kategori</label>
            <select value={form.category} onChange={(e) => set("category", e.target.value)}>
              {STAFF_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Jawatan</label>
            <input value={form.position} onChange={(e) => set("position", e.target.value)} placeholder="cth: Guru Besar / PK Pentadbiran" />
          </div>
        </div>
        <div className="field">
          <label>Mata Pelajaran / Panitia (pilihan)</label>
          <input value={form.subject} onChange={(e) => set("subject", e.target.value)} placeholder="cth: Matematik · Sains" />
        </div>
        <div className="admin-row">
          <div className="field">
            <label>Gambar (pilihan — JPG/PNG; PNG telus untuk hero)</label>
            <input id="warga-file-input" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
          <div className="field">
            <label>Warna Latar (jika tiada gambar)</label>
            <GradientPicker value={form.gradient} onChange={(g) => set("gradient", g)} />
          </div>
        </div>
        <div className="field">
          <label>Status</label>
          <select value={form.is_active ? "true" : "false"} onChange={(e) => set("is_active", e.target.value === "true")}>
            <option value="true">Aktif (papar di website)</option>
            <option value="false">Tidak Aktif (sorok)</option>
          </select>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-submit btn-sm" onClick={save} disabled={busy}>{busy ? "Menyimpan..." : editId ? "Simpan Perubahan" : "Tambah Warga"}</button>
          {editId && <button className="btn btn-ghost btn-sm" onClick={() => { setEditId(null); setForm(empty); setFile(null); }}>Batal</button>}
        </div>
      </div>

      <div className="admin-card">
        <h2>Senarai Warga ({staff.length})</h2>
        <div className="muted-note" style={{ marginBottom: 12 }}>Susunan ikut urutan tambah. GB dahulu, kemudian PK, Guru, Staf — atur ikut kategori semasa tambah.</div>
        {staff.length === 0 ? <div className="admin-empty">Tiada warga.</div> : (
          <ul className="admin-list">
            {staff.map((s) => (
              <li key={s.id}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 46, height: 46, borderRadius: "50%", background: s.gradient, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 800, color: "#fff", overflow: "hidden", flexShrink: 0 }}>
                    {s.image_url ? <img src={s.image_url} alt={s.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : initials(s.name)}
                  </div>
                  <div>
                    <div className="al-main">
                      {!s.is_active && <span className="pill-unread" style={{ background: "#94a3b8" }}></span>}
                      {s.name}
                    </div>
                    <div className="al-sub">
                      {catLabel(s.category)}{s.position ? ` · ${s.position}` : ""}{s.subject ? ` · ${s.subject}` : ""}
                      {!s.is_active && <span style={{ color: "#b91c1c", fontWeight: 700 }}> · Disorok</span>}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-sm btn-ghost" onClick={() => edit(s)}>Edit</button>
                  <button className="btn btn-sm btn-danger" onClick={() => del(s)}>Padam</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/* ---------------- DOKUMEN ---------------- */
const DOC_CATEGORIES = ["Pekeliling", "Borang", "Notis", "Laporan", "Lain-lain"];

function DokumenTab({ sb, docs, reload, flash }: {
  sb: SB; docs: SchoolDocument[]; reload: () => Promise<void>; flash: (t: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Pekeliling");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function upload() {
    if (!title.trim()) return flash("Sila isi tajuk dokumen.");
    if (!file) return flash("Sila pilih fail PDF.");
    setBusy(true);
    try {
      const ext = file.name.split(".").pop() || "pdf";
      const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const up = await sb.storage.from("documents").upload(path, file, { upsert: false, contentType: file.type || "application/pdf" });
      if (up.error) { flash("Gagal muat naik fail."); setBusy(false); return; }
      const file_url = sb.storage.from("documents").getPublicUrl(path).data.publicUrl;
      const { error } = await sb.from("documents").insert({ title, category, file_url, is_public: true });
      if (error) { flash("Gagal simpan rekod."); setBusy(false); return; }
      flash("Dokumen dimuat naik.");
      setTitle(""); setCategory("Pekeliling"); setFile(null);
      const inp = document.getElementById("dok-file-input") as HTMLInputElement;
      if (inp) inp.value = "";
      await reload();
    } finally {
      setBusy(false);
    }
  }

  async function del(doc: SchoolDocument) {
    if (!confirm("Padam dokumen ini?")) return;
    const path = doc.file_url.split("/documents/")[1];
    if (path) await sb.storage.from("documents").remove([decodeURIComponent(path)]);
    const { error } = await sb.from("documents").delete().eq("id", doc.id);
    if (error) return flash("Gagal padam.");
    flash("Dokumen dipadam."); await reload();
  }

  return (
    <>
      <div className="admin-card">
        <h2>Muat Naik Dokumen</h2>
        <div className="muted-note" style={{ marginBottom: 12 }}>Dokumen yang dimuat naik boleh dimuat turun oleh ibu bapa dari halaman <strong>/dokumen</strong>.</div>
        <div className="field">
          <label>Tajuk Dokumen</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="cth: Surat Pekeliling Bil. 3/2026" />
        </div>
        <div className="field">
          <label>Kategori</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {DOC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Fail (PDF / Word / gambar)</label>
          <input id="dok-file-input" type="file" accept=".pdf,.doc,.docx,.jpg,.png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </div>
        <button className="btn btn-submit btn-sm" onClick={upload} disabled={busy}>{busy ? "Memuat naik..." : "Muat Naik"}</button>
      </div>

      <div className="admin-card">
        <h2>Senarai Dokumen ({docs.length})</h2>
        {docs.length === 0 ? <div className="admin-empty">Tiada dokumen.</div> : (
          <ul className="admin-list">
            {docs.map((d) => (
              <li key={d.id}>
                <div>
                  <div className="al-main">📄 {d.title}</div>
                  <div className="al-sub">{d.category} · <a href={d.file_url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--blue)" }}>Buka fail ↗</a></div>
                </div>
                <button className="btn btn-sm btn-danger" onClick={() => del(d)}>Padam</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/* ---------------- MESEJ ---------------- */
function MesejTab({ sb, messages, reload, flash }: {
  sb: SB; messages: Message[]; reload: () => Promise<void>; flash: (t: string) => void;
}) {
  async function toggleRead(m: Message) {
    await sb.from("messages").update({ is_read: !m.is_read }).eq("id", m.id);
    await reload();
  }
  async function del(id: string) {
    if (!confirm("Padam mesej ini?")) return;
    const { error } = await sb.from("messages").delete().eq("id", id);
    if (error) return flash("Gagal padam.");
    flash("Mesej dipadam."); await reload();
  }
  return (
    <div className="admin-card">
      <h2>Mesej Hubungi ({messages.length})</h2>
      {messages.length === 0 ? <div className="admin-empty">Tiada mesej.</div> : (
        <ul className="admin-list">
          {messages.map((m) => (
            <li key={m.id} style={{ flexDirection: "column", alignItems: "stretch" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                <div className="al-main">
                  {!m.is_read && <span className="pill-unread"></span>}
                  {m.name} · <a href={`mailto:${m.email}`} style={{ color: "var(--blue)" }}>{m.email}</a>
                  {m.phone ? ` · ${m.phone}` : ""}
                </div>
                <div className="al-sub">{formatDateBM(m.created_at)}</div>
              </div>
              <div style={{ fontSize: 13.5, color: "var(--muted)", margin: "8px 0", whiteSpace: "pre-wrap" }}>{m.message}</div>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn btn-sm btn-ghost" onClick={() => toggleRead(m)}>{m.is_read ? "Tanda belum baca" : "Tanda sudah baca"}</button>
                <button className="btn btn-sm btn-danger" onClick={() => del(m.id)}>Padam</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------------- TETAPAN ---------------- */
function TetapanTab({ sb, portal, settings, reload, flash }: {
  sb: SB; portal: PortalLink[]; settings: Record<string, string>; reload: () => Promise<void>; flash: (t: string) => void;
}) {
  const emptyCard = { icon: "🔗", title: "", descr: "", url: "", gradient: GRADIENTS[0] };
  const [s, setS] = useState<Record<string, string>>(settings);
  const [p, setP] = useState<PortalLink[]>(portal);
  const [newCard, setNewCard] = useState(emptyCard);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setS(settings); }, [settings]);
  useEffect(() => { setP(portal); }, [portal]);
  const setKey = (k: string, v: string) => setS((o) => ({ ...o, [k]: v }));
  const setCard = (id: string, k: keyof PortalLink, v: string) =>
    setP((arr) => arr.map((x) => (x.id === id ? { ...x, [k]: v } : x)));

  async function saveSettings() {
    const rows = Object.entries(s).map(([key, value]) => ({ key, value }));
    const { error } = await sb.from("site_settings").upsert(rows, { onConflict: "key" });
    if (error) return flash("Gagal simpan tetapan.");
    flash("Tetapan disimpan."); await reload();
  }
  async function addCard() {
    if (!newCard.title.trim()) return flash("Sila isi tajuk kad.");
    setBusy(true);
    const sort_order = (p.at(-1)?.sort_order ?? 0) + 1;
    const { error } = await sb.from("portal_links").insert({ ...newCard, sort_order });
    setBusy(false);
    if (error) return flash("Gagal tambah kad.");
    flash("Kad portal ditambah."); setNewCard(emptyCard); await reload();
  }
  async function saveCard(link: PortalLink) {
    const { error } = await sb.from("portal_links").update({
      icon: link.icon, title: link.title, descr: link.descr, url: link.url, gradient: link.gradient,
    }).eq("id", link.id);
    if (error) return flash("Gagal simpan kad.");
    flash("Kad disimpan."); await reload();
  }
  async function deleteCard(id: string) {
    if (!confirm("Padam kad portal ini? Tak boleh undo.")) return;
    const { error } = await sb.from("portal_links").delete().eq("id", id);
    if (error) return flash("Gagal padam kad.");
    flash("Kad dipadam."); await reload();
  }

  const statFields = [1, 2, 3, 4];
  const infoFields: [string, string][] = [
    ["school_phone", "Telefon"],
    ["school_email", "E-mel"],
    ["school_address", "Alamat"],
    ["school_hours", "Waktu Operasi"],
  ];

  return (
    <>
      <div className="admin-card">
        <h2>Pautan Portal Sekolah</h2>
        <div className="muted-note" style={{ marginBottom: 12 }}>Tambah, edit atau padam kad dalam section &quot;Portal Sekolah&quot;. Biar URL kosong jika belum ada.</div>

        {/* Tambah kad baru */}
        <div style={{ border: "1px dashed var(--line, #d7e0ee)", borderRadius: 12, padding: 14, marginBottom: 18 }}>
          <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>➕ Tambah Kad Baru</h3>
          <div className="admin-row">
            <div className="field" style={{ maxWidth: 96 }}>
              <label>Ikon</label>
              <input value={newCard.icon} onChange={(e) => setNewCard((c) => ({ ...c, icon: e.target.value }))} placeholder="🔗" />
            </div>
            <div className="field">
              <label>Tajuk</label>
              <input value={newCard.title} onChange={(e) => setNewCard((c) => ({ ...c, title: e.target.value }))} placeholder="cth: Sistem Tempahan Dewan" />
            </div>
          </div>
          <div className="field">
            <label>Penerangan</label>
            <input value={newCard.descr} onChange={(e) => setNewCard((c) => ({ ...c, descr: e.target.value }))} placeholder="cth: Tempah kemudahan sekolah dalam talian" />
          </div>
          <div className="field">
            <label>URL (pautan web app)</label>
            <input value={newCard.url} onChange={(e) => setNewCard((c) => ({ ...c, url: e.target.value }))} placeholder="https://..." />
          </div>
          <div className="field">
            <label>Warna Kad</label>
            <GradientPicker value={newCard.gradient} onChange={(g) => setNewCard((c) => ({ ...c, gradient: g }))} />
          </div>
          <button className="btn btn-submit btn-sm" onClick={addCard} disabled={busy}>{busy ? "Menambah..." : "Tambah Kad"}</button>
        </div>

        {/* Kad sedia ada */}
        <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>Kad Sedia Ada ({p.length})</h3>
        {p.length === 0 ? <div className="admin-empty">Tiada kad.</div> : p.map((link) => (
          <div key={link.id} style={{ border: "1px solid var(--line, #e2e8f0)", borderRadius: 12, padding: 14, marginBottom: 12 }}>
            <div className="admin-row">
              <div className="field" style={{ maxWidth: 96 }}>
                <label>Ikon</label>
                <input value={link.icon} onChange={(e) => setCard(link.id, "icon", e.target.value)} />
              </div>
              <div className="field">
                <label>Tajuk</label>
                <input value={link.title} onChange={(e) => setCard(link.id, "title", e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label>Penerangan</label>
              <input value={link.descr} onChange={(e) => setCard(link.id, "descr", e.target.value)} />
            </div>
            <div className="field">
              <label>URL</label>
              <input value={link.url} onChange={(e) => setCard(link.id, "url", e.target.value)} placeholder="https://..." />
            </div>
            <div className="field">
              <label>Warna Kad</label>
              <GradientPicker value={link.gradient} onChange={(g) => setCard(link.id, "gradient", g)} />
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn btn-submit btn-sm" onClick={() => saveCard(link)}>Simpan</button>
              <button className="btn btn-danger btn-sm" onClick={() => deleteCard(link.id)}>Padam</button>
            </div>
          </div>
        ))}
      </div>

      <div className="admin-card">
        <h2>Notis Kecemasan</h2>
        <div className="muted-note" style={{ marginBottom: 12 }}>Aktifkan untuk papar notis merah di atas website. Contoh: sekolah ditutup, bencana, arahan segera.</div>
        <div className="field">
          <label>Status</label>
          <select value={s["emergency_active"] ?? "false"} onChange={(e) => setKey("emergency_active", e.target.value)}>
            <option value="false">Tidak Aktif</option>
            <option value="true">Aktif — Papar di website</option>
          </select>
        </div>
        <div className="field">
          <label>Teks Notis</label>
          <input value={s["emergency_text"] ?? ""} onChange={(e) => setKey("emergency_text", e.target.value)} placeholder="cth: Sekolah ditutup 22 Jun 2026 — Banjir" />
        </div>
        <button className="btn btn-submit btn-sm" onClick={saveSettings}>Simpan Notis</button>
      </div>

      <div className="admin-card">
        <h2>Statistik (Hero)</h2>
        {statFields.map((i) => (
          <div className="admin-row" key={i}>
            <div className="field">
              <label>Nombor {i}</label>
              <input value={s[`stat_${i}_num`] ?? ""} onChange={(e) => setKey(`stat_${i}_num`, e.target.value)} />
            </div>
            <div className="field">
              <label>Label {i}</label>
              <input value={s[`stat_${i}_lbl`] ?? ""} onChange={(e) => setKey(`stat_${i}_lbl`, e.target.value)} />
            </div>
          </div>
        ))}
        <h2 style={{ marginTop: 18 }}>Maklumat Sekolah</h2>
        {infoFields.map(([key, label]) => (
          <div className="field" key={key}>
            <label>{label}</label>
            <input value={s[key] ?? ""} onChange={(e) => setKey(key, e.target.value)} />
          </div>
        ))}
        <button className="btn btn-submit btn-sm" onClick={saveSettings}>Simpan Tetapan</button>
      </div>
    </>
  );
}

/* ---------------- GRADIENT PICKER ---------------- */
function GradientPicker({ value, onChange }: { value: string; onChange: (g: string) => void }) {
  // Swatch + dropdown. If the card's current gradient isn't a preset, keep it
  // as an option so nothing is lost.
  const opts = GRADIENTS.includes(value) ? GRADIENTS : [value, ...GRADIENTS];
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <span style={{ width: 36, height: 36, borderRadius: 8, background: value, flexShrink: 0, border: "1px solid var(--line, #e2e8f0)" }} />
      <select value={value} onChange={(e) => onChange(e.target.value)} style={{ flex: 1 }}>
        {opts.map((g) => (
          <option key={g} value={g}>{GRADIENTS.includes(g) ? `Warna ${GRADIENTS.indexOf(g) + 1}` : "Warna semasa"}</option>
        ))}
      </select>
    </div>
  );
}
