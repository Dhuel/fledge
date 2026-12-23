import type { Metadata } from 'next';
import { Shell, signedIn } from '../../shell.tsx';
import { HouseholdForm } from './form.tsx';

export const metadata: Metadata = { title: 'Name your household | Fledge' };

// The form behind step 1 (R25). It uses the same top bar and navigation as Home (R43).
// A household with no name sees an empty field. One with a name sees it, as "Change" on Home promises (R29).
export default async function NameYourHousehold() {
  const { person, setup } = await signedIn();
  return (
    <Shell person={person} setup={setup} inView="home">
      <p className="crumb">Home / Set up / Step 1 of 3</p>
      <h1 className="formTitle">Name your household</h1>
      <HouseholdForm saved={setup.household.name} />
    </Shell>
  );
}
