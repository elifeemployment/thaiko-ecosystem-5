import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";

import {
  LayoutDashboard,
  LogOut,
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
          <Button
            variant="outline"
            size="sm"
            onClick={handleSignOut}
            aria-label="ലോഗൗട്ട് (Sign out)"
          >
            <LogOut className="size-4" /> ലോഗൗട്ട്
          </Button>
        </header>

        <main className="mx-auto w-full max-w-4xl px-4 pt-5 pb-28 md:px-8 md:pt-8 md:pb-10">
          <Outlet />
        </main>
      </div>

      {/* Phone bottom menu */}
      {items.length > 1 ? (
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-20 flex overflow-x-auto overscroll-x-contain border-t bg-card [scrollbar-width:none] md:hidden"
        >
          {items.map(({ to, icon: Icon, ml }) => (
            <Link
              key={to}
              to={to}
              className="flex min-w-20 flex-1 shrink-0 flex-col items-center gap-1 px-3 py-2.5 text-xs font-medium whitespace-nowrap text-muted-foreground"
              activeProps={{ className: "text-primary" }}
            >
              <Icon className="size-6 shrink-0" />
              {ml}
            </Link>
          ))}
        </nav>
      ) : null}
    </div>
  );
}
