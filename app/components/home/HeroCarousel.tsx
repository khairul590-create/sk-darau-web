"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { PHASES, phaseAt, sceneSVG, type Phase } from "@/lib/sky";
import type { HeroSlide } from "@/lib/home";

// Kedudukan pelekat emoji: [kiri %, atas %, putaran°]
const POS: [number, number, number][] = [
  [8, 3, -12],
  [80, 1, 10],
  [0, 29, 8],
  [87, 27, -8],
];
const DUR = 2600; // ms setiap slaid
const INTRO_HERO_AT = 1180; // ms — hero dimainkan semasa jalur warna menyapu
const INTRO_END_AT = 1500;

declare global {
  interface Window {
    __skdT0?: number;
  }
}

// Figura hiasan di kiri/kanan (siluet guru), bukan gambar orang sebenar.
function Person({ t, k }: { t: boolean; k: number }) {
  const suit = ["#1d2340", "#2a2f45", "#232a4f", "#30364a"][k % 4];
  return (
    <svg viewBox="0 0 100 150" aria-hidden="true">
      <g stroke="#fff" strokeWidth={5} paintOrder="stroke" strokeLinejoin="round">
        <path d="M4 150 Q6 82 50 74 Q94 82 96 150Z" fill={suit} />
        {t ? (
          <>
            <path d="M26 40 Q26 10 50 10 Q74 10 74 40 L80 78 Q50 92 20 78Z" fill={k % 2 ? "#c4283a" : "#2f3a9c"} />
            <ellipse cx="50" cy="40" rx="15" ry="18" fill="#c98f6b" />
          </>
        ) : (
          <>
            <ellipse cx="50" cy="40" rx="17" ry="20" fill="#c08463" />
            <rect x="33" y="10" width="34" height="16" rx="3" fill="#15172a" />
          </>
        )}
      </g>
      <path d="M42 76 L50 100 L58 76Z" fill="#fff" />
      <path d="M48 80 L50 104 L52 80Z" fill={k % 2 ? "#d3263a" : "#2f3a9c"} />
    </svg>
  );
}

export default function HeroCarousel({
  slides,
  start,
  initialPhase,
}: {
  slides: HeroSlide[];
  start: number;
  initialPhase: Phase;
}) {
  const n = slides.length;
  const multi = n > 1;
  const [cur, setCur] = useState(start); // -1 = belum dimainkan (semasa intro)
  const [nonce, setNonce] = useState(0); // tukar untuk mula semula bar kemajuan
  const [paused, setPaused] = useState(false);
  const [offscreen, setOffscreen] = useState(false);
  const [phase, setPhase] = useState<Phase>(initialPhase);
  const [sceneW, setSceneW] = useState(700);
  const heroRef = useRef<HTMLElement>(null);
  const reduced = useRef(false);

  const goTo = useCallback(
    (i: number) => {
      setCur(((i % n) + n) % n);
      setNonce((x) => x + 1);
    },
    [n]
  );
  const step = useCallback(
    (d: number) => {
      setCur((c) => (((c < 0 ? start : c) + d) % n + n) % n);
      setNonce((x) => x + 1);
    },
    [n, start]
  );

  // Persediaan: gerakan dikurangkan, langit ikut jam Sabah, saiz pemandangan.
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced.current) setPaused(true);
    setNonce((x) => x + 1); // bar kemajuan mungkin tamat sebelum hidrasi

    const measure = () => {
      const r = hero.getBoundingClientRect();
      if (r.height > 0) setSceneW(Math.round(Math.max(400, (700 * r.width) / r.height) / 10) * 10);
    };
    measure();
    setPhase(phaseAt());
    const ph = window.setInterval(() => setPhase(phaseAt()), 60_000);
    let rs = 0;
    const onResize = () => {
      window.clearTimeout(rs);
      rs = window.setTimeout(measure, 200);
    };
    window.addEventListener("resize", onResize);

    const io = new IntersectionObserver((es) => setOffscreen(!es[0].isIntersecting));
    io.observe(hero);
    return () => {
      window.clearInterval(ph);
      window.clearTimeout(rs);
      window.removeEventListener("resize", onResize);
      io.disconnect();
    };
  }, []);

  // Pembukaan (intro) — overlay & animasi CSS dikawal oleh skrip sebaris di
  // halaman. Di sini: mainkan semula hero tepat ketika jalur warna menyapu,
  // tutup overlay selepas tamat, dan benarkan tekan untuk langkau.
  useEffect(() => {
    const flag = document.getElementById("skd-intro-on");
    if (!flag) return;
    const intro = document.getElementById("hm-intro");
    const elapsed = performance.now() - (window.__skdT0 ?? 0);
    const timers: number[] = [];
    const finish = () => {
      timers.forEach(clearTimeout);
      flag.remove();
    };
    if (elapsed < INTRO_HERO_AT) {
      setCur(-1);
      timers.push(window.setTimeout(() => goTo(start), INTRO_HERO_AT - elapsed));
    }
    timers.push(window.setTimeout(finish, Math.max(0, INTRO_END_AT - elapsed)));
    const skip = () => {
      finish();
      goTo(start);
    };
    intro?.addEventListener("click", skip);
    return () => {
      // Hanya batalkan pemasa; CSS sendiri menyorok overlay selepas 1.5s
      // (selamat untuk StrictMode yang memasang kesan dua kali).
      timers.forEach(clearTimeout);
      intro?.removeEventListener("click", skip);
    };
  }, [goTo, start]);

  // Leret kiri/kanan + kedalaman 3D (tetikus/jari menggerakkan lapisan).
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
    let tmx = 0, tmy = 0, mx = 0, my = 0, running = false, raf = 0;
    const depth = () => {
      mx += (tmx - mx) * 0.12;
      my += (tmy - my) * 0.12;
      hero.style.setProperty("--mx", mx.toFixed(3));
      hero.style.setProperty("--my", my.toFixed(3));
      if (Math.abs(tmx - mx) > 0.002 || Math.abs(tmy - my) > 0.002) raf = requestAnimationFrame(depth);
      else running = false;
    };
    const aim = (x: number, y: number) => {
      if (reduced.current) return;
      tmx = x;
      tmy = y;
      if (!running) {
        running = true;
        raf = requestAnimationFrame(depth);
      }
    };
    let sx: number | null = null, sy = 0;
    const down = (e: PointerEvent) => {
      if ((e.target as Element).closest(".tabs,.pp")) return;
      sx = e.clientX;
      sy = e.clientY;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && sx === null) {
        const r = hero.getBoundingClientRect();
        aim(((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2);
        return;
      }
      if (sx !== null) aim(clamp((e.clientX - sx) / 110, -1, 1), clamp((e.clientY - sy) / 220, -1, 1) * 0.5);
    };
    const up = (e: PointerEvent) => {
      if (sx !== null && multi) {
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) step(dx < 0 ? 1 : -1);
      }
      sx = null;
      if (e.pointerType !== "mouse") aim(0, 0);
    };
    const cancel = () => {
      sx = null;
      aim(0, 0);
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType === "mouse") cancel();
    };
    hero.addEventListener("pointerdown", down);
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerup", up);
    hero.addEventListener("pointercancel", cancel);
    hero.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      hero.removeEventListener("pointerdown", down);
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerup", up);
      hero.removeEventListener("pointercancel", cancel);
      hero.removeEventListener("pointerleave", leave);
    };
  }, [multi, step]);

  const scene = useMemo(() => sceneSVG(phase, sceneW), [phase, sceneW]);
  const s = slides[cur < 0 ? start : cur];
  const style = {
    "--accent": s.c,
    "--accentTx": s.lt ? "#7a5f00" : s.c,
    "--dur": `${DUR}ms`,
  } as CSSProperties;

  return (
    <section
      ref={heroRef}
      className={`hm-hero${s.lt ? " dark" : ""}${paused ? " paused" : ""}${offscreen ? " off" : ""}`}
      id="utama"
      data-bg="#f6f5f2"
      data-fg="#14183a"
      style={style}
      aria-roledescription="karusel"
      aria-label="Barisan pentadbir SK Darau"
    >
      <div className="bgs" aria-hidden="true">
        {slides.map((sl, j) =>
          sl.scene ? (
            <div key={sl.key} className={`bg${j === cur ? " on" : ""}`} dangerouslySetInnerHTML={{ __html: scene }} />
          ) : (
            <div key={sl.key} className={`bg flat${j === cur ? " on" : ""}`} style={{ background: sl.c }} />
          )
        )}
      </div>

      <div className="title">
        <small>{PHASES[phase].g} Selamat datang ke</small>
        <h1>
          Sekolah Kebangsaan
          <br />
          Darau
        </h1>
      </div>

      {multi && (
        <button
          type="button"
          className="pp"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Main" : "Jeda"}
        >
          {paused ? "▶" : "❚❚"}
        </button>
      )}

      <div className="stage">
        {slides.map((sl, i) => (
          <div key={sl.key} className={`slide${i === cur ? " on" : ""}`} aria-hidden={i !== cur}>
            {sl.stk.map((e, k) => (
              <div
                key={k}
                className="stk"
                aria-hidden="true"
                style={{ left: `${POS[k][0]}%`, top: `${POS[k][1]}%`, "--k": k } as CSSProperties}
              >
                <b className="sp">
                  <i style={{ "--r": `${POS[k][2]}deg` } as CSSProperties}>{e}</i>
                </b>
              </div>
            ))}
            <div className="fig f1" style={{ "--k": 0 } as CSSProperties}><Person t k={i} /></div>
            <div className="fig f4" style={{ "--k": 1 } as CSSProperties}><Person t={false} k={i + 1} /></div>
            <div className="fig f2" style={{ "--k": 2 } as CSSProperties}><Person t={false} k={i + 2} /></div>
            <div className="fig f3" style={{ "--k": 3 } as CSSProperties}><Person t k={i + 3} /></div>
            <div className={`ctr ${sl.kind}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sl.img}
                alt={sl.kind === "logo" ? "Logo SK Darau" : sl.name}
                draggable={false}
                decoding="async"
              />
            </div>
            <div className="name">
              <b>{sl.name}</b>
              <span>{sl.role}</span>
            </div>
          </div>
        ))}
      </div>

      {multi && (
        <nav className="tabs" aria-label="Pilih pentadbir">
          {slides.map((sl, j) => (
            <button
              key={sl.key}
              type="button"
              className={`tab${sl.lt ? " lt" : ""}${j === cur ? " on" : ""}`}
              aria-pressed={j === cur}
              onClick={() => goTo(j)}
            >
              <span
                key={j === cur ? `on${nonce}` : "idle"}
                className="pg"
                onAnimationEnd={j === cur ? () => step(1) : undefined}
              />
              {sl.tab}
            </button>
          ))}
        </nav>
      )}
    </section>
  );
}
