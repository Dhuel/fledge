import Link from 'next/link';

const DESIGN_HUB = 'https://dhuel.github.io/fledge/01_Design/';

// The logo tile, from the logo usage record: a white mark on a purple tile of 40 pixels,
// with the mark in a 22 pixel box, drawn from the centered master on its 64 unit grid.
function LogoTile() {
  return (
    <span className="tile">
      <svg viewBox="0 0 64 64" width="22" height="22" aria-hidden="true" focusable="false">
        <g fill="none" stroke="#ffffff" strokeWidth="6" strokeLinecap="round">
          <path d="M8 30 A24 24 0 0 0 56 30" />
          <ellipse cx="32" cy="20" rx="10" ry="13" fill="#ffffff" stroke="none" />
        </g>
      </svg>
    </span>
  );
}

export default function Home() {
  return (
    <main className="page">
      <Link href="/" className="logo">
        <LogoTile />
        <span className="name">Fledge</span>
      </Link>
      <div className="card">
        <p className="label">Not open yet</p>
        <h1>Fledge is being built</h1>
        <p>Fledge will show your household&apos;s savings and goals in one place. Every figure will be one you entered.</p>
        <p>Fledge is not open for sign-in yet. The design is public, and you can read it as it takes shape.</p>
        <a className="action" href={DESIGN_HUB}>
          See the design so far
        </a>
      </div>
    </main>
  );
}
