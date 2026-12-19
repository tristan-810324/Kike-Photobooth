import "./How.css";

export default function HowSection() {
  return (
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
  );
}
