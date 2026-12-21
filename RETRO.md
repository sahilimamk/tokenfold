# What happened during the build

This is an AI-assisted account of the work visible in the project and its tests. The initial discussion and starter date to December 16. Implementation, testing and publication happened on December 21. The ratings below assess this build. They are not a personal statement by the applicant.

## 1. The hardest bug

At phone width the first version looked fine until someone needed to tell two models in the same family apart. The field showed “Claude Sonnet…” and hid the version. Below the estimate, the table cut off the monthly price heading. Both problems mattered more than a broken margin. A user could compare the wrong models or miss the price that explained the recommendation.

The first clue was a screenshot of the app in a narrow browser. The obvious suspect was the font size. The desktop screenshot showed the full names, and the selected option contained the correct value, so the problem was how much space the controls had. Two fields shared a row even when each field got less than half the width of a phone.

The fix was to stack provider and model on narrow screens and give the comparison a row per model, with its price aligned on the right. The new mobile capture shows the complete selected name. The useful regression check is whether a reader can identify the model, its version and its monthly price without swiping sideways.

## 2. A decision that changed

The first release served everything from a single Worker. That was a reasonable place to begin. One deploy shipped the calculator, the database endpoints and the image generator. A report link could include a dollar figure in its preview because the server already knew which report the visitor wanted.

The request to move the public experience to another host changed the decision. The calculator has no good reason to wait on a server while someone edits a token count. It already has the full price catalog and the arithmetic runs in the browser. GitHub Pages can serve all of that directly from the same repository as the tests.

The trade-off shows up when someone shares the result. A static host sends the same initial HTML for every query string. A link unfurler cannot count on running the calculator. The app therefore offers a Pages link for readers and a server-rendered version for social cards. The existing database still holds the report. A new integration test checks that the Pages origin can create and read it and that an unrelated browser origin cannot submit it.

## 3. The intake prompt and its limits

There is no record of a live sequence of prompt experiments, so a claim that an early model answered incorrectly would be misleading. The inputs used in validation and the failure cases in the test suite are the evidence available.

Consider “We run 40k chats a month and tag 200k tickets overnight.” A single set of fields cannot represent this description. One monthly request count loses the distinction between the two jobs, and one shared delay percentage could incorrectly move a live support conversation into a batch. The prompt asks for one record per job, makes the unit conversion explicit and requires each estimated value to appear in an inferred-fields list. The schema then checks the types and ranges. For instance, an output containing the string “50000” instead of a number is rejected.

The local parser splits this example into separate jobs. The most important missing test is to run the same input against the real service and inspect the inferred fields. A mock returning valid JSON proves the review plumbing works. It cannot show whether the model understood what “overnight” means. This build has no configured inference key, so that remains open.

## 4. How AI coding tools were used

OpenAI Codex produced the application code, researched pricing pages, created tests, prepared the deployment workflow and drafted the documentation. It also generated the screenshots through a running browser and assembled the narrated-by-text demo. This was substantial implementation help. The applicant should review the assumptions before explaining or endorsing them.

One mistake showed up during the browser review. The first table gave three balanced models the same suggestion to check edge cases. It looked complete because all the cells contained text, but none helped a user choose between the options. The replacement points out concrete differences, such as a missing cache discount, a preview endpoint or a cache-write premium. Each job also has a specific test to try.

The calculation is deliberately independent of the language model. Tests check the list bill by hand, protect the minimum cache length and verify that routing, switching and discounts sum to the total. Pricing still needs periodic human review. The most uncertain output is whether a particular model is good enough on a particular task. The tier file labels those calls as judgment, and this project claims no customer evidence for them.

## 5. Provisional assessment of the work

- **Discipline, 2/10.** The setup happened early, but the implementation and publication commits fall on a single date, so the requested five-day working pattern is absent and the retrospective schedule cannot fill that gap.
- **Code quality, 7/10.** Typed inputs, repeatable tests and an isolated pricing engine make changes reviewable, although the client still has a large event handler that would benefit from smaller modules.
- **Design sense, 7/10.** The user can see the bill and its alternatives while changing a workload, and the mobile pass fixed a real comparison problem, but no independent usability session has tested the wording.
- **Problem-solving, 7/10.** The engine reconciles overlapping discounts and the new host preserves saved reports, while an end-to-end provider test and a stronger solution for static link previews remain worthwhile.
- **Product thinking, 5/10.** The estimate appears before the contact form and low savings get a candid warning, but the business case is still a hypothesis because none of the three required interviews has been documented.
