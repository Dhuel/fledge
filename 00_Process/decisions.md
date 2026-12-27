# Decisions

The owner's decisions, in the owner's own words, with the date each was made. A design record says what was decided and why. This page keeps the words that decided it.

A new decision is added at the foot of its day. Nothing here is edited afterwards. If a decision changes, the change is a new entry that names the one it replaces.

Entries start on December 21, 2026. Earlier decisions are in the design records and in the sprint reviews.

## December 21, 2026

### License

- **Fledge is released under the MIT license.** The choice was made earlier the same day, and its words were not kept. The release was approved with: "Yes, commit and push".
- **The copyright line carries the owner's full name.** "sure put my full name"

### Keeping the README true

- **The README is checked against the records before every commit.** "update the readme, verifying it should be a part of the commit process"

### Logo usage

- **A usage guideline is written for the logo.** "I think we should also do a little more on the logo designs as well. Like showing pixel sizing options, how it should be presented on different screens, page logos etc"
- **The four construction questions are answered as suggested, and the other six sections are written.** "yes to all four suggestions, build the other six sections"
- **Logo usage is tracked as a feature in sprint 001.** "yes track Logo usage in Sprint 001 and push e501bf2"
- **Section 2 is approved. The reversed tile is used on dark backgrounds.** "approve, reversed tile for dark backgrounds, show section 3" and "white tile purple mark"
- **Section 3 is approved, with a file added for the reversed tile.** "approve with the reversed tile file added, show section 4"
- **Section 4 is approved, with a smaller mark on the adaptive icon.** "approve with a smaller mark on the adaptive icon, show section 5"
- **Section 5 is approved. Section 6 is sent back for pictures.** "5 looks good, 6 needs images to show"
- **The browser tab file keeps its 48 pixel image.** "keep the 48 pixel image, show section 7"
- **Section 7 is approved, with three additions.** "approve with those three additions, show section 6"
- **Section 6 is approved, with a picture of the one-color mark.** "approve section 6, add the one color picture"
- **The design is approved. Three follow-ups are accepted:** the mark at 22 pixels in the first-visit Home mockup, every mockup redrawn with the centered mark, and a tablet-width mockup. "approve the design, yes to the three follow-ups"
- **All seven sections open by default.** "open section 1 by default too"

### Standards for every design

- **Future designs follow the principles of the logo usage guideline.** "follow these principles for future designs, we want to try to be as clear and detailed as needed to show professionalism"
- **The wording of the standards is approved, and four checks are built for them.** "approve" and "build all four checks"

### Answered questions

- **A page shows the result, not the answered question.** "remove questions if they are answered no? just show the results"
- **The options stay, inside How it got here.** "keep the options in how it got here" and "move the options under how it got here"
- **The working rules say so.** "update the design guide to know to remove annswered questions"

### Publishing

- **Four commits go to the public repository:** the full name and README check, the logo usage guideline, the answered questions, and the design checks. "Yes, push all four"

### The two screens not yet drawn

- **Entering your information and Home once set up are drawn.** "yes draw the two missing screens"
- **Entering your information: one screen for each step, the next step opens after saving, and amounts are in United States dollars for now.** "18, a", "19, b and clicked when all complete" and "20, a". The second answer is read as: the steps show as ticked on Home when all are complete.
- **A saving counts toward one goal for now, and the screens stay close to the current app.** "step 3 can count to only one foe now. keep it close to our current app"

- **The ticked Home is drawn, the folded phone navigation is accepted, and the first-visit Home is redrawn to match with phone padding kept at 16 pixels.** "i dont see the ticked home", "2, sure" and "3, those are/look ok"

- **Setup must not end on a dead end, and each flow is designed from the side of the person using it.** "if all three are done, why would they stay on that screen how would they leave? make sure the flow actually works and makes sense to the users and what they will do"

- **No screen is a dead end. It is a design standard and a recorded lesson.** "add that to your design notes/ leassons learned etc, dont have dead end screens"

- **The flow is accepted, with its three side paths, the setup line, the filled button, the tiles and their order, and the eleventh standard with its check. Three gaps are sent back as changes.** "yes to all, and send the three gaps back as changes". The gaps: tying a saving to a goal, whether a goal is required, and button wording outside setup.

- **The wording of the eleventh standard stays as written.** "standard 11 wording is good, keep it"

- **Entering your information and Home once set up are approved. A goal is not needed to finish setup. Removing and exporting wait for the Settings, Savings and Goals pages.** "yes to all four, approve screens 3 and 4"

- **Pictures made for a review are deleted once they have been seen and answered.** "delete images after you see and provide feedback on them. set that as a standard steering". It covers screenshots and captures made for a review. It does not cover drawings and files that are part of a record in this repository.

### The database account

- **The owner created the database on Neon, through the hosting provider, on the free plan.** "added it". It holds nothing yet. It is connected to Fledge once the app has a project there, and no connection detail is written in this repository.
- **The order for connecting it:** remove the first connection, set up Fledge with the hosting provider, then connect the database to Fledge. "I also think we have to disable neon on dhuel, set up fledge on vercel then connect it to that one"
- **The first connection is removed. The password reset is still owed.** "ok done, which fixes the db password issue too no?" Removing a connection does not change the password, so the reset stays a step before any table is applied.
- **The database password is reset.** "ok done, password is reset and .env downloaded to desktop". The step is closed on the owner's word, since checking it would mean reading a secret. The downloaded settings file stays with the owner. No agent opens it, and it never enters this repository.

### How the work is run

Four questions were put together, each with a suggested answer. The answer to all four was: "yes to all"

- **Commits carry no co-author line for the AI agents.** The README says that AI agents write the code.
- **The repeated rows are removed from the sprint 001 order of work.**
- **The owner creates the database account.** The project is then set up together. No password or connection detail is written in any file.
- **This page is kept.**

### The bare app and the sign-in library

Three questions were put together on December 22, 2026. The answer was: "yes merge bare-app, Better Auth, 7 days"

- **The bare app is merged into the main branch.** It is one page, built with Next.js, that passes every check.
- **Sign-in uses the Better Auth library.** Auth.js version 5 and code written for Fledge alone were the options not chosen. Three points are confirmed before the specification is approved: password sign-in stays off, the exact tables it adds, and that its usage reporting can be switched off. If one fails, the choice returns to the owner.
- **A session ends after 7 days without use.** 30 days was the option not chosen.
- **The sign-in specification is shown to the owner before anything is built to it or pushed.** "show me the sign-in specification when it's ready dont just push". An earlier answer, "we can push once built", is read as intent and does not replace that look.
- **Five gaps in the first draft of the sign-in specification are fixed before it is approved.** "Yes, fix gaps first". The gaps: unverified addresses, how long refusals are kept, who the administrator is, five requirements without a test, and how Google's tokens are kept out.
- **Invitations are added by a command, a session keeps no network address or browser description, and a removed address loses access at once. The list starts with the owner's own address only.** "a for all, only [the owner's own email address] will be allowed at first for my testing". The address itself is not written in this repository.
- **The sign-in specification is approved. Refusal records are kept 30 days, and the refused screen gains one line for an address Google has not confirmed.** "Approve, a and a". The line is drawn on the sign-in design record before it is built.
- **The refused screen for an unconfirmed address is accepted with two fixes.** "refused screen yes with the two fixes". The fixes: the screen tells the person what to do next, and the "Use another account" button gets side padding. The heading stays the same.

### Design before building

- **Home is fully designed before building starts.** "ok, lets fully design how that will look first after all required or optional data is there. Then once all tht is determined, we can start building". It is read as: Home is drawn with everything a household can enter, and the sign-in build waits until that design is settled. The approved sign-in specification stands.
- **The sign-in build stays on hold until Home is designed.** "yes hold the sign-in build until Home is designed"
- **The Home design follows the full process, and the design pages are kept up to date as it goes.** "show me the first Home drawing when it's ready and make sure we follow all the correct processes and update design"
- **The sign-in build may start, landing on the first-visit Home for now.** "i guess we could start on the sign in designs since it's approved but it needs somewhere to land". The owner went on: "so maybe the default home screen for now then we can update data entry". This replaces the hold above.
- **Home with everything entered is parked until after the build, and the first-visit Home is reworked first.** The owner found what was displayed completely different from the current app, then wrote: "lets stick with just first visit for now and update it to be "better" save the everything entered for later after we build it". Questions Q31 to Q33 are parked with the record and are not answered.
- **The first-visit Home is put to the owner as drawn options.** "just give me options, its probably ok as is". The owner found it differed from the current app in layout, look and what is shown, and liked the approved screen. Three options are drawn on a review page. The approved record is unchanged until one is chosen.
- **The first-visit Home is option B, with three things removed.** "B but no 0 of 3 done", then "we can prob also reove Savings after step 2 and goals after step 3 buttons. they are already there", then "no about page. we are keeping info dumps to the ?". The count of steps, the two cards under the list and the About card are removed. Explanation sits only behind the "?". The drawing waits for approval on the first-visit Home record.
- **The Next tag is removed from the current step.** "remove the next tag, shouldn't it be active or current instead of next?". The current step keeps its outline and the one filled button, and a screen reader hears it named as the current step.
- **The drawing must show that each step has its own form with a Save button.** "is there a finish button to end it early? or are all required. even then it needs a save or continue button after the data is entered". The form behind step 1 is drawn beside Home. Steps 1 and 2 are needed, and the goal can be skipped.
- **The simpler first-visit Home is approved, and a twelfth design standard is agreed in principle.** "Approve, yes to Q36". The standard: a drawing whose button opens another screen shows or names that screen beside it. Its wording goes to the owner before it is added.
- **The twelfth design standard is added as worded.** "yes add the twelfth standard as worded". It reads: every button shows where it goes. A drawing whose button opens another screen shows that screen beside it, or names it in the caption. A check comes with it.

### Building sign-in

- **Sign-in is built in its own session.** "start the sign-in build"
- **The daily job is locked, and the owner tries the build before it is merged.** "lock the daily job, i need to test before the merge. give me a url". A copy ran on the owner's computer with a stand-in for Google and four made-up people.
- **The build may go ahead after the owner tried it.** "that's ok to push". The owner described what they saw as screens with no real functionality yet. What is merged is working sign-in code, its database script and its tests. Home after sign-in is a plain landing page by the owner's choice.

### Keeping the repository organized

- **The repository stays tight and organized, and a repository page is linked with the design pages.** "good, keep the repo nice tight and organized but those pages need to be linked so i can through them, design and repo.html". The page shows what is in the repository and where each feature stands. It is built from the repository and the stage records, and it links to the design hub and the process page.

### The first-visit Home specification

- **The specification for the first-visit Home is approved, with the first option for each of its three questions.** "Approve, a for all". Home and step 1 are built first, and a link to a page not built yet opens a short page that leads back to Home. A household name is at most 60 characters. Saving a changed name returns to Home.

### The first-visit Home build

- **The build of Home and step 1 is merged, and its working answers are kept.** "keep all 5, push". The owner chose after seeing a picture of each choice. Buttons and navigation lines are 44 pixels tall, and the drawings are corrected to match. On a phone the household name sits in the open menu. A refusal message takes the help line's place. Every save of a name is recorded, even an unchanged one. The four points that do not show on screen stay as built.

## December 26, 2026

### Work resumes

- **The pause on Fledge is lifted.** "Yes, lift the pause". The owner paused the work on December 23, 2026, and answered by button on the new computer. Nothing is published without a yes typed in the Fledge session.

### The Entering your information specification

The owner answered the five questions of the specification by button, one at a time. Each quote is the button chosen.

- **The end of setup is one date on the household (Q42).** "One date on the household". It is set once by "Save and finish" or "Skip for now" and never cleared.
- **The forms are built together with Home once set up (Q43).** "Wait and build together". This was the second option, not the suggested one. No page stands in for Home once set up, and the specification is rewritten to say so.
- **"Change" on step 2 opens the name, the amount and the date (Q44).** "Name, amount and date". A new amount or date adds a balance and keeps the earlier one.
- **The limits stand as listed (Q45).** "Yes, as listed". A name of at most 60 characters. An amount from 0 to under 1 billion. A saving's date of today or earlier. A target above 0, with a date after today.
- **An amount may be typed with commas (Q46).** "Yes, accept commas". "1,250.50" is accepted and stored as 1250.50.
- **The specification for Entering your information is approved.** "Approve". The owner approved it by button after the five answers were written in. Its build waits for the specification of Home once set up.
### The sign-in build

- **The sign-in build is approved.** "Approve the build". The owner approved it by button. Before that, all five built screens were checked against their drawings at 1440 and 390 pixels. Sign-in is not live. Hosting, the database tables, the Google credentials and the privacy notice each wait for the owner's word.
### The gallery

- **A gallery shows each built screen beside its drawing.** "I want a similar setup here so i can visually see what is being done easi;ly", then "Build the gallery". It follows the way the owner reviews mockups elsewhere: every built screen is pictured, compared with its drawing, and each difference is called a bug or a drawing out of date.
- **The step 1 form is redrawn with the navigation Home has.** "Redraw it". The gallery found the drawing behind the build. The build was right, so the drawing changed and the app did not.
### The first-visit Home build

- **The build of Home and step 1 is approved.** "Approve the build". The owner approved it by button, with the gallery open on its six screens, each matching its drawing at 1440 and 390 pixels. It is not live, and nothing is released until the forms behind steps 2 and 3 exist.
### Commit addresses

- **The seven commits of December 26, 2026 stay as they are, and later commits use the private address.** "leave them, it's fine but fix going forward". The owner typed this to the overseer of all sections, which relayed it. The seven commits carry a different author address from the earlier ones, because this copy of the repository was made fresh on a new computer. A check now stops a commit that does not use a private GitHub address.
### The Home once set up specification

The owner answered the six questions of the specification by button, one at a time. Each quote is the button chosen.

- **Home lists savings and goals in the order they were added (Q47).** "Order added". Oldest first, so a rename moves nothing. Each saving and each goal holds when it was added.
- **A dismissed line is remembered for each member (Q48).** "Per member, saved". It is stored in the database, and it stays dismissed on every device.
- **"Updated" shows the date the amount was true (Q49).** "Date amount was true". It is the date the person typed. The name beside it is the member who entered it.
- **Home shows the amount with the latest date (Q50).** "Latest date's amount". A balance saved with an earlier date is kept in the history, and Home shows no change.
- **A goal that is reached or past its date keeps the same row (Q51).** "Same row, no new wording". The amount still needed stops at zero, and the bar stops at full.
- **The progress bar fills in green (Q52).** "Green". It is the green of the confirming line. Purple stays for the one filled button.
- **The specification for Home once set up is approved.** "Approve". The owner approved it by button after the six answers were written in. Its build covers Home after setup, the five forms, and setup steps 2 and 3.
### The clean-up review and questions

The owner typed these to the overseer of all sections, which relayed them.

- **A build gets a clean-up review before final approval.** "I want it to go through another review that's primarily focused on cleaning up the unnecessary code or items created wile working on the item". The same sentence goes on: "removing them, then ensuring that it still works as expected without those items." Also: "We want to limit the unnecessary and unused items." The Review stage gains a step for it, before the owner approves.
- **A session may remove its own working files.** "yes, sessions can clear their own scratch". Anything a session did not make still needs the owner's word.
- **Questions pass a reviewer before they reach the owner.** "I want questions to go through a reviewer before they come to me". The overseer of all sections checks each question against earlier answers and standing rules first.
- **The Home and form drawings are redrawn with the built navigation.** The reviewer ruled this settled by the earlier "Redraw it", given for the same kind of difference. The owner sees the result at approval.
- **An unknown saving or goal address gets a page with a way back.** The reviewer ruled this settled by the standing rule that no screen is a dead end.
### The build of setup steps 2 and 3 and Home once set up

- **The five commits of the build are published.** "Yes, push them". The owner typed this in the Fledge session on December 27, 2026.
- **The build is approved.** "Approve the build". The owner approved it by button on December 27, 2026. It covers setup steps 2 and 3, Home once set up and the five forms. It is not live.
- **Tests written after the code are accepted for this build.** The approval question said so in one line. Tests came after the code for stage 1 and partly for stage 2. All 69 specified tests exist and pass, and tests are written first from now on.
