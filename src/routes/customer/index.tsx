import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight, 
  
  Columns2, 
  Flower2, 

  Moon, 
  Package,
  
  Scissors, 
  Shirt,
  ShoppingBag,
  Sparkles,
  Tag,

  type LucideIcon,
} from "lucide-react";

import { StorefrontShell } from "@/components/customer/storefront-shell";
import { PosterCarousel } from "@/components/customer/poster-carousel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { listCustomerCatalogue } from "@/lib/products/catalogue.functions";
import {
  formatINR,
  type CatalogueProduct,
  type ProductCategory,
} from "@/lib/products/types";

const HOW_THAIKO_STEPS = [
  {
    number: "01", 
    titleMl: "നിങ്ങളുടെ ഡിസൈൻ തിരഞ്ഞെടുക്കുക",
    titleEn: "Choose Your Design",
    description:
      "ഫാഷൻ ഡിസൈനർമാരും ടെയ്‌ലർമാരും പ്രസിദ്ധീകരിക്കുന്ന വിവിധ വസ്ത്ര മോഡലുകളിൽ നിന്ന് ഇഷ്ടമുള്ളത് തിരഞ്ഞെടുക്കാം. അല്ലെങ്കിൽ സ്വന്തം ഡിസൈൻ നിർദേശിക്കാം",
    imageUrl:
      "https://phtmrbtnbswxxbttbaeo.supabase.co/storage/v1/object/public/How%20THAIKO%20Works/01.jpeg",
    imageAlt: "Choosing an outfit design on THAIKO",
  },
  {
    number: "02",
    titleMl: "വീട്ടിലെത്തി അളവെടുക്കുന്നു",
    titleEn: "Home Measurement",
    description:
      "THAIKO staff visit the customer's home and take accurate body measurements.",
    imageUrl:
      "https://phtmrbtnbswxxbttbaeo.supabase.co/storage/v1/object/public/How%20THAIKO%20Works/02.webp",
    imageAlt: "THAIKO staff taking body measurements at home",
  },
  {
    number: "03",
    titleMl: "വിദഗ്ധ തയ്യൽ",
    titleEn: "Expert Stitching",
    description:
      "A selected THAIKO tailor from the customer's local area stitches the outfit according to the confirmed measurements and selected design.",
    imageUrl:
      "https://phtmrbtnbswxxbttbaeo.supabase.co/storage/v1/object/public/How%20THAIKO%20Works/03.jpg",
    imageAlt: "Local THAIKO tailor stitching a custom outfit",
  },
  {
    number: "04",
    titleMl: "വീട്ടുപടിക്കൽ ഡെലിവറി",
    titleEn: "Doorstep Delivery",
    description:
      "Once stitching is complete, the finished outfit is delivered to the customer's home.",
    imageUrl:
      "https://phtmrbtnbswxxbttbaeo.supabase.co/storage/v1/object/public/How%20THAIKO%20Works/04.webp",
    imageAlt: "Finished THAIKO outfit delivered to the doorstep",
  },
] as const;



export const Route = createFileRoute("/customer/")({
  head: () => ({
    meta: [
      { title: "THAIKO – Tailor on Your Door Steps" },
      {
        name: "description",
        content:
          "Shop curated Kerala fashion and book custom doorstep stitching with Thaiko.",
      },
      { property: "og:title", content: "THAIKO – Tailor on Your Door Steps" },
      {
        property: "og:description",
        content:
          "Shop fabrics and outfits, or book custom stitching delivered to your door.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CustomerStorefrontHome,
});

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  churidar: Sparkles,
  kurti: Flower2,
  blouse: Scissors,
  shirt: Shirt,
  pant: Columns2,
  nighty: Moon,
  others: Tag,
};

function getCategoryIcon(categoryId: string, nameEn: string): LucideIcon {
  return (
    CATEGORY_ICONS[categoryId.toLowerCase()] ??
    CATEGORY_ICONS[nameEn.trim().toLowerCase()] ??
    ShoppingBag
  );
}


function ProductMiniCard({ product }: { product: CatalogueProduct }) {
  const image = product.images[0];
  const hasDiscount =
    product.salePrice !== null && product.salePrice < product.price;

  return (
    <Link
      to="/customer/products/$productId"
      params={{ productId: product.id }}
      className="group block"
    >
      <Card className="h-full overflow-hidden rounded-2xl border-border transition-shadow hover:shadow-md">
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted">
          {image ? (
            <img
              src={image}
              alt={product.nameEn}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
              <Package className="size-10 opacity-40" />
            </div>
          )}
                   <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {!product.inStock ? (
              <Badge variant="destructive" className="text-xs">
                സ്റ്റോക്കില്ല (Out of Stock)
              </Badge>
            ) : hasDiscount ? (
              <Badge variant="default" className="text-xs">
                ഓഫർ (Offer)
              </Badge>
            ) : null}

            {product.stitchingEligible ? (
              <Badge variant="secondary" className="text-xs">
                <Scissors className="mr-1 size-3" />
                തയ്യൽ (Stitchable)
              </Badge>
            ) : null}
          </div>
        </div>
        <CardContent className="space-y-1.5 p-4">
          <p className="line-clamp-1 font-semibold text-foreground">
            {product.nameMl}
          </p>
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {product.nameEn}
          </p>
          <div className="flex items-baseline gap-2 pt-1">
            <span className="font-bold text-primary">
              {formatINR(hasDiscount ? product.salePrice! : product.price)}
            </span>
            {hasDiscount ? (
              <span className="text-xs text-muted-foreground line-through">
                {formatINR(product.price)}
              </span>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

interface CategoryShowcaseItem {
  category: ProductCategory;
  imageUrl: string | null;
  productCount: number;
}

function CategoryCard({
  category,
  imageUrl,
  productCount,
}: CategoryShowcaseItem) {
  const [imgFailed, setImgFailed] = useState(false);
  const Icon = getCategoryIcon(category.id, category.nameEn);
  const showImage = Boolean(imageUrl && !imgFailed);

  return (
    <Link
      to="/customer/products"
      search={{ category: category.id }}
      className="group relative block aspect-[4/5] w-[68vw] max-w-[260px] shrink-0 snap-start overflow-hidden rounded-2xl border border-border/70 bg-muted shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-auto sm:max-w-none"
    >
      {showImage ? (
        <img
          src={imageUrl ?? undefined}
          alt={`${category.nameMl} (${category.nameEn})`}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="size-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
        />
      ) : (
        <div className="flex size-full flex-col items-center justify-center bg-gradient-to-br from-primary/20 via-accent/40 to-secondary p-6 transition-transform duration-500 ease-out group-hover:scale-105">
          <span className="flex size-16 items-center justify-center rounded-2xl bg-background/80 text-primary shadow-sm backdrop-blur-sm">
            <Icon className="size-8" aria-hidden="true" />
          </span>
        </div>
      )}

      {/* Readability overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-foreground/85 via-foreground/40 to-transparent"
      />

      {/* Item count pill */}
      <span className="absolute right-3 top-3 rounded-full bg-background/85 px-2.5 py-0.5 text-[11px] font-medium text-foreground shadow-sm backdrop-blur-sm">
        {productCount} {productCount === 1 ? "item" : "items"}
      </span>

      {/* Category title */}
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 text-primary-foreground">
        <div className="min-w-0">
          <p className="truncate text-base font-bold leading-snug tracking-tight drop-shadow-sm">
            {category.nameMl}
          </p>
          <p className="truncate text-xs text-primary-foreground/85">
            {category.nameEn}
          </p>
        </div>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background/20 backdrop-blur-sm transition-transform duration-300 group-hover:translate-x-0.5 group-hover:bg-primary">
          <ArrowRight className="size-4" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

function CategoryCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="aspect-[4/5] w-[68vw] max-w-[260px] shrink-0 animate-pulse snap-start overflow-hidden rounded-2xl border border-border/60 bg-muted sm:w-auto sm:max-w-none"
    />
  );
}


function CustomerStorefrontHome() {
  const catalogueFn = useServerFn(listCustomerCatalogue);

  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [products, setProducts] = useState<CatalogueProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    catalogueFn()
      .then((res) => {
        if (!active) return;
        setCategories(res.categories);
        setProducts(res.products);
      })
      .catch(() => {
        if (!active) return;
        setCategories([]);
        setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [catalogueFn]);


  const categoryShowcase = useMemo<CategoryShowcaseItem[]>(() => {
    const counts = new Map<string, number>();
    const firstImages = new Map<string, string>();

    for (const p of products) {
      if (!p.categoryId) continue;
      counts.set(p.categoryId, (counts.get(p.categoryId) ?? 0) + 1);
      if (!firstImages.has(p.categoryId)) {
        const firstImg = p.images[0];
        if (firstImg) firstImages.set(p.categoryId, firstImg);
      }
    }

    return categories
      .filter((cat) => (counts.get(cat.id) ?? 0) > 0)
      .map((cat) => ({
        category: cat,
        imageUrl: firstImages.get(cat.id) ?? null,
        productCount: counts.get(cat.id) ?? 0,
      }));
  }, [categories, products]);

  
  const featuredProducts = useMemo(
    () => products.filter((p) => p.isFeatured).slice(0, 4),
    [products],
  );
  const newArrivals = useMemo(() => products.slice(0, 4), [products]);

  return (
    <StorefrontShell>
      {/* Posters managed from the admin panel */}
      <PosterCarousel />

      {/* Book Stitching */}
      <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8">
        <Link
          to="/customer/stitching"
          className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-3xl bg-linear-to-br from-primary via-primary/90 to-gold p-5 text-primary-foreground shadow-lg transition-transform hover:-translate-y-0.5 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:max-w-xl sm:p-6"
        >
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-background/20 backdrop-blur-sm">
            <Scissors className="size-7" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-lg font-bold leading-tight sm:text-xl">
              തയ്യൽ ബുക്ക് ചെയ്യുക
            </span>
            <span className="block text-sm font-medium opacity-90">Book Stitching</span>
            <span className="mt-1 block text-xs opacity-85 sm:text-sm">
              നിങ്ങളുടെ തുണിയിൽ വീട്ടുപടിക്കൽ തയ്യൽ (Doorstep stitching with your fabric)
            </span>
          </span>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-background text-primary transition-transform group-hover:translate-x-0.5">
            <ArrowRight className="size-5" aria-hidden="true" />
          </span>
        </Link>
      </section>

           {/* Shop by Category */}
      {loading || categoryShowcase.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
         <div className="mb-6 flex flex-col items-start gap-2 sm:mb-8 sm:flex-row sm:items-end sm:justify-between sm:gap-4">

            <div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                വിഭാഗങ്ങൾ (Shop by Category)
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                വസ്ത്ര വിഭാഗം അനുസരിച്ച് തിരഞ്ഞെടുക്കൂ (Browse styles by garment category)
              </p>
            </div>
           <Button asChild variant="ghost" size="sm" className="-ml-3 shrink-0 sm:ml-0">

              <Link to="/customer/products">
                എല്ലാം കാണുക (View All)
                <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
          </div>

          <div
            className="flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:pb-0 lg:grid-cols-4 xl:grid-cols-5"
            aria-label="Shop by Category"
          >
            {loading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <CategoryCardSkeleton key={i} />
                ))
              : categoryShowcase.map((item) => (
                  <CategoryCard key={item.category.id} {...item} />
                ))}
          </div>
        </section>
      ) : null}


                  
          
      {/* Featured Products */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              തിരഞ്ഞെടുത്തവ (Featured Products)
            </h2>
            <p className="text-sm text-muted-foreground">
              Handpicked favourites from the Thaiko catalogue
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to="/customer/products">
              എല്ലാം കാണുക (View All)
              <ArrowRight className="ml-1 size-4" />
            </Link>
          </Button>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="aspect-[4/5] animate-pulse rounded-2xl bg-muted"
              />
            ))}
          </div>
        ) : featuredProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductMiniCard key={product.id} product={product} />
            ))}
          </div>
        ) : newArrivals.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {newArrivals.map((product) => (
              <ProductMiniCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <Card className="rounded-2xl">
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              ഉൽപ്പന്നങ്ങൾ ഉടൻ എത്തുന്നതാണ് (Products will appear here soon).
            </CardContent>
          </Card>
        )}
      </section>

      {/* New Arrivals */}
      {featuredProducts.length > 0 && newArrivals.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 pb-12">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">
                പുതിയ ശേഖരം (New Arrivals)
              </h2>
              <p className="text-sm text-muted-foreground">
                Latest additions to our collection
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/customer/products" search={{ sort: "newest" }}>
                കൂടുതൽ (See More)
                <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {newArrivals.map((product) => (
              <ProductMiniCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : null}

           {/* How THAIKO Works */}
      <section className="border-t border-thaiko-gold/30 bg-thaiko-ivory">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-14">
          <div className="mb-8 text-center sm:mb-10">
            <h2 className="text-2xl font-bold tracking-tight text-thaiko-emerald sm:text-3xl">
              THAIKO എങ്ങനെ പ്രവർത്തിക്കുന്നു?
            </h2>
            <p className="mt-1 text-sm font-medium tracking-wide text-muted-foreground sm:text-base">
              How THAIKO Works
            </p>
            <div className="mx-auto mt-3 h-0.5 w-16 rounded-full bg-thaiko-gold" />
          </div>

          <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {HOW_THAIKO_STEPS.map((step) => (
              <article
                key={step.number}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-thaiko-gold/35 bg-card shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
                  <img
                    src={step.imageUrl}
                    alt={step.imageAlt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-center"
                  />
                  <span className="absolute left-3 top-3 inline-flex items-center rounded-full border border-thaiko-gold/60 bg-thaiko-emerald px-2.5 py-0.5 text-xs font-semibold tracking-wider text-thaiko-emerald-foreground shadow-sm">
                    {step.number}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-1.5 p-4">
                  <h3 className="text-sm font-bold leading-snug text-thaiko-emerald sm:text-base">
                    {step.number} – {step.titleMl}
                  </h3>
                  <p className="text-xs font-semibold uppercase tracking-wide text-thaiko-gold">
                    {step.titleEn}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {step.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

    </StorefrontShell>
  );
}
