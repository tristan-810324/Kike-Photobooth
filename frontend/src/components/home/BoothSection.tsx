export default function BoothSection() {
  return (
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
          <a className="btn btn-primary" href="/booth">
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
  );
}
