import { useEffect, useState } from "react";
import AccountMenu from "../../features/auth/AccountMenu";
import "./Privacy.css";

const YEAR = new Date().getFullYear();

const sections = [
  {
    id: "camera",
    toc: "Camera access",
    title: "Camera and photo access",
    icon: (
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    ),
    body: [
      "Kike Photobooth asks for camera access so you can take photos in the photobooth.",
      "We only use your camera to capture photos when you choose to start the photobooth.",
    ],
  },
  {
    id: "storage",
    toc: "Photo storage",
    title: "Your memories and storage",
    icon: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="9" cy="10" r="2" />
        <path d="M21 16l-5-5-8 8" />
      </>
    ),
    body: [
      "Photos you take stay in your browser while you pick, edit, and decorate them. Nothing is uploaded until you sign in and choose Save.",
      "When you save, only your finished strip is stored in your account, along with its caption and any note you add. The photos you did not pick are never saved.",
      "We use your Google account only to sign you in. We keep your name, email, and profile picture for your account.",
    ],
  },
  {
    id: "sharing",
    toc: "Sharing & visibility",
    title: "Sharing and visibility",
    icon: (
      <>
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
      </>
    ),
    body: [
      "Your strips are private by default. Only you can see them when you are signed in.",
      "If you create a share link, anyone who has the link can see that strip, and only that strip. The link does not show your name or your other strips, and you can turn it off any time.",
      "We don't sell your photos. A strip is only shown in our public gallery if you choose to send it for feedback and our team approves it.",
      "Only the picture is shown in the gallery. Your name, email, and account are never shown with it.",
      "Our team can see the strips waiting for review, with the owner's name and email, so we can check them and follow up if needed.",
    ],
  },
  {
    id: "choices",
    toc: "Your choices",
    title: "Your choices",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9 12l2 2 4-4" />
      </>
    ),
    body: [
      "You can allow or block camera access anytime in your browser's site settings.",
      "Sending a strip to the gallery is always your choice. You can cancel a request or take an approved strip out of the gallery anytime from My strips.",
      "When you delete a strip, it moves to the Trash for 30 days, then it is permanently removed. You can restore it or delete it forever before then.",
    ],
  },
  {
    id: "contact",
    toc: "Contact",
    title: "Contact",
    icon: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 7l9 6 9-6" />
      </>
    ),
    body: [
      "Have a question about this notice? Get in touch with the Kike Photobooth team and we'll be glad to help.",
    ],
    link: { href: "/contact?topic=privacy", label: "Ask a privacy question" },
  },
];

export default function PrivacyPage() {
  // Which section is highlighted: the one clicked in the TOC, or the one in view while scrolling
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const probe = window.innerHeight * 0.35;
      let current: string | null = null;
      for (const s of sections) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= probe) current = s.id;
      }
      if (current) setActive(current);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="privacy">
      <header className="privacy-header">
        <a className="privacy-brand" href="/" aria-label="Kike Photobooth, back to home">
          <span className="privacy-brand-mark">kike.</span>
          <span className="privacy-brand-sub">photobooth</span>
        </a>
        <a className="privacy-back" href="/">← Back to home</a>
        <AccountMenu />
      </header>

      <section className="privacy-hero">
        <div className="privacy-hero-copy">
          <p className="privacy-pill">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
            </svg>
            Privacy notice
          </p>
          <h1 className="privacy-title">
            Your moments.
            <em>Your privacy.</em>
          </h1>
          <p className="privacy-lead">
            Understand how we handle your camera, photos, and sharing choices.
          </p>
        </div>

        <img
          className="privacy-shield"
          src="/images/Privacy_Keki_Shield_Animated.webp"
          alt="Kike holding a privacy shield"
          width="640"
          height="640"
          loading="eager"
        />
      </section>

      <div className="privacy-body">
        <aside className="privacy-toc" aria-label="On this page">
          <h2 className="privacy-toc-title">On this page</h2>
          <ul>
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className={active === s.id ? "is-active" : undefined}
                  aria-current={active === s.id ? "true" : undefined}
                  onClick={() => setActive(s.id)}
                >
                  {s.toc}
                </a>
              </li>
            ))}
          </ul>
        </aside>

        <main className="privacy-content">
          {sections.map((s) => (
            <section
              key={s.id}
              id={s.id}
              className={`privacy-section${active === s.id ? " is-active" : ""}`}
            >
              <div className="privacy-section-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  {s.icon}
                </svg>
              </div>
              <div className="privacy-section-text">
                <h2>{s.title}</h2>
                {s.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
                {s.link && (
                  <a className="privacy-inline-link" href={s.link.href}>
                    {s.link.label} <span aria-hidden="true">→</span>
                  </a>
                )}
              </div>
            </section>
          ))}
        </main>
      </div>

      <footer className="privacy-footer">
        <p>© {YEAR} Kike Photobooth. All rights reserved.</p>
      </footer>
    </div>
  );
}
