# What a good lesson is

For everyone who writes or checks a lesson. The model is `content/lessons/containers/docker/`. The owner likes it as it is, so repair only real mistakes there. When this page and the model do not agree, ask the owner.

## Three lessons to learn from

Read the model once in a session. Then take the lesson that is closest to yours, and read only what helps you, for example its `viz.ts`.

| Lesson | Its "See it" | What else it shows |
|---|---|---|
| `containers/docker` | Build it: every tap builds on the one before | The model for all 11 parts, for a big tool with one clear picture |
| `tools/terminal` | Steps: the reader plays what happens after Enter | A start from zero. The choice in part 11 is about a command of an agent |
| `tools/zshrc` | Switch: one question, four places, and a guess before the first tap | A small topic that goes deep, right after the lesson that it needs. The practice cannot break the computer of the reader |

Take the pattern, not the words. All three have a small surprise in "See it". Their nuance is something that you can see for yourself, in a real message or with one command. And in "Decide", both ways sound good at first.

## The reader

A junior who has read every lesson before this one on the path, and nothing more. The reader is not a native speaker, and learns with the eyes and by trying.
Too simple is boring. Too hard, and the reader stops. So build on known words, and give one stretch per lesson. That stretch is the nuance in part 7.

## The way in

Every lesson goes from simple to deep, always in this order:

1. **The clean idea.** One sentence and one everyday comparison. No details, no exceptions.
2. **The problem.** What hurts in the coffee shop without it.
3. **The older ways.** What people did before, and what was wrong with each.
4. **Why this was the solution.** What it does in another way, and what that costs.
5. **Layer by layer.** Each new idea needs only the ones before it. Deep details go into closed blocks.

## The 11 parts

Every lesson has the same form, so the reader always knows the way. `npm run new -- <area> <id>` writes all titles, and a hint for each part. The build compares every lesson with the form, and names each thing that is different.

The page draws the thin lines and the icons of the parts by itself, so write only the titles. The form is in `scripts/lesson-form.ts`. Do you want to change it? Ask the owner first. Then change all lessons in the same commit, so they stay alike.

| Part | What is in it |
|---|---|
| 1. In short | One paragraph: the answer in 1 to 3 sentences, and one everyday comparison |
| 2. The problem | What hurts, what people did before, why this was the solution, and the picture to keep |
| 3. See it | One idea to play with. The reader changes something and sees what happens, or plays a sequence step by step, forward and back |
| 4. How it works | What really happens, step by step, with at least one clear drawing |
| 5. Example | The coffee shop gets one new piece. Real code that works, then "Try it in 15 minutes" |
| 6. Common mistakes | 3 to 5. For each: what you see, why it happens, how to repair it |
| 7. Think like a senior | One nuance that most people miss, then the six questions |
| 8. You and the agent | What the agent can do, what you decide, and what you check |
| 9. How it connects | Learn first, works together with, comes after. One sentence for each |
| 10. Take it with you | 3 lines to remember, then the sources and the versions |
| 11. Two questions | Understand: does the main idea stand? Decide: a real situation with a choice |

The signs for terms, links, drawings and closed blocks are at the top of `scripts/lesson-text.ts`. The model lesson uses all of them. A long command has no room in a table on a phone, so put it into a list. And in a block, a long line is cut off until the reader moves it. So the important word stands at the start, or in the text.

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
5. On level 3, the answer to "Decide" is a short design note: the goal, the limits, two options, the choice, and how to go back.

## The story

One small coffee shop app runs through all lessons. All examples come from it. Keep these facts the same:

- **Menu page:** runs in the browser and shows the drinks. Its files are `index.html` and `menu.css`, in the folder `menu-page`. Every order button has the class `order`.
- **The drinks:** espresso, latte, cappuccino and tea.
- **Kitchen screen:** shows the orders in the kitchen, on a tablet. Its files are `index.html` and `kitchen.css`, in the folder `kitchen-screen`. It uses Bootstrap, with brown buttons.
- **Order service:** Node.js with Express, in the folder `order-service`. It starts with `server.js`, uses `import`, and listens on port 3000. `npm start` starts it too.
- **Its requests:** `GET /orders` gives all orders. `POST /orders` with `{"drink":"latte"}` makes one.
- **Its saved requests** are the Postman collection `Coffee shop`, as files in `postman/collections`. The address is the variable `base_url`.
- **Its image** is `order-service:1`, and then `:2`. Its container is `orders`.
- **Before the database:** the file `orders.txt` in the folder `coffee-shop` holds the drinks of the day, one on each line. The script `evening.sh` counts them for the owner of the shop.
- **Stamp card:** ten coffees, and the tenth is free. So 10 coffees, pay 9. The function `coffeesToPay` is in `stamps.js`.
- **Database:** keeps the orders. The first lesson that needs it chooses which one, and writes it here.
- **People:** guests, a colleague, the owner of the shop. They never have names.

Each lesson adds or improves one piece. Did a fact change? Change it here too.

## Rules

1. **One big idea.** Two big ideas are two lessons.
2. **Short.** 8 to 12 minutes of reading, without the closed blocks. The build stops when it is longer.
3. **At most five new terms.** Each one is explained the first time, and is in `content/terms.yml` with this lesson as its `topic`. A word that belongs to another lesson gets a link.
4. **Honest.** Is something simpler here than in real life? A `::: simplified` box says so.
5. **Real.** Code and commands really work: on a new computer, in the order of the text, and when you paste a whole block at once. The output is real too. Try each block in a real terminal, because a shell reads a pasted block as one piece.
6. **Sources.** 2 to 5 official pages, with the versions. The month goes into `checked`.

## Notes

A note is smaller than a lesson. The title is one question. The text is an answer of a few sentences, with one example or table. It has at most 200 words, so it fits on one screen, and it belongs to one lesson. See `content/notes/`.

## Topics and the map

The meaning of every word is at the top of `content/topics.yml`. Does a topic have a `hint`? Follow it, because it often holds a question or a choice of the owner. Three more rules:

1. `needs` holds only the step right before the topic, so the map stays clean.
2. `related` says in one sentence why two topics work together. The word on the line is one to three words long.
3. Old topics never move on the map without a reason. The reader remembers the places.
