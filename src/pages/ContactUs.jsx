import { useState } from "react";
import contact from "../config/contact";
import api from "../api/axios";

const TEXT = {
  en: {
    eyebrow: "Get in touch",
    title: "Contact Us",
    intro: "Send a message to the Gramaswara team. For official service decisions, contact the concerned Panchayat office or Akshaya centre.",
    information: "Contact information",
    phone: "Phone",
    email: "Email",
    address: "Office address",
    hours: "Working hours",
    notConfigured: "Official contact details have not been configured yet.",
    formTitle: "Send us a message",
    name: "Name",
    phoneLabel: "Phone",
    emailLabel: "Email",
    message: "Message",
    send: "Send message",
    sending: "Sending…",
    required: "Please complete all fields with valid information.",
    phoneInvalid: "Enter a valid phone number.",
    success: "Your message has been sent successfully.",
    failure: "We could not send your message. Please try again later.",
    unavailable: "The contact form is not configured at the moment. Please try again later.",
    rateLimited: "Too many messages were sent. Please wait a while and try again.",
    emailInvalid: "Enter a valid email address.",
    namePlaceholder: "Your name",
    phonePlaceholder: "Your phone number",
    emailPlaceholder: "you@example.com",
    messagePlaceholder: "How can we help?",
  },
  ml: {
    eyebrow: "ബന്ധപ്പെടുക",
    title: "ഞങ്ങളെ ബന്ധപ്പെടുക",
    intro: "ഗ്രാമസ്വര ടീമിന് സന്ദേശം അയയ്ക്കുക. ഔദ്യോഗിക സേവന തീരുമാനങ്ങൾക്കായി ബന്ധപ്പെട്ട പഞ്ചായത്ത് ഓഫീസിനെയോ അക്ഷയ കേന്ദ്രത്തെയോ സമീപിക്കുക.",
    information: "ബന്ധപ്പെടാനുള്ള വിവരങ്ങൾ",
    phone: "ഫോൺ",
    email: "ഇമെയിൽ",
    address: "ഓഫീസ് വിലാസം",
    hours: "പ്രവർത്തന സമയം",
    notConfigured: "ഔദ്യോഗിക ബന്ധപ്പെടൽ വിവരങ്ങൾ ഇതുവരെ ക്രമീകരിച്ചിട്ടില്ല.",
    formTitle: "സന്ദേശം അയയ്ക്കുക",
    name: "പേര്",
    phoneLabel: "ഫോൺ",
    emailLabel: "ഇമെയിൽ",
    message: "സന്ദേശം",
    send: "സന്ദേശം അയയ്ക്കുക",
    sending: "അയയ്ക്കുന്നു…",
    required: "സാധുവായ വിവരങ്ങൾ ഉപയോഗിച്ച് എല്ലാ ഫീൽഡുകളും പൂരിപ്പിക്കുക.",
    phoneInvalid: "സാധുവായ ഫോൺ നമ്പർ നൽകുക.",
    success: "നിങ്ങളുടെ സന്ദേശം വിജയകരമായി അയച്ചു.",
    failure: "സന്ദേശം അയയ്ക്കാനായില്ല. പിന്നീട് വീണ്ടും ശ്രമിക്കുക.",
    unavailable: "ഇപ്പോൾ ബന്ധപ്പെടൽ ഫോം ക്രമീകരിച്ചിട്ടില്ല. പിന്നീട് വീണ്ടും ശ്രമിക്കുക.",
    rateLimited: "നിരവധി സന്ദേശങ്ങൾ അയച്ചിട്ടുണ്ട്. കുറച്ച് കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുക.",
    emailInvalid: "സാധുവായ ഇമെയിൽ വിലാസം നൽകുക.",
    namePlaceholder: "നിങ്ങളുടെ പേര്",
    phonePlaceholder: "നിങ്ങളുടെ ഫോൺ നമ്പർ",
    emailPlaceholder: "you@example.com",
    messagePlaceholder: "എങ്ങനെ സഹായിക്കാനാകും?",
  },
};

const contactRows = [
  ["phone", "phone"],
  ["email", "email"],
  ["address", "address"],
  ["hours", "hours"],
];

export default function ContactUs({ lang }) {
  const t = TEXT[lang];
  const [form, setForm] = useState({ name: "", phone: "", email: "", message: "" });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const updateForm = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setFeedback({ type: "", text: "" });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const normalizedPhone = form.phone.replace(/[\s()-]/g, "");
    if (!/^\+?[1-9]\d{9,14}$/.test(normalizedPhone)) {
      setFeedback({ type: "error", text: t.phoneInvalid });
      return;
    }
    setSubmitting(true);
    setFeedback({ type: "", text: "" });
    try {
      await api.post("/contact", form);
      setForm({ name: "", phone: "", email: "", message: "" });
      setFeedback({ type: "success", text: t.success });
    } catch (error) {
      const status = error.response?.status;
      const field = error.response?.data?.field;
      const text = status === 503
        ? t.unavailable
        : status === 429
          ? t.rateLimited
          : status === 400 && field === "email"
            ? t.emailInvalid
            : status === 400 && field === "phone"
              ? t.phoneInvalid
              : status === 400
                ? t.required
            : t.failure;
      setFeedback({ type: "error", text });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className={`contact-page ${lang === "ml" ? "ml-text" : ""}`}>
      <div className="container">
        <header className="contact-page-heading">
          <span className="contact-eyebrow">{t.eyebrow}</span>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </header>

        <div className="contact-layout">
          <section className="contact-card" aria-labelledby="contact-info-title">
            <h2 id="contact-info-title">{t.information}</h2>
            {contactRows.some(([key]) => contact[key]) ? (
              <dl className="contact-info-list">
                {contactRows.map(([key, label]) => {
                  const value = contact[key];
                  if (!value) return null;
                  return (
                    <div className="contact-info-row" key={key}>
                      <dt>{t[label]}</dt>
                      <dd>
                        {key === "phone" ? (
                          <a href={`tel:${value.replace(/[^+0-9]/g, "")}`}>{value}</a>
                        ) : key === "email" ? (
                          <a href={`mailto:${value}`}>{value}</a>
                        ) : value}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            ) : (
              <p className="contact-not-configured" role="status">{t.notConfigured}</p>
            )}
          </section>

          <section className="contact-card" aria-labelledby="contact-form-title">
            <h2 id="contact-form-title">{t.formTitle}</h2>
            <form className="contact-form" onSubmit={handleSubmit}>
              <label>
                <span>{t.name}</span>
                <input
                  autoComplete="name"
                  name="name"
                  value={form.name}
                  onChange={updateForm}
                  placeholder={t.namePlaceholder}
                  minLength={2}
                  maxLength={100}
                  required
                />
              </label>
              <label>
                <span>{t.phoneLabel}</span>
                <input
                  autoComplete="tel"
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={updateForm}
                  placeholder={t.phonePlaceholder}
                  minLength={10}
                  maxLength={25}
                  required
                />
              </label>
              <label>
                <span>{t.emailLabel}</span>
                <input
                  autoComplete="email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={updateForm}
                  placeholder={t.emailPlaceholder}
                  maxLength={254}
                  required
                />
              </label>
              <label>
                <span>{t.message}</span>
                <textarea
                  name="message"
                  value={form.message}
                  onChange={updateForm}
                  placeholder={t.messagePlaceholder}
                  minLength={10}
                  maxLength={5000}
                  rows={5}
                  required
                />
              </label>
              {feedback.text && (
                <p className={`contact-feedback contact-feedback--${feedback.type}`} role={feedback.type === "error" ? "alert" : "status"}>
                  {feedback.text}
                </p>
              )}
              <button className="btn btn-primary contact-submit" type="submit" disabled={submitting}>
                {submitting ? t.sending : t.send}
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
