import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Frame 1 = nakaharap sa daan, frame 184 = nakapasok na at sarado na ang pinto.
// Frame 184 → 360 = bumubukas ang pinto, kumakaway, at naglalakad palayo.
const ENTRY_LAST = 183; // index ng frame 184 (0-based)
const EXIT_LAST = 359;  // index ng frame 360 (0-based)
const FRAME_COUNT = EXIT_LAST + 1;
const ENTRY_COUNT = ENTRY_LAST + 1; // frames na kailangan bago magsimula
// Mas magaang frames para sa phone at tablet (mas maliit sa 1024px)
const framePath = (base, i) => `${base}/frame_${String(i + 1).padStart(3, "0")}.webp`;

export default function ScrollGif() {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const hintRef = useRef(null);
  const copyRef = useRef(null);
  const overlayRef = useRef(null);
  const imagesRef = useRef([]);
  const drawRef = useRef(null);
  const [loaded, setLoaded] = useState(0);
  const ready = loaded === ENTRY_COUNT;

  // I-preload: papasok na frames muna, tapos ang lalabas na frames sa background
  useEffect(() => {
    let cancelled = false;
    const images = new Array(FRAME_COUNT);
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
      const ctx = canvas.getContext("2d");
      const images = imagesRef.current;

      // "entry" = scroll-driven (papasok), "exit" = time-based (lalabas)
      const mode = { current: "entry" };
      const state = { frame: 0 };
      const exitState = { frame: ENTRY_LAST };
      let exitTween = null;

      const drawIndex = (index) => {
        const img = images[Math.round(index)];
        if (!img || !img.naturalWidth) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2); // limit para sa phones
        const w = window.innerWidth;
        const h = window.innerHeight;

        if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
          canvas.width = w * dpr;
          canvas.height = h * dpr;
          canvas.style.width = `${w}px`;
          canvas.style.height = `${h}px`;
        }

        // cover: pupunuin ang buong screen, naka-center
        const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;

        // Sa portrait (phone), ililipat ang view para makita pa rin ang pinto sa kanan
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

      // Lumabas si Kike at maglakad palayo (kapag bumalik ka pataas mula sa next page)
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

      // Balik sa papasok na scroll kapag bumaba ka ulit galing sa itaas
      const resetEntry = () => {
        exitTween?.kill();
        mode.current = "entry";
        drawIndex(state.frame);
      };

      // Isang timeline na sabay-sabay sa scroll papasok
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
        // Malapit nang pumasok si Kike: dumidilim ang screen bago bumaba sa next page
        .to(overlayRef.current, { opacity: 1, duration: 0.2, ease: "power2.in" }, 0.8);
    },
    { scope: sectionRef, dependencies: [ready] }
  );

  // I-redraw kapag nag-resize ang window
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
            Kasama si Kike sa bawat tawa. Mag-capture ng masasayang alaala kasama ang barkada,
            pamilya, o ang taong mahal mo.
          </p>
          <a className="hero-cta" href="#booth">Start</a>
        </div>
        {!ready && (
          <p className="loading">
            Naglo-load ang frames... {Math.round((loaded / ENTRY_COUNT) * 100)}%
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
