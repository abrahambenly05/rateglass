import { lazy, Suspense, type ComponentType, type ReactNode } from "react";
import { createBrowserRouter } from "react-router-dom";

import { RequireAdmin } from "./components/auth/RequireAdmin";
import { RequireAuth } from "./components/auth/RequireAuth";
import { RootLayout } from "./components/layout/RootLayout";
import { Skeleton } from "./components/ui/Skeleton";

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

/** Shows a skeleton in the page area while the page's code is downloading.  */
function page(element: ReactNode) {
  return <Suspense fallback={<Skeleton className="h-96 w-full rounded-3xl" />}>{element}</Suspense>;
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    children: [
      { index: true, element: page(<HomePage />) },
      { path: "converter", element: page(<ConverterPage />) },
      { path: "currencies", element: page(<CurrenciesPage />) },
      { path: "rates/:base", element: page(<RateDetailPage />) },
      { path: "compare", element: page(<ComparePage />) },
      { path: "about", element: page(<AboutPage />) },
      {
        path: "dashboard",
        element: page(
          <RequireAuth>
            <DashboardPage />
          </RequireAuth>,
        ),
      },
      {
        path: "admin",
        element: page(
          <RequireAdmin>
            <AdminPage />
          </RequireAdmin>,
        ),
      },
      {
        path: "alerts",
        element: page(
          <RequireAuth>
            <AlertsPage />
          </RequireAuth>,
        ),
      },
      {
        path: "notifications",
        element: page(
          <RequireAuth>
            <NotificationsPage />
          </RequireAuth>,
        ),
      },
      {
        path: "settings",
        element: page(
          <RequireAuth>
            <SettingsPage />
          </RequireAuth>,
        ),
      },
      { path: "*", element: page(<NotFoundPage />) },
    ],
  },
  { path: "/login", element: page(<LoginPage />) },
]);
