import { Fragment } from "react";
import type { CSSProperties } from "react";
import Link from "next/link";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./home.css";
import SiteScripts from "./components/SiteScripts";
import ContactModal from "./components/ContactModal";
import EmergencyBanner from "./components/EmergencyBanner";
import ShareWA from "./components/ShareWA";
import HeroCarousel from "./components/home/HeroCarousel";
import HomeFX from "./components/home/HomeFX";
import {
  getAchievements,
  getAnnouncements,
  getEvents,
  getGallery,
  getPortalLinks,
  getSettings,
  getStaff,
} from "@/lib/data";
import { KPM_LINKS } from "@/lib/fallback";
import { formatDateBM, safeHttpUrl } from "@/lib/format";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { phaseAt } from "@/lib/sky";
import {
  LOGO_CUTOUT,
  buildHeroSlides,
  latestAchievements,
  pickEvents,
  tierColor,
  todayMY,
} from "@/lib/home";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], display: "swap" });

// Always render fresh so admin edits show up immediately.
export const dynamic = "force-dynamic";

const INK = "#14183a";
const PAPER = "#f6f5f2";
const BM_MON = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogos", "Sep", "Okt", "Nov", "Dis"];

// Warna setiap bahagian. Dengan JS, latar laman "bertukar warna" ikut
// bahagian yang sedang dibaca; tanpa JS, setiap bahagian guna warna sendiri.
function sec(bg: string, fg: string, kc = "#d3263a") {
  return {
    "data-bg": bg,
    "data-fg": fg,
    style: { "--sbg": bg, "--sfg": fg, "--kc": kc } as CSSProperties,
  };
}

// Pembukaan dimainkan sekali setiap sesi. Skrip ini berjalan sebelum overlay
// dilukis, jadi lawatan berulang tidak nampak kelipan.
const INTRO_JS = `(function(){try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;if(sessionStorage.getItem('skd-intro'))return;sessionStorage.setItem('skd-intro','1');var s=document.createElement('style');s.id='skd-intro-on';s.textContent='.hm-intro{display:grid}';document.head.appendChild(s);window.__skdT0=performance.now()}catch(e){}})();`;

const MOTO: [string, string][] = [["Tekun", ""], ["Usaha", ""], ["Jaya.", "red"]];
const MOTO_P =
  "Sejak 1940, SK Darau mendidik generasi demi generasi anak Sabah — berilmu, berakhlak dan bersedia untuk dunia digital.";
const BIG = ["TEKUN", "USAHA", "JAYA"];

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function countdownParts(targetISO: string): string[] {
  let t = Math.max(0, Math.floor((new Date(targetISO).getTime() - Date.now()) / 1000));
  const d = Math.floor(t / 86400);
  t %= 86400;
  const h = Math.floor(t / 3600);
  t %= 3600;
  return [d, h, Math.floor(t / 60), t % 60].map(pad2);
}

export default async function Home() {
  const [settings, portal, gallery, announcements, events, achievements, staff] = await Promise.all([
    getSettings(),
    getPortalLinks(),
    getGallery(),
    getAnnouncements(),
    getEvents(),
    getAchievements(),
    getStaff(),
  ]);

  const { slides, start } = buildHeroSlides(staff);
  const phase = phaseAt();
  const today = todayMY();
  const ev = pickEvents(events, today);
  const kj = latestAchievements(achievements, 8);
  const gal = gallery.slice(0, 10);

  const mqText = announcements.length
    ? announcements.map((a) => `📢 ${a.title} · ${formatDateBM(a.date)}`).join("   ✦   ") + "   ✦   "
    : "📢 Selamat datang ke SK Darau   ✦   Kota Kinabalu, Sabah   ✦   Sejak 1940   ✦   ";
  const mqMoto = "TEKUN ✦ USAHA ✦ JAYA ✦ SEJAK 1940 ✦ ";

  const next = ev.next;
  const nextToday = next ? next.date.slice(0, 10) <= today : false;
  const target = next ? `${next.date.slice(0, 10)}T00:00:00+08:00` : "";
  const cdNow = next && !nextToday ? countdownParts(target) : [];

  let li = 0; // indeks huruf untuk animasi "jatuh" di footer

  return (
    <>
      <EmergencyBanner
        active={settings.emergency_active ?? "false"}
        text={settings.emergency_text ?? ""}
      />

      {/* PEMBUKAAN: logo dicop, 4 jalur warna menyapu skrin (sekali sesi) */}
      <script dangerouslySetInnerHTML={{ __html: INTRO_JS }} />
      <div className={`hm-intro ${jakarta.className}`} id="hm-intro" aria-hidden="true">
        <div className="box">
          <div className="lgw">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LOGO_CUTOUT} alt="" />
          </div>
          <div className="it">SK DARAU · SEJAK 1940</div>
        </div>
        <div className="ring" />
        {["#2f3a9c", "#d3263a", "#f2d31b", "#22a6df"].map((c, k) => (
          <div key={c} className="wp" style={{ "--k": k, background: c } as CSSProperties} />
        ))}
      </div>

      {/* NAV */}
      <nav className="nav nav-solid" id="nav">
        <div className="nav-inner">
          <div className="nav-brand">
            <div className="nav-logo" title="SK Darau">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-sekolah.jpg" alt="Jata SK Darau" className="brand-img" />
            </div>
            <div>
              <div className="nav-name">SK Darau</div>
              <div className="nav-sub">KOTA KINABALU</div>
            </div>
          </div>
          <div className="nav-links" id="navLinks">
            <a href="#utama" className="active">Utama</a>
            <a href="#akses">Portal</a>
            <a href="/galeri">Galeri</a>
            <a href="#makluman">Makluman</a>
            <a href="/kejayaan">Kejayaan</a>
            <a href="/guru">Guru</a>
            <a href="/tulisan">Tulisan</a>
            <a href="#hubungi">Hubungi</a>
          </div>
          <button className="nav-burger" id="burger" aria-label="Menu">
            <span></span><span></span><span></span>
          </button>
        </div>
      </nav>

      <div className={`hm ${jakarta.className}`}>
        {/* HERO: pentadbir sekolah, langit hidup, leret + kedalaman */}
        <HeroCarousel slides={slides} start={start} initialPhase={phase} />

        {/* JALUR MAKLUMAN */}
        <section className="hm-mq" aria-label="Makluman ringkas" {...sec(PAPER, INK)}>
          <div className="mqb b1">
            <div className="in" data-dir="-1" data-rep="4">{mqText.repeat(4)}</div>
          </div>
          <div className="mqb b2" aria-hidden="true">
            <div className="in" data-dir="1" data-rep="8">{mqMoto.repeat(8)}</div>
          </div>
        </section>

        {/* MOTO menyala ketika diskrol */}
        <section className="hm-moto" {...sec(PAPER, INK)}>
          <div className="pin">
            <div className="kick">Moto sekolah</div>
            <h2 className="t" aria-label="Tekun Usaha Jaya">
              {MOTO.map(([w, c], i) => (
                <Fragment key={w}>
                  {i > 0 && " "}
                  <span className={`w${c ? ` ${c}` : ""}`} aria-hidden="true">
                    {[...w].map((ch, k) => (
                      <span key={k} className="ch">{ch}</span>
                    ))}
                  </span>
                </Fragment>
              ))}
            </h2>
            <p className="p">
              {MOTO_P.split(" ").map((w, i) => (
                <Fragment key={i}>
                  {i > 0 && " "}
                  <span className="ch">{w}</span>
                </Fragment>
              ))}
            </p>
            <div className="hint" aria-hidden="true">Teruskan skrol ↓</div>
          </div>
        </section>

        {/* SEKILAS PANDANG: statistik + tindakan */}
        <section className="hm-band hm-stats" {...sec(PAPER, INK)}>
          <div className="wrap">
            <p className="quote rv">
              &ldquo;Strive to Excellence: Where Every Challenge is an Opportunity to Shine.&rdquo;
            </p>
            <div className="grid">
              {[1, 2, 3, 4]
                .filter((i) => settings[`stat_${i}_num`])
                .map((i, k) => (
                  <div key={i} className="hm-stat rv" style={{ "--k": k } as CSSProperties}>
                    <b>{settings[`stat_${i}_num`]}</b>
                    <span>{settings[`stat_${i}_lbl`]}</span>
                  </div>
                ))}
            </div>
            <div className="cta">
              <a href="#akses" className="go">Akses Portal ↓</a>
              <ContactModal />
            </div>
            <p className="addr">📍 Kota Kinabalu, Sabah · ☎️ {settings.school_phone}</p>
          </div>
        </section>

        {/* PORTAL: kad bertindih */}
        <section className="hm-band hm-portal" id="akses" {...sec("#1c2263", "#ffffff", "#f2d31b")}>
          <div className="wrap">
            <div className="kick">Capaian pantas</div>
            <h2 className="h2">Portal sekolah</h2>
            <p className="lede">Semua sistem penting di satu tempat.</p>
            <div className="stack">
              {portal.map((p, i) => {
                const href = safeHttpUrl(p.url);
                const inner = (
                  <>
                    <div className="ic" aria-hidden="true">{p.icon}</div>
                    <div className="n">{pad2(i + 1)} / {pad2(portal.length)}</div>
                    <h3>{p.title}</h3>
                    <p>{p.descr}</p>
                    <span className="go">{href ? "Buka ↗" : "Pautan akan dikemaskini"}</span>
                  </>
                );
                const style = { "--i": i, background: p.gradient } as CSSProperties;
                return href ? (
                  <a key={p.id} className="hm-pc" style={style} href={href} target="_blank" rel="noopener noreferrer">
                    {inner}
                  </a>
                ) : (
                  <div key={p.id} className="hm-pc" style={style}>
                    {inner}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* GALERI: bergerak ke tepi ketika diskrol */}
        {gal.length > 0 && (
          <section className="hm-gal" id="galeri" {...sec("#f2d31b", INK, "#d3263a")}>
            <div className="pin">
              <div className="head">
                <div>
                  <div className="kick">Sorotan aktiviti</div>
                  <h2 className="h2">Galeri sekolah</h2>
                </div>
                <Link href="/galeri" className="all">Lihat semua →</Link>
              </div>
              <div className="scroll">
                <div className="track">
                  {gal.map((g) => (
                    <Link key={g.id} href="/galeri" className="pol">
                      {g.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={g.image_url} alt={g.title} loading="lazy" decoding="async" />
                      ) : (
                        <div className="em" style={{ background: g.gradient }} aria-hidden="true">
                          {g.emoji}
                        </div>
                      )}
                      <b>{g.title}</b>
                      <small>{g.subtitle}</small>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* KEJAYAAN: kad hologram + confetti */}
        {kj.length > 0 && (
          <section className="hm-band hm-kj" id="kejayaan" {...sec("#120d33", "#ffffff", "#f2d31b")}>
            <div className="wrap">
              <div className="kick">Dinding kejayaan</div>
              <h2 className="h2">Kejayaan murid kita</h2>
              <p className="lede">Gerakkan jari atau tetikus di atas kad.</p>
              <div className="holo">
                {kj.map((a) => {
                  const year = /^\d{4}/.exec(a.date || "")?.[0];
                  const lvl = /peringkat/i.test(a.level) ? a.level : `Peringkat ${a.level}`;
                  return (
                    <div key={a.id} className="hm-ho" style={{ "--tier": tierColor(a.level) } as CSSProperties}>
                      {a.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img className="ph" src={a.image_url} alt="" loading="lazy" decoding="async" />
                      ) : (
                        <div className="md" aria-hidden="true">{a.emoji || "🏆"}</div>
                      )}
                      {a.level && <span className="tr">{lvl}</span>}
                      <h3>{a.title}</h3>
                      <p>{[a.recipient, year].filter(Boolean).join(" · ")}</p>
                    </div>
                  );
                })}
              </div>
              <Link href="/kejayaan" className="more">Lihat Dinding Kejayaan →</Link>
            </div>
          </section>
        )}

        {/* MAKLUMAN */}
        <section className="hm-band hm-ann" id="makluman" {...sec("#d3263a", "#ffffff", "#ffe27a")}>
          <div className="wrap">
            <div className="kick">Hebahan rasmi</div>
            <h2 className="h2">Makluman terkini</h2>
            <div className="cards">
              {announcements.length === 0 ? (
                <div className="an rv">
                  <h3>Tiada makluman buat masa ini.</h3>
                </div>
              ) : (
                announcements.map((a, k) => (
                  <div key={a.id} className="an rv" style={{ "--k": k % 3 } as CSSProperties}>
                    <div className="top">
                      <span className="chip" style={{ background: a.chip_color }}>{a.chip_label}</span>
                      <span className="aud">{a.audience === "ibu_bapa" ? "Ibu bapa" : "Awam"}</span>
                    </div>
                    <h3>{a.title}</h3>
                    <div className="meta">
                      <span className="dt">{formatDateBM(a.date)}</span>
                      <ShareWA
                        text={`*${a.chip_label}*: ${a.title} (${formatDateBM(a.date)})\n— ${SITE_NAME}\n${SITE_URL}`}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
            <h3 className="sub">Portal &amp; sistem KPM</h3>
            <div className="links">
              {KPM_LINKS.map((l) => (
                <a key={l.label} className="lk" href={l.url} target="_blank" rel="noopener noreferrer">
                  <span aria-hidden="true">{l.emoji}</span>
                  {l.label}
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* ACARA: kiraan detik + garis masa */}
        {ev.list.length > 0 && (
          <section className="hm-band hm-acara" id="acara" {...sec("#2f9a4f", "#ffffff", "#f2d31b")}>
            <div className="wrap">
              <div className="kick">Jadual aktiviti</div>
              <h2 className="h2">Acara sekolah</h2>
              {next && nextToday && <div className="today">🎉 {next.title} — hari ini!</div>}
              {next && !nextToday && (
                <div className="cd">
                  <div className="cd-l">{next.title} bermula dalam</div>
                  <div className="hm-flip" data-target={target} role="timer" aria-live="off">
                    {["Hari", "Jam", "Minit", "Saat"].map((u, i) => (
                      <div key={u} className="fu">
                        <div className="fc">
                          {["t", "b", "ft", "fb"].map((h) => (
                            <div key={h} className={`h ${h}`}>
                              <span>{cdNow[i]}</span>
                            </div>
                          ))}
                        </div>
                        <small>{u}</small>
                      </div>
                    ))}
                  </div>
                  <small className="cd-s">
                    {formatDateBM(next.date)}
                    {next.location ? ` · ${next.location}` : ""}
                  </small>
                </div>
              )}
              {!ev.upcoming && <p className="past">Acara terkini yang telah berlangsung:</p>}
              <div className="hm-tl">
                <div className="tl-line" />
                {ev.list.map((e) => {
                  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(e.date);
                  const info = [e.location && `📍 ${e.location}`, e.descr].filter(Boolean).join(" · ");
                  return (
                    <div key={e.id} className="ev">
                      <div className="d">
                        <b>{m ? Number(m[3]) : ""}</b>
                        <small>{m ? BM_MON[Number(m[2]) - 1] : ""}</small>
                      </div>
                      <div className="tx">
                        <h3>{e.title}</h3>
                        {info && <p>{info}</p>}
                        <ShareWA
                          text={`*Acara Sekolah*: ${e.title}\n🗓️ ${formatDateBM(e.date)}${e.location ? `\n📍 ${e.location}` : ""}\n— ${SITE_NAME}\n${SITE_URL}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* FOOTER: syiling logo 3D, huruf jatuh, rahsia 5 tekan */}
        <footer className="hm-foot" id="hubungi" {...sec(INK, "#ffffff", "#f2d31b")}>
          <div className="coin-wrap">
            <div className="hm-cspin">
              <button type="button" className="hm-coin" aria-label="Syiling logo SK Darau">
                {Array.from({ length: 13 }, (_, i) => (
                  <i key={i} className="ed" style={{ "--z": `${i - 6}px` } as CSSProperties} />
                ))}
                <span className="face fr">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={LOGO_CUTOUT} alt="" draggable={false} />
                </span>
                <span className="face bk">
                  <b>SK DARAU</b>
                  <span>SEJAK 1940</span>
                </span>
              </button>
            </div>
          </div>
          <h2 className="hm-big" aria-label="Tekun Usaha Jaya">
            {BIG.map((w, wi) => (
              <Fragment key={w}>
                {wi > 0 && " "}
                <span className={`bw b${wi}`} aria-hidden="true">
                  {[...w].map((ch, k) => (
                    <span key={k} className="l" style={{ "--k": li++ } as CSSProperties}>{ch}</span>
                  ))}
                </span>
              </Fragment>
            ))}
          </h2>
          <div className="nm">Sekolah Kebangsaan Darau</div>
          <address className="info">
            📍 {settings.school_address}<br />
            ☎️ Tel / Faks: {settings.school_phone}<br />
            📧 {settings.school_email}<br />
            🕐 {settings.school_hours}
          </address>
          <div className="links">
            <a href="/dokumen">📥 Pekeliling &amp; Dokumen</a>
            <a href="/tulisan">✍️ Tulisan Guru</a>
            <a href="/guru">👥 Pentadbir &amp; Guru</a>
            <a href="/kejayaan">🏆 Dinding Kejayaan</a>
            <a href="/galeri">📸 Galeri</a>
          </div>
          <small className="egg">Psst… tekan syiling ini 5 kali.</small>
          <small className="copy">Hak Cipta Terpelihara © 2024 SK Darau Kota Kinabalu</small>
        </footer>

        <div className="hm-toast" role="status" aria-live="polite" />
      </div>

      <SiteScripts />
      <HomeFX />
    </>
  );
}
