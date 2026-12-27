// Your projects for the WORK page.
// To add images: put files in /public/work/ and set `image: "/work/your-file.jpg"`.
// To link a tile: set `url`. A page on this site ("/work/your-project") opens in place;
// an outside address ("https://...") opens in a new tab.
// For animation or video: set `video: "/work/your-file.mp4"` (it plays silently on a loop).
//   Keep `image` too if you like: it shows while the video loads.
// Until a project has an image or video, a black placeholder box is shown in its place.
//
// Layout: a regular grid of equal 16:9 tiles (3 per row, 2 on phones),
// in the order listed below. Each tile shows its number, title and label over the image on hover.

export const categories = ["CREATIVE DIRECTION, BRANDING", "3D AND SPATIAL DESIGN", "GRAPHIC DESIGN", "MOTION DESIGN", "FILM", "OTHER"] as const;
export type Category = (typeof categories)[number];

export type Project = {
  slug: string;
  title: string;
  category: Category;
  /** Extra filter categories the tile also appears under (e.g. a project spanning two disciplines). */
  alsoIn?: Category[];
  /** Optional wording shown under the title instead of the category (the filter still uses `category`). */
  label?: string;
  year: string;
  image?: string;
  /** Optional crop position for the tile preview (CSS object-position), e.g. "50% 80%" to show more of the bottom. */
  objectPosition?: string;
  video?: string;
  /** "silver" mutes the preview to a metallic, low-saturation look until hover. */
  tone?: "silver";
  /** Brightness of the silver version (default 0.88). Raise it for dark previews so the set looks even. */
  lift?: number;
  url?: string;
};

// True if a tile belongs to a filter category (its main category or one of alsoIn).
export const inCategory = (project: Project, category: Category) => project.category === category || (project.alsoIn?.includes(category) ?? false);

export const projects: Project[] = [
  { slug: "dusk-til-dawn", title: "DUSK ‘TIL DAWN", category: "CREATIVE DIRECTION, BRANDING", label: "VISUAL DIRECTION, BRANDING, PACKAGING", year: "2026", image: "/work/dusk-til-dawn/tile-preview.jpg", url: "/work/dusk-til-dawn" },
  { slug: "in-the-dark", title: "IN THE DARK", category: "CREATIVE DIRECTION, BRANDING", alsoIn: ["3D AND SPATIAL DESIGN"], label: "CREATIVE DIRECTION, 3D SPATIAL DESIGN, LIGHTING DESIGN", year: "2024", image: "/work/in-the-dark/p1.jpg", url: "/work/in-the-dark" },
  { slug: "produce-r", title: "PRODUCE.R", category: "CREATIVE DIRECTION, BRANDING", label: "CREATIVE DIRECTION, BRANDING, CAMPAIGN, PRODUCT DESIGN", year: "2024–NOW", image: "/work/produce-r/preview.jpg", url: "/work/produce-r" },
  { slug: "soft-and-hard", title: "SOFT AND HARD", category: "GRAPHIC DESIGN", label: "TYPEFACE DESIGN", year: "2026", image: "/work/soft-and-hard/posters.jpg", tone: "silver", lift: 1.4, url: "/work/soft-and-hard" },
  { slug: "glitch-technology-festival", title: "GLITCH TECHNOLOGY FESTIVAL", category: "CREATIVE DIRECTION, BRANDING", label: "VISUAL DIRECTION, BRANDING, PRODUCT DESIGN", year: "2026", image: "/work/glitch/p03-preview.jpg", tone: "silver", url: "/work/glitch-technology-festival" },
  { slug: "partial-wholes", title: "PARTIAL WHOLES", category: "3D AND SPATIAL DESIGN", label: "ARCHITECTURE DESIGN", year: "2026", image: "/work/partial-wholes/p01.jpg", tone: "silver", lift: 1.1, objectPosition: "50% 80%", url: "/work/partial-wholes" },
  { slug: "apartment-design", title: "APARTMENT DESIGN", category: "3D AND SPATIAL DESIGN", label: "ARCHITECTURE DESIGN", year: "2023", image: "/work/apartment-design/street-view-1.jpg", tone: "silver", lift: 1.05, url: "/work/apartment-design" },
  { slug: "catskill-museum", title: "CATSKILL MUSEUM", category: "3D AND SPATIAL DESIGN", label: "ARCHITECTURE DESIGN", year: "2022", image: "/work/catskill-museum/interior-1.jpg", tone: "silver", lift: 1.9, url: "/work/catskill-museum" },
  { slug: "alphabet-collection", title: "ALPHABET COLLECTION", category: "GRAPHIC DESIGN", label: "GRAPHIC DESIGN, EXPERIMENTAL", year: "2026", image: "/work/alphabet-collection/preview.jpg", tone: "silver", lift: 1.3, url: "/work/alphabet-collection" },
  { slug: "but-i-am-so-blue", title: "BUT I AM SO BLUE", category: "MOTION DESIGN", label: "MOTION DESIGN", year: "2025", image: "/work/but-i-am-so-blue/cover.jpg", tone: "silver", lift: 1.9, url: "/work/but-i-am-so-blue" },
  { slug: "pixel-tower", title: "PIXEL TOWER", category: "3D AND SPATIAL DESIGN", label: "ARCHITECTURE DESIGN", year: "2024", image: "/work/pixel-tower/view-render.jpg", tone: "silver", lift: 1.25, objectPosition: "50% 70%", url: "/work/pixel-tower" },
  { slug: "psa-suicide-prevention", title: "PSA SUICIDE PREVENTION", category: "MOTION DESIGN", label: "MOTION DESIGN", year: "2025", image: "/work/psa-suicide-prevention/cover.jpg", tone: "silver", lift: 1.6, url: "/work/psa-suicide-prevention" },
];
