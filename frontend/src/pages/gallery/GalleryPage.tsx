import { useState } from "react";
import AccountMenu from "../../features/auth/AccountMenu";
import "./Gallery.css";

const YEAR = new Date().getFullYear();

// Photo strip frames. "theme" is used by the filter buttons.
const FRAMES = [
  { name: "Classic Cream", theme: "classic", src: "/images/Gallery_Strip_Classic_Cream.webp" },
  { name: "Sakura Pink", theme: "sakura", src: "/images/Gallery_Strip_Sakura_Pink.webp" },
  { name: "Matcha Garden", theme: "nature", src: "/images/Gallery_Strip_Matcha_Garden.webp" },
  { name: "Ocean Breeze", theme: "ocean", src: "/images/Gallery_Strip_Ocean_Breeze.webp" },
];

const FRAME_FILTERS = [
  { key: "all", label: "All frames" },
  { key: "classic", label: "Classic" },
  { key: "sakura", label: "Sakura" },
  { key: "nature", label: "Nature" },
];

export default function GalleryPage() {
  const [filter, setFilter] = useState("all");
  const visibleFrames = FRAMES.filter((f) => filter === "all" || f.theme === filter);

  return (
    <div className="gallery-page">
      <header className="gallery-page-header">
        <a className="gallery-brand" href="/" aria-label="Kike Photobooth, back to home">
          <span className="gallery-brand-mark">kike.</span>
          <span className="gallery-brand-sub">photobooth</span>
        </a>
        <a className="gallery-back" href="/">← Back to home</a>
        <AccountMenu />
      </header>

      <main className="gallery-page-main">
        <section className="gallery" aria-labelledby="gallery-title">
          <header className="gallery-head">
            <img
              className="gallery-char"
              src="/images/Gallery_Hero_Keki_Animated.webp"
              alt="Kike holding a photo strip"
              width="680"
              height="580"
            />
            <div className="gallery-copy">
              <h1 className="gallery-title" id="gallery-title">
                Little moments.
                <em>Made to keep.</em>
              </h1>
              <p className="gallery-text">Find a frame for your next favorite memory.</p>
            </div>
          </header>

          <div className="gallery-toolbar">
            <h2 className="gallery-tab">Frame showcase</h2>
            <div className="gallery-filters" role="group" aria-label="Filter frames by theme">
              {FRAME_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`gallery-chip${filter === f.key ? " is-active" : ""}`}
                  aria-pressed={filter === f.key}
                  onClick={() => setFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <ul className="gallery-frames">
            {visibleFrames.map((f) => (
              <li className="gallery-frame" key={f.name}>
                <img src={f.src} alt={`${f.name} photo strip with four pictures`} width="300" height="600" loading="lazy" />
                <p className="gallery-frame-name">{f.name}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="gallery-page-footer">
        <p>© {YEAR} Kike Photobooth. All rights reserved.</p>
      </footer>
    </div>
  );
}
