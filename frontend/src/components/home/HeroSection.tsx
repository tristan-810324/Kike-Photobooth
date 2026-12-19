import type { CSSProperties } from "react";
import "./Hero.css";

// Scene images for each screen size.
// Put the file in frontend/public/images/ and write its name here.
// If null, that version is skipped and the desktop image is shown instead.
const SCENES = {
  desktop: "/images/Keki_Sakura_Seaside_1080p (1).webp",
  tabletLandscape: "/images/Keki_Tablet_Landscape.webp",
  tabletPortrait: "/images/Keki_Tablet_Portrait.webp",
  phone: "/images/Keki_Phone_Lite.webp",
};

// Falling cherry blossom petals. Derived from the index so they always look the same.
const PETALS = Array.from({ length: 14 }, (_, i) => ({
  x: (i * 37) % 100,
  size: 9 + ((i * 5) % 8),
  delay: -((i * 1.3) % 9),
  duration: 9 + ((i * 2.1) % 6),
}));

export default function HeroSection() {
  return (
    <section className="hero">
      <div className="hero-stage">
        {/* The browser picks the first source that matches the screen */}
        <picture>
          <source
            media="(max-width: 768px) and (orientation: portrait)"
            srcSet={SCENES.phone}
          />
          <source
            media="(max-width: 1024px) and (orientation: portrait)"
            srcSet={SCENES.tabletPortrait}
          />
          <source
            media="(max-width: 1024px)"
            srcSet={SCENES.tabletLandscape}
          />
          <img
            className="hero-scene"
            src={SCENES.desktop}
            alt="Kike and a friend by the seaside under a cherry blossom tree"
            width="1920"
            height="1080"
            fetchPriority="high"
          />
        </picture>
      </div>

      <div className="petals" aria-hidden="true">
        {PETALS.map((p, i) => (
          <span
            key={i}
            className="petal"
            style={
              {
                "--x": `${p.x}%`,
                "--s": `${p.size}px`,
                "--d": `${p.duration}s`,
                "--delay": `${p.delay}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <div className="hero-copy">
        <div className="hero-panel">

        <h1 className="hero-title">
          <span className="line">Little moments,</span>
          <span className="line em">big memories.</span>
        </h1>

        <p className="hero-lead">Your photobooth, made for family, friends, and the ones you love.</p>

        <div className="hero-actions">
          <a className="btn btn-primary" href="#booth">
            <svg
              className="btn-icon"
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
            Start the photobooth
            <span className="btn-arrow" aria-hidden="true">→</span>
          </a>
          <a className="link-ghost" href="/gallery">
            View the gallery <span aria-hidden="true">↗</span>
          </a>
        </div>
        </div>
      </div>

    </section>
  );
}
