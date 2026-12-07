import { Outlet, ScrollRestoration } from "react-router-dom";

import { Footer } from "./Footer";
import { Navbar } from "./Navbar";

export function RootLayout() {
  return (
    <>
      {/* The navbar and the page area fill at least one screen, so the footer always starts
          below the fold. Pages load their code and data after the first paint, and a visible
          footer would jump down as the page grows (a layout shift). */}
      <div className="flex min-h-svh flex-col">
        <Navbar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
          <Outlet />
        </main>
      </div>
      <Footer />
      <ScrollRestoration />
    </>
  );
}
