"use client";

import { useEffect } from "react";

// Semua kesan skrol & interaksi laman utama. Markup dirender di server;
// komponen ini hanya menambah gerakan. Tanpa JS (atau bila pengguna minta
// "kurangkan gerakan"), laman kekal lengkap & boleh dibaca.
export default function HomeFX() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".hm");
    if (!root) return;
    const R = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
    const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T & HTMLElement>(sel);
    const $$ = <T extends Element = HTMLElement>(sel: string) =>
      Array.from(root.querySelectorAll<T & HTMLElement>(sel));
    const offs: (() => void)[] = [];
    const on = (
      t: EventTarget,
      ev: string,
      fn: EventListenerOrEventListenerObject,
      opt?: AddEventListenerOptions
    ) => {
      t.addEventListener(ev, fn, opt);
      offs.push(() => t.removeEventListener(ev, fn, opt));
    };
    const timers: number[] = [];
    const ios: IntersectionObserver[] = [];
    let alive = true;

    if (!R) root.classList.add("fx");
    const navH = () => document.getElementById("nav")?.offsetHeight ?? 68;

    // ---------- Jalur makluman (marquee) ----------
    const mqIn = $$(".hm-mq .in");
    const mqX = mqIn.map(() => 0);
    let vel = 0, lastY = window.scrollY, mqOn = true, mqRaf = 0;
    const mqLoop = () => {
      if (!alive) return;
      if (mqOn) {
        vel *= 0.92;
        const sp = 0.7 + Math.min(Math.abs(vel) * 0.35, 14);
        mqIn.forEach((el, i) => {
          const reps = Number(el.dataset.rep || 4);
          const w = el.scrollWidth / reps;
          const dir = Number(el.dataset.dir || -1);
          if (!w) return;
          mqX[i] = (mqX[i] + sp * dir) % w;
          const x = dir < 0 ? mqX[i] : mqX[i] - w;
          el.style.transform = `translateX(${x}px)`;
        });
      }
      mqRaf = requestAnimationFrame(mqLoop);
    };
    const mqSec = $(".hm-mq");
    if (!R && mqIn.length && mqSec) {
      mqRaf = requestAnimationFrame(mqLoop);
      const io = new IntersectionObserver((es) => (mqOn = es[0].isIntersecting));
      io.observe(mqSec);
      ios.push(io);
    }

    // ---------- Rujukan elemen ----------
    const SECS = $$("[data-bg]");
    let curSec: HTMLElement | null = null;
    const setSec = (s: HTMLElement) => {
      if (s === curSec) return;
      curSec = s;
      root.style.backgroundColor = s.dataset.bg || "";
      root.style.color = s.dataset.fg || "";
    };
    const hero = $(".hm-hero");
    const title = $(".hm-hero .title");
    const stage = $(".hm-hero .stage");
    const moto = $(".hm-moto");
    const CH = $$(".hm-moto .ch");
    const cards = $$(".hm-pc");
    const gal = $(".hm-gal");
    const track = $(".hm-gal .track");
    const pols = track ? (Array.from(track.children) as HTMLElement[]) : [];
    const tl = $(".hm-tl");
    const EVS = $$(".hm-tl .ev");
    const HO = $$(".hm-ho");
    const foot = $(".hm-foot");
    const coin = $(".hm-coin");
    const touched = new Set<HTMLElement>();

    const sizeGal = () => {
      if (R || !gal || !track) return;
      const over = track.scrollWidth - window.innerWidth;
      if (over <= 8) {
        gal.classList.add("nopin");
        gal.style.height = "";
      } else {
        gal.classList.remove("nopin");
        gal.style.height = `${over + window.innerHeight}px`;
      }
    };
    sizeGal();

    const holoSet = (c: HTMLElement, x: number, y: number, tilt: number) => {
      const s = c.style;
      s.setProperty("--tx", `${((x - 0.5) * tilt).toFixed(2)}deg`);
      s.setProperty("--ty", `${(-(y - 0.5) * tilt).toFixed(2)}deg`);
      s.setProperty("--px", `${(x * 100).toFixed(1)}%`);
      s.setProperty("--py", `${(y * 100).toFixed(1)}%`);
      s.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
      s.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
    };

    // ---------- Satu gelung skrol untuk semua kesan ----------
    let tk = 0;
    const tick = () => {
      tk = 0;
      const vh = window.innerHeight, y = window.scrollY;
      vel = y - lastY;
      lastY = y;
      const mid = vh * 0.5;
      for (const s of SECS) {
        const r = s.getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid) {
          setSec(s);
          break;
        }
      }
      if (R) return;
      const nh = navH();

      // Parallax tajuk hero
      if (hero && title && stage) {
        const hh = hero.offsetHeight;
        if (y < hh + nh) {
          title.style.transform = `translateY(${y * 0.35}px)`;
          title.style.opacity = String(Math.max(0, 1 - (y / hh) * 1.4));
          stage.style.transform = `translateX(-50%) translateY(${y * 0.15}px)`;
        }
      }

      // Moto menyala huruf demi huruf
      if (moto && CH.length) {
        const mr = moto.getBoundingClientRect();
        const st = vh * 0.6, en = nh - (mr.height - vh) * 0.8;
        const mp = clamp((st - mr.top) / (st - en));
        const lit = Math.round(mp * CH.length * 1.08);
        CH.forEach((c, i) => c.classList.toggle("lit", i < lit));
      }

      // Kad portal bertindih
      cards.forEach((c, i) => {
        const nx = cards[i + 1];
        if (!nx) {
          c.style.transform = "";
          c.style.setProperty("--d", "0");
          return;
        }
        const nt = nx.getBoundingClientRect().top, st = nh + 14 + (i + 1) * 14;
        const t = clamp((vh - nt) / (vh - st));
        c.style.transform = `scale(${1 - t * 0.07})`;
        c.style.setProperty("--d", (t * 0.38).toFixed(3));
      });

      // Galeri bergerak ke tepi
      if (gal && track && !gal.classList.contains("nopin")) {
        const gr = gal.getBoundingClientRect();
        const span = gal.offsetHeight - vh;
        const gp = span > 0 ? clamp(-gr.top / span) : 0;
        track.style.transform = `translateX(${-gp * (track.scrollWidth - window.innerWidth)}px)`;
        pols.forEach((p) => {
          const r = p.getBoundingClientRect();
          const d = clamp((r.left + r.width / 2 - window.innerWidth / 2) / window.innerWidth, -1, 1);
          p.style.setProperty("--rot", `${(d * 14).toFixed(2)}deg`);
          p.style.setProperty("--sc", (1 - Math.abs(d) * 0.12).toFixed(3));
        });
      }

      // Garis masa acara melukis dirinya
      if (tl) {
        const tr = tl.getBoundingClientRect();
        const tp = clamp((vh * 0.72 - tr.top) / tr.height);
        tl.style.setProperty("--tp", tp.toFixed(3));
        EVS.forEach((ev) => {
          const r = ev.getBoundingClientRect();
          ev.classList.toggle("on", (r.top + r.height / 2 - tr.top) / tr.height <= tp + 0.01);
        });
      }

      // Kilauan hologram ikut skrol bila tidak disentuh
      HO.forEach((c) => {
        if (touched.has(c)) return;
        const r = c.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const d = clamp(((r.top + r.height / 2) / vh - 0.5) * 2, -1, 1);
        holoSet(c, 0.5 - d * 0.4, 0.5 + d * 0.5, 12);
      });

      // Syiling berpusing menghadap anda di hujung laman
      if (foot && coin) {
        const fr = foot.getBoundingClientRect();
        const cp = clamp((vh - fr.top) / vh);
        coin.style.setProperty("--cy", `${((1 - cp) * 540).toFixed(1)}deg`);
      }
    };
    const onScroll = () => {
      if (!tk) tk = requestAnimationFrame(tick);
    };
    on(window, "scroll", onScroll, { passive: true });
    on(window, "resize", () => {
      sizeGal();
      tick();
    });
    tick();

    // ---------- Muncul bila kelihatan ----------
    if (!R) {
      const io = new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add("in");
              io.unobserve(e.target);
            }
          }),
        { threshold: 0.2 }
      );
      $$(".rv, .hm-big").forEach((el) => io.observe(el));
      ios.push(io);
    }

    // ---------- Nombor statistik mengira naik ----------
    if (!R) {
      const nums = $$(".hm-stat b").filter((el) => /^\d+\D*$/.test((el.textContent || "").trim()));
      const io = new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (!e.isIntersecting) return;
            const el = e.target as HTMLElement;
            io.unobserve(el);
            const m = /^(\d+)(\D*)$/.exec(el.dataset.final || "");
            if (!m) return;
            const target = Number(m[1]);
            const t0 = performance.now();
            const stepN = (ts: number) => {
              const p = Math.min((ts - t0) / 1400, 1);
              el.textContent = String(Math.round((1 - Math.pow(1 - p, 3)) * target)) + m[2];
              if (p < 1 && alive) requestAnimationFrame(stepN);
            };
            requestAnimationFrame(stepN);
          }),
        { threshold: 0.6 }
      );
      nums.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight) return; // sudah kelihatan: biar nilai asal
        el.dataset.final = (el.textContent || "").trim();
        el.textContent = "0";
        io.observe(el);
      });
      ios.push(io);
    }

    // ---------- Confetti ----------
    let cv: HTMLCanvasElement | null = null;
    let fx: CanvasRenderingContext2D | null = null;
    type Bit = { x: number; y: number; vx: number; vy: number; w: number; h: number; r: number; vr: number; c: string };
    let P: Bit[] = [];
    let fxOn = false;
    const COL = ["#2f3a9c", "#d3263a", "#f2d31b", "#22a6df", "#2f9a4f", "#ffffff"];
    const fit = () => {
      if (!cv || !fx) return;
      const d = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = window.innerWidth * d;
      cv.height = window.innerHeight * d;
      fx.setTransform(d, 0, 0, d, 0, 0);
    };
    const part = (x: number, y: number, vx: number, vy: number): Bit => ({
      x, y, vx, vy,
      w: 6 + Math.random() * 6,
      h: 9 + Math.random() * 8,
      r: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 0.35,
      c: COL[(Math.random() * COL.length) | 0],
    });
    const fxLoop = () => {
      if (!fx || !alive) return;
      const W = window.innerWidth, H = window.innerHeight;
      fx.clearRect(0, 0, W, H);
      P = P.filter((p) => p.y < H + 40);
      for (const p of P) {
        p.vy += 0.25;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        const k = Math.abs(Math.cos(p.r * 1.7));
        fx.save();
        fx.translate(p.x, p.y);
        fx.rotate(p.r);
        fx.fillStyle = p.c;
        fx.fillRect(-p.w / 2, (-p.h / 2) * k - 1, p.w, p.h * k + 2);
        fx.restore();
      }
      if (P.length) requestAnimationFrame(fxLoop);
      else {
        fxOn = false;
        fx.clearRect(0, 0, W, H);
      }
    };
    const kick = () => {
      if (!cv) {
        cv = document.createElement("canvas");
        cv.className = "hm-confetti";
        cv.setAttribute("aria-hidden", "true");
        document.body.appendChild(cv);
        fx = cv.getContext("2d");
      }
      if (!fxOn) {
        fxOn = true;
        fit();
        requestAnimationFrame(fxLoop);
      }
    };
    const burst = (x: number, y: number, n: number, ang: number, spread: number, spd: number) => {
      if (R) return;
      for (let i = 0; i < n; i++) {
        const a = ang + (Math.random() - 0.5) * spread, v = spd * (0.55 + Math.random() * 0.6);
        P.push(part(x, y, Math.cos(a) * v, Math.sin(a) * v));
      }
      kick();
    };
    const rain = (n: number) => {
      if (R) return;
      for (let i = 0; i < n; i++)
        P.push(part(Math.random() * window.innerWidth, -20 - Math.random() * window.innerHeight * 0.7, (Math.random() - 0.5) * 3, 2 + Math.random() * 3));
      kick();
    };
    const cannons = () => {
      const W = window.innerWidth, H = window.innerHeight;
      burst(0, H, 80, -Math.PI * 0.36, 0.7, 19);
      burst(W, H, 80, -Math.PI * 0.64, 0.7, 19);
    };
    on(window, "resize", () => {
      if (fxOn) fit();
    });

    // ---------- Kad hologram kejayaan ----------
    HO.forEach((c) => {
      on(c, "pointermove", (e) => {
        const pe = e as PointerEvent;
        const r = c.getBoundingClientRect();
        touched.add(c);
        holoSet(c, clamp((pe.clientX - r.left) / r.width), clamp((pe.clientY - r.top) / r.height), 26);
      });
      const off = () => {
        touched.delete(c);
        tick();
      };
      on(c, "pointerleave", off);
      on(c, "pointercancel", off);
      on(c, "pointerup", (e) => {
        if ((e as PointerEvent).pointerType !== "mouse") off();
      });
    });
    const kj = $(".hm-kj");
    if (!R && kj) {
      const io = new IntersectionObserver(
        (es) => {
          if (es[0].isIntersecting) {
            io.disconnect();
            timers.push(window.setTimeout(cannons, 200));
          }
        },
        { threshold: 0.35 }
      );
      io.observe(kj);
      ios.push(io);
    }

    // ---------- Jam kiraan detik (flip clock) ----------
    const flip = $(".hm-flip");
    if (flip?.dataset.target) {
      const target = new Date(flip.dataset.target).getTime();
      const FC = Array.from(flip.querySelectorAll<HTMLElement>(".fc"));
      const prev: (string | null)[] = FC.map(() => null);
      const ft: number[] = [];
      const setFC = (el: HTMLElement, i: number, v: string) => {
        const s = el.querySelectorAll("span");
        if (prev[i] === null || R) {
          s.forEach((x) => (x.textContent = v));
          prev[i] = v;
          return;
        }
        if (prev[i] === v) return;
        const old = prev[i] as string;
        prev[i] = v;
        s[0].textContent = v;
        s[1].textContent = old;
        s[2].textContent = old;
        s[3].textContent = v;
        el.classList.remove("go");
        void el.offsetWidth;
        el.classList.add("go");
        window.clearTimeout(ft[i]);
        ft[i] = window.setTimeout(() => {
          s[1].textContent = v;
          s[2].textContent = v;
          el.classList.remove("go");
        }, 640);
      };
      const cd = () => {
        let t = Math.max(0, Math.floor((target - Date.now()) / 1000));
        const d = Math.floor(t / 86400);
        t %= 86400;
        const h = Math.floor(t / 3600);
        t %= 3600;
        const m = Math.floor(t / 60), s = t % 60;
        [d, h, m, s].forEach((v, i) => FC[i] && setFC(FC[i], i, String(v).padStart(2, "0")));
      };
      cd();
      const iv = window.setInterval(cd, 1000);
      offs.push(() => {
        window.clearInterval(iv);
        ft.forEach(clearTimeout);
      });
    }

    // ---------- Syiling, toast & rahsia 5 tekan ----------
    const toastEl = $(".hm-toast");
    let toastT = 0;
    const toast = (m: string) => {
      if (!toastEl) return;
      toastEl.textContent = m;
      toastEl.classList.add("on");
      window.clearTimeout(toastT);
      toastT = window.setTimeout(() => toastEl.classList.remove("on"), 2600);
    };
    let taps = 0, tapT = 0;
    const cspin = $(".hm-cspin");
    const egg = () => {
      toast("🎉 Tahniah! Anda jumpa rahsia SK Darau");
      rain(180);
      if (coin) {
        const r = coin.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2, 90, -Math.PI / 2, Math.PI * 2, 13);
      }
      if (cspin) {
        cspin.classList.remove("boom");
        void cspin.offsetWidth;
        cspin.classList.add("boom");
      }
    };
    const eggTap = (el: HTMLElement) => {
      const now = Date.now();
      if (now - tapT > 2500) taps = 0;
      tapT = now;
      taps++;
      el.classList.remove("hm-bump");
      void el.offsetWidth;
      el.classList.add("hm-bump");
      if (taps >= 5) {
        taps = 0;
        egg();
      } else if (taps >= 2) toast(`${5 - taps} lagi…`);
    };
    if (coin) on(coin, "click", () => eggTap(coin));
    const navLogo = document.querySelector<HTMLElement>("#nav .nav-logo");
    if (navLogo) on(navLogo, "click", () => eggTap(navLogo));

    return () => {
      alive = false;
      cancelAnimationFrame(mqRaf);
      if (tk) cancelAnimationFrame(tk);
      offs.forEach((f) => f());
      ios.forEach((io) => io.disconnect());
      timers.forEach(clearTimeout);
      window.clearTimeout(toastT);
      cv?.remove();
      root.classList.remove("fx");
    };
  }, []);

  return null;
}
