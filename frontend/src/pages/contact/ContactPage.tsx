import { useState, type ChangeEvent, type FormEvent } from "react";
import AccountMenu from "../../features/auth/AccountMenu";
import "./Contact.css";

const YEAR = new Date().getFullYear();

// Topics and their short keys used in links, for example /contact?topic=privacy
const TOPICS = [
  { key: "technical", label: "Technical issue" },
  { key: "privacy", label: "Privacy question" },
  { key: "suggestion", label: "Suggestion or feedback" },
  { key: "other", label: "Something else" },
];

const MESSAGE_PLACEHOLDER: Record<string, string> = {
  technical: "What device and browser are you using? What happened, and what error did you see?",
};
const DEFAULT_PLACEHOLDER = "Write your message here...";

// If the link includes ?topic=..., that topic is already selected
function topicFromUrl(): string {
  const key = new URLSearchParams(window.location.search).get("topic");
  const found = TOPICS.find((t) => t.key === key);
  return found ? found.label : "";
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ContactPage() {
  const [values, setValues] = useState(() => ({ name: "", email: "", topic: topicFromUrl(), message: "" }));
  const selectedKey = TOPICS.find((t) => t.label === values.topic)?.key;
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  const update = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((err) => ({ ...err, [name]: undefined }));
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const next: Record<string, string | undefined> = {};
    if (!values.name.trim()) next.name = "Please enter your name.";
    if (!EMAIL_PATTERN.test(values.email.trim())) next.email = "Please enter a valid email address.";
    if (!values.topic) next.topic = "Please choose a topic.";
    if (values.message.trim().length < 10) next.message = "Please write a few more details (at least 10 characters).";
    setErrors(next);
    if (Object.keys(next).length) return;

    // TODO: connect this to a backend or email service. Until then, the message is not sent.
  };

  return (
    <div className="contact">
      <header className="contact-header">
        <a className="contact-brand" href="/" aria-label="Kike Photobooth, back to home">
          <span className="contact-brand-mark">kike.</span>
          <span className="contact-brand-sub">photobooth</span>
        </a>
        <a className="contact-back" href="/">← Back to home</a>
        <AccountMenu />
      </header>

      <section className="contact-hero">
        <div className="contact-hero-copy">
          <h1 className="contact-title">
            Let’s talk.
            <em>We’re here to help.</em>
          </h1>
          <p className="contact-lead">Have a question or a little suggestion?</p>
        </div>
        <img
          className="contact-duo"
          src="/images/Contact_Keki_Duo_Animated.webp"
          alt="Two Keki holding a letter and waving"
          width="920"
          height="520"
          loading="eager"
        />
      </section>

      <div className="contact-grid">
        <section className="contact-card contact-form-card" aria-labelledby="contact-form-title">
          <h2 id="contact-form-title" className="contact-card-title">Get in touch</h2>

          <form className="contact-form" onSubmit={onSubmit} noValidate>
            <div className="field">
              <label htmlFor="cf-name">Your name</label>
              <input id="cf-name" name="name" type="text" autoComplete="name" value={values.name} onChange={update} aria-invalid={!!errors.name} aria-describedby={errors.name ? "cf-name-err" : undefined} />
              {errors.name && <p id="cf-name-err" className="field-error">{errors.name}</p>}
            </div>

            <div className="field">
              <label htmlFor="cf-email">Email address</label>
              <input id="cf-email" name="email" type="email" autoComplete="email" value={values.email} onChange={update} aria-invalid={!!errors.email} aria-describedby={errors.email ? "cf-email-err" : undefined} />
              {errors.email && <p id="cf-email-err" className="field-error">{errors.email}</p>}
            </div>

            <div className="field">
              <label htmlFor="cf-topic">Topic</label>
              <select id="cf-topic" name="topic" value={values.topic} onChange={update} aria-invalid={!!errors.topic} aria-describedby={errors.topic ? "cf-topic-err" : undefined}>
                <option value="" disabled>Please select a topic</option>
                {TOPICS.map((t) => (
                  <option key={t.key} value={t.label}>{t.label}</option>
                ))}
              </select>
              {errors.topic && <p id="cf-topic-err" className="field-error">{errors.topic}</p>}
            </div>

            <div className="field">
              <label htmlFor="cf-message">Your message</label>
              <textarea id="cf-message" name="message" rows={4} placeholder={MESSAGE_PLACEHOLDER[selectedKey ?? ""] || DEFAULT_PLACEHOLDER} value={values.message} onChange={update} aria-invalid={!!errors.message} aria-describedby={errors.message ? "cf-message-err" : undefined} />
              {errors.message && <p id="cf-message-err" className="field-error">{errors.message}</p>}
            </div>

            <button className="btn btn-primary contact-submit" type="submit">Send message</button>
          </form>
        </section>

        <aside className="contact-card contact-side-card" aria-labelledby="contact-side-title">
          <img
            className="contact-booth"
            src="/images/Final_CTA_Keki_Photobooth_Animated.webp"
            alt="Kike's photobooth"
            width="576"
            height="624"
            loading="lazy"
          />
          <h2 id="contact-side-title" className="contact-side-title">Looking for a quick answer?</h2>
          <a className="contact-side-link" href="/privacy">
            Visit support <span aria-hidden="true">→</span>
          </a>
        </aside>
      </div>

      <footer className="contact-footer">
        <p>© {YEAR} Kike Photobooth. All rights reserved.</p>
      </footer>
    </div>
  );
}
