import { Outlet, useLocation } from "react-router-dom";
import { lazy, Suspense } from "react";
import Header from "./Header";
import PrivateRouteSEO from "../SEO/PrivateRouteSEO";

// Lazy load Footer & FloatingWhatsAppCTA — below the fold / deferred
const Footer = lazy(() => import("./Footer"));
const FloatingWhatsAppCTA = lazy(() => import("../Common/FloatingWhatsAppCTA"));

export default function Layout() {
  const location = useLocation();
  const isChatPage =
    location.pathname.includes("/chat") ||
    location.pathname.includes("/admin/order/");

  return (
    <>
      <PrivateRouteSEO pathname={location.pathname} />
      {!isChatPage && <Header />}
      <main>
        <Outlet />
      </main>
      {!isChatPage && (
        <Suspense fallback={null}>
          <FloatingWhatsAppCTA />
          <Footer />
        </Suspense>
      )}
    </>
  );
}
