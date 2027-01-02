import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import { listActivePosters, posterLinkTarget, type HomePoster } from "@/lib/posters";
import { cn } from "@/lib/utils";

const SLIDE_MS = 4500;
const FRAME = "aspect-[16/9] w-full sm:aspect-[21/9]";

function PosterImage({ poster, first }: { poster: HomePoster; first: boolean }) {
  return (
    <img
      src={poster.imageUrl}
      alt={poster.title || "THAIKO poster"}
      width={1600}
      height={900}
      fetchPriority={first ? "high" : "low"}
      decoding="async"
      className="size-full object-cover"
    />
  );
}

export function PosterCarousel() {
  const [posters, setPosters] = useState<HomePoster[]>([]);
  const [loading, setLoading] = useState(true);
  const [api, setApi] = useState<CarouselApi>();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    let active = true;
    listActivePosters()
      .then((rows) => {
        if (active) setPosters(rows);
      })
      .catch(() => {
        if (active) setPosters([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Decided after mount: the visitor's motion setting is only known in the browser.
  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setIndex(api.selectedScrollSnap());
    onSelect();
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api]);

  const many = posters.length > 1;

  useEffect(() => {
    if (!api || !playing || !many) return;
    const id = setInterval(() => api.scrollNext(), SLIDE_MS);
    return () => clearInterval(id);
  }, [api, playing, many]);

  if (loading) {
    return (
      <section className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 sm:pt-6" aria-hidden="true">
        <div className={cn(FRAME, "animate-pulse rounded-3xl bg-muted")} />
      </section>
    );
  }

  if (posters.length === 0) return null;

  return (
    <section
      className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 sm:pt-6"
      aria-label="പോസ്റ്ററുകൾ (Posters)"
    >
      <div className="relative overflow-hidden rounded-3xl border border-border bg-muted shadow-sm">
        <Carousel setApi={setApi} opts={{ loop: many }}>
          <CarouselContent className="-ml-0">
            {posters.map((poster, position) => {
              const target = posterLinkTarget(poster.linkUrl);
              return (
                <CarouselItem key={poster.id} className="pl-0">
                  <div className={FRAME}>
                    {target ? (
                      <Link to={target} className="block size-full">
                        <PosterImage poster={poster} first={position === 0} />
                      </Link>
                    ) : (
                      <PosterImage poster={poster} first={position === 0} />
                    )}
                  </div>
                </CarouselItem>
              );
            })}
          </CarouselContent>
        </Carousel>

        {many ? (
          <>
            <button
              type="button"
              onClick={() => api?.scrollPrev()}
              aria-label="മുമ്പത്തെ പോസ്റ്റർ (Previous poster)"
              className="absolute top-1/2 left-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-background/85 text-foreground shadow-sm backdrop-blur-sm"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => api?.scrollNext()}
              aria-label="അടുത്ത പോസ്റ്റർ (Next poster)"
              className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-background/85 text-foreground shadow-sm backdrop-blur-sm"
            >
              <ChevronRight className="size-5" />
            </button>

            <div className="absolute inset-x-0 bottom-2 flex items-center justify-center gap-2">
              <div className="flex items-center gap-1.5 rounded-full bg-background/85 px-2.5 py-1.5 shadow-sm backdrop-blur-sm">
                {posters.map((poster, position) => (
                  <button
                    key={poster.id}
                    type="button"
                    onClick={() => api?.scrollTo(position)}
                    aria-label={`പോസ്റ്റർ ${position + 1} (Poster ${position + 1})`}
                    aria-current={position === index ? "true" : undefined}
                    className={cn(
                      "h-2 rounded-full transition-all",
                      position === index ? "w-5 bg-primary" : "w-2 bg-foreground/30",
                    )}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPlaying((value) => !value)}
                aria-label={
                  playing ? "പോസ്റ്ററുകൾ നിർത്തുക (Pause posters)" : "പോസ്റ്ററുകൾ തുടരുക (Play posters)"
                }
                className="flex size-7 items-center justify-center rounded-full bg-background/85 text-foreground shadow-sm backdrop-blur-sm"
              >
                {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
              </button>
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
