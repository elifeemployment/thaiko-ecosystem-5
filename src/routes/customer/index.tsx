import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight,
  CheckCircle2,
  Columns2, 
  Flower2, 

  Moon, 
  Package,
  Ruler,
  Scissors, 
  Shirt,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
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

function TailorAvatar({
  variant,
}: {
  variant: "stitch" | "shop-stitch";
}) {
  const isStitch = variant === "stitch";
  return (
    <div className="relative shrink-0">
      <div className="flex size-16 items-center justify-center overflow-hidden rounded-full border border-primary/25 bg-background/80 shadow-sm ring-2 ring-primary/10 backdrop-blur-sm">
        <svg viewBox="0 0 64 64" className="size-15" aria-hidden="true">
          {/* Hair bun (മുടിക്കെട്ട്) */}
          <circle cx="32" cy="14" r="7" className="fill-foreground/85" />
          {/* Jasmine accent (മുല്ലപ്പൂവ്) */}
          <path
            d="M25.5 16.5c1.5-1.6 3.8-2.2 6.5-2.2s5 .6 6.5 2.2"
            className="fill-none stroke-background"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray="1.8 2.2"
          />

          {/* Shoulders / blouse & saree pallu */}
          <path
            d="M11 62c0-11 9.5-18.5 21-18.5S53 51 53 62"
            className={isStitch ? "fill-primary/85" : "fill-primary/70"}
          />
          {/* Saree border / diagonal drape */}
          <path
            d="M20 46.5c5 4.5 11.5 9.5 19 15.5h-9.5C23 56.5 18 52 15.5 49"
            className="fill-gold/55"
          />
          <path
            d="M22 45.5c5.5 4.5 12 10 19.5 16.5"
            className="fill-none stroke-gold"
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Neck */}
          <rect
            x="27.5"
            y="34"
            width="9"
            height="10"
            rx="4"
            className="fill-primary/25"
          />
          {/* Small bindi/earrings */}
          <circle cx="21" cy="28" r="1.5" className="fill-gold" />
          <circle cx="43" cy="28" r="1.5" className="fill-gold" />

          {/* Face */}
          <circle cx="32" cy="25.5" r="10.5" className="fill-primary/25" />
          {/* Hair framing */}
          <path
            d="M21.5 25c.5-7 5-11 10.5-11s10 4 10.5 11c-2.8-3.8-6.4-5.2-10.5-5.2S24.3 21.2 21.5 25z"
            className="fill-foreground/85"
          />
          {/* Bindi (പൊട്ട്) */}
          <circle cx="32" cy="22.5" r="1.1" className="fill-primary" />
          {/* Subtle smile */}
          <path
            d="M28.5 29.5c1 1.3 2.2 1.8 3.5 1.8s2.5-.5 3.5-1.8"
            className="fill-none stroke-foreground/65"
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Measuring tape draped over shoulders */}
          <path
            d="M23.5 43.5c-1.2 5.5-1.2 11-.2 16.5M40.5 43.5c1.2 5.5 1.2 11 .2 16.5"
            className="fill-none stroke-gold"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeDasharray="2.5 2"
          />
        </svg>
      </div>

      {/* Service corner badge */}
      <span
        className={
          isStitch
            ? "absolute -bottom-0.5 -right-0.5 flex size-6 items-center justify-center rounded-full border border-background bg-primary text-primary-foreground shadow-sm"
            : "absolute -bottom-0.5 -right-0.5 flex size-6 items-center justify-center rounded-full border border-background bg-foreground text-background shadow-sm"
        }
      >
        {isStitch ? (
          <Scissors className="size-3" aria-hidden="true" />
        ) : (
          <ShoppingBag className="size-3" aria-hidden="true" />
        )}
      </span>
    </div>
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
            {hasDiscount ? (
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


                  
            {/* Stitching Services */}
      <section className="relative overflow-hidden border-y border-border/60 bg-gradient-to-br from-primary/10 via-muted/40 to-accent/30">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 top-1/2 size-56 -translate-y-1/2 rounded-full bg-primary/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 top-1/2 size-56 -translate-y-1/2 rounded-full bg-gold/20 blur-3xl"
        />

        <div className="relative mx-auto max-w-6xl px-4 py-8">
          <h2 className="mb-4 text-xl font-bold tracking-tight sm:text-2xl">
            തയ്യൽ സേവനങ്ങൾ (Stitching Services)
          </h2>

          <div className="grid gap-3 md:grid-cols-2">
            {/* Stitch Your Own Fabric */}
            <div className="group flex items-center gap-4 rounded-2xl border border-background/60 bg-background/60 p-4 shadow-sm backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:bg-background/75 hover:shadow-md">
              <TailorAvatar variant="stitch" />
              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="truncate text-sm font-semibold text-foreground sm:text-base">
                  നിങ്ങളുടെ തുണി തയ്പ്പിക്കുക (Stitch Your Own Fabric)
                </h3>
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  Drop off your fabric and get custom stitching tailored to your
                  exact fit.
                </p>
                <div className="pt-1.5">
                  <Button asChild size="sm" className="h-8 rounded-full px-3.5 text-xs">
                    <Link to="/customer/stitching">
                      ബുക്ക് ചെയ്യുക (Book Now)
                      <ArrowRight className="ml-1.5 size-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>

            {/* Shop & Stitch */}
            <div className="group flex items-center gap-4 rounded-2xl border border-background/60 bg-background/60 p-4 shadow-sm backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:bg-background/75 hover:shadow-md">
              <TailorAvatar variant="shop-stitch" />
              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="truncate text-sm font-semibold text-foreground sm:text-base">
                  ഷോപ്പ് &amp; സ്റ്റിച്ച് (Shop &amp; Stitch)
                </h3>
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  Pick stitching-eligible outfits or fabrics and add tailoring
                  in your cart.
                </p>
                <div className="pt-1.5">
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="h-8 rounded-full border-primary/25 bg-background/70 px-3.5 text-xs hover:bg-primary/10"
                  >
                    <Link to="/customer/products" search={{ stitching: "yes" }}>
                      തയ്യൽ യോഗ്യമായവ (Browse Eligible)
                      <ArrowRight className="ml-1.5 size-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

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
      <section className="border-t border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="mb-8 text-center text-2xl font-bold tracking-tight">
            THAIKO എങ്ങനെ പ്രവർത്തിക്കുന്നു (How THAIKO Works)
          </h2>
          <div className="grid gap-6 sm:grid-cols-3">
            <div className="space-y-2 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <ShoppingBag className="size-6" />
              </div>
              <h3 className="font-semibold">1. തിരഞ്ഞെടുക്കുക (Choose)</h3>
              <p className="text-sm text-muted-foreground">
                Pick a ready outfit, stitching-eligible fabric, or book with
                your own cloth.
              </p>
            </div>
            <div className="space-y-2 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Ruler className="size-6" />
              </div>
              <h3 className="font-semibold">2. അളവുകൾ (Measurements)</h3>
              <p className="text-sm text-muted-foreground">
                Our tailors confirm your exact fit so every garment feels made
                just for you.
              </p>
            </div>
            <div className="space-y-2 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Truck className="size-6" />
              </div>
              <h3 className="font-semibold">3. ഡെലിവറി (Delivery)</h3>
              <p className="text-sm text-muted-foreground">
                Receive your finished order neatly pressed right at your door
                steps.
              </p>
            </div>
          </div>
          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <CheckCircle2 className="size-4 text-primary" />
            Trusted local tailoring • Transparent pricing • Easy order tracking
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}
