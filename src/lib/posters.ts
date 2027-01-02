import { supabase } from "@/integrations/supabase/client";

export interface HomePoster {
  id: string;
  imageUrl: string;
  title: string;
  linkUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}

/** Pages a poster may open when tapped. */
export const POSTER_LINKS = [
  { value: "/customer/products", ml: "ഉൽപ്പന്നങ്ങൾ", en: "Products" },
  { value: "/customer/stitching", ml: "തയ്യൽ ബുക്കിംഗ്", en: "Book Stitching" },
] as const;

export type PosterLinkTarget = (typeof POSTER_LINKS)[number]["value"];

/** The page a stored poster link opens, or null when it opens nothing. */
export function posterLinkTarget(link: string | null | undefined): PosterLinkTarget | null {
  return POSTER_LINKS.find((item) => item.value === link)?.value ?? null;
}

const COLUMNS = "id, image_url, title, link_url, sort_order, is_active";

interface PosterRow {
  id: string;
  image_url: string;
  title: string;
  link_url: string | null;
  sort_order: number;
  is_active: boolean;
}

function toPoster(row: PosterRow): HomePoster {
  return {
    id: row.id,
    imageUrl: row.image_url,
    title: row.title,
    linkUrl: row.link_url,
    sortOrder: row.sort_order,
    isActive: row.is_active,
  };
}

/** Posters shown to customers: only the ones switched on, in their set order. */
export async function listActivePosters(): Promise<HomePoster[]> {
  const { data, error } = await supabase
    .from("home_posters")
    .select(COLUMNS)
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []).map(toPoster);
}

/** Every poster, hidden ones included (admins only, enforced by the database). */
export async function listAllPosters(): Promise<HomePoster[]> {
  const { data, error } = await supabase
    .from("home_posters")
    .select(COLUMNS)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []).map(toPoster);
}
