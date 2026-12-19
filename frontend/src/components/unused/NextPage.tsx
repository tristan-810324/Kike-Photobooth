import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function NextPage() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.from(".np-reveal", {
        y: 60,
        opacity: 0,
        duration: 0.8,
        stagger: 0.15,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ref.current,
          start: "top 70%",
          toggleActions: "play none none reverse",
        },
      });
    },
    { scope: ref }
  );

  return (
    <section ref={ref} className="next-page">
      <div className="np-card">
        <img
          className="np-character np-reveal"
          src="/images/keki-selfie-animated.webp"
          alt="Kike taking a selfie on the slide"
          width="840"
          height="473"
          loading="lazy"
        />

        <div className="np-copy">
          <h2 className="np-title np-reveal">
            Little moments,
            <em>big memories.</em>
          </h2>
        </div>
      </div>
    </section>
  );
}
