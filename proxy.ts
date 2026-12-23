import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { appOrigin, getAuth } from './lib/auth.ts';

// R13: every page needs a session, except the sign-in screen and the refused screen.
// The paths below are the two screens and the steps of signing in and out. Everything else is closed.
const OPEN = ['/sign-in', '/sign-in/google', '/not-invited', '/sign-out', '/api/auth/callback/google', '/api/jobs/remove-old-refusals'];

export async function proxy(request: NextRequest) {
  if (OPEN.includes(request.nextUrl.pathname)) return NextResponse.next();
  // A request that changes something must name Fledge as the site it came from. A form on another site does not,
  // so it cannot save anything for a signed-in visitor. The open paths above make the same check themselves.
  const reads = request.method === 'GET' || request.method === 'HEAD';
  if (!reads && request.headers.get('origin') !== appOrigin()) return new NextResponse(null, { status: 403 });
  // The session is looked up in the database, so a made-up cookie or an ended session opens nothing.
  // Looking it up counts as use and gives the session 7 more days (R14). The renewed cookie rides on the reply.
  const { headers, response: session } = await getAuth().api.getSession({ headers: request.headers, returnHeaders: true });
  const reply = session ? NextResponse.next() : NextResponse.redirect(new URL('/sign-in', request.url));
  for (const cookie of headers.getSetCookie()) reply.headers.append('set-cookie', cookie);
  return reply;
}

// Files the pages themselves need, such as styles and the typeface, are served without a session.
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
