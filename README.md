# Road to senior

A calm website to learn software in small steps, from the first command to the view of a senior engineer.

**Open the site: [neasl.github.io/SE](https://neasl.github.io/SE/)**

- **Every lesson has 11 parts.** It starts with one clean idea, then the problem, and then it goes deeper. In each one there is something to play with.
- **One map** shows how all topics connect. You can zoom from the areas down to every single line.
- **You decide, the agent types.** Agents write more and more code. So each lesson trains what stays with you: what to choose, what can go wrong, and how to check.
- **Design comes first.** Most of the weight is on architecture, backend and security. Every lesson shows its place in one picture of the whole app.
- **Your progress stays in your browser.** There is no login, no tracking, and nothing from other servers.

## Add something to learn

This is for the owner. It works in every browser, also on a phone.

1. **[Open the inbox](https://github.com/NEASL/SE/edit/main/content/inbox.md)** for editing.
2. Write a topic or a whole question under "New: write here", one on each line. Typing mistakes are fine.
3. Press **Commit changes...**, and then **Commit changes**.

The next lesson run puts it on the path. Do you want it soon? Begin the line with `first:`.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.18 or newer.

```bash
npm install
npm run dev
```

Then open the address that you see there. After each change, load the page again.

## How to change things

You do not need to read code for this. Each file explains itself in its first lines.

| I want to | File | Example |
|---|---|---|
| Learn something new | `content/inbox.md` | Write `What is Redis?` under "New: write here" |
| Not learn something | `content/inbox.md` | Delete its line |
| Learn it later, or now | `content/inbox.md` | Move its line to the other list |
| Change the order | `content/topics.yml` | Move a topic up, and it moves up on the path |
| Say what a lesson should show | `content/topics.yml` | Add `hint: Show it with two shops` to the topic |
| Rename or colour an area | `content/areas.yml` | Change `name: Containers` |
| Rename a tab, a level, a lesson part or a button | `site/names.ts` | Change `'Later'` to `'Some day'` |
| Give a lesson part another icon | `site/names.ts` | Change `icon: 'cup'` |
| Rename the site or the repo | `site.config.yml` | Change `name:`, or `base:` when the repo has a new name |
| Get more or fewer lessons | `site.config.yml` | `lessons_per_run: 1` |
| Say what matters most | `site.config.yml` | `focus: [backend, mindset]`, and every second new lesson comes from there |
| Change colours, sizes and spaces | `design/tokens.yml` | Change the value of `accent` |
| Give work to an agent | `docs/NOTICED.md` | `- [visual] docker: the second arrow is hard to see` |
| Change what an agent does | `automations/` | One file for each role |
| Change what every lesson must have | `scripts/lesson-form.ts` | Ask an agent, because all lessons change with it |
| Change the rules for all agents | `AGENTS.md` | They are the same for every role |

Every name stands in one place. The site, the lessons and the tests follow by themselves, and an agent changes the docs later.

You can also edit these files on GitHub, in the browser or on your phone. Is something wrong in your change? Then the old site stays online, and the check says in one sentence which line to repair.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Builds the site, shows it, and builds again after each change |
| `npm run check` | Runs all checks. Git also does this before every push |
| `npm run links` | Looks for dead links to other websites |
| `npm run look -- lessons/docker/ "#see-it"` | Takes pictures of a page on three screens, dark and light |
| `npm run new -- containers alpine` | Makes the files for a new lesson |
| `npm run todo -- lesson` | Says what there is to do. Also with `visual` and `maintenance` |

## Where is what

```text
content/       what the site says: wishes, topics, lessons, notes, terms, areas
design/        every colour, size and space
site/          how the site looks and works: pages, styles, scripts, map
  names.ts     every name that stands in more than one place
  viz/         the kit of parts for all drawings, and the picture of the whole app
scripts/       the build, the checks and the small helpers
tests/         what a real browser checks, and how the inbox is read
automations/   the three roles that keep the site growing and clean
docs/          how a good lesson works, the design, the decisions and the log
```

A change goes one way: your computer or an agent, all checks, `main`, all checks once more, and then the website.

## May I use this?

Yes, please.

- **Texts and drawings** in `content/`: the licence is CC BY 4.0, see `content/LICENSE.txt`. Share them and change them. Name this site, link to it, and say what you changed.
- **Code,** also the small pieces of code inside the lessons: the licence is MIT, see `LICENSE`.
- **Font:** Inter has its own licence, see `site/font/OFL.txt`.

## Private words

This repo is public. So a check looks for names, email addresses, keys and paths before every commit and every push.
It can also look for your own words, like the name of a company. Write them into the file `private-words.txt`, one on each line. Git never takes this file along.
