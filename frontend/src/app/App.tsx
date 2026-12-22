import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Route, Routes, useLocation, useNavigate, type Location } from "react-router";
import gsap from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import HomePage from "../pages/home/HomePage";
import Nav from "../components/layout/Nav";
import PrivacyPage from "../pages/privacy/PrivacyPage";
import ContactPage from "../pages/contact/ContactPage";
import GalleryPage from "../pages/gallery/GalleryPage";
import LoginPage from "../pages/login/LoginPage";
import BoothPage from "../pages/booth/BoothPage";
import AdminPage from "../pages/admin/AdminPage";
import MyStripsPage from "../pages/my-strips/MyStripsPage";
import SharePage from "../pages/share/SharePage";
import RequireAuth from "../features/auth/RequireAuth";
import "./Transition.css";

gsap.registerPlugin(ScrollToPlugin);

const prefersReducedMotion = (): boolean =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Path without a trailing slash, so "/privacy/" and "/privacy" match the same page.
// "/" stays "/" (only trailing slashes are removed, and never past the root).
const normalizePath = (pathname: string): string => pathname.replace(/\/+$/, "") || "/";
const currentPath = (): string => normalizePath(window.location.pathname);

// Smoothly scroll to the element with this hash id. "#top" (or an unknown id) goes to the top.
function scrollToHash(hash: string): void {
  const id = decodeURIComponent(hash.replace(/^#/, ""));
  const target = id && id !== "top" ? document.getElementById(id) : null;
  const y = target ? target.getBoundingClientRect().top + window.scrollY : 0;

  gsap.to(window, {
    duration: prefersReducedMotion() ? 0 : 1.1,
    ease: "power2.inOut",
    scrollTo: { y, autoKill: true },
  });
}

export default function App() {
  const location = useLocation();
  const routerNavigate = useNavigate();

  // Ang page na nakikita. Nagbabago lang ito kapag natakpan na ng curtain ang screen,
  // kaya hindi agad lumilipat ang page pagbago ng URL.
  const [shown, setShown] = useState<Location>(location);
  const shownPath = useRef(location.pathname);
  const seenKey = useRef(location.key);

  const curtainRef = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  // Cover the screen, swap the page, then reveal the new one.
  // The page swap runs in flushSync so the new page is rendered while the curtain covers the screen.
  const swapPage = useCallback((change: () => void): void => {
    const curtain = curtainRef.current;
    if (!curtain || busy.current) return;
    if (prefersReducedMotion()) {
      change();
      window.scrollTo(0, 0);
      return;
    }

    busy.current = true;
    gsap
      .timeline({ onComplete: () => (busy.current = false) })
      .fromTo(
        curtain,
        { yPercent: 100 },
        { yPercent: 0, duration: 0.55, ease: "power3.inOut" }
      )
      .add(() => {
        flushSync(change);
        window.scrollTo(0, 0);
      })
      .to(curtain, { yPercent: -100, duration: 0.6, ease: "power3.inOut", delay: 0.1 })
      .set(curtain, { yPercent: 100 });
  }, []);

  // Bawat pagbago ng URL (link, back, forward): kung ibang page, may curtain; kung hash lang, mag-scroll.
  useEffect(() => {
    if (location.key === seenKey.current) return;
    seenKey.current = location.key;

    if (location.pathname !== shownPath.current) {
      swapPage(() => {
        shownPath.current = location.pathname;
        setShown(location);
      });
    } else {
      scrollToHash(location.hash);
    }
  }, [location, swapPage]);

  useEffect(() => {
    // Start with the curtain parked below the screen
    if (curtainRef.current) gsap.set(curtainRef.current, { yPercent: 100 });

    // Clicks on internal links: hash links scroll smoothly, page links go through the router (and the curtain)
    const onClick = (e: MouseEvent): void => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const origin = e.target instanceof Element ? e.target : null;
      const link = origin?.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.hasAttribute("download")) return;
      if (link.target && link.target !== "_self") return;

      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;

      const samePage =
        normalizePath(url.pathname) === currentPath() && url.search === window.location.search;

      if (samePage) {
        e.preventDefault();
        if (url.hash) {
          if (url.hash !== window.location.hash) window.history.pushState(null, "", url.hash);
          scrollToHash(url.hash);
        } else {
          scrollToHash("#top");
        }
        return;
      }

      e.preventDefault();
      routerNavigate(url.pathname + url.search + url.hash);
    };

    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
    };
  }, [routerNavigate]);

  return (
    <>
      <Routes location={shown}>
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/login" element={<LoginPage onDone={routerNavigate} />} />
        <Route path="/booth" element={<BoothPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/my-strips" element={<RequireAuth><MyStripsPage /></RequireAuth>} />
        <Route path="/s/:token" element={<SharePage />} />
        {/* Anumang ibang path ay home page */}
        <Route
          path="*"
          element={
            <>
              <Nav />
              <HomePage />
            </>
          }
        />
      </Routes>

      <div ref={curtainRef} className="page-curtain" aria-hidden="true">
        <span className="page-curtain-mark">kike.</span>
      </div>
    </>
  );
}
