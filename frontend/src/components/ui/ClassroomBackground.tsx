import { useEffect, useId, useRef } from "react";
import type { CSSProperties } from "react";

/**
 * Latar animasi RUANG KELAS untuk halaman pengaduan Akademik.
 *
 * Gaya dan cara kerjanya sama dengan UniskaBackground (landing page):
 * ilustrasi SVG datar di belakang konten, gerak lewat CSS (index.css, blok
 * ".cls-*"), dan parallax pointer lewat dua CSS variable di akar SVG tanpa
 * re-render React.
 *
 * Komposisinya meniru foto kelas sore: jendela berkorden vertikal yang
 * menyala keemasan, AC di atas jendela, barisan meja putih dengan rak terbuka
 * yang sedikit miring, kursi lipat hitam berkaki krom, dan lantai keramik
 * gelap. Sengaja tanpa orang, tas, atau kabel. Gambar memenuhi seluruh latar
 * (layar lebar maupun HP) karena ruangannya diteruskan ke kiri, kanan, dan
 * depan.
 *
 * Dipasang SEBELUM konten di dalam elemen ber-isolation (z-index -10).
 * Wadahnya memakai class ".class-bg" yang sama dengan latar kelas.
 */

const W = 1600;
const H = 900;

// ---- kamera ---------------------------------------------------------------
// Dunia: x kanan, y atas, z menjauh dari kamera (satuan meter). Kamera sedikit
// menoleh ke kiri (yaw): sisi kanan dinding jendela tampak lebih dekat.
const CAM = { x: 3.2, y: 1.5, z: 0 };
const YAW = (8 * Math.PI) / 180;
const COS = Math.cos(YAW);
const SIN = Math.sin(YAW);
const FOCAL = 880;
const CX = 1060;
const CY = 275;

type Pt = [number, number];

function view(x: number, y: number, z: number) {
  const dx = x - CAM.x;
  const dz = Math.max(z - CAM.z, 0.05);
  const xc = dx * COS + dz * SIN;
  const zc = Math.max(-dx * SIN + dz * COS, 0.05);
  return { sx: CX + (FOCAL * xc) / zc, sy: CY - (FOCAL * (y - CAM.y)) / zc, depth: zc };
}

function proj(x: number, y: number, z: number): Pt {
  const v = view(x, y, z);
  return [v.sx, v.sy];
}

function pts(points: Pt[]): string {
  return points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
}

interface Poly {
  points: string;
  fill: string;
}

// Susunan meja diputar terhadap dinding (seperti di foto, barisnya miring).
// Koordinat lokal (u sepanjang baris, v ke arah dalam) diubah ke dunia.
interface Layout {
  c: number;
  s: number;
  px: number;
  pz: number;
}

const ROOM_LAYOUT: Layout = { c: 1, s: 0, px: 0, pz: 0 };
const DESK_ANGLE = (22 * Math.PI) / 180;
const DESK_LAYOUT: Layout = { c: Math.cos(DESK_ANGLE), s: Math.sin(DESK_ANGLE), px: 3.0, pz: 4.3 };

function toWorld(l: Layout, u: number, v: number): Pt {
  return [l.px + u * l.c - v * l.s, l.pz + u * l.s + v * l.c];
}

// Balok: hanya sisi yang menghadap kamera yang digambar, urutan sisi ->
// depan -> atas supaya sisi atas menimpa dengan benar.
interface Faces {
  left?: string;
  right?: string;
  near?: string;
  top?: string;
}

function box(
  l: Layout,
  u0: number, y0: number, v0: number,
  u1: number, y1: number, v1: number,
  faces: Faces,
): Poly[] {
  const P = (u: number, y: number, v: number): Pt => {
    const [x, z] = toWorld(l, u, v);
    return proj(x, y, z);
  };
  // Sisi tampak bila normalnya menghadap kamera (uji di ruang dunia).
  const facing = (nx: number, nz: number, ny: number, u: number, y: number, v: number) => {
    const [x, z] = toWorld(l, u, v);
    return nx * (CAM.x - x) + ny * (CAM.y - y) + nz * (CAM.z - z) > 0;
  };
  const out: Poly[] = [];
  const mu = (u0 + u1) / 2;
  const mv = (v0 + v1) / 2;
  const my = (y0 + y1) / 2;
  if (faces.left && facing(-l.c, -l.s, 0, u0, my, mv)) {
    out.push({ points: pts([P(u0, y0, v0), P(u0, y0, v1), P(u0, y1, v1), P(u0, y1, v0)]), fill: faces.left });
  }
  if (faces.right && facing(l.c, l.s, 0, u1, my, mv)) {
    out.push({ points: pts([P(u1, y0, v0), P(u1, y0, v1), P(u1, y1, v1), P(u1, y1, v0)]), fill: faces.right });
  }
  if (faces.near && facing(l.s, -l.c, 0, mu, my, v0)) {
    out.push({ points: pts([P(u0, y0, v0), P(u1, y0, v0), P(u1, y1, v0), P(u0, y1, v0)]), fill: faces.near });
  }
  if (faces.top && CAM.y > y1) {
    out.push({ points: pts([P(u0, y1, v0), P(u1, y1, v0), P(u1, y1, v1), P(u0, y1, v1)]), fill: faces.top });
  }
  return out;
}

// ---- ruangan --------------------------------------------------------------
const ROOM = { x0: -1.5, x1: 8, wallZ: 7.5, ceilingY: 3.4 };

// Dua jendela di dinding belakang (kiri bawah AC, kanan lebih lebar).
const WINDOWS = [
  { x0: 0.2, x1: 2.9, y0: 0.95, y1: 2.7, slats: 15 },
  { x0: 3.9, x1: 7.0, y0: 0.95, y1: 2.7, slats: 17 },
];

// Meja: lima belas meja panjang tersusun sejajar, kursi terselip di depan.
const DESK = { w: 1.6, d: 0.55, h: 0.75, step: 1.64 };
const ROW_V = [-3.4, -1.8, -0.2, 1.4];
const COL_U = Array.from({ length: 9 }, (_, k) => -6.2 + k * DESK.step);

const INK = "rgba(70, 44, 22, 0.42)";
const CHROME = "#c9d0da";

function deskPolys(u0: number, v0: number): Poly[] {
  const L = DESK_LAYOUT;
  const { w, d, h } = DESK;
  const u1 = u0 + w;
  return [
    // dinding belakang meja (tampak dari dalam, gelap) + rak terbuka
    ...box(L, u0 + 0.04, 0.3, v0 + d - 0.03, u1 - 0.04, 0.7, v0 + d, { near: "#5e4733" }),
    ...box(L, u0 + 0.04, 0.2, v0 + 0.05, u1 - 0.04, 0.24, v0 + d - 0.03, { top: "#9a7e5c", near: "#563f2c" }),
    // panel samping
    ...box(L, u0, 0, v0, u0 + 0.04, h - 0.04, v0 + d, { left: "#b8a67f", right: "#d6c6a0", near: "#cdbd97" }),
    ...box(L, u1 - 0.04, 0, v0, u1, h - 0.04, v0 + d, { left: "#b8a67f", right: "#d6c6a0", near: "#cdbd97" }),
    // permukaan meja putih
    ...box(L, u0 - 0.02, h - 0.04, v0 - 0.02, u1 + 0.02, h, v0 + d + 0.02, {
      top: "#f6edd8",
      near: "#d3c39d",
      left: "#bcaa83",
      right: "#dccca6",
    }),
  ];
}

interface Chair {
  polys: Poly[];
  lines: [Pt, Pt][];
}

function chairParts(uc: number, v: number): Chair {
  const L = DESK_LAYOUT;
  const polys: Poly[] = [];
  const P = (u: number, y: number, vv: number): Pt => {
    const [x, z] = toWorld(L, u, vv);
    return proj(x, y, z);
  };
  // kaki krom
  for (const du of [-0.19, 0.19]) {
    for (const dv of [-0.18, 0.18]) {
      polys.push(...box(L, uc + du - 0.015, 0, v + dv - 0.015, uc + du + 0.015, 0.43, v + dv + 0.015, { left: CHROME, right: "#9fa8b6", near: "#b3bcc9" }));
    }
  }
  // dudukan
  polys.push(...box(L, uc - 0.21, 0.43, v - 0.2, uc + 0.21, 0.47, v + 0.2, { top: "#2a2a32", near: "#141418", left: "#17171b", right: "#17171b" }));
  // sandaran di sisi kamera (murid menghadap jendela): tiang, bantalan, rel atas
  for (const du of [-0.2, 0.2]) {
    polys.push(...box(L, uc + du - 0.015, 0.47, v - 0.21, uc + du + 0.015, 0.9, v - 0.17, { left: CHROME, right: "#9fa8b6", near: "#d6dce5" }));
  }
  polys.push(...box(L, uc - 0.19, 0.5, v - 0.22, uc + 0.19, 0.86, v - 0.17, { top: "#33333b", near: "#1d1d23", left: "#17171b", right: "#17171b" }));
  polys.push(...box(L, uc - 0.215, 0.86, v - 0.24, uc + 0.215, 0.9, v - 0.15, { top: "#f2f4f8", near: "#c3cad5", left: "#9fa8b6", right: "#9fa8b6" }));
  // silang penyangga kursi lipat
  const lines: [Pt, Pt][] = [
    [P(uc - 0.19, 0.05, v - 0.18), P(uc + 0.19, 0.4, v - 0.18)],
    [P(uc + 0.19, 0.05, v - 0.18), P(uc - 0.19, 0.4, v - 0.18)],
  ];
  return { polys, lines };
}

interface DeskGroup {
  key: string;
  depth: number;
  shadow: string;
  polys: Poly[];
  lines: [Pt, Pt][];
}

// Hanya meja yang seluruhnya berada di dalam ruangan dan di depan kamera.
function buildGroups(): DeskGroup[] {
  const L = DESK_LAYOUT;
  const groups: DeskGroup[] = [];
  for (const v0 of ROW_V) {
    for (const u0 of COL_U) {
      const corners = [
        toWorld(L, u0 - 0.1, v0 - 0.75),
        toWorld(L, u0 + DESK.w + 0.1, v0 - 0.75),
        toWorld(L, u0 + DESK.w + 0.1, v0 + DESK.d + 0.05),
        toWorld(L, u0 - 0.1, v0 + DESK.d + 0.05),
      ];
      const inside = corners.every(
        ([x, z]) => x > ROOM.x0 + 0.25 && x < ROOM.x1 - 0.25 && z > 1.3 && z < ROOM.wallZ - 0.45,
      );
      if (!inside) {
        continue;
      }
      const chair = chairParts(u0 + DESK.w / 2, v0 - 0.12);
      const [cx, cz] = toWorld(L, u0 + DESK.w / 2, v0 + DESK.d / 2);
      groups.push({
        key: `${u0}-${v0}`,
        depth: view(cx, 0, cz).depth,
        shadow: pts(corners.map(([x, z]) => proj(x, 0, z))),
        polys: [...deskPolys(u0, v0), ...chair.polys],
        lines: chair.lines,
      });
    }
  }
  // yang terjauh digambar dulu
  return groups.sort((a, b) => b.depth - a.depth);
}

const GROUPS = buildGroups();

// Garis keramik: sampel titik sepanjang garis, buang yang di belakang kamera.
function floorLine(from: [number, number], to: [number, number]): string {
  const steps = 24;
  const kept: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = from[0] + (to[0] - from[0]) * t;
    const z = from[1] + (to[1] - from[1]) * t;
    const v = view(x, 0, z);
    if (v.depth > 0.4) {
      kept.push(`${kept.length ? "L" : "M"}${v.sx.toFixed(1)} ${v.sy.toFixed(1)}`);
    }
  }
  return kept.join("");
}

const TILE = 0.6;
const TILE_PATH = (() => {
  const parts: string[] = [];
  for (let z = 1.2; z <= ROOM.wallZ + 0.01; z += TILE) {
    parts.push(floorLine([-4, z], [10, z]));
  }
  for (let x = -4.2; x <= 10; x += TILE) {
    parts.push(floorLine([x, 1.2], [x, ROOM.wallZ]));
  }
  return parts.join("");
})();

// Genangan cahaya matahari di lantai: bayangan jendela yang jatuh miring ke
// arah kamera (geser x dan z sebanding dengan tinggi).
const SUN = { dx: 0.28, dz: -1.5 };
function patchPoints(w: (typeof WINDOWS)[number]): string {
  const at = (x: number, y: number) => proj(x + y * SUN.dx, 0, ROOM.wallZ + y * SUN.dz);
  return pts([at(w.x0, w.y0), at(w.x1, w.y0), at(w.x1, w.y1), at(w.x0, w.y1)]);
}

// Debu melayang di berkas cahaya.
const MOTES = [
  { x: 330, y: 470, dx: 26, r: 2.6, dur: 9, delay: 0 },
  { x: 470, y: 560, dx: -18, r: 2, dur: 11, delay: -3 },
  { x: 610, y: 430, dx: 22, r: 3, dur: 10, delay: -6 },
  { x: 740, y: 520, dx: -24, r: 2, dur: 12, delay: -2 },
  { x: 860, y: 450, dx: 18, r: 2.4, dur: 9.5, delay: -7 },
  { x: 980, y: 560, dx: -16, r: 2.8, dur: 13, delay: -4 },
  { x: 1100, y: 480, dx: 24, r: 2, dur: 10.5, delay: -8 },
  { x: 1220, y: 420, dx: -20, r: 2.6, dur: 11.5, delay: -1 },
  { x: 1340, y: 540, dx: 16, r: 2.2, dur: 12, delay: -5 },
  { x: 1450, y: 460, dx: -14, r: 2.8, dur: 14, delay: -9 },
  { x: 400, y: 650, dx: 18, r: 2, dur: 12.5, delay: -3 },
  { x: 1000, y: 680, dx: -22, r: 1.8, dur: 11, delay: -10 },
];

function layerStyle(d: number): CSSProperties {
  return { "--d": d } as CSSProperties;
}

function ClassroomBackground({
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

    // Sama seperti UniskaBackground: layar sentuh dan reduced-motion tidak
    // mendapat parallax.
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

  const { x0, x1, wallZ, ceilingY } = ROOM;
  // Lantai (bidang y = 0, antara dinding depan wallZ dan dinding belakang 1.2).
  const floorPoly = pts([proj(x0, 0, wallZ), proj(x1, 0, wallZ), proj(x1, 0, 1.2), proj(x0, 0, 1.2)]);
  const wallQuad = pts([proj(x0, 0, wallZ), proj(x1, 0, wallZ), proj(x1, ceilingY, wallZ), proj(x0, ceilingY, wallZ)]);
  const leftWallQuad = pts([proj(x0, 0, wallZ), proj(x0, ceilingY, wallZ), proj(x0, ceilingY, 1.2), proj(x0, 0, 1.2)]);
  const rightWallQuad = pts([proj(x1, 0, wallZ), proj(x1, ceilingY, wallZ), proj(x1, ceilingY, 1.2), proj(x1, 0, 1.2)]);
  const ceilingQuad = pts([proj(x0, ceilingY, wallZ), proj(x1, ceilingY, wallZ), proj(x1, ceilingY, 1.2), proj(x0, ceilingY, 1.2)]);

  // Papan tulis putih di dinding kiri (bidang x = ROOM.x0).
  const wallL = (z: number, y: number): Pt => proj(x0 + 0.03, y, z);
  const board = { z0: 2.6, z1: 5.4, y0: 1.0, y1: 2.15 };
  const boardFrame = pts([wallL(board.z0 - 0.06, board.y0 - 0.06), wallL(board.z1 + 0.06, board.y0 - 0.06), wallL(board.z1 + 0.06, board.y1 + 0.06), wallL(board.z0 - 0.06, board.y1 + 0.06)]);
  const boardFace = pts([wallL(board.z0, board.y0), wallL(board.z1, board.y0), wallL(board.z1, board.y1), wallL(board.z0, board.y1)]);
  const boardTray = pts([wallL(board.z0, board.y0 - 0.06), wallL(board.z1, board.y0 - 0.06), wallL(board.z1, board.y0 - 0.1), wallL(board.z0, board.y0 - 0.1)]);
  // Coretan samar di papan (garis biru muda, bukan tulisan)
  const scribbles = [0.82, 0.62, 0.42].map((t, i) => {
    const y = board.y0 + (board.y1 - board.y0) * t;
    const zEnd = board.z0 + (board.z1 - board.z0) * (0.78 - i * 0.14);
    return pts([wallL(board.z0 + 0.25, y), wallL(zEnd, y)]);
  });

  // Jam dinding di antara dua jendela.
  const clockC = proj(3.4, 2.35, wallZ - 0.03);
  const clockR = (0.27 * FOCAL) / view(3.4, 2.35, wallZ).depth;

  // AC di atas jendela kiri.
  const ac = { x0: 0.1, x1: 1.45, y0: 2.78, y1: 3.2, z: wallZ - 0.2 };
  const acFront = pts([proj(ac.x0, ac.y0, ac.z), proj(ac.x1, ac.y0, ac.z), proj(ac.x1, ac.y1, ac.z), proj(ac.x0, ac.y1, ac.z)]);
  const acPolys = box(ROOM_LAYOUT, ac.x0, ac.y0, ac.z, ac.x1, ac.y1, wallZ, { near: "#f6f2e8", top: "#fffcf2", left: "#d9d3c2", right: "#e8e2d0" });
  const acSlit = pts([proj(ac.x0 + 0.08, ac.y0 + 0.06, ac.z), proj(ac.x1 - 0.08, ac.y0 + 0.06, ac.z), proj(ac.x1 - 0.08, ac.y0 + 0.13, ac.z), proj(ac.x0 + 0.08, ac.y0 + 0.13, ac.z)]);
  const led = proj(ac.x1 - 0.14, ac.y1 - 0.12, ac.z);
  const airX = [0.35, 0.78, 1.2].map((x) => proj(x, ac.y0 + 0.05, ac.z));

  return (
    <div className={`class-bg ${className}`.trim()} aria-hidden="true">
      <svg
        ref={rootRef}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={id("wall")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#efd197" />
            <stop offset=".5" stopColor="#f8e0ae" />
            <stop offset="1" stopColor="#d8a96b" />
          </linearGradient>
          <linearGradient id={id("floor")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b88a5c" />
            <stop offset=".4" stopColor="#8a5e3d" />
            <stop offset="1" stopColor="#3c2318" />
          </linearGradient>
          <linearGradient id={id("glass")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff3cf" />
            <stop offset=".6" stopColor="#ffd98f" />
            <stop offset="1" stopColor="#ffbf66" />
          </linearGradient>
          <radialGradient id={id("bloom")} cx=".5" cy=".5" r=".5">
            <stop offset="0" stopColor="#fff0c4" stopOpacity=".75" />
            <stop offset="1" stopColor="#fff0c4" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={id("vignette")} cx=".5" cy=".4" r=".8">
            <stop offset=".55" stopColor="#2a1408" stopOpacity="0" />
            <stop offset="1" stopColor="#2a1408" stopOpacity=".45" />
          </radialGradient>
          <clipPath id={id("floor-clip")}>
            <polygon points={floorPoly} />
          </clipPath>
        </defs>

        {/* ===== ruangan: langit-langit, dinding, jendela, AC ===== */}
        <g className="cls-layer" style={layerStyle(-5)}>
          <rect x="-200" y="-200" width={W + 400} height={H + 400} fill="#e6c88f" />
          <polygon points={ceilingQuad} fill="#c9a06a" />
          <polygon points={leftWallQuad} fill="#e0bd80" />
          <polygon points={rightWallQuad} fill="#d9b277" />
          <polygon points={wallQuad} fill={ref("wall")} />

          {/* cahaya jendela menyebar ke dinding */}
          {WINDOWS.map((w, i) => {
            const a = proj(w.x0, w.y1, wallZ);
            const b = proj(w.x1, w.y0, wallZ);
            return (
              <ellipse
                key={i}
                className="cls-bloom"
                cx={(a[0] + b[0]) / 2}
                cy={(a[1] + b[1]) / 2}
                rx={(b[0] - a[0]) * 0.8}
                ry={(b[1] - a[1]) * 0.75}
                fill={ref("bloom")}
              />
            );
          })}

          {WINDOWS.map((w, i) => {
            const quad: Pt[] = [proj(w.x0, w.y0, wallZ), proj(w.x1, w.y0, wallZ), proj(w.x1, w.y1, wallZ), proj(w.x0, w.y1, wallZ)];
            const slatW = (w.x1 - w.x0) / w.slats;
            const rail = pts([proj(w.x0 - 0.05, w.y1, wallZ - 0.02), proj(w.x1 + 0.05, w.y1, wallZ - 0.02), proj(w.x1 + 0.05, w.y1 + 0.09, wallZ - 0.02), proj(w.x0 - 0.05, w.y1 + 0.09, wallZ - 0.02)]);
            const sill = pts([proj(w.x0 - 0.1, w.y0, wallZ - 0.25), proj(w.x1 + 0.1, w.y0, wallZ - 0.25), proj(w.x1 + 0.1, w.y0 + 0.05, wallZ - 0.25), proj(w.x0 - 0.1, w.y0 + 0.05, wallZ - 0.25)]);
            return (
              <g key={i}>
                {/* kaca menyala keemasan di belakang korden */}
                <polygon className="cls-glass" points={pts(quad)} fill={ref("glass")} style={{ animationDelay: `${-i * 3}s` }} />

                {/* korden vertikal: balah krem dengan celah yang meneruskan cahaya */}
                <g className="cls-blinds" style={{ animationDelay: `${-i * 2.5}s` }}>
                  {Array.from({ length: w.slats }, (_, k) => {
                    const sx0 = w.x0 + k * slatW + slatW * 0.05;
                    const sx1 = w.x0 + (k + 1) * slatW - slatW * 0.05;
                    return (
                      <polygon
                        key={k}
                        points={pts([proj(sx0, w.y0 - 0.05, wallZ - 0.02), proj(sx1, w.y0 - 0.05, wallZ - 0.02), proj(sx1, w.y0 + 0.09, wallZ - 0.02), proj(sx0, w.y0 + 0.09, wallZ - 0.02)])}
                        fill={k % 2 ? "#fff3d2" : "#f4e0b4"}
                        opacity=".82"
                      />
                    );
                  })}
                </g>
                <polygon points={rail} fill="#b9a67c" />
                <polygon points={sill} fill="#d9c9a0" />
                <polygon points={pts(quad)} fill="none" stroke="#b79f70" strokeWidth="3" />
              </g>
            )})}

          {/* papan tulis di dinding kiri */}
          <polygon points={boardFrame} fill="#b9a27a" stroke={INK} strokeWidth="1" />
          <polygon points={boardFace} fill="#f7f6f0" />
          <path d={scribbles.join("")} fill="none" stroke="#8fb4e8" strokeOpacity=".6" strokeWidth="3" strokeLinecap="round" />
          <polygon points={boardTray} fill="#8a7a5a" />

          {/* jam dinding di antara dua jendela */}
          <circle cx={clockC[0]} cy={clockC[1]} r={clockR} fill="#fffaf0" stroke="#7a6542" strokeWidth="3" />
          <path
            d={`M${clockC[0]} ${clockC[1]}l${clockR * 0.3} ${-clockR * 0.05}M${clockC[0]} ${clockC[1]}l${-clockR * 0.05} ${-clockR * 0.55}`}
            stroke="#3b3326"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <g className="cls-second" style={{ transformOrigin: `${clockC[0]}px ${clockC[1]}px` } as CSSProperties}>
            <path d={`M${clockC[0]} ${clockC[1] + clockR * 0.15}V${clockC[1] - clockR * 0.78}`} stroke="#d64545" strokeWidth="1.6" strokeLinecap="round" />
          </g>
          <circle cx={clockC[0]} cy={clockC[1]} r="3" fill="#3b3326" />

          {/* AC */}
          {acPolys.map((p, i) => (
            <polygon key={i} points={p.points} fill={p.fill} stroke={INK} strokeWidth="1" />
          ))}
          <polygon points={acFront} fill="none" stroke={INK} strokeWidth="1" />
          <polygon points={acSlit} fill="#a9a595" />
          <circle className="cls-led" cx={led[0]} cy={led[1]} r="3.4" fill="#58d68d" />
          <g className="cls-air" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round">
            {airX.map(([ax, ay], i) => (
              <path key={i} d={`M${ax} ${ay + 6}c10 14-10 30 0 44s-10 28 0 42`} />
            ))}
          </g>
        </g>

        {/* ===== lantai + genangan cahaya ===== */}
        <g className="cls-layer" style={layerStyle(2)}>
          <polygon points={floorPoly} fill={ref("floor")} />
          <g clipPath={ref("floor-clip")}>
            <path d={TILE_PATH} fill="none" stroke="#2a150c" strokeOpacity=".3" strokeWidth="1.4" />
            {WINDOWS.map((w, i) => (
              <polygon
                key={i}
                className="cls-patch"
                points={patchPoints(w)}
                fill="#ffe3a3"
                style={{ animationDelay: `${-i * 3}s` }}
              />
            ))}
          </g>
        </g>

        {/* ===== meja dan kursi, tersusun rapi ===== */}
        <g className="cls-layer" style={layerStyle(7)}>
          {GROUPS.map((g) => (
            <g key={g.key}>
              <polygon points={g.shadow} fill="#1e0f07" opacity=".28" />
              {g.polys.map((p, i) => (
                <polygon key={i} points={p.points} fill={p.fill} stroke={INK} strokeWidth="0.8" strokeLinejoin="round" />
              ))}
              {g.lines.map(([a, b], i) => (
                <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={CHROME} strokeWidth="2" strokeLinecap="round" />
              ))}
            </g>
          ))}
        </g>

        {/* ===== debu melayang di berkas cahaya ===== */}
        <g className="cls-layer" style={layerStyle(14)}>
          {MOTES.map((m, i) => (
            <circle
              key={i}
              className="cls-mote"
              cx={m.x}
              cy={m.y}
              r={m.r}
              fill="#fff6d8"
              style={{
                "--dx": `${m.dx}px`,
                animationDuration: `${m.dur}s`,
                animationDelay: `${m.delay}s`,
              } as CSSProperties}
            />
          ))}
        </g>

        <rect width={W} height={H} fill={ref("vignette")} />
      </svg>
    </div>
  );
}

export default ClassroomBackground;
