import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import gsap from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import HomePage from "../pages/home/HomePage";
import Nav from "../components/layout/Nav";
import PrivacyPage from "../pages/privacy/PrivacyPage";
import ContactPage from "../pages/contact/ContactPage";
import GalleryPage from "../pages/gallery/GalleryPage";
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
  // Simple routing: /privacy, /contact, and /gallery each have their own page; everything else shows the home page
  const [path, setPath] = useState<string>(currentPath);
  const pathRef = useRef(path);
  pathRef.current = path;

  const curtainRef = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  // Cover the screen, swap the page, then reveal the new one.
  // The page swap runs in flushSync so the new page is rendered while the curtain covers the screen.
  const swapPage = (change: () => void): void => {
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
  };

  // Go to another page on this site with the curtain transition
  const navigate = (href: string): void => {
    swapPage(() => {
      window.history.pushState(null, "", href);
      setPath(currentPath());
    });
  };

  useEffect(() => {
    // Start with the curtain parked below the screen
    if (curtainRef.current) gsap.set(curtainRef.current, { yPercent: 100 });

    // Clicks on internal links: hash links scroll smoothly, page links use the curtain transition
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
      navigate(url.pathname + url.search + url.hash);
    };

    // Back and forward buttons
    const onPop = (): void => {
      const next = currentPath();
      if (next !== pathRef.current) {
        swapPage(() => setPath(next));
      } else if (window.location.hash) {
        scrollToHash(window.location.hash);
      } else {
        scrollToHash("#top");
      }
    };

    document.addEventListener("click", onClick);
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  let page: ReactNode;
  if (path === "/privacy") {
    page = <PrivacyPage />;
  } else if (path === "/contact") {
    page = <ContactPage />;
  } else if (path === "/gallery") {
    page = <GalleryPage />;
  } else {
    page = (
      <>
        <Nav />
        <HomePage />
      </>
    );
  }

  return (
    <>
      {page}
      <div ref={curtainRef} className="page-curtain" aria-hidden="true">
        <span className="page-curtain-mark">kike.</span>
      </div>
    </>
  );
}
