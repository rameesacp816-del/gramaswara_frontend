import { Link } from "react-router-dom";

function WelcomeIllustration() {
  return (
    <svg
      className="citizen-auth-illustration"
      viewBox="0 0 560 390"
      role="img"
      aria-label="Illustration of a welcoming village council building and a citizen using voice services"
    >
      <circle cx="278" cy="184" r="152" fill="#ffffff" opacity=".08" />
      <circle cx="278" cy="184" r="119" fill="#ffffff" opacity=".06" />
      <path d="M75 310c57-68 123-75 201-25 62-39 138-40 211 25v48H75z" fill="#317b63" />
      <path d="M110 311c49-41 95-51 151-20 57-31 114-36 186 20" fill="none" stroke="#77b49a" strokeWidth="5" strokeLinecap="round" />
      <rect x="194" y="144" width="172" height="133" rx="8" fill="#f3f6e8" />
      <path d="M176 151l104-67 104 67z" fill="#e5c779" />
      <path d="M261 90l19-20 19 20" fill="none" stroke="#fff4d2" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="265" y="100" width="30" height="29" rx="3" fill="#d9e7ce" />
      <path d="M280 103v22M269 114h22" stroke="#317b63" strokeWidth="3" strokeLinecap="round" />
      <rect x="210" y="163" width="31" height="40" rx="4" fill="#b9d8c6" />
      <rect x="251" y="163" width="31" height="40" rx="4" fill="#b9d8c6" />
      <rect x="292" y="163" width="31" height="40" rx="4" fill="#b9d8c6" />
      <rect x="333" y="163" width="19" height="40" rx="4" fill="#b9d8c6" />
      <path d="M209 214h143v63H209z" fill="#dce8d3" />
      <path d="M265 277v-43a15 15 0 0130 0v43" fill="#678f75" />
      <path d="M190 278h181" stroke="#f3f6e8" strokeWidth="8" strokeLinecap="round" />
      <rect x="72" y="115" width="87" height="58" rx="16" fill="#f9fcf5" />
      <path d="M104 174l-9 13 22-13" fill="#f9fcf5" />
      <path d="M92 145h6m11 0h6m11 0h6" stroke="#38856a" strokeWidth="6" strokeLinecap="round" />
      <path d="M432 125c15-12 25-11 38 0m-34 11c10-8 17-8 27 0m-22 11c5-4 9-4 14 0" fill="none" stroke="#bce2cc" strokeWidth="4" strokeLinecap="round" />
      <path d="M142 293c-12-27-12-52 0-75 12 23 12 48 0 75zm-13-19c-20-10-32-26-37-48 21 6 36 21 43 43zm26 0c20-10 32-26 37-48-21 6-36 21-43 43z" fill="#95c7a6" />
      <path d="M415 293c-11-25-11-48 0-69 11 21 11 44 0 69zm-12-17c-18-9-29-24-34-44 19 5 33 19 40 40zm24 0c18-9 29-24 34-44-19 5-33 19-40 40z" fill="#95c7a6" />
      <circle cx="460" cy="211" r="20" fill="#f3c9a5" />
      <path d="M440 209c2-20 36-25 41-2-9-4-17-10-21-17-4 10-10 15-20 19z" fill="#253b42" />
      <path d="M438 269c0-25 10-39 23-39s23 14 23 39v30h-46z" fill="#e5a56e" />
      <path d="M449 252l12 12 12-12" fill="none" stroke="#fff4e8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M461 264v20" stroke="#fff4e8" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export default function CitizenAuthLayout({ children }) {
  return (
    <main className="citizen-auth-page">
      <section className="citizen-auth-form-side">
        <div className="citizen-auth-form-wrap">
          <Link to="/" className="citizen-auth-brand" aria-label="Gramaswara home">
            <span className="citizen-auth-mark" aria-hidden="true">
              <svg viewBox="0 0 36 36">
                <path d="M18 29V10m0 8c-5 0-8-3-8-7 5 0 8 3 8 7zm0-5c0-5 3-8 8-8 0 5-3 8-8 8zm0 12c-4 0-6-2-6-5 4 0 6 2 6 5zm0-8c0-4 2-6 6-6 0 4-2 6-6 6z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span>
              <strong>Gramaswara</strong>
              <small>VOICE-FIRST E-GOVERNANCE</small>
            </span>
          </Link>
          {children}
          <Link to="/" className="citizen-auth-home-link">← Back to home</Link>
        </div>
      </section>

      <aside className="citizen-auth-welcome">
        <div className="citizen-auth-welcome-inner">
          <span className="citizen-auth-eyebrow">YOUR PANCHAYAT, WITH YOU</span>
          <WelcomeIllustration />
          <h2>Your Panchayat Services,<br />Just a Call Away.</h2>
          <p>
            A simpler way to connect with local government. Access essential
            services by voice, with support designed for every member of your
            community.
          </p>
          <div className="citizen-auth-benefits">
            <span><i>✓</i> Easy access for everyone</span>
            <span><i>✓</i> Voice-first and inclusive</span>
            <span><i>✓</i> Your local services, made simple</span>
          </div>
        </div>
        <div className="citizen-auth-welcome-footer">Connecting communities to the services they need.</div>
      </aside>
    </main>
  );
}
