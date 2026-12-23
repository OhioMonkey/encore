# How the code works

A plain walk through Encore, for explaining it to someone else.

## The short version

The list of contests is one JSON file. Your interests and answers stay in your browser, where plain code compares them with each contest's rules. AI, if it's on, only compares a project with each theme.

## Follow one student through the site

1. **Home** (`src/components/start-form.tsx`) saves what you're into, and a project if you add one, in the browser tab.
2. **Questions** (`src/components/questions-form.tsx`) checks your answers make sense and saves them the same way. Team and past-entry questions only show up with a project.
3. **Results** (`src/components/results-view.tsx`) runs `judge()` on every contest, scores each by your interests, then sorts and draws the cards.

## The files that matter most

| File | Job |
| --- | --- |
| `src/data/competitions.json` | Every contest, its rules and the quotes behind them |
| `src/lib/schema.ts` | The validator: what an entry must contain |
| `src/lib/eligibility.ts` | Decides who can enter |
| `src/lib/deadline.ts` | Time zones and countdowns |
| `src/lib/ranking.ts` | Interest and keyword matching, and safety checks on AI answers |
| `src/lib/ai-rank.ts` | Asks AI to rank themes |
| `src/lib/helper.ts` | The owl's answers without AI, and safety checks on its AI ones |
| `src/lib/ai-helper.ts` | Asks AI a question typed to the owl |
| `src/lib/colleges.ts` | Filters and sorts the college list |
| `scripts/build-colleges.mjs` | Makes that list from the government's file |
| `src/lib/browser-store.ts` | Remembers things in the browser |

## Questions a judge might ask

**Why doesn't AI decide who can enter?**
AI can sound sure and be wrong. A wrong "you can enter" wastes a student's time. Age and date rules are exact, so plain code can get them right every time, and tests can prove it.

**What if you don't know a rule?**
The entry says `"known": false`, and that forces "Check first". No setting turns an unknown into a yes.

**What are the quick checks?**
Some rules only fit one contest, like "a teacher must sponsor you". Those are `conditions` in the data. `checkConditions()` counts each one as unknown until the student says yes or no, so a card can't say "You can enter" too early.

**Why don't I have to say I'm a US citizen on every card?**
`src/lib/shared-checks.ts` finds questions that several matches share and asks each one once at the top. Some answers settle others: a US citizen is always "a US citizen or permanent resident". Only links that have to be true are in there.

**How does it read a resume?**
`src/lib/read-file.ts` opens the PDF or Word file inside the browser. `src/lib/resume.ts` looks for section titles like "Work experience", then for telling words like "captain" or "volunteered", and sorts each line into one of six parts. The biggest line on page one is treated as the name and dropped, and so are lines with an email, phone number, link or street address. Parts with nothing in them become "What to add next".

**Why can't you log in with LinkedIn?**
LinkedIn doesn't let apps like this one read someone's experience, and copying profiles breaks its rules. Its own "Save to PDF" gives the same facts, so we read that.

**How do you know the rules are real?**
Every rule keeps the exact words from the official page. `scripts/check-quotes.mts` opens each page and looks for them.

**Why ask for age and not birthday?**
A birthday is more personal than we need. The cost is that a 17-year-old might turn 18 before a cutoff. `possibleAges()` works out both ages they could be. If only one fits, we say "Check first".

**How do time zones work?**
A deadline is stored as a date, a time and a place, like `America/Chicago`. The code asks how far that place's clock is from UTC on that day and turns the deadline into one exact moment. It then compares that with now. If the time zone is missing, the contest only counts as closed once the deadline has passed everywhere on Earth.

**What if a student has no project?**
Each contest says what it `needs`: just an application, something you make for it, or a project you already have. Without a project, the first two are judged as normal, and the third says "Check first" and goes last. For contests where you make something new, the card says what to make instead of asking about work that doesn't exist yet.

**How does it decide what to plan for?**
`worthWaitingFor()` looks at why something isn't a match. If the only problem is time, because it has closed or the student is too young, and they'd still fit later, it goes in the "Not yet" list. A 12th grader never sees a closed scholarship that's only for 12th graders.

**Where do the colleges come from?**
The US Department of Education publishes them in one file. A script keeps the open ones and a few numbers. Missing numbers show as "Not reported".

**Does it list everything?**
No, and nobody could. Each entry is checked against its official page, so the list grows slowly. The Browse page links to bigger searches.

**How are results sorted?**
A contest scores higher when more of its interests are ones you picked. Contests that share none go in a separate "Outside your interests" list.

**How does keyword matching work?**
Each contest lists topics with keywords. The score goes up when a description mentions more of the topics and more of the words. It matches whole words, so "happy" doesn't count as "app".

**What stops AI from saying something wrong on a card?**
It never receives the student's age, grade or country. Its answer must match a set shape. `mergeFits()` throws away contests it made up, and swaps out notes that mention things like eligibility or winning.

**What happens if AI breaks?**
The results are already on screen from keyword matching. The page says AI didn't work and keeps those.

**Where is student data stored?**
In the student's browser. There's no database.

## Known limits

- Claude Code read the official pages and filled in the contest list. `npm run check:quotes` proves each quote is on its page, but not that it was read correctly. A person should compare each entry with its page before relying on it.
- Some contests have small extra rules we don't ask about. The official page always has the final word.
- The limit on AI requests is counted separately on each server, so it slows abuse but doesn't fully stop it. A spending limit on the API key is the real cap.
- Keyword matching only knows the English words in the file.
