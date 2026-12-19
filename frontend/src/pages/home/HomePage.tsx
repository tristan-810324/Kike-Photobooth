import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import HeroSection from "../../components/home/HeroSection";
import BoothSection from "../../components/home/BoothSection";
import HowSection from "../../components/home/HowSection";
import FinalCta from "../../components/home/FinalCta";
import Footer from "../../components/layout/Footer";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function HomePage() {
  const mainRef = useRef<HTMLElement>(null);

  // Always open the page at the top, even when the URL has a #booth hash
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
      // For "reduce motion": no animation, just show everything
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      // On page load: the scene fades in, then the headline, subtitle, and buttons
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

      // While scrolling down: the scene zooms in slightly and the text fades out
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

      // Gentle text movement so it doesn't disappear while scrolling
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

      // All sections below move the same way: they reveal when scrolled into view
      const sectionReveals = [
        { trigger: ".hero-next", targets: ".hero-next > *" },
        { trigger: ".how", targets: ".how-title, .how-step" },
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
      <HeroSection />

      <BoothSection />

      <HowSection />

      <FinalCta />

      <Footer />
    </main>
  );
}
