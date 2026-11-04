import { createBrowserRouter } from "react-router-dom";

import { RootLayout } from "./components/layout/RootLayout";
import { ConverterPage } from "./pages/ConverterPage";
import { CurrenciesPage } from "./pages/CurrenciesPage";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { RateDetailPage } from "./pages/RateDetailPage";
import { LoginPage } from "./pages/LoginPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "converter", element: <ConverterPage /> },
      { path: "currencies", element: <CurrenciesPage /> },
      { path: "rates/:base", element: <RateDetailPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
  { path: "/login", element: <LoginPage /> },
]);
