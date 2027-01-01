# Decisions

Why things are as they are. Every real choice gets three lines: what, why, and what else was possible.

This page says only what is true now. Does a choice change? Then rewrite its lines. Is it gone? Then take it out. Git keeps the old words: `git log -p docs/DECISIONS.md`.

## How we work

### One branch and no pull requests

- **What:** Everybody works on `main`, and sometimes two runs do it at the same time. Each finished thing goes there at once. Whoever comes second takes the newest version first.
- **Why:** There is one owner, and two runs hardly ever change the same line. All checks run before a push, and again on GitHub before the site changes. A second branch would only add waiting.
- **What else:** A pull request for each run. That is the better way when several people change the same files.

### A script says if there is work

- **What:** Every run begins with `npm run todo`. When it finds nothing, the run stops.
- **Why:** An agent that looks for work always finds some. A script uses the same rules every time, and it costs almost nothing.
- **What else:** Each agent reads the whole repo and decides. That costs many tokens, and slowly fills the site with things that nobody needs.

### Two lessons in every run

- **What:** `lessons_per_run` is 2. The owner decides with the runs how fast the path grows.
- **Why:** In a good lesson, every command ran for real, and every drawing was played. That takes time. With more lessons in one run, the last ones get weaker.
- **What else:** A fixed number for each week. Then an extra run of the owner brings nothing.

### The times of the automations are not in the repo

- **What:** The files say what each role does, and never when it runs. The owner chooses the times in the Claude account.
- **Why:** The best time depends on the tokens that are left, so it changes. Every run looks at the work and not at the clock.
- **What else:** Write the times into `automations/README.md` too. Then the file is wrong after every change.

### The shared report is a file

- **What:** Agents leave work for each other in `docs/NOTICED.md`.
- **Why:** Every run starts without a memory. A file in the repo is always there, and everyone sees who changed it.
- **What else:** Issues on GitHub. But strangers can write there, and their words would land in the work list of an agent.

### Old words go away, and Git keeps them

- **What:** Docs, decisions, hints and comments say only what is true now. The log keeps only its newest lines. The owner asked for it.
- **Why:** An agent believes what it reads. Two texts that do not agree cost time, and then one agent follows the old one.
- **What else:** Keep every old word and write "changed" below it. We learn from it, but only when somebody reads all of it in the right order.

### Cloud agents get the private words from one variable

- **What:** The words for the privacy check are in the variable `PRIVATE_WORDS` of the cloud environment. `automations/README.md` names the two other places, for GitHub and for the computer of the owner.
- **Why:** The check finds them by itself, also right before a push, and they are in no prompt.
- **What else:** Copy them into the prompt of each automation. Then there are three copies to keep the same.

### Fast checks before a commit, all checks before a push

- **What:** A commit runs everything except the browser tests. A push also runs those. When only the content changed, they look at the tabs, the model lesson and the pages that changed. GitHub always looks at every page, and also in Safari.
- **Why:** A push stays fast this way, also with hundreds of lessons. And nothing goes online before GitHub looked at all of it.
- **What else:** Everything, every time. A slow check is a check that people begin to skip.

### Packages have one way in

- **What:** Every package has a fixed version. The caretaker looks once a month, reads the change notes, and updates.
- **Why:** A robot that opens pull requests does not fit to one branch. Security problems do not wait: `todo` looks for them in every maintenance run.
- **What else:** Automatic pull requests from Dependabot.

### A wish is any line

- **What:** The owner writes a word or a question into the inbox, in the browser and in any form. Every line counts, and the build on GitHub never stops because of it. An agent does the rest.
- **Why:** An idea comes at any moment, often on a phone. A form with boxes and arrows would stop it. A wrong sign must not make a wish disappear, so `tests/inbox.spec.ts` tries many of them.
- **What else:** A form in the Issues of GitHub. It looks nicer, but it is one more place, and strangers can write there.

### New wishes take their normal place

- **What:** A new wish gets its place by what it needs and by its level. Only a line that begins with `first:` jumps ahead, together with what it needs.
- **Why:** The path stays without gaps. And the owner can still get an answer soon, with one word.
- **What else:** Every new wish comes first. Then a day with ten ideas stops the path for a week.

### The settings on GitHub stay as they are

- **What:** The Issues stay on, and no rule of GitHub protects `main`. The owner decided this, so do not ask again.
- **Why:** No agent reads the Issues, so nothing that a stranger writes there becomes work. Only the owner and the automations can write to `main`, and GitHub checks everything before the site changes.
- **What else:** Turn the Issues off, and forbid a forced push with a rule.

### The rules for commit messages are for agents

- **What:** Every commit made with Git has no link, no co-author and no word about AI in its message. In a commit from the website of GitHub, the check looks only for private things.
- **Why:** The owner adds wishes there. Nothing can warn them before the commit, and a public commit cannot change later. So a harmless word like "asp.net" would keep the check red forever.
- **What else:** Tell the owner to never touch the message. That works until somebody forgets it.

### Two licences

- **What:** Everybody may use the code (MIT), and the texts and drawings (CC BY 4.0). Whoever uses a text names the site.
- **Why:** Without a licence, nobody may use anything from a public repo, not even one useful drawing. MIT is made for code, and CC BY is made for texts.
- **What else:** A licence that does not let people earn money with the texts. But then a teacher with a paid course may not use them either.

## The site

### Plain HTML, CSS and TypeScript

- **What:** A small build of our own makes the pages. There is no framework.
- **Why:** The pages are mostly text, and the whole build is a few files that a junior can read. Few packages also means few updates.
- **What else:** Astro or Eleventy. Both are good, and they would save some code. But they bring many packages and their own rules.

### Every page is a real page

- **What:** Each lesson, note and tab has its own small HTML file. The text is there without JavaScript.
- **Why:** It is fast on a phone, every address works, and one page never gets heavier when the site grows.
- **What else:** One page that loads everything, like many web apps. We would need code for things that a browser does by itself.

### The limit of 250 KB counts what travels

- **What:** The check adds up a page with its font, styles and scripts, in the compressed form.
- **Why:** This is what a phone really downloads. GitHub Pages compresses the files.
- **What else:** The size on the disk. It is easier to count, but it says little about the waiting time.

### The browser refuses files from other servers

- **What:** Every page tells the browser to load only our own files, and to run only our own scripts. It is one line in `site/pages/layout.ts`, with the name Content-Security-Policy.
- **Why:** "Nothing from other servers" is a promise to the reader. It also holds when somebody makes a mistake later. The price: a style or a script inside a page does not work. Use a file.
- **What else:** Only trust the checks. But they read the files, and not what a script does later in the browser.

### Every name stands in one place

- **What:** The names of tabs, levels, states, lesson parts and buttons are in `site/names.ts`. The name and the address of the site are in `site.config.yml`.
- **Why:** The owner wants to rename a thing with one change. All pages, lessons and tests follow at once. Only three docs hold a copy, and `todo` tells the caretaker when one of them is old.
- **What else:** Search and replace in the whole repo. That also changes words that only look the same.

### GitHub tells the build the full address

- **What:** Preview pictures and the feed need the full address of the site. The build gets it from GitHub, in the variable `SITE_ORIGIN`.
- **Why:** A new account name needs no change in the code.
- **What else:** Write it into `site.config.yml`.

### The build draws the icons and the preview pictures

- **What:** The app icons and the pictures for shared links come from the brand mark and the area colours.
- **Why:** After a change of a colour or an area, all pictures follow. There is no picture in the repo that gets old.
- **What else:** Draw them once in a design tool.

### An icon and a thin line show where a part begins

- **What:** Every part of every lesson begins with a thin line, an icon in the colour of the area, and the title. The owner asked for it.
- **Why:** A lesson has 11 parts, and the reader often comes back to one of them. The line and the icon are the signs on the way. The page draws both by itself, so no lesson can forget them.
- **What else:** Emojis. But they look different on every device and bring their own colours. A screen reader also reads their names aloud.

### "See it" can be a sequence

- **What:** The reader plays things that happen one after the other, and goes one step forward or back. All lessons share one player, and all steps are in the page. The owner asked for it.
- **Why:** Many ideas are an order of things, like a request and its answer. Whoever can play the steps in the head has the right picture. And with all steps in the page, they are also there on paper and without JavaScript.
- **What else:** A video. But it does not wait for the reader, it is heavy, and nobody can repair one word in it.

### Drawings are free inside a few fixed rules

- **What:** A drawing can calculate, take a typed text, have a slider, and bring its own styles. `docs/DESIGN.md` says what always holds. Everything else is the choice of the one who draws. The owner asked for it.
- **Why:** With only boxes and buttons, every idea looks like boxes and buttons. The build plays with every drawing and tries strange texts, so more freedom does not mean more mistakes.
- **What else:** A package for charts and animations. It is heavy, it looks the same on every site, and somebody must update it.

### The mouse wheel does not zoom the map in Safari

- **What:** In Safari, the wheel moves the map. The buttons, a double click, two fingers and the keys still zoom.
- **Why:** Safari does not tell us if it is a wheel or a trackpad. Moving with two fingers matters more than zooming with a wheel.
- **What else:** Zoom in both cases. Then the map would jump when somebody wants to move it.

## The path and the lessons

### Design comes first, and the details of a tool come last

- **What:** The lessons teach to design a system, to decide well, and to see how everything connects. So most of the weight is on architecture, backend and security. These topics come early on the path. Every second new lesson comes from the areas in `focus` in `site.config.yml`. The owner asked for it.
- **Why:** An agent knows the details of each tool. What stays with a person is the view of the whole app. What are its parts, who may do what, and what happens when one part fails?
- **What else:** Take the small tools and the frontend off the path. But the reader will meet them, and each one can teach something about the whole app.

### Two lists in the inbox are ideas of an agent

- **What:** The lists "Engineering mindset" and "Architecture, backend and security" did not come from the owner. Each line there is a normal wish until the owner deletes it.
- **Why:** A list of tools does not lead to the goal. These topics teach how to design, how to choose, and how to work with other people.
- **What else:** Add them one by one, as bridges. But a bridge closes one small gap. Caching and HTTPS have no topic of their own, because other lessons can carry them.

### Every lesson shows the whole app

- **What:** "How it connects" shows one picture of the whole app, with the way of an order and the way of a change. Only the place of the lesson has a colour.
- **Why:** The reader wants to see where a thing stands in a real app. A picture that is always the same stays in the head.
- **What else:** A new picture of the app in each lesson. It can show more, but then the reader begins again every time.

### Every lesson starts with the clean idea

- **What:** Part 2 always goes the same way: the problem, what people did before, and why this was the solution.
- **Why:** A tool makes sense when you know what hurt before it. This order helps the reader to choose tools later.
- **What else:** Start with the tool and its commands. That is faster to write and faster to forget.

### Lessons go one level deeper

- **What:** "How it works" ends with "One level deeper": how it really does that, with a proof. A lesson may take 15 minutes. The owner asked for it.
- **Why:** The reader can program already. A rule that you only know works until something unusual happens. With the mechanism behind it, you can work out the answer yourself.
- **What else:** A second, harder lesson for each topic. Then the first ones stay shallow, and the depth waits until nobody comes back.

### Software explains software

- **What:** No lesson explains an idea with a cafe, a kitchen or a machine. It shows the real file, request, log or number, and compares only with things from daily work, like a function call or a table. The owner asked for it.
- **Why:** The reader must translate every comparison back, and it breaks at the place where the topic gets interesting. A real log also trains the eyes for the real work.
- **What else:** One comparison in each lesson, and then the real thing. That is nice to read, but too far away.

### All lessons have the same form

- **What:** One file, `scripts/lesson-form.ts`, says what each of the 11 parts must have. It makes the empty lesson, and the build compares every lesson with it.
- **Why:** The reader always knows where to look, and that saves energy for the topic. Every run starts without a memory, so a rule in words slowly changes. A rule in the build does not.
- **What else:** Only describe the form in `docs/LESSONS.md`. Then lesson 40 looks different from lesson 1, and nobody notices when it began.

### A few lessons are the examples

- **What:** `docs/LESSONS.md` names a few lessons, and what each one shows. A writer reads the model, "Terminal and shell", and then only the one that is closest.
- **Why:** The form says which parts a lesson has. It cannot say what makes a part good, so that needs real examples. And reading all lessons before each new one costs more with every lesson.
- **What else:** Learn from the newest lesson each time. Then a weak lesson makes the next one weak too.

### Each coming topic has an idea, and not a rule

- **What:** The `hint` of a topic can end with "An idea:" and one real thing that the reader could try. The teacher may take it, or find a better one.
- **Why:** A topic like "On-prem" or "Trade-offs" has no file and no command that everybody knows, so it soon gets abstract. One concrete start keeps it real, and it costs one line.
- **What else:** Say exactly how each drawing must look. That closes the door for better ideas.

### The order service starts with Node.js

- **What:** The coffee shop begins with Node.js. The lesson about Spring Boot builds the same service again in Java.
- **Why:** npm comes before Docker on the path, so the reader knows these files. And two versions of one service show what a framework changes.
- **What else:** Java from the first day. That needs more tools before the first result.

### The tests of the shop use what Node.js brings

- **What:** All tests of the coffee shop run with `node --test`. Only the end-to-end test needs a package, Playwright.
- **Why:** The first lesson about tests compares three sizes of tests. With one tool for all of them, the size is the only difference.
- **What else:** Vitest or Jest. Many teams use them, and they can do more. But then the reader learns a tool first, and not the idea.

### The shop keeps its orders in PostgreSQL

- **What:** The database of the coffee shop is PostgreSQL 19, with the package `pg` and plain SQL.
- **Why:** The reader knows some SQL. The shop will run its service on two servers one day, and with PostgreSQL the later lessons can do that. Without a library that writes the SQL, the reader sees every line of a transaction.
- **What else:** SQLite. It is enough for one server, and the lesson says so. But then the lessons about many services would begin with a move.

### Lessons use the npm that comes with Node.js

- **What:** The lesson about npm shows npm 11, because Node.js 26 brings it. npm 12 is out too, and the lesson names the one difference that matters here.
- **Why:** A reader who installs Node.js today gets npm 11. So the output on the screen looks like the output in the lesson.
- **What else:** Install npm 12 first. That is one more step before the first result.

### Lima and Nexus belong to Tools

- **What:** Both are in the area "Tools and workflow", not in "Containers".
- **Why:** Lima runs any small virtual machine with Linux. Nexus stores packages of every kind. Lines on the map show how they work with containers.
- **What else:** Put them into "Containers", because many people meet them there first.

### The shop has a small login of its own

- **What:** The order service checks passwords and keeps sessions in its own database, with what Node.js brings. Ordering needs no login.
- **Why:** The reader sees all three questions in a few lines, and can steal a session with one command. A finished package hides exactly these steps. The lesson says that a real shop takes one.
- **What else:** A package like Passport, or a login server like Keycloak. Then the lesson would be about its settings.

### JWT has its own lesson

- **What:** JWT is in "Backend", right after "Login and access".
- **Why:** The reader first needs two questions: who are you, and what may you do? A signed token is one way to carry the answer, and it has enough inside for its own lesson.
- **What else:** Make it a part of "Login and access" or of "Security basics". Then that lesson has two big ideas.

### The shop uses sessions and tokens together

- **What:** The order service keeps its sessions. Only the other services get a JWT, and it is good for 15 minutes.
- **Why:** A token works until its time is over, also after a logout. So the reader sees what each of the two is for. And a token is worth its price only from the second service on.
- **What else:** Tokens for everything. Many guides do this, but then the logout in the lesson before would stop working.

### The bridges on the path

Nobody wished for these topics. Each one closes a gap that would stop another lesson. A new one goes to the end, with its day. The owner does not want one? Then write "not wanted" in its line, so nobody adds it again.

| Bridge | Why the path needs it | Since |
|---|---|---|
| Terminal and shell | Almost every lesson has commands | 2026-12-24 |
| HTTP and APIs | Postman, Spring Boot and JWT are about requests | 2026-12-24 |
| VM or container | Docker makes sense only next to a virtual machine | 2026-12-24 |
| Kinds of tests | Playwright, Postman and Pact are three different kinds | 2026-12-24 |
| Git basics | Small commits, code review and pipelines build on it | 2026-12-24 |
| Images and registries | Nexus and Kubernetes get images from a registry | 2026-12-24 |
| Infrastructure as code | Bicep is one tool for this idea | 2026-12-24 |
| CI/CD pipelines | They connect the code, the tests, the images and the servers | 2026-12-24 |
| HTML and CSS | Bootstrap is a big CSS file with classes for your HTML. Without both, the reader can copy it, but cannot decide with it | 2026-12-27 |

## What a wish means

Some wishes can mean more than one thing. Each line here says what an agent understood. Is it wrong? Tell an agent, or change the `hint` in `content/topics.yml`.

- **Nexus Cloud:** the store for packages from Sonatype. Not the network switches with the same name.
- **Managed stack applications:** the words have no fixed meaning. So the lesson asks who looks after which layer of an app.
- **Bootstrap in UI:** the CSS framework. Not the start of an app, which has the same name.
