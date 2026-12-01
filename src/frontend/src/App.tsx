import { AuthenticatedApp } from "@/components/InternetIdentity";
import HomePage from "@/pages/HomePage";
import SheetPage from "@/pages/SheetPage";
import {
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";

const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: HomePage,
});

const sheetRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sheet/$id",
  component: SheetPage,
});

const routeTree = rootRoute.addChildren([homeRoute, sheetRoute]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return (
    <AuthenticatedApp
      title="ഉമ്മച്ചി വെബ്"
      description="Sign in with Internet Identity to open your private daily ledger. / നിങ്ങളുടെ സ്വകാര്യ ലെഡ്ജർ തുറക്കാൻ സൈൻ ഇൻ ചെയ്യുക."
      className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-warm-glow px-6 text-center text-foreground"
      buttonClassName="h-14 rounded-full bg-primary px-8 text-lg font-semibold text-primary-foreground shadow-elevated transition-smooth hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
    >
      <RouterProvider router={router} />
    </AuthenticatedApp>
  );
}
