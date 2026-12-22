import { getAuth } from '@/lib/auth.ts';
import { fromThisSite, seeOther } from '@/lib/requests.ts';
import { REFUSAL_COOKIE } from '@/lib/sign-in/refusal.ts';

// R15: "Sign out" and "Not you? Sign out" end the session at once and return to the sign-in screen.
// On the refused screen there is no session, so this only forgets the refused address and returns there.
export async function POST(request: Request) {
  if (!fromThisSite(request)) return new Response(null, { status: 403 });
  const cookies = [`${REFUSAL_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`];
  try {
    const { headers } = await getAuth().api.signOut({ headers: request.headers, returnHeaders: true });
    cookies.push(...headers.getSetCookie());
  } catch {
    // No session to end.
  }
  return seeOther('/sign-in', cookies);
}
