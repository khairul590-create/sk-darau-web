// Penyediaan data untuk laman utama (hero pentadbir, kejayaan, acara).
import type { Achievement, SchoolEvent, Staff } from "./types";

export type HeroSlide = {
  key: string;
  tab: string; // label tab
  role: string; // jawatan
  name: string;
  c: string; // warna aksen
  lt: boolean; // latar cerah → teks gelap
  scene: boolean; // slaid Guru Besar guna pemandangan langit hidup
  stk: string[]; // pelekat emoji
  img: string; // URL gambar (atau logo sebagai pemegang tempat)
  kind: "cut" | "photo" | "logo"; // PNG berlatar telus / foto biasa / logo
};

export const LOGO_CUTOUT = "/logo-cutout.png";

type Theme = { tab: string; c: string; lt?: boolean; stk: string[] };

// Tema ikut jawatan PK. Padanan longgar supaya "PK HEM", "Penolong Kanan
// Hal Ehwal Murid" dsb. semuanya dapat warna yang betul.
const T_PENT: Theme = { tab: "Pentadbiran", c: "#f2d31b", lt: true, stk: ["📅", "📋", "✉️", "✏️"] };
const T_HEM: Theme = { tab: "HEM", c: "#d3263a", stk: ["😊", "❤️", "💡", "🛡️"] };
const T_KOKO: Theme = { tab: "Koko", c: "#2f9a4f", stk: ["⚽", "🏆", "🏸", "🥇"] };
const T_KHAS: Theme = { tab: "Khas", c: "#22a6df", stk: ["🌈", "🖍️", "☀️", "🧩"] };
// Urutan penting: "kokurikulum" diuji sebelum "kurikulum".
const THEMES: { re: RegExp; t: Theme }[] = [
  { re: /koko|kokurikulum/i, t: T_KOKO },
  { re: /pentadbiran|kurikulum/i, t: T_PENT },
  { re: /\bhem\b|hal\s*ehwal/i, t: T_HEM },
  { re: /khas|ppki|inklusif/i, t: T_KHAS },
  { re: /prasekolah|pra\s*sekolah/i, t: { tab: "Prasekolah", c: "#ff7a45", stk: ["🧸", "🎨", "🔤", "🎈"] } },
];
const SPARE: Theme[] = [
  { tab: "", c: "#22a6df", stk: ["📚", "⭐", "✏️", "🎒"] },
  { tab: "", c: "#d3263a", stk: ["💡", "📐", "🌟", "📝"] },
  { tab: "", c: "#2f9a4f", stk: ["🌱", "🏅", "📖", "✨"] },
];

const GB_THEME = { tab: "Guru Besar", c: "#2f3a9c" };

function imgOf(url: string | null): Pick<HeroSlide, "img" | "kind"> {
  if (!url) return { img: LOGO_CUTOUT, kind: "logo" };
  const path = url.split("?")[0];
  return { img: url, kind: /\.(png|webp)$/i.test(path) ? "cut" : "photo" };
}

function shortTab(position: string, name: string): string {
  const s = position.replace(/^(penolong\s+kanan|pk)\s*/i, "").trim();
  if (s && s.length <= 14) return s;
  return name.split(/\s+/)[0] ?? "PK";
}

/**
 * Bina slaid hero daripada warga kategori Guru Besar & Penolong Kanan.
 * Guru Besar diletak di tengah (slaid permulaan). Jika tiada data warga,
 * slaid contoh ikut jawatan dengan logo sekolah sebagai gambar dipapar —
 * admin boleh tambah nama & gambar sebenar di panel admin (tab Warga).
 */
export function buildHeroSlides(staff: Staff[]): { slides: HeroSlide[]; start: number } {
  const gb = staff.find((s) => s.category === "gb");
  const pks = staff.filter((s) => s.category === "pk");

  if (!gb && pks.length === 0) {
    const roles: { role: string; theme: Theme; scene?: boolean }[] = [
      { role: "PK Pendidikan Khas", theme: T_KHAS },
      { role: "PK HEM", theme: T_HEM },
      { role: "Guru Besar", theme: { ...GB_THEME, stk: [] }, scene: true },
      { role: "PK Pentadbiran", theme: T_PENT },
      { role: "PK Kokurikulum", theme: T_KOKO },
    ];
    return {
      start: 2,
      slides: roles.map((r, i) => ({
        key: `f${i}`,
        tab: r.theme.tab,
        role: "SK Darau",
        name: r.role,
        c: r.theme.c,
        lt: !!r.theme.lt,
        scene: !!r.scene,
        stk: r.theme.stk,
        img: LOGO_CUTOUT,
        kind: "logo",
      })),
    };
  }

  let spare = 0;
  const pkSlides: HeroSlide[] = pks.map((s) => {
    const hit = THEMES.find((t) => t.re.test(s.position));
    const t = hit?.t ?? SPARE[spare++ % SPARE.length];
    return {
      key: s.id,
      tab: hit ? t.tab : shortTab(s.position, s.name),
      role: s.position || "Penolong Kanan",
      name: s.name,
      c: t.c,
      lt: !!t.lt,
      scene: false,
      stk: t.stk,
      ...imgOf(s.image_url),
    };
  });

  if (!gb) return { slides: pkSlides, start: 0 };

  const gbSlide: HeroSlide = {
    key: gb.id,
    tab: GB_THEME.tab,
    role: gb.position || "Guru Besar",
    name: gb.name,
    c: GB_THEME.c,
    lt: false,
    scene: true,
    stk: [],
    ...imgOf(gb.image_url),
  };
  const half = Math.floor(pkSlides.length / 2);
  return {
    slides: [...pkSlides.slice(0, half), gbSlide, ...pkSlides.slice(half)],
    start: half,
  };
}

// Warna bingkai kad hologram ikut peringkat pencapaian.
export function tierColor(level: string): string {
  const l = level.toLowerCase();
  if (l.includes("antarabangsa")) return "#c9b6ff";
  if (l.includes("kebangsaan")) return "#f2d31b";
  if (l.includes("negeri")) return "#d7deee";
  if (l.includes("daerah") || l.includes("zon")) return "#f0a868";
  return "#7ddc8c";
}

export function latestAchievements(items: Achievement[], n = 8): Achievement[] {
  return [...items]
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
    .slice(0, n);
}

/** Tarikh hari ini (YYYY-MM-DD) di Sabah. */
export function todayMY(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuching",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/** Acara akan datang dahulu; jika semua sudah lepas, papar 4 terkini. */
export function pickEvents(events: SchoolEvent[], today = todayMY()) {
  const up = events.filter((e) => (e.end_date || e.date).slice(0, 10) >= today);
  const next = events.find((e) => e.date.slice(0, 10) >= today) ?? null;
  return {
    list: up.length ? up.slice(0, 6) : events.slice(-4),
    next,
    upcoming: up.length > 0,
  };
}
