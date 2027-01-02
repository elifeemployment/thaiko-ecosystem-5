import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";

import {
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  MapPin,
  Ruler,
  Shirt,
  ShoppingBag,
  Tags,
  UserRound,
  Users,
  ClipboardList,
  Scissors,
} from "lucide-react";


import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { canManageGarmentModels, canViewGarmentModels } from "@/lib/garment-models";
import { resetGarmentModels } from "@/lib/garment-store";
import { meQuery } from "@/lib/queries";
import {
  canManageCustomers,
  canManageProducts,
  canManageOrders,
  canRecordMeasurements,
  isAdminRole,
  primaryRole,
  ROLE_LABELS,
  type AppRole,
  canManageStitching,
    canViewExpertDashboard,
  canViewTailorDashboard,

} from "@/lib/roles";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const me = await context.queryClient.ensureQueryData(
      meQuery(data.user.id, data.user.email ?? ""),
    );
    return { me };
  },
  component: AuthenticatedLayout,
});

const NAV: {
  to:
    | "/dashboard"
    | "/models"
    | "/customers"
    | "/measurements"
    | "/categories"
    | "/staff"
    | "/products"
    | "/orders"
    | "/stitching/bookings"
    | "/locations"
    | "/posters"
      | "/expert/stitching"
    | "/tailor/stitching"

  icon: typeof LayoutDashboard;
  ml: string;
  en: string;
  visibleTo: (roles: readonly AppRole[]) => boolean;
}[] = [
  { to: "/dashboard", icon: LayoutDashboard, ml: "ഡാഷ്ബോർഡ്", en: "Dashboard", visibleTo: () => true },
  { to: "/models", icon: Shirt, ml: "മോഡലുകൾ", en: "Garment Models", visibleTo: canViewGarmentModels },
  { to: "/customers", icon: UserRound, ml: "ഉപഭോക്താക്കൾ", en: "Customers", visibleTo: canManageCustomers },
  {
    to: "/stitching/bookings",
    icon: Scissors,
    ml: "തയ്യൽ ബുക്കിംഗ്",
    en: "Stitching Management",
    visibleTo: canManageStitching,
  },

  
  {
    to: "/measurements",
    icon: Ruler,
    ml: "അളവുകൾ",
    en: "Measurements",
    visibleTo: canRecordMeasurements,
  },
  { to: "/categories", icon: Tags, ml: "വിഭാഗങ്ങൾ", en: "Categories", visibleTo: canManageGarmentModels },
  { to: "/staff", icon: Users, ml: "ജീവനക്കാർ", en: "Staff", visibleTo: isAdminRole },
  { to: "/locations", icon: MapPin, ml: "സ്ഥലങ്ങൾ", en: "Locations", visibleTo: isAdminRole },
    {
    to: "/products",
    icon: ShoppingBag,
    ml: "ഉൽപ്പന്നങ്ങൾ",
    en: "Products",
    visibleTo: canManageProducts,
  },
  { to: "/posters", icon: Images, ml: "പോസ്റ്ററുകൾ", en: "Posters", visibleTo: isAdminRole },
  {
  to: "/orders",
  icon: ClipboardList,
  ml: "ഓർഡറുകൾ",
  en: "Orders",
  visibleTo: canManageOrders,
},

  {
    to: "/expert/stitching",
    icon: Ruler,
    ml: "അളവെടുപ്പ് ചുമതലകൾ",
    en: "Measurement Tasks",
    visibleTo: canViewExpertDashboard,
  },
  {
    to: "/tailor/stitching",
    icon: Scissors,
    ml: "തയ്യൽ ജോലികൾ",
    en: "Tailor Jobs",
    visibleTo: canViewTailorDashboard,
  },

  
];

function AuthenticatedLayout() {
  const { me } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const role = primaryRole(me.roles);
  const items = NAV.filter((item) => item.visibleTo(me.roles));
  const [menuOpen, setMenuOpen] = useState(false);

  // Update handleSignOut
  async function handleSignOut() {
    // Leave the signed-in pages first, then drop cached data. Cancelling
    // queries while those pages are still mounted rejects their pending
    // loads with CancelledError and blanks the screen.
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error("Sign out failed", error);
    }
    await navigate({ to: "/auth", replace: true });
    resetGarmentModels();
    queryClient.clear();
  }


  return (
    <div className="min-h-screen bg-background md:grid md:grid-cols-[16rem_minmax(0,1fr)]">
      {/* Desktop side menu */}
      <aside className="hidden border-r bg-card md:flex md:min-h-screen md:flex-col md:p-5">
        <Brand />
        <nav aria-label="Main" className="mt-8 flex flex-1 flex-col gap-1">
          {items.map(({ to, icon: Icon, ml, en }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              activeProps={{
                className:
                  "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
              }}
            >
              <Icon className="size-5 shrink-0" />
              <span className="min-w-0 leading-tight">
                <span className="block font-semibold">{ml}</span>
                <span className="block text-xs opacity-75">{en}</span>
              </span>
            </Link>
          ))}
        </nav>
        <div className="border-t pt-4">
          <p className="truncate font-semibold text-foreground">{me.fullName || me.email}</p>
          <p className="text-xs text-muted-foreground">{role ? ROLE_LABELS[role].ml : "—"}</p>
          <Button variant="outline" className="mt-3 w-full" onClick={handleSignOut}>
            <LogOut className="size-4" /> ലോഗൗട്ട് (Sign out)
          </Button>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Phone top bar */}
        <header className="sticky top-0 z-20 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b bg-card/95 px-4 py-3 backdrop-blur-sm md:hidden">
          <Brand />
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" aria-label="മെനു (Menu)">
                <Menu className="size-5" /> മെനു
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="flex w-[85vw] max-w-xs flex-col gap-0 p-0">
              <SheetHeader className="border-b p-4 pr-12 text-left">
                <SheetTitle className="truncate">{me.fullName || me.email}</SheetTitle>
                <SheetDescription>{role ? ROLE_LABELS[role].ml : "—"}</SheetDescription>
              </SheetHeader>
              <nav aria-label="Main" className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
                {items.map(({ to, icon: Icon, ml, en }) => (
                  <Link
                    key={to}
                    to={to}
                    onClick={() => setMenuOpen(false)}
                    className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl px-3 py-3 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                    activeProps={{
                      className:
                        "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
                    }}
                  >
                    <Icon className="size-5 shrink-0" />
                    <span className="min-w-0 leading-tight">
                      <span className="block font-semibold">{ml}</span>
                      <span className="block text-xs opacity-75">{en}</span>
                    </span>
                  </Link>
                ))}
              </nav>
              <div className="border-t p-3">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setMenuOpen(false);
                    void handleSignOut();
                  }}
                >
                  <LogOut className="size-4" /> ലോഗൗട്ട് (Sign out)
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </header>

        <main className="mx-auto w-full max-w-4xl px-4 pt-5 pb-10 md:px-8 md:pt-8 md:pb-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
