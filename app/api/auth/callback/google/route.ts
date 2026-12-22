import { getAuth } from '@/lib/auth.ts';

// Where Google sends a person back to. This is the only address of the sign-in library that the app opens.
// Its other addresses, such as the ones for a password, do not exist here (R1).
export function GET(request: Request) {
  return getAuth().handler(request);
}
