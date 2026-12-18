import { useEffect, useState } from "react";
import "./Nav.css";

export default function Nav() {
  const [open, setOpen] = useState(false);

  // Isara ang menu gamit ang Escape key
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => setOpen(false);

  // Kulay ng nav ay sumusunod sa section sa ilalim nito:
  // puti sa madilim na hero, crimson/plum sa maliwanag na section.
  const [light, setLight] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const nav = document.querySelector(".nav");
      if (!nav) return;
      const probe = nav.getBoundingClientRect().bottom - 6;
      const sections = document.querySelectorAll("[data-nav-tone='light']");
      const over = Array.from(sections).some((s) => {
        const r = s.getBoundingClientRect();
        return r.top <= probe && r.bottom >= probe;
      });
      setLight(over);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header className={`nav${open ? " is-open" : ""}${light ? " is-light" : ""}`}>
      <a className="nav-brand" href="#top" aria-label="Kike Photobooth, back to top" onClick={close}>
        <span className="brand-mark">kike.</span>
        <span className="brand-sub">photobooth</span>
      </a>

      <button
        className="nav-toggle"
        type="button"
        aria-expanded={open}
        aria-controls="nav-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((o) => !o)}
      >
        <span />
        <span />
      </button>

      <nav id="nav-menu" className="nav-links" aria-label="Main menu">
        <a href="#top" onClick={close}>Home</a>
        <a href="#how" onClick={close}>How it works</a>
      </nav>
    </header>
  );
}
