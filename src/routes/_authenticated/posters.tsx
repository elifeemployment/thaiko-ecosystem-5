import { createFileRoute, redirect } from "@tanstack/react-router";
import { ChevronDown, ChevronUp, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useCallback, useEffect, useId, useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import { LoadError, PageHeader } from "@/components/page-header";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { bi } from "@/lib/bilingual";
import { pageMeta } from "@/lib/head";
import { uploadPosterImage } from "@/lib/image-file";
import { listAllPosters, POSTER_LINKS, posterLinkTarget, type HomePoster } from "@/lib/posters";
import { isAdminRole } from "@/lib/roles";

const NO_LINK = "none";

export const Route = createFileRoute("/_authenticated/posters")({
  beforeLoad: ({ context }) => {
    if (!isAdminRole(context.me.roles)) throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: pageMeta(
      "പോസ്റ്ററുകൾ (Posters) – THAIKO",
      "Manage the moving posters shown at the top of the Thaiko customer home page.",
    ),
  }),
  component: PostersPage,
});

function PostersPage() {
  const inputId = useId();
  const [posters, setPosters] = useState<HomePoster[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<HomePoster | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setPosters(await listAllPosters());
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const imageUrl = await uploadPosterImage(file);
      const nextOrder = posters.reduce((max, item) => Math.max(max, item.sortOrder), 0) + 1;
      const { error } = await supabase
        .from("home_posters")
        .insert({ image_url: imageUrl, sort_order: nextOrder });
      if (error) throw error;
      toast.success(bi("പോസ്റ്റർ ചേർത്തു", "Poster added"));
      await load();
    } catch {
      toast.error(bi("പോസ്റ്റർ ചേർക്കാൻ കഴിഞ്ഞില്ല", "Could not add the poster"));
    } finally {
      setUploading(false);
    }
  }

  async function update(
    poster: HomePoster,
    changes: { title?: string; link_url?: string | null; is_active?: boolean },
  ) {
    setBusyId(poster.id);
    const { error } = await supabase.from("home_posters").update(changes).eq("id", poster.id);
    setBusyId(null);
    if (error) {
      toast.error(bi("മാറ്റം സേവ് ചെയ്യാൻ കഴിഞ്ഞില്ല", "Could not save the change"));
      return;
    }
    await load();
  }

  async function move(position: number, direction: -1 | 1) {
    const current = posters[position];
    const other = posters[position + direction];
    if (!current || !other) return;
    const reordered = [...posters];
    reordered[position] = other;
    reordered[position + direction] = current;
    setBusyId(current.id);
    const results = await Promise.all(
      reordered.map((item, order) =>
        supabase.from("home_posters").update({ sort_order: order + 1 }).eq("id", item.id),
      ),
    );
    setBusyId(null);
    if (results.some((result) => result.error)) {
      toast.error(bi("ക്രമം മാറ്റാൻ കഴിഞ്ഞില്ല", "Could not change the order"));
    }
    await load();
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusyId(deleting.id);
    const { error } = await supabase.from("home_posters").delete().eq("id", deleting.id);
    setBusyId(null);
    setDeleting(null);
    if (error) {
      toast.error(bi("പോസ്റ്റർ നീക്കാൻ കഴിഞ്ഞില്ല", "Could not delete the poster"));
      return;
    }
    toast.success(bi("പോസ്റ്റർ നീക്കി", "Poster deleted"));
    await load();
  }

  return (
    <div>
      <PageHeader
        title="പോസ്റ്ററുകൾ (Posters)"
        subtitle="ഉപഭോക്തൃ ഹോം പേജിന്റെ മുകളിൽ നീങ്ങുന്ന പോസ്റ്ററുകൾ (Moving posters on the customer home page)"
        action={
          <Button asChild disabled={uploading}>
            <label htmlFor={inputId} className="cursor-pointer">
              {uploading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ImagePlus className="size-4" />
              )}
              പോസ്റ്റർ ചേർക്കുക (Add Poster)
            </label>
          </Button>
        }
      />
      <input
        id={inputId}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="പോസ്റ്റർ ചിത്രം (Poster image)"
        disabled={uploading}
        onChange={handleFile}
      />

      <p className="mb-4 rounded-xl border bg-card p-3 text-sm text-muted-foreground">
        വീതിയുള്ള ചിത്രം ഉപയോഗിക്കുക — 1600 × 900 ആണ് ഏറ്റവും നല്ലത്. (Use a wide image — 1600 × 900
        works best.)
      </p>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : failed ? (
        <LoadError onRetry={() => void load()} />
      ) : posters.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card p-8 text-center">
          <p className="font-semibold text-foreground">പോസ്റ്ററുകൾ ഒന്നും ഇല്ല</p>
          <p className="text-sm text-muted-foreground">
            No posters yet. Add one and it will appear on the customer home page.
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {posters.map((poster, position) => (
            <PosterCard
              key={poster.id}
              poster={poster}
              busy={busyId === poster.id}
              isFirst={position === 0}
              isLast={position === posters.length - 1}
              onUp={() => void move(position, -1)}
              onDown={() => void move(position, 1)}
              onTitle={(title) => void update(poster, { title })}
              onLink={(link) => void update(poster, { link_url: link })}
              onActive={(active) => void update(poster, { is_active: active })}
              onDelete={() => setDeleting(poster)}
            />
          ))}
        </ul>
      )}

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>പോസ്റ്റർ നീക്കണോ? (Delete this poster?)</AlertDialogTitle>
            <AlertDialogDescription>
              ഇത് ഹോം പേജിൽ നിന്ന് സ്ഥിരമായി നീക്കും. (It will be removed from the home page for
              good.)
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>വേണ്ട (Cancel)</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmDelete()}>
              നീക്കുക (Delete)
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function PosterCard({
  poster,
  busy,
  isFirst,
  isLast,
  onUp,
  onDown,
  onTitle,
  onLink,
  onActive,
  onDelete,
}: {
  poster: HomePoster;
  busy: boolean;
  isFirst: boolean;
  isLast: boolean;
  onUp: () => void;
  onDown: () => void;
  onTitle: (title: string) => void;
  onLink: (link: string | null) => void;
  onActive: (active: boolean) => void;
  onDelete: () => void;
}) {
  const titleId = useId();
  const linkId = useId();
  const activeId = useId();
  const [title, setTitle] = useState(poster.title);

  useEffect(() => {
    setTitle(poster.title);
  }, [poster.title]);

  return (
    <li className="overflow-hidden rounded-2xl border bg-card">
      <div className="relative aspect-[16/9] bg-muted">
        <img
          src={poster.imageUrl}
          alt={poster.title || "Poster"}
          loading="lazy"
          className={poster.isActive ? "size-full object-cover" : "size-full object-cover opacity-45"}
        />
        {!poster.isActive ? (
          <span className="absolute top-2 left-2 rounded-full bg-background/90 px-2.5 py-1 text-xs font-semibold text-foreground">
            മറച്ചിരിക്കുന്നു (Hidden)
          </span>
        ) : null}
      </div>

      <div className="grid gap-3 p-4">
        <div className="grid gap-1.5">
          <Label htmlFor={titleId}>പേര് (Title)</Label>
          <Input
            id={titleId}
            value={title}
            maxLength={120}
            placeholder="ഉദാ: ഓണം ഓഫർ (e.g. Onam Offer)"
            onChange={(event) => setTitle(event.target.value)}
            onBlur={() => {
              const next = title.trim();
              if (next !== poster.title) onTitle(next);
            }}
          />
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={linkId}>അമർത്തുമ്പോൾ തുറക്കേണ്ട പേജ് (Opens when tapped)</Label>
          <Select
            value={posterLinkTarget(poster.linkUrl) ?? NO_LINK}
            onValueChange={(value) => onLink(value === NO_LINK ? null : value)}
          >
            <SelectTrigger id={linkId}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_LINK}>ഒന്നുമില്ല (Nothing)</SelectItem>
              {POSTER_LINKS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {bi(item.ml, item.en)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <Switch
              id={activeId}
              checked={poster.isActive}
              disabled={busy}
              onCheckedChange={onActive}
            />
            <Label htmlFor={activeId} className="truncate">
              കാണിക്കുക (Show)
            </Label>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              disabled={busy || isFirst}
              onClick={onUp}
              aria-label="മുകളിലേക്ക് (Move up)"
            >
              <ChevronUp className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              disabled={busy || isLast}
              onClick={onDown}
              aria-label="താഴേക്ക് (Move down)"
            >
              <ChevronDown className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              disabled={busy}
              onClick={onDelete}
              aria-label="പോസ്റ്റർ നീക്കുക (Delete poster)"
            >
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </div>
        </div>
      </div>
    </li>
  );
}
