import { useEffect, useId, useRef } from "react";
import type { CSSProperties } from "react";
import logoUniska from "../../assets/logo-uniska.png";

/**
 * Latar animasi GEDUNG REKTORAT UNISKA MAB untuk halaman pengaduan Keamanan.
 *
 * Cara kerjanya sama dengan ClassroomBackground: ilustrasi SVG datar di
 * belakang konten, gerak lewat CSS (index.css, blok ".sec-*"), dan parallax
 * pointer lewat dua CSS variable di akar SVG tanpa re-render React.
 *
 * Komposisinya meniru foto gedung: atap limas cokelat, fasad hijau-krem
 * dengan panel lengkung berukir, papan "REKTORAT UNISKA MAB", kanopi
 * cokelat dengan rumbai merah-putih, sayap putih di kanan, lapangan parkir
 * beraspal, kolam, dan hutan di cakrawala. Sisi kiri dan bawah diteruskan
 * (karangan sendiri) supaya latar penuh di layar lebar: pos satpam dengan
 * palang parkir, tiang CCTV, dan petugas patroli.
 *
 * Tema Keamanan ada di geraknya: CCTV menyapu area, lampu strobo pos satpam,
 * palang parkir naik-turun, satpam berpatroli, dan cincin "radar" di
 * lambang rektorat.
 *
 * Dipasang SEBELUM konten di dalam elemen ber-isolation (z-index -10).
 * Wadahnya memakai class ".class-bg" yang sama dengan latar kelas.
 */

const W = 1600;
const H = 900;

function layerStyle(d: number): CSSProperties {
  return { "--d": d } as CSSProperties;
}

// Garis pohon: gundukan bulat dengan tinggi acak-deterministik.
function treeline(base: number, amp: number, seed: number, step: number, bottom: number): string {
  let d = `M-120 ${bottom}V${base}`;
  let x = -120;
  let i = 0;
  while (x < W + 120) {
    const h = amp * (0.62 + 0.3 * Math.sin(i * 1.7 + seed) + 0.2 * Math.sin(i * 0.63 + seed * 2));
    d += `Q${x + step / 2} ${base - h} ${x + step} ${base}`;
    x += step;
    i += 1;
  }
  return `${d}V${bottom}Z`;
}

const FOREST_FAR = treeline(335, 34, 0.4, 44, 470);
const FOREST_MID = treeline(362, 42, 1.9, 52, 480);
const FOREST_NEAR = treeline(398, 36, 3.1, 40, 500);

// Mobil tampak belakang. Titik (0,0) = tengah dasar bodi.
function Car({ x, y, s = 1, color, roof }: { x: number; y: number; s?: number; color: string; roof: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="2" rx="36" ry="5" fill="#000" opacity=".3" />
      <rect x="-27" y="-8" width="10" height="8" rx="2" fill="#17191c" />
      <rect x="17" y="-8" width="10" height="8" rx="2" fill="#17191c" />
      <path d="M-22-22L-17-35H17L22-22Z" fill={roof} />
      <path d="M-19-24L-15-33H15L19-24Z" fill="#2b3a47" opacity=".92" />
      <path d="M-15-33H-4L-9-24H-19Z" fill="#fff" opacity=".16" />
      <rect x="-30" y="-23" width="60" height="16" rx="5" fill={color} />
      <rect x="-28" y="-20" width="9" height="4" rx="1" fill="#d83a34" />
      <rect x="19" y="-20" width="9" height="4" rx="1" fill="#d83a34" />
      <rect x="-7" y="-15" width="14" height="5" rx="1" fill="#ece9de" />
    </g>
  );
}

// Warna mobil, dipakai berulang. Semua mobil menghadap ke arah yang sama dan
// berada tepat di tengah petak parkirnya.
const CAR_COLORS: ReadonlyArray<[string, string]> = [
  ["#f1f1f0", "#d6d8da"],
  ["#2d3033", "#1f2224"],
  ["#a8acb1", "#8d9196"],
  ["#c13a34", "#9e2c28"],
  ["#e3e4e6", "#c8cbce"],
  ["#4a4e53", "#383b3f"],
  ["#b6341f", "#942a19"],
  ["#eceff1", "#cfd3d6"],
];

interface Row {
  y: number;
  s: number;
  x0: number;
  pitch: number;
  count: number;
  // petak yang dibiarkan kosong supaya tidak terlihat seperti cetakan
  skip: readonly number[];
}

// Barisan petak parkir rapi: garis pembatas + mobil di tengah tiap petak.
function ParkingRow({ y, s, x0, pitch, count, skip }: Row) {
  return (
    <g>
      <g stroke="#ece9de" strokeWidth={2.4 * Math.max(s, 0.8)} opacity=".6" strokeLinecap="round">
        {Array.from({ length: count + 1 }, (_, k) => (
          <path key={k} d={`M${x0 + (k - 0.5) * pitch} ${y - 44 * s}V${y + 4}`} />
        ))}
      </g>
      {Array.from({ length: count }, (_, i) =>
        skip.includes(i) ? null : (
          <Car key={i} x={x0 + i * pitch} y={y} s={s} color={CAR_COLORS[(i * 3 + count) % CAR_COLORS.length][0]} roof={CAR_COLORS[(i * 3 + count) % CAR_COLORS.length][1]} />
        ),
      )}
    </g>
  );
}

// ---- ornamen fasad -------------------------------------------------------

// Jendela lengkung berkisi emas dengan bingkai krem ganda (khas fasad Rektorat).
function ArchWin({
  x,
  w,
  spring,
  lattice,
  detail = true,
  bottom = 487,
}: {
  x: number;
  w: number;
  spring: number;
  lattice: string;
  detail?: boolean;
  bottom?: number;
}) {
  const r = w / 2;
  const cx = x + r;
  const shape = (inset: number) =>
    `M${x - inset} ${bottom}V${spring}A${r + inset} ${r + inset} 0 0 1 ${x + w + inset} ${spring}V${bottom}Z`;
  const rays = [30, 60, 90, 120, 150]
    .map((deg) => {
      const a = (deg * Math.PI) / 180;
      return `M${cx} ${spring}L${(cx - r * Math.cos(a)).toFixed(1)} ${(spring - r * Math.sin(a)).toFixed(1)}`;
    })
    .join("");
  return (
    <g>
      <path d={shape(detail ? 9 : 4)} fill="#f3ecd6" />
      <path d={shape(detail ? 5 : 2)} fill="#a8812f" />
      <path d={shape(detail ? 2.5 : 1)} fill="#f3ecd6" />
      <path d={shape(0)} fill="#d6b86c" />
      <path d={shape(0)} fill={lattice} opacity=".55" />
      {detail && (
        <>
          <path d={rays} stroke="#8d6d26" strokeWidth="1.4" opacity=".75" />
          <path
            d={`M${cx} ${spring - r}V${bottom}M${x} ${spring + 40}H${x + w}M${x} ${spring + 100}H${x + w}`}
            stroke="#f3ecd6"
            strokeWidth="2.4"
            opacity=".9"
          />
          <circle cx={cx} cy={spring - r - 12} r="4.5" fill="#f3ecd6" stroke="#a8812f" strokeWidth="1.5" />
        </>
      )}
    </g>
  );
}

// Medalion oval berukir (krem, bingkai cokelat, rosetta zaitun di tengah).
function Medallion({ cx, cy, rx, ry }: { cx: number; cy: number; rx: number; ry: number }) {
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#f6efd9" stroke="#6b3f2f" strokeWidth="3" />
      <ellipse cx={cx} cy={cy} rx={rx - 6} ry={ry - 5} fill="none" stroke="#a7a35a" strokeWidth="1.8" />
      {[0, 60, 120].map((deg) => (
        <ellipse key={deg} cx={cx} cy={cy} rx="9" ry="3.2" fill="#a7a35a" opacity=".8" transform={`rotate(${deg} ${cx} ${cy})`} />
      ))}
      <circle cx={cx} cy={cy} r="3" fill="#6b3f2f" />
    </g>
  );
}

// Sulur simetris di badan panel krem.
function Arabesque({ cx, y0, y1 }: { cx: number; y0: number; y1: number }) {
  const rows = [0.16, 0.5, 0.84].map((t) => y0 + (y1 - y0) * t);
  return (
    <g fill="none" stroke="#9d9a47" strokeWidth="2" strokeLinecap="round">
      <path d={`M${cx} ${y0}V${y1}`} />
      {rows.map((y) => (
        <g key={y}>
          <path d={`M${cx} ${y}C${cx - 26} ${y - 6} ${cx - 34} ${y + 22} ${cx - 14} ${y + 26}M${cx} ${y}C${cx + 26} ${y - 6} ${cx + 34} ${y + 22} ${cx + 14} ${y + 26}`} />
          <circle cx={cx} cy={y} r="5.5" fill="#a7a35a" stroke="none" />
          <circle cx={cx} cy={y} r="2" fill="#f6efd9" stroke="none" />
        </g>
      ))}
    </g>
  );
}

function CreamPanel({ x, w, ornament }: { x: number; w: number; ornament: string }) {
  const cx = x + w / 2;
  return (
    <g>
      <rect x={x} y="228" width={w} height="262" fill="#f1ead3" />
      <rect x={x + 4} y="232" width={w - 8} height="254" rx="7" fill="none" stroke="#6b3f2f" strokeWidth="2.4" />
      <rect x={x + 9} y="237" width={w - 18} height="244" rx="5" fill="none" stroke="#a7a35a" strokeWidth="1.6" />
      <Medallion cx={cx} cy={267} rx={w / 2 - 20} ry={17} />
      <rect x={x + 14} y="292" width={w - 28} height="138" fill={ornament} opacity=".4" />
      <Arabesque cx={cx} y0={304} y1={414} />
      <rect x={x + 9} y="437" width={w - 18} height="44" fill="#5e3629" />
      <rect x={x + 12} y="440" width={w - 24} height="38" fill="none" stroke="#c9ae63" strokeWidth="1.4" />
      <Medallion cx={cx} cy={459} rx={w / 2 - 26} ry={14} />
    </g>
  );
}

function Column({ x }: { x: number }) {
  return (
    <g>
      <rect x={x} y="228" width="14" height="262" fill="#6b3f2f" />
      <rect x={x + 3} y="228" width="2" height="262" fill="#8a5a45" opacity=".8" />
      <rect x={x + 10} y="228" width="4" height="262" fill="#000" opacity=".22" />
      <rect x={x - 2} y="228" width="18" height="8" fill="#efe7cf" stroke="#6b3f2f" strokeWidth="1" />
      <rect x={x - 2} y="482" width="18" height="8" fill="#efe7cf" stroke="#6b3f2f" strokeWidth="1" />
    </g>
  );
}

function GreenPanel({ x, w, fill }: { x: number; w: number; fill: string }) {
  return (
    <g>
      <rect x={x} y="228" width={w} height="262" fill={fill} />
      <rect x={x + 5} y="233" width={w - 10} height="252" fill="none" stroke="#f1ead3" strokeWidth="1.4" opacity=".75" />
      <rect x={x} y="228" width={w} height="12" fill="#7d9a22" opacity=".55" />
    </g>
  );
}

// Pohon taman sederhana.
function Tree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="4" rx="34" ry="8" fill="#000" opacity=".2" />
      <rect x="-5" y="-60" width="10" height="64" fill="#6a4630" />
      <g className="sec-sway" style={{ animationDuration: "6s" }}>
        <circle cx="0" cy="-84" r="34" fill="#3f6b34" />
        <circle cx="-24" cy="-68" r="24" fill="#4d7f3f" />
        <circle cx="24" cy="-70" r="25" fill="#477a3b" />
        <circle cx="-8" cy="-96" r="20" fill="#5f9150" opacity=".75" />
      </g>
    </g>
  );
}

function SecurityBackground({
  className = "",
  parallax = true,
}: {
  className?: string;
  parallax?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const rootRef = useRef<SVGSVGElement>(null);
  const xRef = useRef(0);
  const yRef = useRef(0);
  const frameRef = useRef(0);

  useEffect(() => {
    const root = rootRef.current;
    // Tanpa root atau parallax dimatikan: tidak pasang listener, reset variabel
    // CSS supaya ilustrasi kembali ke posisi pusat saat diubah ke false.
    const resetVars = () => {
      if (!root) return;
      root.style.removeProperty("--cls-x");
      root.style.removeProperty("--cls-y");
    }
    if (!root || !parallax) {
      resetVars();
      return;
    }

    // Layar sentuh dan reduced-motion tidak mendapat parallax.
    const canParallax =
      window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!canParallax) {
      resetVars();
      return;
    }

    const onPointerMove = (event: PointerEvent) => {
      xRef.current = (event.clientX / window.innerWidth - 0.5) * 2;
      yRef.current = (event.clientY / window.innerHeight - 0.5) * 2;
      if (!frameRef.current) {
        frameRef.current = requestAnimationFrame(() => {
          frameRef.current = 0;
          root.style.setProperty("--cls-x", xRef.current.toFixed(3));
          root.style.setProperty("--cls-y", yRef.current.toFixed(3));
        });
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
      resetVars();
    };
  }, [parallax]);

  const id = (name: string) => `${name}-${uid}`;
  const ref = (name: string) => `url(#${id(name)})`;

  return (
    <div className={`class-bg sec-bg ${className}`.trim()} aria-hidden="true">
      <svg
        ref={rootRef}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={id("sky")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a9b9c6" />
            <stop offset=".55" stopColor="#d2dbe0" />
            <stop offset="1" stopColor="#efe9dc" />
          </linearGradient>
          <linearGradient id={id("roof")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#9a5443" />
            <stop offset="1" stopColor="#74392c" />
          </linearGradient>
          <linearGradient id={id("ground")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#74777b" />
            <stop offset=".5" stopColor="#585c61" />
            <stop offset="1" stopColor="#3b3e43" />
          </linearGradient>
          <linearGradient id={id("grass")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7c8f3d" />
            <stop offset="1" stopColor="#9aa653" />
          </linearGradient>
          <linearGradient id={id("green")} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#b6d146" />
            <stop offset=".6" stopColor="#a7c13b" />
            <stop offset="1" stopColor="#92ae2c" />
          </linearGradient>
          <linearGradient id={id("lawn")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8aa046" />
            <stop offset="1" stopColor="#6d8a38" />
          </linearGradient>
          <linearGradient id={id("water")} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a9b8b2" />
            <stop offset="1" stopColor="#6d8478" />
          </linearGradient>
          <linearGradient id={id("beam")} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff4b0" stopOpacity=".6" />
            <stop offset="1" stopColor="#fff4b0" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={id("recess")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1f1815" />
            <stop offset="1" stopColor="#3a2f2a" />
          </linearGradient>
          <linearGradient id={id("sheen")} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset=".5" stopColor="#fff" stopOpacity=".6" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={id("vignette")} cx=".5" cy=".42" r=".85">
            <stop offset=".6" stopColor="#16221c" stopOpacity="0" />
            <stop offset="1" stopColor="#16221c" stopOpacity=".38" />
          </radialGradient>
          <pattern id={id("lattice")} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <path d="M0 0H12M0 0V12" stroke="#8a6d2c" strokeWidth="1.6" fill="none" />
          </pattern>
          <pattern id={id("ornament")} width="22" height="22" patternUnits="userSpaceOnUse">
            <path d="M11 2L20 11L11 20L2 11Z" fill="none" stroke="#a7a35a" strokeWidth="2" />
            <circle cx="11" cy="11" r="2.4" fill="#a7a35a" />
          </pattern>
          <clipPath id={id("arch")}>
            <path d="M953 487V336A66 66 0 0 1 1085 318V487Z" />
          </clipPath>
          <clipPath id={id("logo")}>
            <circle r="34" />
          </clipPath>
        </defs>

        {/* ===== langit, awan, burung ===== */}
        <g className="cls-layer" style={layerStyle(-3)}>
          <rect x="-200" y="-200" width={W + 400} height="470" fill={ref("sky")} />
          {[
            { y: 150, s: 1, dur: 150, delay: -40 },
            { y: 235, s: 0.7, dur: 200, delay: -120 },
            { y: 95, s: 1.25, dur: 120, delay: -80 },
            { y: 300, s: 0.55, dur: 170, delay: -10 },
          ].map((c, i) => (
            <g key={i} className="sec-cloud" style={{ animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s` }}>
              <g transform={`translate(0 ${c.y}) scale(${c.s})`} fill="#fff" opacity=".6">
                <ellipse cx="0" cy="0" rx="120" ry="20" />
                <ellipse cx="-40" cy="-16" rx="62" ry="22" />
                <ellipse cx="34" cy="-22" rx="48" ry="24" />
              </g>
            </g>
          ))}
          {[
            { y: 190, dur: 52, delay: -8 },
            { y: 215, dur: 52, delay: -12 },
            { y: 150, dur: 64, delay: -30 },
          ].map((b, i) => (
            <g key={i} className="sec-bird" style={{ animationDuration: `${b.dur}s`, animationDelay: `${b.delay}s` }}>
              <g transform={`translate(0 ${b.y})`}>
                <path className="sec-wing" d="M-9 0Q-4.5-7 0 0Q4.5-7 9 0" fill="none" stroke="#3b4a52" strokeWidth="1.8" strokeLinecap="round" />
              </g>
            </g>
          ))}
        </g>

        {/* Seluruh gedung digeser ke atas: papan nama dan lambang jatuh di pita
            yang terlihat di atas kartu (di bawahnya tertutup kartu). */}
        <g transform="translate(0 -110)">

        {/* ===== hutan di cakrawala ===== */}
        <g className="cls-layer" style={layerStyle(3)}>
          <g className="sec-sway" style={{ animationDuration: "9s" }}>
            <path d={FOREST_FAR} fill="#8ea88b" />
          </g>
          <g className="sec-sway" style={{ animationDuration: "7s", animationDelay: "-2s" }}>
            <path d={FOREST_MID} fill="#5d7f4b" />
            <path d={FOREST_MID} fill="#3f5f33" opacity=".25" transform="translate(14 10)" />
          </g>
          <g className="sec-sway" style={{ animationDuration: "6s", animationDelay: "-4s" }}>
            <path d={FOREST_NEAR} fill="#41622f" />
            <path d={FOREST_NEAR} fill="#2f4a26" opacity=".35" transform="translate(-10 14)" />
          </g>
          <rect x="-200" y="470" width={W + 400} height="240" fill={ref("grass")} />
        </g>

        {/* Gedung diperbesar 1,2x dengan titik tetap di papan nama. */}
        <g transform="translate(1021 250) scale(1.2) translate(-1021 -250)">

        {/* ===== sayap putih di kanan ===== */}
        <g className="cls-layer" style={layerStyle(6)}>
          <rect x="1262" y="196" width="168" height="364" fill="#f1ede2" />
          <rect x="1404" y="196" width="26" height="364" fill="#d8d2c2" />
          {/* atap kecil di puncak sayap */}
          <polygon points="1268,194 1298,158 1396,158 1426,194" fill={ref("roof")} />
          <polygon points="1396,158 1426,194 1396,194" fill="#6b3226" opacity=".5" />
          <rect x="1254" y="190" width="184" height="18" fill="#6d4636" />
          <rect x="1254" y="190" width="184" height="3" fill="#9a6a55" />
          <rect x="1254" y="208" width="184" height="5" fill="#000" opacity=".14" />
          {/* pilaster cokelat di dua sisi */}
          <rect x="1262" y="208" width="8" height="352" fill="#6d4636" />
          <rect x="1422" y="208" width="8" height="352" fill="#6d4636" />
          {[262, 336, 410].map((y, row) => (
            <g key={y}>
              <rect x="1256" y={y - 16} width="182" height="7" fill="#8a5a46" />
              {[1292, 1350].map((x, k) => (
                <g key={x}>
                  {/* daun jendela berbingkai cokelat + krepyak samping */}
                  <rect x={x - 7} y={y - 2} width="5" height="48" fill="#8a5a46" />
                  <rect x={x + 38} y={y - 2} width="5" height="48" fill="#8a5a46" />
                  <rect x={x} y={y} width="38" height="44" fill="#5a6773" stroke="#e9e3d3" strokeWidth="3" />
                  <rect className="sec-win" x={x + 3} y={y + 3} width="32" height="38" fill="#9db1c2" style={{ animationDelay: `${-(row * 3 + k * 2)}s` }} />
                  <path d={`M${x + 19} ${y}V${y + 44}`} stroke="#e9e3d3" strokeWidth="2" />
                  {/* pagar balkon putih */}
                  <rect x={x - 8} y={y + 44} width="54" height="3" fill="#fff" />
                  <path d={`M${x - 6} ${y + 47}V${y + 58}M${x + 4} ${y + 47}V${y + 58}M${x + 14} ${y + 47}V${y + 58}M${x + 24} ${y + 47}V${y + 58}M${x + 34} ${y + 47}V${y + 58}M${x + 44} ${y + 47}V${y + 58}`} stroke="#fff" strokeWidth="1.6" opacity=".9" />
                  <rect x={x - 8} y={y + 58} width="54" height="3" fill="#fff" />
                </g>
              ))}
              {/* unit AC di dinding */}
              <rect x="1402" y={y + 14} width="16" height="10" rx="1.5" fill="#f7f7f2" stroke="#b9b5a6" strokeWidth="1" />
              <path d={`M1405 ${y + 19}H1415`} stroke="#b9b5a6" strokeWidth="1.2" />
            </g>
          ))}
          {/* kanopi sayap + pintu kaca */}
          <rect x="1256" y="466" width="190" height="26" fill="#5e3629" />
          <rect x="1256" y="466" width="190" height="4" fill="#8a5a45" />
          <rect x="1290" y="492" width="110" height="68" fill="#4b3326" />
          <rect x="1296" y="498" width="44" height="62" fill="#7f95a6" opacity=".8" />
          <rect x="1348" y="498" width="44" height="62" fill="#7f95a6" opacity=".8" />
          <path d="M1318 498V560M1370 498V560" stroke="#e9e3d3" strokeWidth="2" />
        </g>

        {/* ===== gedung utama ===== */}
        <g className="cls-layer" style={layerStyle(8)}>
          {/* atap limas */}
          <polygon points="400,184 514,34 1180,34 1292,184" fill={ref("roof")} />
          <polygon points="1180,34 1292,184 1180,184" fill="#6b3226" opacity=".5" />
          <path d="M600 34L560 184M660 34L630 184M720 34L700 184M780 34L770 184M840 34L840 184M900 34L910 184M960 34L980 184M1020 34L1050 184M1080 34L1120 184M1130 34L1170 184" stroke="#5a2a20" strokeWidth="2" opacity=".35" />
          <rect x="514" y="34" width="666" height="6" fill="#a05a47" opacity=".6" />
          {/* lisplang tebal + tonjolan penopang */}
          <polygon points="390,184 1302,184 1292,214 400,214" fill="#5b2f24" />
          <rect x="390" y="184" width="912" height="4" fill="#8a4c3b" />
          <rect x="396" y="196" width="900" height="2" fill="#f1ead3" opacity=".35" />
          <rect x="400" y="214" width="892" height="14" fill="#efe9d6" />
          {Array.from({ length: 62 }, (_, i) => (
            <rect key={i} x={404 + i * 14.4} y="214" width="6" height="8" fill="#4a251c" opacity=".75" />
          ))}
          <rect x="400" y="214" width="892" height="14" fill="#000" opacity=".1" />

          {/* dinding dasar */}
          <rect x="424" y="228" width="848" height="262" fill="#efe7cf" />

          {/* panel krem berukir */}
          <CreamPanel x={438} w={114} ornament={ref("ornament")} />
          <CreamPanel x={812} w={122} ornament={ref("ornament")} />
          <CreamPanel x={1112} w={93} ornament={ref("ornament")} />

          {/* panel hijau kiri: dua jendela lengkung */}
          <GreenPanel x={566} w={231} fill={ref("green")} />
          <ArchWin x={580} w={68} spring={330} lattice={ref("lattice")} />
          <ArchWin x={701} w={68} spring={330} lattice={ref("lattice")} />

          {/* panel hijau tengah: papan nama + lengkung besar + lambang */}
          <GreenPanel x={946} w={151} fill={ref("green")} />
          <rect x="950" y="231" width="143" height="30" rx="3" fill="#86a326" stroke="#f1ead3" strokeWidth="1.4" />
          <text x="1021" y="243" textAnchor="middle" fontSize="9" fontWeight="800" letterSpacing="2.4" fill="#fff" fontFamily="system-ui, sans-serif">REKTORAT</text>
          <text x="1021" y="257" textAnchor="middle" fontSize="15" fontWeight="900" letterSpacing="1.6" fill="#fff" fontFamily="system-ui, sans-serif">UNISKA MAB</text>
          <path d="M947 487V336A74 74 0 0 1 1095 336V487Z" fill="#f3ecd6" />
          <path d="M951 487V336A70 70 0 0 1 1091 336V487Z" fill="#a8812f" />
          <path d="M953 487V336A66 66 0 0 1 1085 336V487Z" fill="#d6b86c" />
          <path d="M953 487V336A66 66 0 0 1 1085 336V487Z" fill={ref("lattice")} opacity=".6" />
          <path d="M1019 270V487M953 400H1085M953 450H1085" stroke="#f3ecd6" strokeWidth="2.2" opacity=".85" />
          <g clipPath={ref("arch")}>
            <rect className="sec-sheen" x="940" y="240" width="46" height="260" fill={ref("sheen")} transform="skewX(-12)" />
          </g>
          {/* lambang: cincin radar berdenyut */}
          <g transform="translate(1019 346)">
            <circle className="sec-ping" r="38" fill="none" stroke="#fff" strokeWidth="3" />
            <circle r="35" fill="#fff" />
            <image
              href={logoUniska}
              x="-34"
              y="-34"
              width="68"
              height="68"
              clipPath={ref("logo")}
              preserveAspectRatio="xMidYMid slice"
            >
              <title>Lambang Universitas Islam Kalimantan Muhammad Arsyad Al Banjari</title>
            </image>
          </g>

          {/* panel hijau sempit kanan */}
          <GreenPanel x={1218} w={54} fill={ref("green")} />
          <ArchWin x={1226} w={14} spring={346} lattice={ref("lattice")} detail={false} />
          <ArchWin x={1248} w={14} spring={346} lattice={ref("lattice")} detail={false} />

          {/* tiang pemisah cokelat */}
          {[424, 552, 797, 934, 1097, 1205, 1264].map((x) => (
            <Column key={x} x={x} />
          ))}

          {/* kanopi: balok cokelat + pita ornamen krem + rumbai merah-putih */}
          <rect x="402" y="488" width="892" height="50" fill="#5e3629" />
          <rect x="402" y="488" width="892" height="5" fill="#8a5a45" />
          <rect x="402" y="498" width="892" height="18" fill="#efe7cf" />
          <rect x="402" y="498" width="892" height="18" fill={ref("ornament")} opacity=".6" />
          <rect x="402" y="496" width="892" height="2.5" fill="#c9ae63" />
          <rect x="402" y="515" width="892" height="2.5" fill="#c9ae63" />
          {Array.from({ length: 62 }, (_, i) => (
            <rect key={i} x={406 + i * 14.4} y="524" width="6" height="9" fill="#3f1f16" opacity=".7" />
          ))}

          {/* lantai dasar terbuka: area parkir di bawah gedung */}
          <rect x="438" y="538" width="834" height="64" fill={ref("recess")} />
          <rect x="985" y="548" width="64" height="54" fill="#6a4d3a" />
          <rect x="989" y="552" width="26" height="50" fill="#8fa6b8" opacity=".85" />
          <rect x="1019" y="552" width="26" height="50" fill="#8fa6b8" opacity=".85" />
          <path d="M1017 552V602" stroke="#e9e1cc" strokeWidth="3" />
          <Car x={540} y={600} s={0.62} color="#2d3033" roof="#1f2224" />
          <Car x={700} y={600} s={0.62} color="#b7babe" roof="#9a9ea3" />
          <Car x={820} y={600} s={0.62} color="#ebebe8" roof="#d3d3cf" />
          <Car x={1140} y={600} s={0.62} color="#8f949a" roof="#767b81" />
          <rect x="438" y="538" width="834" height="64" fill="#1f1815" opacity=".35" />
          {[462, 590, 760, 920, 1080, 1250].map((x) => (
            <g key={x}>
              <rect x={x} y="538" width="16" height="66" fill="#6b3f2f" />
              <rect x={x + 3} y="538" width="2" height="66" fill="#8a5a45" opacity=".7" />
              <rect x={x - 3} y="596" width="22" height="8" fill="#52301f" />
            </g>
          ))}

          {/* tiang merah-putih + tangga di sisi kiri (seperti foto) */}
          <rect x="404" y="548" width="5" height="54" fill="#f7f4ec" />
          {[552, 566, 580, 594].map((y) => (
            <rect key={y} x="404" y={y} width="5" height="7" fill="#d63a34" />
          ))}
          <polygon points="412,602 436,574 436,602" fill="#cfcac0" />
          <path d="M412 574L436 546M412 602L412 574" stroke="#e9e5d8" strokeWidth="2.5" fill="none" />
        </g>

        {/* ===== CCTV di kedua ujung lisplang: menyapu ke bawah ===== */}
        <g className="cls-layer" style={layerStyle(10)}>
          <g transform="translate(1290 226)">
            <path d="M0 -10V0H-12" stroke="#39424c" strokeWidth="4" fill="none" strokeLinecap="round" />
            <g transform="translate(-12 2)">
              <g className="sec-cctv sec-cctv-b">
                <polygon points="0,0 -170,120 -40,230" fill={ref("beam")} opacity=".55" />
                <rect x="-6" y="-7" width="26" height="13" rx="4" fill="#e7ebef" stroke="#7b8792" strokeWidth="1.4" />
                <circle className="sec-led" cx="16" cy="-1" r="2.3" fill="#ff4d43" style={{ animationDelay: "-.8s" }} />
              </g>
            </g>
          </g>
          <g transform="translate(420 226)">
            <path d="M0 -10V0H12" stroke="#39424c" strokeWidth="4" fill="none" strokeLinecap="round" />
            <g transform="translate(12 2)">
              <g className="sec-cctv">
                <polygon points="0,0 40,230 170,120" fill={ref("beam")} opacity=".55" />
                <rect x="-20" y="-7" width="26" height="13" rx="4" fill="#e7ebef" stroke="#7b8792" strokeWidth="1.4" />
                <circle className="sec-led" cx="-16" cy="-1" r="2.3" fill="#ff4d43" />
              </g>
            </g>
          </g>
        </g>

        </g>

        {/* ===== tanah, aspal parkir ===== */}
        <g className="cls-layer" style={layerStyle(12)}>
          <rect x="-200" y="672" width={W + 400} height="420" fill={ref("ground")} />
          <path d="M-200 672H1800" stroke="#9aa0a4" strokeWidth="3" opacity=".6" />
        </g>

        </g>

        {/* ===== area parkir rapi, taman (final y >= 600) ===== */}
        <g className="cls-layer" style={layerStyle(14)}>
          <ParkingRow y={652} s={0.7} x0={446} pitch={74} count={15} skip={[3, 9]} />
          <ParkingRow y={742} s={0.9} x0={450} pitch={88} count={13} skip={[2, 6]} />

          {/* jalur paving di antara parkir dan taman */}
          <rect x="-200" y="754" width={W + 400} height="30" fill="#8e9195" opacity=".7" />
          <path d="M-200 754H1800M-200 784H1800" stroke="#d8d4c6" strokeWidth="2" opacity=".5" />

          {/* taman */}
          <rect x="-200" y="784" width={W + 400} height="160" fill={ref("lawn")} />
          {[430, 1496].map((x, i) => (
            <g key={x}>
              <ellipse cx={x} cy="800" rx="30" ry="14" fill="#3f6b34" />
              <ellipse cx={x - 6} cy="794" rx="20" ry="11" fill="#4d7f3f" />
              <ellipse cx={x + 8 - i * 14} cy="797" rx="12" ry="7" fill="#5f9150" opacity=".7" />
            </g>
          ))}

          {/* pohon, pagar tanaman, dan petak bunga */}
          <Tree x={470} y={846} s={0.55} />
          <Tree x={1500} y={846} s={0.55} />
          {[0, 1].map((side) => (
            <g key={side}>
              {Array.from({ length: 7 }, (_, i) => {
                const x = side === 0 ? 640 + i * 38 : 1124 + i * 38;
                return <ellipse key={i} cx={x} cy={820} rx="22" ry="14" fill={i % 2 ? "#3f6b34" : "#4d7f3f"} />;
              })}
              {Array.from({ length: 7 }, (_, i) => {
                const x = side === 0 ? 640 + i * 38 : 1124 + i * 38;
                return <circle key={i} cx={x + (i % 2 ? 6 : -6)} cy={860 + (i % 3) * 6} r="4" fill={["#f2a9c1", "#f7d14c", "#ffffff"][(i + side) % 3]} />;
              })}
              <ellipse cx={side === 0 ? 770 : 1254} cy="866" rx="150" ry="22" fill="#6d8a38" opacity=".55" />
            </g>
          ))}
          {/* satpam berpatroli di jalur paving */}
          <g transform="translate(500 776)">
            <g className="sec-guard">
              <ellipse cx="0" cy="2" rx="9" ry="2.6" fill="#000" opacity=".28" />
              <g>
                <path className="sec-leg" d="M-2.2-14V-1" stroke="#222a36" strokeWidth="4.2" strokeLinecap="round" />
                <path className="sec-leg sec-leg-b" d="M2.2-14V-1" stroke="#2f3947" strokeWidth="4.2" strokeLinecap="round" />
                <rect x="-6" y="-30" width="12" height="17" rx="3.4" fill="#f2993a" />
                <rect x="-6" y="-24" width="12" height="2.6" fill="#fff6d6" />
                <path d="M-6-28L-9.4-18M6-28L9.4-18" stroke="#f2993a" strokeWidth="3.4" strokeLinecap="round" />
                <circle cx="0" cy="-35" r="4.6" fill="#dfb089" />
                <path d="M-5.2-36.4H5.2L5.2-39.4Q0-42.6-5.2-39.4Z" fill="#26364f" />
                <rect x="-6.6" y="-37" width="13.2" height="2" rx="1" fill="#1b2638" />
              </g>
            </g>
          </g>
        </g>

        <rect width={W} height={H} fill={ref("vignette")} />
      </svg>
    </div>
  );
}

export default SecurityBackground;
