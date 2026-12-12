import Logo from './Logo.jsx';
import { DocumentIcon } from './Icons.jsx';

/*
 * Illustration for the left panel: a latte seen from above. It's drawn with
 * plain SVG shapes so no image file is needed. To use your own photo instead,
 * see the comment at the top of styles/auth.css.
 */
function LatteArt() {
  return (
    <svg className="hero-art" viewBox="0 0 400 400" aria-hidden="true">
      <defs>
        <radialGradient id="coffeeGlow" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#a8683f" />
          <stop offset="100%" stopColor="#5a321d" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="208" r="188" fill="#000" opacity="0.28" />
      <circle cx="200" cy="200" r="188" fill="#e9dccb" />
      <circle cx="200" cy="200" r="170" fill="#f6eee2" />
      <circle cx="200" cy="200" r="122" fill="#fbf5ec" />
      <circle cx="200" cy="200" r="108" fill="url(#coffeeGlow)" />
      <g fill="#f3e3c8">
        <path d="M200 120c26 6 40 26 34 50-8-10-22-16-34-16s-26 6-34 16c-6-24 8-44 34-50Z" />
        <path d="M200 160c20 4 34 20 30 40-6-8-18-14-30-14s-24 6-30 14c-4-20 10-36 30-40Z" />
        <path d="M200 198c16 4 28 18 24 36-5-7-14-12-24-12s-19 5-24 12c-4-18 8-32 24-36Z" />
      </g>
      <path d="M200 232v44" stroke="#f3e3c8" strokeWidth="9" strokeLinecap="round" />
    </svg>
  );
}

/*
 * The shared layout of the Login and Register pages:
 * a dark brand panel on the left and the form card on the right.
 */
export default function AuthShell({ heroTitle, heroText, cardTitle, cardSubtitle, children }) {
  return (
    <div className="auth-page">
      <aside className="auth-hero">
        <Logo size="lg" />
        <div className="hero-copy">
          <h2>{heroTitle}</h2>
          <p>{heroText}</p>
        </div>
        <LatteArt />
      </aside>

      <main className="auth-main">
        <div className="auth-mobile-logo">
          <Logo />
        </div>

        <div className="auth-card">
          <div className="auth-card-head">
            <span className="auth-card-icon">
              <DocumentIcon size={22} />
            </span>
            <h1>{cardTitle}</h1>
            <p>{cardSubtitle}</p>
          </div>

          {children}
        </div>
      </main>
    </div>
  );
}