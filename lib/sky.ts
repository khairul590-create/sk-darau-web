// "Langit hidup" untuk slaid Guru Besar di hero laman utama: warna langit,
// matahari/bulan dan tingkap bercahaya ikut waktu sebenar di Sabah.
// Dikongsi antara server (fasa awal) dan klien (kemas kini setiap minit).

export type Phase = "pagi" | "tengahari" | "petang" | "senja" | "malam";

type PhaseLook = {
  g: string; // ucapan
  s1: string; s2: string; // langit atas / bawah
  orb: "sun" | "moon"; oc: string; ox: number; oy: number;
  cl: string; co: number; // awan
  hill: string; wall: string; trim: string; roof: string; win: string;
  gr: string; gr2: string;
  glow?: boolean; stars?: boolean;
};

export const PHASES: Record<Phase, PhaseLook> = {
  pagi: { g: "Selamat pagi!", s1: "#3f8fe0", s2: "#a9d8f5", orb: "sun", oc: "#ffe066", ox: 322, oy: 118, cl: "#ffffff", co: 0.85, hill: "#6f9cc0", wall: "#f4efe4", trim: "#2f3a9c", roof: "#1f2a7a", win: "#22a6df", gr: "#4f9a55", gr2: "#3c7f43" },
  tengahari: { g: "Selamat tengah hari!", s1: "#1f7fe6", s2: "#8fd0f7", orb: "sun", oc: "#fff3a0", ox: 200, oy: 86, cl: "#ffffff", co: 0.9, hill: "#6f9cc0", wall: "#f7f1e6", trim: "#2f3a9c", roof: "#1f2a7a", win: "#22a6df", gr: "#55a35a", gr2: "#3c7f43" },
  petang: { g: "Selamat petang!", s1: "#3a7fd0", s2: "#ffd49a", orb: "sun", oc: "#ffc23d", ox: 86, oy: 168, cl: "#fff1dc", co: 0.85, hill: "#8f9cc0", wall: "#f6e6cf", trim: "#2f3a9c", roof: "#1f2a7a", win: "#3aa0d8", gr: "#5a9a4f", gr2: "#46803f" },
  senja: { g: "Selamat petang!", s1: "#2b1f66", s2: "#ff8a5b", orb: "sun", oc: "#ff6a3d", ox: 74, oy: 292, cl: "#ffb38a", co: 0.7, hill: "#6b4a86", wall: "#e3c6b4", trim: "#2f3a9c", roof: "#1b1f5a", win: "#ffcf6b", gr: "#3f7a45", gr2: "#2f6337", glow: true },
  malam: { g: "Selamat malam!", s1: "#060a26", s2: "#1d2a6b", orb: "moon", oc: "#fff6d5", ox: 312, oy: 120, cl: "#2c3470", co: 0.6, hill: "#232b5e", wall: "#6f7398", trim: "#1d2470", roof: "#10143e", win: "#ffd65a", gr: "#1f4a28", gr2: "#183d20", glow: true, stars: true },
};

/** Jam sekarang (perpuluhan) di Sabah, tanpa mengira zon waktu peranti/server. */
export function hourMY(d: Date = new Date()): number {
  try {
    const pt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kuching",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(d);
    const g = (t: string) => Number(pt.find((x) => x.type === t)?.value ?? 0);
    return g("hour") + g("minute") / 60;
  } catch {
    return ((d.getUTCHours() + 8) % 24) + d.getUTCMinutes() / 60;
  }
}

export function phaseAt(d: Date = new Date()): Phase {
  const h = hourMY(d);
  if (h >= 5 && h < 11) return "pagi";
  if (h >= 11 && h < 14) return "tengahari";
  if (h >= 14 && h < 18) return "petang";
  if (h >= 18 && h < 19.5) return "senja";
  return "malam";
}

/**
 * Lukisan SVG pemandangan sekolah. `W` ialah lebar viewBox (tinggi tetap 700)
 * supaya skrin lebar menunjukkan lebih banyak bangunan, bukan rumput sahaja.
 * Semua nilai di sini pemalar/nombor — tiada data pengguna dimasukkan.
 */
export function sceneSVG(k: Phase, W: number): string {
  W = Math.max(400, Math.round(W));
  const dx = (W - 400) / 2;
  const p = PHASES[k];
  let sd = 11;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const stars = p.stars
    ? Array.from({ length: Math.round((48 * W) / 400) }, () =>
        `<circle class="tw" cx="${(rnd() * W).toFixed(1)}" cy="${(10 + rnd() * 290).toFixed(1)}" r="${(0.6 + rnd() * 1.3).toFixed(2)}" fill="#fff" style="animation-delay:-${(rnd() * 2.6).toFixed(2)}s"/>`
      ).join("")
    : "";
  // Skrin lebar: matahari/bulan ikut nisbah lebar supaya tidak di belakang tajuk.
  const ox = W > 700 ? Math.round((p.ox / 400) * W) : p.ox + dx;
  const orb =
    p.orb === "sun"
      ? `<circle class="halo" cx="${ox}" cy="${p.oy}" r="50" fill="${p.oc}" opacity=".25"/><circle cx="${ox}" cy="${p.oy}" r="30" fill="${p.oc}"/>`
      : `<circle class="halo" cx="${ox}" cy="${p.oy}" r="44" fill="${p.oc}" opacity=".14"/><circle cx="${ox}" cy="${p.oy}" r="24" fill="${p.oc}"/><circle cx="${ox - 8}" cy="${p.oy - 6}" r="5" fill="#000" opacity=".08"/><circle cx="${ox + 7}" cy="${p.oy + 8}" r="3.5" fill="#000" opacity=".08"/>`;
  const wins = Array.from({ length: Math.ceil((W + 10) / 36) }, (_, i) => {
    const x = -4 + i * 36;
    return [356, 418]
      .map(
        (y) =>
          (p.glow ? `<rect x="${x - 5}" y="${y - 5}" width="34" height="44" rx="6" fill="${p.win}" opacity=".22"/>` : "") +
          `<rect x="${x}" y="${y}" width="24" height="34" rx="2" fill="${p.win}"/>`
      )
      .join("");
  }).join("");
  const clouds = [60, W - 70, W * 0.5 - 140, W * 0.5 + 150]
    .slice(0, W > 700 ? 4 : 2)
    .map(
      (x, i) =>
        `<ellipse cx="${x}" cy="${200 - (i % 2) * 30}" rx="46" ry="16"/><ellipse cx="${x + 26}" cy="${190 - (i % 2) * 30}" rx="28" ry="18"/>`
    )
    .join("");
  return `<svg viewBox="0 0 ${W} 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><linearGradient id="hmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.s1}"/><stop offset=".62" stop-color="${p.s2}"/></linearGradient></defs>
<rect width="${W}" height="700" fill="url(#hmSky)"/>${stars}${orb}
<g fill="${p.cl}" opacity="${p.co}">${clouds}</g>
<path d="M-20 360 L${W * 0.3} 300 L${W * 0.6} 330 L${W + 20} 290 L${W + 20} 380 L-20 380Z" fill="${p.hill}"/>
<rect x="-10" y="330" width="${W + 20}" height="16" fill="${p.roof}"/>
<rect x="-10" y="346" width="${W + 20}" height="120" fill="${p.wall}"/>
<rect x="-10" y="400" width="${W + 20}" height="10" fill="${p.trim}"/>${wins}
<rect x="-10" y="466" width="${W + 20}" height="10" fill="#d3263a"/>
${p.glow ? `<rect x="${dx + 100}" y="292" width="200" height="50" rx="10" fill="#f2d31b" opacity=".25"/>` : ""}
<rect x="${dx + 110}" y="300" width="180" height="34" rx="4" fill="#2f3a9c" stroke="#f2d31b" stroke-width="3"/>
<text x="${dx + 200}" y="324" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="20" fill="#fff">SK DARAU</text>
<g transform="translate(${Math.max(0, dx - 120)} 0)"><rect x="34" y="230" width="4" height="246" fill="#ccc"/><path d="M38 234 h34 v22 h-34z" fill="#d3263a"/><path d="M38 234 h34 v6 h-34z M38 246 h34 v5 h-34z" fill="#fff"/><path d="M38 234 h15 v12 h-15z" fill="#2f3a9c"/></g>
<rect x="-10" y="476" width="${W + 20}" height="230" fill="${p.gr}"/>
<rect x="-10" y="476" width="${W + 20}" height="8" fill="${p.gr2}"/>
</svg>`;
}
