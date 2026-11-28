import { useId, useState } from "react";

export default function ServiceAccordion({ title, children }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <section className={`service-accordion${open ? " open" : ""}`}>
      <h2>
        <button
          className="service-accordion-trigger"
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((current) => !current)}
        >
          <span>{title}</span>
          <span className="service-accordion-icon" aria-hidden="true">{open ? "−" : "+"}</span>
        </button>
      </h2>
      <div className="service-accordion-panel" id={panelId} aria-hidden={!open}>
        <div className="service-accordion-content">{children}</div>
      </div>
    </section>
  );
}
