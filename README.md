# Encore

**You already did the work. See where it can win.**

Students spend weeks on a project, enter it once, and never use it again. Encore takes a project you've already made and shows which competitions and scholarships it can enter, and which rules you still need to check.

Try it: https://encore-tan-six.vercel.app

> Every contest on the site is a **fake sample** right now. Real ones get added after a person checks each official page.

Built for Cosmo Hacks 2026 (theme: Tech for Student & Community Life).

## What it does

1. You describe your project.
2. You answer a few quick questions: age, grade, country, solo or team, and whether you've entered it before.
3. You get match cards, each marked **You can enter** or **Check first**, with a **Closing soon** tag when 14 days or fewer are left.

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

AI ranking is optional. To turn it on, copy `.env.example` to `.env.local` and add an Anthropic API key. Without a key, Encore matches keywords in the browser. `.env.local` is ignored by git.

| Command | What it does |
| --- | --- |
| `npm test` | Runs the tests |
| `npm run check:data` | Checks the competitions file |
| `npm run lint` | Looks for code mistakes |
| `npm run build` | Checks the data, then builds the site |

To deploy, import the repo in Vercel. Add `ANTHROPIC_API_KEY` there if you want AI ranking, then redeploy.

## How it works

- **Plain code decides who can enter.** `src/lib/eligibility.ts` checks every rule. Each one passes, fails or is unknown. Any fail means it's not a match, any unknown means "Check first", and only all passes means "You can enter".
- **AI only ranks the theme.** If it's on, it reads the project description and nothing else. It can change the order and the "why it fits" note, never the mark.
- **Deadlines are exact moments.** `src/lib/deadline.ts` uses each contest's own time zone, including daylight saving time.
- **Bad data can't ship.** The build stops if a real entry is missing its official link, a rule quote or the date it was last checked.
- **Old data loses trust.** If nobody has checked a contest's rules for more than 60 days, it drops to "Check first".

There's a longer walk through the code in [docs/how-the-code-works.md](docs/how-the-code-works.md).

## Privacy

Encore has no accounts and no database. It doesn't ask for names, emails or schools. Answers stay in the browser tab, and the saved list stays on the device. With AI ranking on, the project description is sent to Anthropic's Claude. The site says so next to the text box, and students can turn it off there.

## Add a real competition

1. Read the official page yourself.
2. Copy an entry in `src/data/competitions.json` and set `"sample": false`.
3. Paste the exact words of each rule into its `quote`. If the page doesn't answer something, use `{ "known": false, "note": "..." }`. Don't guess.
4. Set `lastChecked` to today and run `npm run check:data`.

The validator checks that nothing is missing. It can't check that a quote is true, so a person has to.

## AI tools used

- **Claude Code** (Anthropic) wrote the code, tests and this documentation from Matthias's plan, which set the features, rules, privacy limits, brand and wording style.
- **Claude Haiku 5.5** (Anthropic's API) is built into the site as the optional theme ranking described above.

## Built with

Next.js, React, TypeScript, Tailwind CSS, Zod, Vitest and the Anthropic SDK. Fonts: Bricolage Grotesque and Instrument Sans.
