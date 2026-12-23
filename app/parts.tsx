// Pieces the sign-in screens share. Each follows the drawings on 01_Design/screens/1-sign-in.html.

// The logo tile, from the logo usage record: a white mark on a purple tile of 40 pixels,
// with the mark in a 22 pixel box, drawn from the centered master on its 64 unit grid.
export function Logo({ line }: Readonly<{ line?: string }>) {
  return (
    <div className="logo">
      <span className="tile">
        <svg viewBox="0 0 64 64" width="22" height="22" aria-hidden="true" focusable="false">
          <g fill="none" stroke="#ffffff" strokeWidth="6" strokeLinecap="round">
            <path d="M8 30 A24 24 0 0 0 56 30" />
            <ellipse cx="32" cy="20" rx="10" ry="13" fill="#ffffff" stroke="none" />
          </g>
        </svg>
      </span>
      <span className="names">
        <span className="name">Fledge</span>
        {line ? <span className="line">{line}</span> : null}
      </span>
    </div>
  );
}

// The round letter that marks a Google button in the drawings.
export function GoogleLetter() {
  return (
    <span className="letter" aria-hidden="true">
      G
    </span>
  );
}

export function Check() {
  return (
    <svg className="check" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
      <path d="M4 10.5 L8 14.5 L16 5.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Lock() {
  return (
    <svg className="lock" viewBox="0 0 48 48" width="40" height="40" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <rect x="10" y="21" width="28" height="20" rx="4" />
        <path d="M16 21 V15 A8 8 0 0 1 32 15 V21" />
      </g>
    </svg>
  );
}

// R15: ends the session and returns to the sign-in screen. A form, so it works before any script has loaded.
// On the sign-in screens it is drawn as a link. In the top bar and the phone menu it is drawn as a button.
export function SignOut({ label, className = 'link' }: Readonly<{ label: string; className?: string }>) {
  return (
    <form action="/sign-out" method="post">
      <button type="submit" className={className}>
        {label}
      </button>
    </form>
  );
}
