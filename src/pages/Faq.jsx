import { Link } from "react-router-dom";
import faqs from "../data/faqs";

const TEXT = {
  en: {
    eyebrow: "Helpful information",
    title: "Frequently Asked Questions",
    intro: "General guidance for using Gramaswara and finding public services.",
    note: "These answers are general Gramaswara guidance, not official Akshaya rules. Service requirements, eligibility and fees can change; confirm them with the responsible office.",
    official: "Visit the official Kerala Akshaya FAQ",
    contactPrompt: "Need help with this website?",
    contactLink: "Contact Us",
  },
  ml: {
    eyebrow: "സഹായകരമായ വിവരങ്ങൾ",
    title: "പതിവ് ചോദ്യങ്ങൾ",
    intro: "ഗ്രാമസ്വര ഉപയോഗിക്കുന്നതിനും പൊതുസേവനങ്ങൾ കണ്ടെത്തുന്നതിനുമുള്ള പൊതുവായ മാർഗ്ഗനിർദ്ദേശം.",
    note: "ഇവ ഗ്രാമസ്വരയുടെ പൊതുവായ മാർഗ്ഗനിർദ്ദേശങ്ങളാണ്; ഔദ്യോഗിക അക്ഷയ ചട്ടങ്ങളല്ല. സേവന നിബന്ധനകൾ, യോഗ്യത, ഫീസ് എന്നിവ മാറാം; ബന്ധപ്പെട്ട ഓഫീസിൽ സ്ഥിരീകരിക്കുക.",
    official: "കേരള അക്ഷയയുടെ ഔദ്യോഗിക FAQ സന്ദർശിക്കുക",
    contactPrompt: "ഈ വെബ്സൈറ്റിനെക്കുറിച്ച് സഹായം വേണോ?",
    contactLink: "ഞങ്ങളെ ബന്ധപ്പെടുക",
  },
};

export default function Faq({ lang }) {
  const t = TEXT[lang];

  return (
    <main className={`faq-page ${lang === "ml" ? "ml-text" : ""}`}>
      <div className="container">
        <header className="faq-page-heading">
          <span className="faq-eyebrow">{t.eyebrow}</span>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </header>

        <p className="faq-guidance-note">{t.note}</p>
        <div className="faq-list">
          {faqs[lang].map(({ question, answer }) => (
            <details className="faq-item" key={question}>
              <summary>{question}<span aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>

        <div className="faq-footer">
          <a href="https://akshaya.kerala.gov.in/faq" target="_blank" rel="noreferrer">
            {t.official}
          </a>
          <p>{t.contactPrompt} <Link to="/contact">{t.contactLink}</Link></p>
        </div>
      </div>
    </main>
  );
}
