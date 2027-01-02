import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Package, Scissors, Search, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { StorefrontShell } from "@/components/customer/storefront-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  addToCart,
  countCartItems,
  loadCart,
  saveCart,
} from "@/lib/cart/store";
import { listCustomerCatalogue } from "@/lib/products/catalogue.functions";
import {
  formatINR,
  type CatalogueProduct,
  type ProductCategory,
} from "@/lib/products/types";

const productsSearchSchema = z.object({
  q: z.string().optional().catch(undefined),
  category: z.string().optional().catch(undefined),
  sort: z
    .enum(["featured", "newest", "price_asc", "price_desc"])
    .optional()
    .catch(undefined),
  stitching: z.enum(["yes"]).optional().catch(undefined),
});

export const Route = createFileRoute("/customer/products")({
  validateSearch: (search) => productsSearchSchema.parse(search),
  head: () => ({
    meta: [
      { title: "Shop Products – THAIKO" },
      {
        name: "description",
        content:
          "Browse curated Kerala fabrics and outfits with optional custom stitching.",
      },
      { property: "og:title", content: "Shop Products – THAIKO" },
      {
        property: "og:description",
        content: "Search, filter, and shop Thaiko products online.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CustomerProductsPage,
});

function effectivePrice(p: CatalogueProduct): number {
  return p.salePrice !== null && p.salePrice < p.price ? p.salePrice : p.price;
}

function CustomerProductsPage() {
  const navigate = useNavigate();
  const searchParams = Route.useSearch();
  const catalogueFn = useServerFn(listCustomerCatalogue);

  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [products, setProducts] = useState<CatalogueProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);

  const query = searchParams.q ?? "";
  const category = searchParams.category ?? "all";
  const sort = searchParams.sort ?? "featured";
  const stitchingOnly = searchParams.stitching === "yes";

  useEffect(() => {
    setCartCount(countCartItems(loadCart()));
    let active = true;
    catalogueFn()
      .then((res) => {
        if (!active) return;
        setCategories(res.categories);
        setProducts(res.products);
      })
      .catch(() => {
        if (!active) return;
        toast.error("ഉൽപ്പന്നങ്ങൾ ലോഡ് ചെയ്യാനായില്ല (Failed to load products)");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [catalogueFn]);

  function updateSearch(patch: Partial<z.infer<typeof productsSearchSchema>>) {
    void navigate({
      to: "/customer/products",
      search: (prev) => ({
        ...prev,
        ...patch,
      }),
      replace: true,
    });
  }

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((product) => {
      if (category !== "all" && product.categoryId !== category) return false;
      if (stitchingOnly && !product.stitchingEligible) return false;
      if (!q) return true;
      return (
        product.nameMl.toLowerCase().includes(q) ||
        product.nameEn.toLowerCase().includes(q) ||
        product.sku.toLowerCase().includes(q) ||
        (product.categoryNameMl ?? "").toLowerCase().includes(q) ||
        (product.categoryNameEn ?? "").toLowerCase().includes(q)
      );
    });

    if (sort === "price_asc") {
      return [...list].sort((a, b) => effectivePrice(a) - effectivePrice(b));
    }
    if (sort === "price_desc") {
      return [...list].sort((a, b) => effectivePrice(b) - effectivePrice(a));
    }
    if (sort === "featured") {
      return [...list].sort(
        (a, b) => Number(b.isFeatured) - Number(a.isFeatured),
      );
    }
    return list;
  }, [products, category, stitchingOnly, query, sort]);

  function handleQuickAdd(product: CatalogueProduct) {
    if (!product.inStock) {
      toast.error("സ്റ്റോക്ക് ലഭ്യമല്ല (Out of stock)");
      return;
    }
    const next = addToCart(loadCart(), product.id, 1, false);
    saveCart(next);
    setCartCount(countCartItems(next));
    window.dispatchEvent(new Event("thk-cart-updated"));
    toast.success("കാർട്ടിലേക്ക് ചേർത്തു (Added to cart)");
  }

  return (
    <StorefrontShell cartCountOverride={cartCount}>
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            ഉൽപ്പന്നങ്ങൾ (Shop Products)
          </h1>
          <p className="text-sm text-muted-foreground">
            {filteredProducts.length} ഉൽപ്പന്നങ്ങൾ ({filteredProducts.length} items)
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
       
            <div className="grid gap-3 md:grid-cols-[1fr_200px_220px]">

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) =>
                  updateSearch({ q: e.target.value || undefined })
                }
                placeholder="തിരയുക (Search name, SKU, category)..."
                className="pl-9"
              />
            </div>

            <Select
              value={category}
              onValueChange={(val) =>
                updateSearch({ category: val === "all" ? undefined : val })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">എല്ലാം (All Categories)</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.nameMl} · {cat.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={sort}
              onValueChange={(val) =>
                updateSearch({
                  sort:
                    val === "featured"
                      ? undefined
                      : (val as "newest" | "price_asc" | "price_desc"),
                })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="featured">തിരഞ്ഞെടുത്തവ (Featured)</SelectItem>
                <SelectItem value="newest">പുതിയവ (Newest)</SelectItem>
                <SelectItem value="price_asc">വില: കുറഞ്ഞത് (Price Low–High)</SelectItem>
                <SelectItem value="price_desc">വില: കൂടിയത് (Price High–Low)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <Checkbox
                id="stitching-filter"
                checked={stitchingOnly}
                onCheckedChange={(checked) =>
                  updateSearch({ stitching: checked === true ? "yes" : undefined })
                }
              />
              <Label
                htmlFor="stitching-filter"
                className="flex cursor-pointer items-center gap-1.5 text-sm"
              >
                <Scissors className="size-3.5 text-primary" />
                തയ്യൽ യോഗ്യമായവ മാത്രം (Stitching-eligible only)
              </Label>
            </div>

            {query || category !== "all" || stitchingOnly || sort !== "featured" ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  void navigate({ to: "/customer/products", search: {} })
                }
              >
                ഫിൽട്ടർ നീക്കുക (Clear filters)
              </Button>
            ) : null}
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div
                key={n}
                className="aspect-[4/5] animate-pulse rounded-2xl bg-muted"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <Card className="rounded-2xl">
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              ഈ ഫിൽട്ടറിന് ഉൽപ്പന്നങ്ങൾ ലഭ്യമല്ല (No matching products found).
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {filteredProducts.map((product) => {
              const image = product.images[0];
              const hasDiscount =
                product.salePrice !== null && product.salePrice < product.price;

              return (
                <Card
                  key={product.id}
                  className="flex h-full flex-col overflow-hidden rounded-2xl border-border"
                >
                  <Link
                    to="/customer/products/$productId"
                    params={{ productId: product.id }}
                    className="group relative aspect-[4/5] w-full overflow-hidden bg-muted"
                  >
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
                    <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1">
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
                          തയ്യൽ
                        </Badge>
                      ) : null}
                    </div>
                  </Link>

                  <CardContent className="flex-1 space-y-1 p-3.5">
                    <Link
                      to="/customer/products/$productId"
                      params={{ productId: product.id }}
                      className="block hover:text-primary"
                    >
                      <p className="line-clamp-1 text-sm font-semibold">
                        {product.nameMl}
                      </p>
                      <p className="line-clamp-1 text-xs text-muted-foreground">
                        {product.nameEn}
                      </p>
                    </Link>

                    <div className="flex items-baseline gap-2 pt-1">
                      <span className="font-bold text-primary">
                        {formatINR(effectivePrice(product))}
                      </span>
                      {hasDiscount ? (
                        <span className="text-xs text-muted-foreground line-through">
                          {formatINR(product.price)}
                        </span>
                      ) : null}
                    </div>

                    {product.stitchingEligible && product.stitchingPrice > 0 ? (
                      <p className="text-xs text-muted-foreground">
                        + തയ്യൽ (Stitching): {formatINR(product.stitchingPrice)}
                      </p>
                    ) : null}
                  </CardContent>

                  <CardFooter className="p-3.5 pt-0">
                    <Button
                      size="sm"
                      className="w-full"
                      disabled={!product.inStock}
                      onClick={() => handleQuickAdd(product)}
                    >
                      <ShoppingCart className="mr-1.5 size-4" />
                      {product.inStock
                        ? "കാർട്ടിലേക്ക് (Add)"
                        : "സ്റ്റോക്കില്ല (Sold Out)"}
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </StorefrontShell>
  );
}
