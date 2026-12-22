import { appOrigin } from './auth.ts';

// A form on Fledge's own pages names Fledge as where it came from. A form on another site does not,
// so another site cannot press "Sign out" or start a sign-in for a visitor.
export function fromThisSite(request: Request): boolean {
  return request.headers.get('origin') === appOrigin();
}

// Sends the browser on with a fresh request for the next page, carrying the cookies the step set or cleared.
export function seeOther(location: string, cookies: string[] = []): Response {
  const reply = new Response(null, { status: 303, headers: { location } });
  for (const cookie of cookies) reply.headers.append('set-cookie', cookie);
  return reply;
}
