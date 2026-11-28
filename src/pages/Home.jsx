import { Link } from "react-router-dom";
import strings from "../i18n/strings";

const FEATURES = {
  en: [
    { icon: "📞", title: "No Smartphone Needed", text: "Works on any landline or basic feature phone — no app, no internet required." },
    { icon: "🗣️", title: "Malayalam by Default", text: "Speak naturally in Malayalam. No English forms or menus to navigate." },
    { icon: "📝", title: "Guided Application", text: "The AI asks one question at a time and fills the government form for you." },
    { icon: "✅", title: "Spelling Confirmation", text: "Important details like your name are read back and confirmed before submission." },
    { icon: "🏢", title: "Office Verification", text: "Applications are routed to your Panchayat office or Akshaya center for final checks." },
    { icon: "📩", title: "SMS Confirmation", text: "Get your application ID and status updates by SMS or voice callback." },
  ],
  ml: [
    { icon: "📞", title: "സ്മാർട്ട്ഫോൺ വേണ്ട", text: "ഏത് ലാൻഡ്‌ലൈൻ അല്ലെങ്കിൽ അടിസ്ഥാന ഫോണിലും പ്രവർത്തിക്കും — ആപ്പോ ഇന്റർനെറ്റോ വേണ്ട." },
    { icon: "🗣️", title: "സ്വാഭാവികമായി മലയാളം", text: "മലയാളത്തിൽ സ്വാഭാവികമായി സംസാരിക്കുക. ഇംഗ്ലീഷ് ഫോമുകൾ വേണ്ട." },
    { icon: "📝", title: "ഗൈഡഡ് അപേക്ഷ", text: "AI ഓരോ ചോദ്യവും ഒന്നൊന്നായി ചോദിച്ച് ഫോം പൂരിപ്പിക്കുന്നു." },
    { icon: "✅", title: "സ്പെല്ലിംഗ് സ്ഥിരീകരണം", text: "പേര് പോലുള്ള പ്രധാന വിവരങ്ങൾ സമർപ്പിക്കുന്നതിന് മുമ്പ് സ്ഥിരീകരിക്കുന്നു." },
    { icon: "🏢", title: "ഓഫീസ് പരിശോധന", text: "അപേക്ഷകൾ അന്തിമ പരിശോധനയ്ക്കായി പഞ്ചായത്ത് ഓഫീസിലേക്ക് അയക്കുന്നു." },
    { icon: "📩", title: "SMS സ്ഥിരീകരണം", text: "അപേക്ഷ ഐഡിയും സ്ഥിതി അപ്ഡേറ്റുകളും SMS വഴി ലഭിക്കും." },
  ],
};

export default function Home({ lang }) {
  const t = strings[lang];
  const features = FEATURES[lang];

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div>
            <span className="eyebrow">Gramaswara · Voice-First e-Governance</span>
            <h1 className={lang === "ml" ? "ml-text" : ""}>{t.heroTitle}</h1>
            <p className={lang === "ml" ? "ml-text" : ""}>{t.heroSubtitle}</p>
            <div className="hero-actions">
              <Link to="/assistant" className="btn btn-primary">
                🎙️ {t.heroCta}
              </Link>
              <Link to="/services" className="btn btn-outline">
                {t.heroCtaSecondary}
              </Link>
            </div>
          </div>
          <div className="hero-art">
            <div className="hero-art-orb">🎙️</div>
            <p className="hero-art-caption">
              {lang === "ml" ? (
                <span className="ml-text">"എനിക്ക് വാസസ്ഥല സർട്ടിഫിക്കറ്റ് വേണം..."</span>
              ) : (
                '"I need a residence certificate..."'
              )}
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className={`section-title ${lang === "ml" ? "ml-text" : ""}`}>{t.whyTitle}</h2>
          <p className="section-subtitle">
            {lang === "en"
              ? "Built for elderly citizens, illiterate users, and anyone without reliable internet access."
              : "പ്രായമായവർക്കും, സാക്ഷരതയില്ലാത്തവർക്കും, ഇന്റർനെറ്റ് ഇല്ലാത്തവർക്കും വേണ്ടി രൂപകൽപ്പന ചെയ്തത്."}
          </p>
          <div className="grid-3">
            {features.map((f) => (
              <div className="card" key={f.title}>
                <div className="card-icon">{f.icon}</div>
                <h3 className={lang === "ml" ? "ml-text" : ""}>{f.title}</h3>
                <p className={lang === "ml" ? "ml-text" : ""}>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
