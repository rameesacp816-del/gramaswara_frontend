import { useState } from "react";

export default function PasswordInput({
  id,
  label,
  value,
  onChange,
  autoComplete,
  required = true,
  minLength,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="citizen-field">
      <label htmlFor={id}>{label}</label>
      <div className="citizen-password-wrap">
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          required={required}
          minLength={minLength}
          maxLength={72}
        />
        <button
          className="citizen-password-toggle"
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          {visible ? (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.7a2 2 0 002.7 2.7M9.9 5.2A10.7 10.7 0 0112 5c5.2 0 8.6 4.2 9.5 6-.4.8-1.3 2-2.6 3.2M6.2 6.3C3.9 7.7 2.8 9.6 2.5 11c.9 1.8 4.3 6 9.5 6 1 0 2-.2 2.9-.5" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" /><circle cx="12" cy="12" r="2.7" /></svg>
          )}
        </button>
      </div>
    </div>
  );
}
