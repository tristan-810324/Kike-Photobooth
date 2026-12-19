import "./FinalCta.css";

export default function FinalCta() {
  return (
    <section className="final-cta" id="final-cta" data-nav-tone="light">
      <div className="final-cta-stage">
        <img
          className="final-cta-booth"
          src="/images/Final_CTA_Keki_Photobooth_Animated.webp"
          alt="Kike's photobooth with two Keki, one inside and one outside"
          width="576"
          height="620"
          loading="lazy"
        />

        <div className="final-cta-copy">
          <h2 className="final-cta-title">
            Your next favorite
            <em>memory starts here.</em>
          </h2>
          <p className="final-cta-text">
            Step inside, strike a pose, and make something worth keeping.
          </p>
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
            Enter the photobooth
            <span className="btn-arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
