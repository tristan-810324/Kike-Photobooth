import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Frame 1 = facing the path; frame 184 = inside, with the door closed.
// Frames 184 → 360 = the door opens, Kike waves, and walks away.
const ENTRY_LAST = 183; // index of frame 184 (0-based)
const EXIT_LAST = 359;  // index of frame 360 (0-based)
const FRAME_COUNT = EXIT_LAST + 1;
const ENTRY_COUNT = ENTRY_LAST + 1; // frames needed before playback starts
// Lighter frames for phones and tablets (screens under 1024px)
const framePath = (base: string, i: number): string => `${base}/frame_${String(i + 1).padStart(3, "0")}.webp`;

export default function ScrollGif() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const drawRef = useRef<(() => void) | null>(null);
  const [loaded, setLoaded] = useState(0);
  const ready = loaded === ENTRY_COUNT;

  // Preload: entry frames first, then the exit frames in the background
  useEffect(() => {
    let cancelled = false;
    const images = new Array<HTMLImageElement>(FRAME_COUNT);
    const base = window.innerWidth < 1024 ? "/frames-sm" : "/frames";
    let entryDone = 0;

    for (let i = 0; i < FRAME_COUNT; i++) {
      const img = new Image();
      const finish = () => {
        if (cancelled) return;
        images[i] = img;
        if (i <= ENTRY_LAST) {
          entryDone++;
          setLoaded(entryDone);
        }
      };
      img.onload = finish;
      img.onerror = finish;
      img.src = framePath(base, i);
    }
    imagesRef.current = images;

    return () => {
      cancelled = true;
    };
  }, []);

  useGSAP(
    () => {
      if (!ready) return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const images = imagesRef.current;

      // "entry" = scroll-driven (papasok), "exit" = time-based (lalabas)
      const mode = { current: "entry" };
      const state = { frame: 0 };
      const exitState = { frame: ENTRY_LAST };
      let exitTween: gsap.core.Tween | null = null;

      const drawIndex = (index: number) => {
        const img = images[Math.round(index)];
        if (!img || !img.naturalWidth) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2); // cap for phones
        const w = window.innerWidth;
        const h = window.innerHeight;

        if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
          canvas.width = w * dpr;
          canvas.height = h * dpr;
          canvas.style.width = `${w}px`;
          canvas.style.height = `${h}px`;
        }

        // cover: fill the whole screen, centered
        const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;

        // In portrait (phone), shift the view so the door on the right stays visible
        let dx = (w - dw) / 2;
        if (h > w) {
          dx = Math.min(0, Math.max(w - dw, w / 2 - 0.7 * dw));
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingQuality = "high";
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, dx, (h - dh) / 2, dw, dh);
      };

      drawRef.current = () => drawIndex(mode.current === "entry" ? state.frame : exitState.frame);
      drawRef.current();

      const drawEntry = () => {
        if (mode.current === "entry") drawIndex(state.frame);
      };

      // Kike walks away (when you scroll back up from the next page)
      const playExit = () => {
        mode.current = "exit";
        exitState.frame = ENTRY_LAST;
        exitTween?.kill();
        exitTween = gsap.to(exitState, {
          frame: EXIT_LAST,
          duration: 8,
          ease: "sine.inOut",
          onUpdate: () => drawIndex(exitState.frame),
        });
        gsap.to(overlayRef.current, { opacity: 0, duration: 1.5, ease: "sine.out" });
      };

      // Go back to the entry scroll when you scroll down again from the top
      const resetEntry = () => {
        exitTween?.kill();
        mode.current = "entry";
        drawIndex(state.frame);
      };

      // One timeline that plays in sync with the entry scroll
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: 2.5,
          onEnter: resetEntry,
          onEnterBack: playExit,
        },
      });

      tl.to(state, {
        frame: ENTRY_LAST,
        ease: "none",
        duration: 1,
        onUpdate: drawEntry,
      }, 0)
        .to(copyRef.current, { opacity: 0, y: -30, duration: 0.2, ease: "power1.out" }, 0)
        .to(hintRef.current, { opacity: 0, duration: 0.1 }, 0)
        // Kike is about to enter: the screen darkens before moving to the next page
        .to(overlayRef.current, { opacity: 1, duration: 0.2, ease: "power2.in" }, 0.8);
    },
    { scope: sectionRef, dependencies: [ready] }
  );

  // Redraw when the window is resized
  useEffect(() => {
    const onResize = () => drawRef.current?.();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <section ref={sectionRef} className="scroll-gif-section">
      <div className="sticky-stage">
        <canvas ref={canvasRef} className="gif-canvas" />
        <div className="hero-scrim" aria-hidden="true" />
        <div ref={overlayRef} className="fade-overlay" />
        <div ref={copyRef} className="hero-copy">
          <span className="eyebrow">Online Photobooth</span>
          <h1 className="hero-title">Capture the happy moments</h1>
          <p className="hero-sub">
            Kike is there for every laugh. Capture happy memories with your friends,
            family, or the people you love.
          </p>
          <a className="hero-cta" href="#booth">Start</a>
        </div>
        {!ready && (
          <p className="loading">
            Loading frames... {Math.round((loaded / ENTRY_COUNT) * 100)}%
          </p>
        )}
        <div ref={hintRef} className="scroll-hint" aria-hidden="true">
          <span className="scroll-hint-label">Scroll down</span>
          <span className="scroll-hint-arrow">↓</span>
        </div>
      </div>
    </section>
  );
}
