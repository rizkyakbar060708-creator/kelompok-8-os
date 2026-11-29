import type { ComplaintCategoryName } from "../services/complaintService";

// Tipe kategori sengaja diturunkan dari Complaint, sama seperti pola
// statusConfig.ts. Menambah kategori berarti menambah nilai enum backend dan
// keduanya di-sinkron lewat satu union ini.
export type ComplaintCategory = ComplaintCategoryName;

export interface CategoryConfig {
  label: string;
  // Chip tint di kartu kategori. Latar opak mengikuti pola CategoryBadge di
  // ComplaintCard (design.md §7.4): badge jangan memakai permukaan kaca.
  chipClassName: string;
  // Kelas tema kartu (cat-*) yang diterapkan pada kartu generik agar kartu
  // punya karakter visual per kategori sesuai mockup. Dipakai ComplaintCard.
  themeClassName: string;
  // Warna segmen chart. Properti SVG tidak bisa memakai kelas Tailwind, jadi
  // hex ditulis eksplisit dan diselaraskan dengan tint badge.
  chartColor: string;
}

export const CATEGORY_CONFIG: Record<ComplaintCategory, CategoryConfig> = {
  FASILITAS: {
    label: "Fasilitas",
    chipClassName: "bg-indigo-100 text-indigo-700",
    themeClassName: "cat-fasilitas",
    // Indigo dipilih juga karena sama dengan warna brand (btn-primary), jadi
    // kategori utama aplikasi mewakili identitas visualnya.
    chartColor: "#4f46e5",
  },
  AKADEMIK: {
    label: "Akademik",
    chipClassName: "bg-emerald-100 text-emerald-700",
    themeClassName: "cat-akademik",
    chartColor: "#059669",
  },
  KEAMANAN: {
    label: "Keamanan",
    chipClassName: "bg-amber-100 text-amber-700",
    themeClassName: "cat-keamanan",
    chartColor: "#d97706",
  },
};

export const CATEGORIES: readonly ComplaintCategory[] = [
  "KEAMANAN",
  "FASILITAS",
  "AKADEMIK",
];

// Slug route statis per kategori (/complaints/<slug>). Didefinisikan sengaja
// eksplisit per enum: petanya kelihatan, tanpa fungsi lowercase yang mudah
// salah ketik. Dipakai sidebar, redirect link lama, dan route generator.
// Route dinamis /complaints/:id sudah ada, jadi slug tidak pernah dibuat
// dinamis ":category" agar tidak bentrok.
export const CATEGORY_SLUGS: Record<ComplaintCategory, string> = {
  KEAMANAN: "keamanan",
  FASILITAS: "fasilitas",
  AKADEMIK: "akademik",
};

export const categoryPath = (category: ComplaintCategory): string =>
  `/complaints/${CATEGORY_SLUGS[category]}`;

// Beda dari CATEGORIES.includes: value "all" ikut lolos di sana, dan di sini
// guard memang khusus untuk nilai query string yang hanya boleh menerima
// kategori sungguhan.
export const isComplaintCategory = (
  value: string | null,
): value is ComplaintCategory =>
  value !== null && Object.hasOwn(CATEGORY_CONFIG, value);

export const categoryLabel = (category: ComplaintCategory): string =>
  CATEGORY_CONFIG[category].label;
