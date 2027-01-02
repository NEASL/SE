# What a good lesson is

For everyone who writes or checks a lesson. When this page and a lesson do not agree, the page is right. Repair the lesson, or ask the owner.

## Lessons to learn from

Read the first one once in a session. Then take the lesson that is closest to yours, and read only what helps you, for example its `viz.ts`.

| Lesson | Its "See it" | What else it shows |
|---|---|---|
| `tools/terminal` | Type it: the reader types any line, and a very small shell works it out | The model for all 11 parts. One real problem goes through the whole lesson |
| `mindset/find-the-cause` | Find it: eight bugs, and a chain of values to look into | How to teach a way of thinking: with facts, one experiment, and a small program as the proof |
| `foundations/vm-or-container` | Break it: one kernel stops, and the reader counts what is gone | How to teach a choice between two good things, with numbers that we measured |
| `foundations/http-and-apis` | Type it: one request, line by line through the service and back | A second drawing in "Think like a senior", where the reader loses an answer |
| `containers/docker` | Build it: every tap builds on the one before | A tool with one clear picture, a sequence for "what happens after this command", and a drawing that calculates |

Take the pattern, not the words. Each of them has a small surprise in "See it". Their nuance is something that you can see for yourself, with one command or one tap. And in "Decide", both ways sound good at first.

## The reader

Somebody who can program. Functions, loops, tables, a notebook, Python and a little SQL are no problem. New is everything around the code: programs that run all day for other people, and the networks, browsers, servers and teams around them.

- Never explain a variable or a loop. Always explain a word of software engineering, like a port, a process or a release.
- The reader knows every lesson before this one on the path, and nothing more.
- The reader is not a native speaker, and learns with the eyes and by trying.
- Too simple is boring. Too hard, and the reader stops. So begin simple, and then go deeper in every part.

## What every lesson leans towards

The goal is not to know each tool in detail. The goal is to design a system, to decide well, and to see how everything connects. Most of the weight is on architecture, backend and security.

**Three views.** Every lesson takes them, also one about a small tool:

| View | Ask | Where the reader meets it |
|---|---|---|
| Architecture | Where does it stand in the whole app? Who depends on it? What is hard to change later? | Parts 2, 7 and 9 |
| Backend | What happens to a request and to the data? And when two come at once, when one gets lost, or after a restart? | Parts 4, 5 and 6 |
| Security | Who may do what? What does one side believe about the other without a check? | Parts 6, 7 and 8 |

**Deep into the idea, light on the details.** A detail belongs in the lesson when it changes a choice, explains a failure, or proves how the thing works. Everything else is in the docs, and the agent knows it.

| Leave it out | Keep it |
|---|---|
| All options of `docker run` | `-p 3000:3000`, because now other computers can reach the program |
| Every field in a file for Kubernetes | How many copies must run, and who starts a new one when one stops |
| All annotations of Spring Boot | The one that decides who may call a function |

**The frontend and small tools** have lessons too, because the reader will meet them. Their big idea is the one that helps to design the whole app. "State management" asks who owns the data, the page or the service. It does not compare ten libraries.

## The way in

Every lesson goes from simple to deep, always in this order:

1. **The exact idea.** What is it, what goes in, and what comes out? Then one thing that the reader can see or run.
2. **The problem.** What hurts in the app of the coffee shop without it, with the real message, log or number.
3. **The older ways.** What people did before, and what was wrong with each.
4. **Why this was the solution.** What it does in another way, and what that costs.
5. **How it works,** step by step. Each new idea needs only the ones before it.
6. **One level deeper.** How it really does that, with a proof. After this, the reader can predict something new.
7. **The nuance.** What most people miss, also people with experience.

## Show the real thing

The owner asked for this: a lesson explains software with software. A cafe or a machine as a comparison is too far away, because the reader must translate it back.

1. **Use the real name.** A file is `package-lock.json`, and never "the receipt". The first time, one half sentence says what it is.
2. **Show it.** Some lines of the file, the request, the log or the error teach more than a sentence about them. Take numbers that you measured.
3. **Compare only with something that this reader has used:** a function call, a table, `pip`, a notebook, SQL, or an earlier lesson. One sentence, and then say where the two are different.
4. **The coffee shop is an app,** with requests, data, logs and guests who wait. The examples come from it. It never explains an idea.
5. **Let the reader guess first.** `::: guess` asks a question, and a tap opens the real answer. A guess that was wrong teaches the most.

| Not like this | Like this |
|---|---|
| The shell is like a barista who hears your order | `grep 500 requests.log` means `grep("500", "requests.log")` |
| The lock file is the receipt of your shopping | `package-lock.json` holds the exact version of all 65 packages. Three of its lines look like this |
| The kitchen forgets your order | The process ended, and the list was only in its memory |

## One level deeper

Every lesson has this sub title at the end of "How it works". It opens the box that the first picture left closed.

1. Take the question that a curious reader asks now. What does "starts a program" mean? Why is the second build faster? How does the browser choose between two rules?
2. Answer it with the mechanism, and then prove it: a command and its real output, or a drawing that calculates.
3. End with a guess about something that the lesson did not say yet. Can the reader find the answer with the new picture? Then the depth is right.
4. More details than this go into closed blocks. Do they need another lesson first? Then leave them out.

## The 11 parts

Every lesson has the same form, so the reader always knows the way. `npm run new -- <area> <id>` writes all titles, and a hint for each part. The build compares every lesson with the form, and names each thing that is different.

The page draws the thin lines and the icons of the parts by itself, so write only the titles. The form is in `scripts/lesson-form.ts`. Do you want to change it? Ask the owner first. Then change all lessons in the same commit, so they stay alike.

| Part | What is in it |
|---|---|
| 1. In short | One paragraph of 2 to 4 sentences: the exact answer, and one real thing that you can see or run |
| 2. The problem | What hurts, what people did before, why this was the solution, and the picture to keep |
| 3. See it | One idea to play with. The reader asks the drawing a question, and it answers |
| 4. How it works | What really happens, step by step, with at least one drawing. Then "One level deeper", with a proof and a guess |
| 5. Example | The app of the coffee shop gets one new piece, or a real question gets its answer. Then "Try it in 15 minutes" |
| 6. Common mistakes | 3 to 5. For each: what you see, why it happens, how to repair it |
| 7. Think like a senior | One nuance that most people miss, then the six questions |
| 8. You and the agent | What the agent can do, what you decide, and what you check |
| 9. How it connects | The page draws the whole app, with the place of this lesson. Then learn first, works together with, comes after. One sentence for each |
| 10. Take it with you | 3 lines to remember, then the sources and the versions |
| 11. Two questions | Understand: does the main idea stand? Decide: a real situation with a choice. A question may show code or an output |

The signs for terms, links, drawings, guesses and closed blocks are at the top of `scripts/lesson-text.ts`. The model lesson uses all of them. A long command has no room in a table on a phone, so put it into a list. And in a block, a long line is cut off until the reader moves it. So the important word stands at the start, or in the text.

## The reader decides, the agent types

This is the reason for the whole site. Every lesson trains one choice, and the choices get bigger with the level:

| Level | The choice | An example |
|---|---|---|
| 1. First steps | One choice inside one part. A mistake is cheap | Version 2 shows wrong prices. Repair it in the running container, or start version 1 again? |
| 2. Daily work | A choice that touches other parts or other people. There is a way back | May the menu page and the order service go online on their own? |
| 3. Senior view | A design for the whole app, with limits: money, time and people | One shop becomes twenty. What do you change first, and what do you leave alone? |

1. Part 7 shows what each choice costs. Part 8 says which choices stay with the reader. The question "Decide" puts the reader into a real situation with one of them.
2. Both ways in that question sound good at first. The model answer says what each one costs, and what most people forget.
3. In part 8, the reader gives the agent limits before the work, and has a way to check the result after it.
4. From level 2 on, take up one choice from an earlier lesson. Show a new situation where it is no longer right.
5. The choice is about the app, and not about a setting of the tool. Who may see this? What still works when this part is gone? Can we take it back in a year?
6. On level 3, the answer to "Decide" is a short design note: the goal, the limits, two options, the choice, and how to go back.

## The story

One small coffee shop app runs through all lessons. All examples come from it. It is a real app with real data, so it can fail, get slow and lose an order. Keep these facts the same:

- **Menu page:** runs in the browser and shows the drinks. Its files are `index.html` and `menu.css`, in the folder `menu-page`. The title is "Order a drink". The list has `id="menu"`, and in each line stand a button with the class `order` and the price. These buttons are `saddlebrown`. A fifth button, Help, has no class. There is no JavaScript yet, so a click does nothing. On a laptop, the page is at `http://localhost:8080`, so for a browser it has another origin than the order service. `foundations/architecture` shows its first line of JavaScript: `order.js` sends `POST /orders` to `https://coffee.example/orders`.
- **The drinks:** espresso 2.20, cappuccino 3.20, latte 3.50 and tea 2.80. In code, a price is a whole number of cents, like `350`.
- **Kitchen screen:** asks for the orders again and again, and shows them on a tablet. Its files are `index.html` and `kitchen.css`, in the folder `kitchen-screen`. It uses Bootstrap, with brown buttons. Each order is a card with the drink and the button "Order 1 is ready". A phone shows one order in a row, a tablet two, and a laptop three: `col-md-6 col-lg-4`. So far the page has three fixed orders: a latte, a tea and an espresso. In `foundations/architecture`, `kitchen.js` asks for the real ones with `GET /orders`.
- **Order service:** Node.js with Express, in the folder `order-service`. It starts with `server.js`, uses `import`, and listens on port 3000. `npm start` starts it too. The function in `app.listen` throws the error that it gets. Without this, Express 5 says "listens" also when the port is taken. Only `testing/postman` gives the page the permission to read its answers, with the package `cors`.
- **Its requests:** `GET /orders` gives all orders. `POST /orders` with `{"drink":"latte"}` makes one, and the answer is `{"id":1,"drink":"latte"}`. Version 1 takes every drink, also "soup". The list `orders` begins empty, and it is only in the memory.
- **Its packages:** Express, and 64 packages behind it. The project is from January, with Express 5.2.1. Then its `server.js` had `express.json({ limit: 'none' })`, and `tools/npm` repairs this to `express.json()`.
- **The script of the owner:** `count.py` counts the orders. It sends `GET /orders` with the Python package `requests`. Since `backend/api-design`, it also counts each drink, with `order['drink']`.
- **Its log:** the file `requests.log` in the folder `coffee-shop`. Every request is one line with the time, the method, the path, the status and the duration: `09:40 POST /orders 500 31ms`.
- **Its versions:** version 1 takes orders. Version 2 also looks up the price in `menu.json`. It goes online one morning at 09:40, and from then on every new order fails. `tools/terminal` finds out what fails and since when. `mindset/find-the-cause` finds out why: in `menu.json` the drink is `Latte`, and the page sends `latte`. Version 3 keeps the orders and the drinks in the database, and needs no `menu.json`. It went online in May 2027, after the full disk. For `GET /orders`, each order also has `cents` and `at`. When no cup is left, the answer is 409 with `{"error":"Sold out today"}`. Version 4 calls the field `drink` now `item`, because the shop will sell cake. It is online for ten minutes: old pages send `drink`, and read "Sold out today". Version 5 has two doors, and `backend/api-design` shows both: `/orders` is as before, and `GET /v2/orders?after=12997&limit=2` answers `{"orders":[...],"next":12999}`, with `item` in each order. After one year, there are about 13,000 orders. A lesson that is not about the API can use version 3.
- **Its saved requests** are the Postman collection `Coffee shop`, as files in `postman/collections`: first `New order`, then `All orders`. The address is the variable `base_url`, with a value for each place, `My laptop` and `The shop`. With version 2, all three tests are red.
- **Its tests** are `unit.test.js`, `integration.test.js` and `page.test.js`, and `node --test` runs them. For the page, there are `euros.js`, which makes `3.50` out of 350, and `order.js`. After an order, the page says `Your latte is coming: 3.50`. In `testing/kinds-of-tests`, the service also hands out the page, so both have one address.
- **Its address on the internet** is `https://coffee.example`. A name with this ending never exists, so nobody sends an order to a stranger.
- **Its history** is in Git, with the branch `main`. The first commits are `Take and show orders`, `Say when the service is ready` and `Save the price with each order`. The third one is version 2, and `tools/git-basics` takes it back with `git revert`. `.gitignore` has `node_modules/` and `.env`. The password of the database was in one commit by mistake, so the shop changed it.
- **Its image** is `order-service:1`, and then `:2`. Its container is `orders`.
- **Its servers:** one server with 4 GB of memory, where the guests order. It stands in the back room of the shop, so it is on-prem. Guests order over the internet, and over the Wi-Fi of the shop. Version 1, the monthly report and a tool of another company for the taxes run on it too. Since the Docker lesson there is also an old server for tests, with Node.js 12.
- **Its copies:** since January, a script copies the whole app every night at 02:00 to `/srv/copies`, with 290 MB for each copy. On 30 April 2027, the disk of 40 GB is full, and the service stops. `infrastructure/on-prem` repairs it: 14 copies stay, each new one also goes to another house, and `check.sh` warns at 80%. A second check asks from outside.
- **The daily report:** the script `report.sh` in the folder `coffee-shop` prints `100 requests, 20 errors`. cron starts it every morning at 06:00. The value `LOG` says where the log is, and this line must stand in the script itself. The alias `errors` shows the errors of each path.
- **The monthly report:** the function `revenueOf(orders, month)` in `revenue.js` adds up the cents of one month. For this, an order also has `cents` and `at`: `{"id":7,"drink":"latte","cents":350,"at":"2026-12-31T16:05:00"}`. Its folder is `monthly-report`. In December 2026, the shop sold for 117.00 every day, so the month is 3,627.00. Once a month, `report.js` asks the service with `GET /orders`, and sends the revenue to the tool for the taxes, with `POST https://taxes.example/months`.
- **The tool for the taxes** belongs to another company and runs in its own virtual machine. So in a picture it stands outside of our app. From January on, the service must ask it for a number before each order.
- **Its picture** is `architecture.md`, next to the code, with the two levels from `foundations/architecture`. An arrow in it means "needs", and begins at the part that asks.
- **Database:** PostgreSQL 19, in the container `orders-db` on the same server. Its data is in the volume `orders-data`. Only the order service may use it, with its own user. The table `drinks` has `name`, `cents` and `cups`, which is what we can still make today. The table `orders` has `id`, `drink`, `cents` and `at`. The files are in `backend/databases`: `schema.sql`, and `database.js` with the function `inOneTransaction`.
- **Its logins:** in `backend/login-and-access`, the service gets the tables `users` and `sessions`. Its users are `guest1`, `guest2`, `kitchen` and `owner`, with the roles `guest`, `staff` and `owner`. A session is a random number in a cookie, and lives for 12 hours. `login.js` asks who it is, and the function `route` in `server.js` needs the roles for each path. `GET /orders` is for staff and owner, and `GET /orders/2` also for the guest who ordered it. `GET /revenue` is only for the owner. `POST /orders` stays open for everybody. An order can also have a `note`: order 2 is a tea of guest 2, with "No milk, I am allergic". A lesson that is not about access can use version 3, without a login.
- **Its second service:** the hours service shows the staff when they work. It is in the folder `hours-service`, with Node.js and port 3001. `GET /hours` gives user 3, the kitchen, Monday from 07:00 to 15:00, and the owner sees all rows. It has no login. The order service signs a JWT for it with `POST /token`, and `backend/jwt` shows how: `ES256`, 15 minutes, with the package `jose`. The order service keeps its sessions.
- **What is in a drink** stands in text files like `info/tea.txt`: `Black tea and water`. For one day, the order service gave them out with `GET /info/tea.txt`, and this path had a hole. At 21:47, `GET /info/..%2Fprivate.pem` gave the private key away, and at 21:52 a stranger read all hours as the owner. `mindset/security-basics` closes the hole with `sendFile`, and makes a new key pair and a new password. Since then, the program of the menu page gives out these texts, and each program has a user of its own.
- **Its twin in Java:** `backend/spring-boot` builds version 3 again, with Spring Boot 4.2 and Java 25, in the folder `order-service-java`. It has the same port, the same database and the same SQL. `OrderController` takes the requests, and `take()` in `OrderBook` has `@Transactional`. Good requests get the same answers, and some wrong ones do not: `GET /orders/` is 404 here, and 200 in Node.js. The shop still runs the one in Node.js, so all other lessons use it.
- **People:** guests, a colleague, the owner of the shop. They never have names.

Each lesson adds or improves one piece. Did a fact change? Change it here too.

## Rules

1. **One big idea.** Two big ideas are two lessons.
2. **As long as the idea needs.** 10 to 15 minutes of reading, without the closed blocks. The build stops when it is longer. Then take out what repeats, and not the depth.
3. **At most five new terms.** Each one is explained the first time, and is in `content/terms.yml` with this lesson as its `topic`. A word that belongs to another lesson gets a link.
4. **Honest.** Is something simpler here than in real life? A `::: simplified` box says so.
5. **Real.** Code and commands really work: on a new computer, in the order of the text, and when you paste a whole block at once. The output is real too. Try each block in a real terminal, because a shell reads a pasted block as one piece.
6. **Sources.** 2 to 5 official pages, with the versions. The month goes into `checked`.

## Notes

A note is smaller than a lesson. The title is one question. The text is an answer of a few sentences, with one example or table. It has at most 200 words, so it fits on one screen, and it belongs to one lesson. See `content/notes/`.

## Topics and the map

The meaning of every word is at the top of `content/topics.yml`. Does a topic have a `hint`? Follow it, because it often holds a question or a choice of the owner. Only what stands behind "An idea:" is free. Take it, or take a better one. More rules:

1. `needs` holds only the step right before the topic, so the map stays clean.
2. `related` says in one sentence why two topics work together. The word on the line is one to three words long.
3. `stands` says where the topic stands in the picture of the whole app. One or two parts are enough. `all` is only for a lesson about the whole app.
4. Old topics never move on the map without a reason. The reader remembers the places.
5. A new topic is a new neighbour for older lessons. The page adds it to their part 9 by itself, with the words from `content/topics.yml`. Is your own sentence better? Then write it there.
