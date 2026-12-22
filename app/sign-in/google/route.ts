import { getAuth } from '@/lib/auth.ts';
import { fromThisSite, seeOther } from '@/lib/requests.ts';
import { AFTER_SIGN_IN } from '@/lib/sign-in/auth.ts';
import { REFUSAL_COOKIE } from '@/lib/sign-in/refusal.ts';

// Pressing "Sign in with Google" or "Use another account" (R1, R16). The browser is sent on to Google.
export async function POST(request: Request) {
  if (!fromThisSite(request)) return new Response(null, { status: 403 });
  const form = await request.formData().catch(() => null);
  const { headers, response } = await getAuth().api.signInSocial({
    body: { provider: 'google', ...AFTER_SIGN_IN },
    headers: request.headers,
    returnHeaders: true,
  });
  if (!response.url) return seeOther('/sign-in');
  const google = new URL(response.url);
  // R16: "Use another account" asks Google to show its account chooser.
  if (form?.get('account') === 'choose') google.searchParams.set('prompt', 'select_account');
  return seeOther(google.toString(), [...headers.getSetCookie(), `${REFUSAL_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`]);
}
