# Encore

**Find what you can apply for.**

Students miss out because every scholarship, contest and internship hides its rules on a different page. Encore asks what you're into, checks the rules for you, and shows which ones you can enter and what you still need to check. You don't need a finished project, but you can add one for better matches.

Try it: https://encore-tan-six.vercel.app

It has 69 real scholarships, grants, contests, internships, programs, accelerators and badges, with rules quoted word for word from their official pages (read December 22 and 23, 2026). It also searches 6,196 US colleges from the Department of Education's College Scorecard. It isn't every opportunity there is, and the site says so.

Built for Cosmo Hacks 2026 (theme: Tech for Student & Community Life).

## What it does

1. You pick what you're into, like writing, coding or helping people. If you've already made something, you can describe it too.
2. You answer a few quick questions: age, grade and country. If you added a project, it also asks about your team and past entries.
3. You get match cards, each marked **You can enter** or **Check first**, with a **Closing soon** tag when 14 days or fewer are left.

Or start with a resume. The Resume page reads a PDF, Word or text file (LinkedIn's own "Save to PDF" works too), or public GitHub projects. One page then shows what you've done, what's missing, and what you can go for: money, experience, ways to stand out and schools.

A "Not yet, but plan for these" list shows things that have closed for now or are for older students, so nobody finds out too late.

You can also filter and sort, search with Ctrl+K or Cmd+K, compare up to three contests, save them with a to-do list, and add deadlines to your calendar.

## Set it up

You need Node.js 22 or newer.

```bash
git clone https://github.com/OhioMonkey/encore.git
cd encore
npm install
npm run dev
```

Open http://localhost:3000.

AI ranking is optional. To turn it on, copy `.env.example` to `.env.local` and add an Anthropic API key. Without a key, Encore matches interests and keywords in the browser. `.env.local` is ignored by git.

| Command                | What it does                                                    |
| ---------------------- | --------------------------------------------------------------- |
| `npm test`             | Runs the tests                                                  |
| `npm run check:data`   | Checks the competitions file                                    |
| `npm run check:quotes` | Opens every official page and checks each quote is really on it |
| `npm run lint`         | Looks for code mistakes                                         |
| `npm run build`        | Checks the data, then builds the site                           |

To update the colleges, download the College Scorecard file and run `node scripts/build-colleges.mjs <file> "<date it was updated>"`.

To deploy, import the repo in Vercel. Add `ANTHROPIC_API_KEY` there if you want AI ranking, then redeploy.

## How it works

- **Plain code decides who can enter.** `src/lib/eligibility.ts` checks every rule. Each one passes, fails or is unknown. Anything else a contest cares about, like needing a teacher to sponsor you, is asked as a yes or no "quick check" on its card. Any fail means it's not a match, any unknown means "Check first", and only all passes means "You can enter".
- **Interests set the order.** `src/lib/ranking.ts` scores each contest by the interests it shares with the student. This never affects who can enter.
- **AI only compares themes.** If it's on and the student added a project, it reads the project description and nothing else. It can change the order and the "why it fits" note, never the mark.
- **Deadlines are exact moments.** `src/lib/deadline.ts` uses each contest's own time zone, including daylight saving time.
- **Bad data can't ship.** The build stops if a real entry is missing its official link, a rule quote or the date it was last checked.
- **Old data loses trust.** If nobody has checked a contest's rules for more than 60 days, it drops to "Check first".

- **Resumes stay on the device.** `src/lib/read-file.ts` opens the file in the browser and `src/lib/resume.ts` sorts the lines with plain code. No AI, no upload. It drops the name and any line with contact details, and it only suggests: it never decides who can enter.
- **The owl answers from the same data.** `src/lib/helper.ts` looks up contests, deadlines and the student's own results with plain code. With an API key, Claude can answer other typed questions, but never whether someone can enter.

There's a longer walk through the code in [docs/how-the-code-works.md](docs/how-the-code-works.md).

## Privacy

Encore has no accounts and no database. It doesn't ask for names, emails or schools. A resume is read in the browser and never uploaded, and lines with contact details are dropped. School names can still be in the lines it keeps. Connecting GitHub sends the typed username to GitHub. Answers stay in the browser tab unless the student checks "Remember me on this device", and the saved list stays on the device. With AI ranking on, the project description is sent to Anthropic's Claude. So are questions typed to the owl. The site says so next to each text box, and students can turn it off there.

## Add a real competition

1. Read the official page yourself.
2. Copy an entry in `src/data/competitions.json` and set `"sample": false`.
3. Paste the exact words of each rule into its `quote`. If the page doesn't answer something, use `{ "known": false, "note": "..." }`. Don't guess.
4. Set `lastChecked` to today and run `npm run check:data`.

5. Set `interests`, `needs` (`apply`, `make` or `project`) and `task`, one plain sentence on what you do to enter.
6. Add a `conditions` question for any rule the site doesn't already ask about. "Yes" must mean the student fits.
7. Run `npm run check:quotes`. It confirms the words are on the page, but not that they were understood correctly, so read the page yourself too.

## AI tools used

- **Claude Code** (Anthropic) wrote the code, tests and this documentation from Matthias's plan, which set the features, rules, privacy limits and wording style. It also read the official contest pages, filled in `competitions.json`, and redrew the logo from a friend's sketch.
- **Claude Haiku 5.5** (Anthropic's API) is built into the site as the optional theme ranking and owl answers described above.
- The logo sketch and owl mascot images came from Matthias and a friend.

## Built with

Next.js, React, TypeScript, Tailwind CSS, Zod, Vitest and the Anthropic SDK. Fonts: Poppins and Instrument Sans.
