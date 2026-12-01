import strings from "../i18n/strings";

export default function Footer({ lang }) {
  return (
    <footer className={`footer${lang === "ml" ? " ml-text" : ""}`}>
      <div className="container">
        Gramaswara — {strings[lang].footerDescription} {new Date().getFullYear()}.
      </div>
    </footer>
  );
}
