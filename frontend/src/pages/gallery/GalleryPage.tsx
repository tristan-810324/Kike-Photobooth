import { useEffect, useState } from "react";
import AccountMenu from "../../features/auth/AccountMenu";
import { galleryThumbUrl, listGallery, type GalleryStrip } from "../../features/strip/stripsApi";
import "./Gallery.css";

const YEAR = new Date().getFullYear();

export default function GalleryPage() {
  // Strips our users chose to share. Only pictures are listed, never who made them.
  const [userStrips, setUserStrips] = useState<GalleryStrip[]>([]);
  const [userStatus, setUserStatus] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    let live = true;
    listGallery()
      .then((strips) => {
        if (!live) return;
        setUserStrips(strips);
        setUserStatus("ready");
      })
      .catch(() => {
        if (live) setUserStatus("error");
      });
    return () => {
      live = false;
    };
  }, []);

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
              <p className="gallery-text">Pictures our users chose to share.</p>
            </div>
          </header>

          <section className="gallery-users" aria-labelledby="gallery-users-title">
            <h2 className="gallery-tab" id="gallery-users-title">Made by our users</h2>
            {userStatus === "loading" && <p className="gallery-text" role="status">Loading the gallery...</p>}
            {userStatus === "error" && (
              <p className="gallery-text" role="alert">The gallery could not be loaded right now. Try again later.</p>
            )}
            {userStatus === "ready" && userStrips.length === 0 && (
              <p className="gallery-text">No strips shared yet. Be the first one.</p>
            )}
            {userStatus === "ready" && userStrips.length > 0 && (
              <ul className="gallery-frames">
                {userStrips.map((strip) => (
                  <li className="gallery-frame" key={strip.id}>
                    <img
                      src={galleryThumbUrl(strip.id)}
                      alt="A photo strip shared by one of our users"
                      loading="lazy"
                      style={{ aspectRatio: `${strip.width} / ${strip.height}`, height: "auto" }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </section>
      </main>

      <footer className="gallery-page-footer">
        <p>© {YEAR} Kike Photobooth. All rights reserved.</p>
      </footer>
    </div>
  );
}
