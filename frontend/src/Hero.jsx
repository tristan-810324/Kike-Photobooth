import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import "./Hero.css";
import "./How.css";
import "./Gallery.css";
import FinalCta from "./FinalCta";
import Footer from "./Footer";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Mga larawan ng eksena para sa bawat laki ng screen.
// Ilagay ang file sa frontend/public/images/ at isulat ang pangalan dito.
// Kapag null, hindi gagamitin ang bersyon na iyon at ang desktop ang ipapakita.
const SCENES = {
  desktop: "/images/Keki_Sakura_Seaside_1080p (1).webp",
  tabletLandscape: "/images/Keki_Tablet_Landscape.webp",
  tabletPortrait: "/images/Keki_Tablet_Portrait.webp",
  phone: "/images/Keki_Phone_Lite.webp",
};

// Mga talulot ng sakura na nahuhulog. Hinango sa index para laging pareho ang itsura.
const PETALS = Array.from({ length: 14 }, (_, i) => ({
  x: (i * 37) % 100,
  size: 9 + ((i * 5) % 8),
  delay: -((i * 1.3) % 9),
  duration: 9 + ((i * 2.1) % 6),
}));

export default function Hero() {
  const mainRef = useRef(null);

  // Laging magbukas sa itaas ang page, kahit may #booth sa URL
  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    window.scrollTo(0, 0);
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  useGSAP(
    () => {
      // Para sa "reduce motion": walang animation, ipapakita lang ang lahat
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      // Pagbukas ng page: unti-unting lumilitaw ang eksena, tapos ang headline, subtitle, at button
      const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
      intro
        .from(".hero-scene", { opacity: 0, scale: 1.08, duration: 1.8, ease: "power2.out" })
        .from(
          ".hero-title .line",
          { y: 50, opacity: 0, filter: "blur(8px)", duration: 1, stagger: 0.18 },
          "-=1.2"
        )
        .from(".hero-lead", { y: 18, opacity: 0, duration: 0.9 }, "-=0.6")
        .from(".hero-actions > *", { y: 16, opacity: 0, duration: 0.8, stagger: 0.12 }, "-=0.5");

      // Habang nag-i-scroll pababa: bahagyang lumalapit ang eksena at nawawala ang text
      gsap.to(".hero-stage", {
        scale: 1.12,
        yPercent: -3,
        ease: "none",
        scrollTrigger: {
          trigger: ".hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      // Banayad lang ang galaw ng text para hindi mawala habang nag-i-scroll
      gsap.to(".hero-copy", {
        y: -40,
        ease: "none",
        scrollTrigger: {
          trigger: ".hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      // Pareho ang galaw ng lahat ng section sa ibaba: lumalabas kapag naabot ng scroll
      const sectionReveals = [
        { trigger: ".hero-next", targets: ".hero-next > *" },
        { trigger: ".how", targets: ".how-title, .how-step" },
        { trigger: ".gallery", targets: ".gallery-copy, .gallery-stage" },
      ];

      sectionReveals.forEach(({ trigger, targets }) => {
        gsap.from(targets, {
          y: 40,
          opacity: 0,
          duration: 0.9,
          stagger: 0.15,
          ease: "power2.out",
          scrollTrigger: {
            trigger,
            start: "top 75%",
            toggleActions: "play none none reverse",
          },
        });
      });
    },
    { scope: mainRef }
  );

  return (
    <main ref={mainRef}>
      <section className="hero">
        <div className="hero-stage">
          {/* Pinipili ng browser ang unang source na tumutugma sa screen */}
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
              style={{
                "--x": `${p.x}%`,
                "--s": `${p.size}px`,
                "--d": `${p.duration}s`,
                "--delay": `${p.delay}s`,
              }}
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
            <a className="link-ghost" href="#gallery">
              View the gallery <span aria-hidden="true">↗</span>
            </a>
          </div>
          </div>
        </div>

      </section>

      <section className="hero-next" id="booth" data-nav-tone="light">
        <img
          className="hero-next-art"
          src="/images/Keki_Duo_Polaroid_Animated.webp"
          alt="Two pink characters taking a selfie together, with a photo strip"
          width="900"
          height="650"
          loading="lazy"
        />

        <div className="hero-next-copy">
          <h2 className="hero-next-title">
            Strike a pose.
            <em>Keep the moment.</em>
          </h2>
          <p className="hero-next-text">
            For best friends, dates, and the days you simply want to remember.
          </p>
          <ul className="hero-next-steps">
            <li>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" />
                <path d="M9 4v14M15 6v14" />
              </svg>
              Choose a frame
            </li>
            <li>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
              Take a photo
            </li>
            <li>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
              </svg>
              Save your strip
            </li>
          </ul>
          <div className="hero-next-actions">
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
            <a className="link-ghost link-ghost--dark" href="#how">
              How it works <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </section>

      <section className="how" id="how" data-nav-tone="light">
        <h2 className="how-title">
          Three little steps.
          <em>One unforgettable memory.</em>
        </h2>

        <ol className="how-steps">
          <li className="how-step">
            <img src="/images/Memory_Trail_01_Choose_Frame.webp" alt="" width="640" height="520" loading="lazy" />
            <span className="how-num" aria-hidden="true">1</span>
            <h3>Choose your frame</h3>
            <p>Pick a layout and a theme that feels like you.</p>
          </li>
          <li className="how-step">
            <img src="/images/Memory_Trail_02_Capture.webp" alt="" width="640" height="520" loading="lazy" />
            <span className="how-num" aria-hidden="true">2</span>
            <h3>Capture your smiles</h3>
            <p>Get together, strike a pose, and take your photos.</p>
          </li>
          <li className="how-step">
            <img src="/images/Memory_Trail_03_Customize.webp" alt="" width="640" height="520" loading="lazy" />
            <span className="how-num" aria-hidden="true">3</span>
            <h3>Make it yours</h3>
            <p>Add your own little touches. Save and share your strip.</p>
          </li>
        </ol>
      </section>

      <section className="gallery" id="gallery" data-nav-tone="light">
        <div className="gallery-copy">
          <h2 className="gallery-title">
            Every picture tells
            <em>a little story.</em>
          </h2>
          <p className="gallery-text">
            A collection of smiles, silly faces, and moments worth keeping.
          </p>
        </div>

        <div className="gallery-stage">
          <img className="gs-strip gs-1" src="/images/Gallery_Strip_Classic_Cream.webp" alt="Cream photo strip with four pictures" loading="lazy" />
          <img className="gs-strip gs-2" src="/images/Gallery_Strip_Sakura_Pink.webp" alt="Pink photo strip with four pictures" loading="lazy" />
          <img className="gs-strip gs-3" src="/images/Gallery_Strip_Matcha_Garden.webp" alt="Green photo strip with four pictures" loading="lazy" />
          <img className="gs-strip gs-4" src="/images/Gallery_Strip_Ocean_Breeze.webp" alt="Blue photo strip with four pictures" loading="lazy" />
          <img className="gs-char gs-c1" src="/images/Gallery_Keki_Seated.webp" alt="" loading="lazy" />
          <img className="gs-char gs-c2" src="/images/Gallery_Keki_Hanging_Photo.webp" alt="" loading="lazy" />
        </div>
      </section>

      <FinalCta />

      <Footer />
    </main>
  );
}
