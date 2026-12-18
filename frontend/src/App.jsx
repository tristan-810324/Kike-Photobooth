import Hero from "./Hero";
import Nav from "./Nav";
import PrivacyPage from "./PrivacyPage";
import ContactPage from "./ContactPage";

export default function App() {
  // Simpleng routing: ang /privacy at /contact ay sarili nilang page, ang iba ay home
  const path = window.location.pathname.replace(/\/+$/, "");

  if (path === "/privacy") {
    return <PrivacyPage />;
  }
  if (path === "/contact") {
    return <ContactPage />;
  }

  return (
    <>
      <Nav />
      <Hero />
    </>
  );
}
