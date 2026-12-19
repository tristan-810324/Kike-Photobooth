import "./Footer.css";

const YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="site-footer" data-nav-tone="light">
      <div className="footer-top">
        <div className="footer-brand">
          <p className="footer-logo">
            <span className="footer-logo-mark">kike.</span>
            <span className="footer-logo-sub">photobooth</span>
          </p>
          <p className="footer-tagline">
            Little moments, big <span>memories.</span>
          </p>
        </div>

        <nav className="footer-cols" aria-label="Footer">
          <div className="footer-col">
            <h2 className="footer-heading">Explore</h2>
            <ul>
              <li><a href="#top">Home</a></li>
              <li><a href="#how">How it works</a></li>
              <li><a href="/gallery">Gallery</a></li>
            </ul>
          </div>
          <div className="footer-col">
            <h2 className="footer-heading">Support</h2>
            <ul>
              <li><a href="/privacy">Privacy</a></li>
              <li><a href="/contact">Contact</a></li>
            </ul>
          </div>
        </nav>
      </div>

      <hr className="footer-rule" />

      <img
        className="footer-family"
        src="/images/Footer_Keki_Family_Real_Gestures.webp"
        alt="A family of Keki happily spending time together"
        width="1500"
        height="400"
        loading="lazy"
      />

      <p className="footer-copy">© {YEAR} Kike Photobooth. All rights reserved.</p>
    </footer>
  );
}
