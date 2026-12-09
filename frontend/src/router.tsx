import { lazy, Suspense, type ComponentType, type ReactNode } from "react";
import { createBrowserRouter } from "react-router-dom";

import { RequireAdmin } from "./components/auth/RequireAdmin";
import { RequireAuth } from "./components/auth/RequireAuth";
import { PageTitle, type TitleSource } from "./components/layout/PageTitle";
import { RootLayout } from "./components/layout/RootLayout";
import { Skeleton } from "./components/ui/Skeleton";
import { rateDetailTitle } from "./lib/pageTitle";
import { rateDetailLoader } from "./pages/rateDetailLoader";

// Every page is downloaded the first time it is opened, so the first visit doesn't load
// code (such as the chart library) that the current page doesn't use.
function lazyPage(load: () => Promise<ComponentType>) {
  return lazy(async () => ({ default: await load() }));
}

const AboutPage = lazyPage(() => import("./pages/AboutPage").then((m) => m.AboutPage));
const AdminPage = lazyPage(() => import("./pages/AdminPage").then((m) => m.AdminPage));
const AlertsPage = lazyPage(() => import("./pages/AlertsPage").then((m) => m.AlertsPage));
const ComparePage = lazyPage(() => import("./pages/ComparePage").then((m) => m.ComparePage));
const ConverterPage = lazyPage(() => import("./pages/ConverterPage").then((m) => m.ConverterPage));
const CurrenciesPage = lazyPage(() =>
  import("./pages/CurrenciesPage").then((m) => m.CurrenciesPage),
);
const DashboardPage = lazyPage(() => import("./pages/DashboardPage").then((m) => m.DashboardPage));
const HomePage = lazyPage(() => import("./pages/HomePage").then((m) => m.HomePage));
const LoginPage = lazyPage(() => import("./pages/LoginPage").then((m) => m.LoginPage));
const NotFoundPage = lazyPage(() => import("./pages/NotFoundPage").then((m) => m.NotFoundPage));
const NotificationsPage = lazyPage(() =>
  import("./pages/NotificationsPage").then((m) => m.NotificationsPage),
);
const RateDetailPage = lazyPage(() =>
  import("./pages/RateDetailPage").then((m) => m.RateDetailPage),
);
const SettingsPage = lazyPage(() => import("./pages/SettingsPage").then((m) => m.SettingsPage));

const pageSkeleton = <Skeleton className="h-96 w-full rounded-3xl" />;

/**
 * Sets the tab title and shows a skeleton in the page area while the page's code is
 * downloading. Without a title, the tab shows the home page title.
 */
function page(element: ReactNode, title?: TitleSource) {
  return (
    <>
      <PageTitle title={title} />
      <Suspense fallback={pageSkeleton}>{element}</Suspense>
    </>
  );
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    children: [
      { index: true, element: page(<HomePage />) },
      { path: "converter", element: page(<ConverterPage />, "Currency converter") },
      { path: "currencies", element: page(<CurrenciesPage />, "Currencies") },
      {
        path: "rates/:base",
        element: page(<RateDetailPage />, rateDetailTitle),
        // Starts fetching the page's data while its code downloads.
        loader: rateDetailLoader,
        // Shown on the first visit while the loader runs, the same as the code-loading skeleton.
        hydrateFallbackElement: pageSkeleton,
        // Only fetch early when the page is opened. Switching the source or the time range
        // is handled by the page's own queries, as before.
        shouldRevalidate: () => false,
      },
      { path: "compare", element: page(<ComparePage />, "Compare providers") },
      { path: "about", element: page(<AboutPage />, "About") },
      {
        path: "dashboard",
        element: page(
          <RequireAuth>
            <DashboardPage />
          </RequireAuth>,
          "Dashboard",
        ),
      },
      {
        path: "admin",
        element: page(
          <RequireAdmin>
            <AdminPage />
          </RequireAdmin>,
          "Admin panel",
        ),
      },
      {
        path: "alerts",
        element: page(
          <RequireAuth>
            <AlertsPage />
          </RequireAuth>,
          "Rate alerts",
        ),
      },
      {
        path: "notifications",
        element: page(
          <RequireAuth>
            <NotificationsPage />
          </RequireAuth>,
          "Notifications",
        ),
      },
      {
        path: "settings",
        element: page(
          <RequireAuth>
            <SettingsPage />
          </RequireAuth>,
          "Settings",
        ),
      },
      { path: "*", element: page(<NotFoundPage />, "Page not found") },
    ],
  },
  { path: "/login", element: page(<LoginPage />, "Sign in") },
]);
