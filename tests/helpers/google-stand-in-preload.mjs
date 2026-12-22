// Loaded into the built app when the tests start it, so the app under test talks to the stand-in for Google.
import { installGoogleStandIn } from './google-stand-in.mjs';

installGoogleStandIn();
