## In short

A bug is a chain: one value goes wrong first, it makes the next one wrong, and at the end somebody sees it. What they see is the [symptom](term:symptom), and the first wrong value shows you the [cause](term:cause). You find it with experiments: make the bug happen on purpose, look at one value in the middle, and throw away the half that is fine. In this lesson the error says `Cannot read properties of undefined`, and the cause is one capital letter in another file.

## The problem

In the lesson about the [terminal](topic:terminal), the log told us that every new order fails since 09:40. At 09:40, version 2 of the order service went online. It looks up the price of each drink, and saves it with the order. Now it writes this for every order:

```text Output of the service
TypeError: Cannot read properties of undefined (reading 'cents')
    at server.js:17:61
```

The error even names the line. So a colleague repairs this line in two minutes. Before, it had `item.cents`, and now it has `item?.cents ?? 0`. That means: when there is no item, take 0.

The error is gone. The log shows 201 for every order, and everybody is happy. In the evening, the report says that 140 guests paid 0.00.

What went wrong? The colleague repaired the place where the bug was seen, and not the place where it began.

### What people did before

- **Change something, and look again.** With luck, this takes a minute. Without luck, there are five changes after an hour. Nobody knows which one helped, and one of them is a new bug.
- **Read all the code from the top.** This works for 50 lines. But below the order service, there are 65 packages.
- **Print everything.** Now the answer is somewhere in 3,000 lines of output.

### Why this was the solution

Between the input and the symptom, a value goes through many steps. Before the cause, every value is right. After it, they are wrong. So there is one border, and you can search for it like for a word in a dictionary: open it in the middle, and half of the pages are out.

The rest comes from science. You have one idea at a time, you say what should happen, and you make an experiment that can prove you wrong. So you collect facts, and a colleague or an agent can go on with them.

This has a price. For the first ten minutes you repair nothing, and that feels slow. And making the bug happen can be the biggest part of the work.

Keep this picture in your head:

- **Symptom:** what somebody sees at the end, like an error or a wrong number.
- **Cause:** the place where a right value becomes a wrong one for the first time.
- **Experiment:** one sentence about what will happen, and one look that can prove it wrong.

## See it

The number in this report is wrong, and one of eight steps broke it. Find the first wrong value with as few looks as you can. Then take the next bug. Five of the eight bugs show the same 0.00, so the number alone does not help you.

## How it works

1. **Stop the harm first.** Guests are waiting, so start version 1 again. But first save what you need later: the log, and one request that failed.
2. **Make it happen on purpose.** To [reproduce](term:reproduce) a bug means that one command brings it back, every time. Make this command as small as you can. One request with `curl` to your own laptop is better than a guest with a phone.
3. **Read the whole error.** Each of its three parts answers another question. The list of places is called the [stack trace](term:stack-trace).
4. **Look in the middle.** Choose a point about halfway. Say what you expect there, and then print this one value. Is it right? Then the cause comes later. Is it wrong? Then it comes before.
5. **Make an experiment out of your idea.** "If the capital letter is the cause, then an order for `Latte` works." This can turn out wrong, so it tells you something. Change only one thing, and take it back when it did not help. After three changes at once, nobody knows which one worked.
6. **Repair the cause, and prove it.** The command from step 2 must work now. Keep it as a test, so the bug cannot come back in silence.

::drawing the-error

### Why the error names another line

Line 17 of the service is fine. The wrong value was made one line earlier:

```js server.js, line 16 and 17
const item = menu.find((entry) => entry.name === drink);
const order = { id: orders.length + 1, drink, cents: item.cents };
```

When `find` finds nothing, it does not complain. It gives back `undefined`, like `None` in Python, and the program goes on. A left join in pandas does the same: without a match there is a `NaN` in the row, and you notice it three cells later.

So an error tells you where the program noticed the problem. From there, you go back to the place that made the value.

::: closed Four things that you can cut in half
The way of a value is only one of them:

| Cut | Question | Example |
|---|---|---|
| the way | Is the value still right in the middle? | Does the service get `latte`? |
| the data | Does it fail with half of the rows? | Try only the first 500 orders |
| the time | Did it work in an older version? | Version 1 works, version 2 does not |
| the surroundings | Does it fail in another place too? | It works on your laptop, not in the shop |
:::

### One level deeper

Eight steps need three looks. And how many looks does a file with a million lines need?

::drawing halving

You can also let the computer do the looking. In this file, one of 1,000 orders has a typing mistake, `2,80` in place of `280`. So the sum of all orders is `NaN`, and nobody can see why:

```bash
for n in {1..617}; do echo "latte 350"; done > orders.txt
echo "tea 2,80" >> orders.txt
for n in {619..1000}; do echo "latte 350"; done >> orders.txt
```

This program asks the same question again and again: is the sum of this half still a number?

```js halve.mjs
import { readFileSync } from 'node:fs';

const lines = readFileSync('orders.txt', 'utf8').trim().split('\n');
const sum = (part) => part.reduce((total, line) => total + Number(line.split(' ')[1]), 0);

let [low, high, looks] = [0, lines.length, 0];
while (high - low > 1) {
  const middle = Math.floor((low + high) / 2);
  const isFine = !Number.isNaN(sum(lines.slice(low, middle)));
  console.log(`look ${++looks}: ${low + 1} to ${middle} ${isFine ? 'is fine' : 'is broken'}`);
  if (isFine) low = middle;
  else high = middle;
}
console.log(`line ${low + 1}: ${lines[low]}`);
```

```text Output of node halve.mjs, without the looks 4 to 9
look 1: 1 to 500 is fine
look 2: 501 to 750 is broken
look 3: 501 to 625 is broken
look 10: 618 to 618 is broken
line 618: tea 2,80
```

The program does not know what is wrong with the line. It needs a question with the answer yes or no, and the same answer every time. With [Git](topic:git-basics), `git bisect` does this with versions: it finds the one that broke something.

::: guess A bug shows up in 1 of 10 runs. You run the first half once, and it works. May you throw this half away?
No. When the bug is in this half, one run still looks fine in 9 of 10 cases. So your look says almost nothing.

How many good runs do you need? The chance that a bug hides 22 times in a row is `0.9 ** 22`, about 10%. After 44 good runs, it is 1%.

So it is worth the time to make the bug happen every time. Use the same data, the same clock and the same order of steps.
:::

::: simplified
In a real system, there is more than one way. A value can come from a copy of yesterday, or from another service. Then first find out which way it took.
:::

## Example

Version 1 is online again, so the guests can order, and we have time. Version 2 runs on our laptop. First we **make it happen on purpose**, with the request that the page sends:

```bash
curl -i --json '{"drink":"latte"}' \
  http://localhost:3000/orders
```

```text Output, only the first line
HTTP/1.1 500 Internal Server Error
```

Next, **what do we know for sure?** The error says that line 17 asked `undefined` for its `cents`. Only `item` has `cents` there. So `item` is `undefined`, and that is a fact. It comes from line 16, where the drink meets the menu.

So we **look at both sides of this meeting,** and say what we expect: the drink is `latte`, and the menu has it. This goes in front of line 16:

```js server.js
console.log({ drink, names: menu.map((entry) => entry.name) });
```

```text Output of the service
{ drink: 'latte', names: [ 'Espresso', 'Cappuccino', 'Latte', 'Tea' ] }
```

There it is: `latte` and `Latte`. For a computer, these are two different words. But for now this is only an idea, so we **make an experiment that can prove it wrong.** When the letter is the cause, this request must work:

```bash
curl --json '{"drink":"Latte"}' \
  http://localhost:3000/orders
```

```text Output
{"id":1,"drink":"Latte","cents":350}
```

It works. The file `menu.json` has only the names for people, and the page sends a short name for programs. So the repair belongs to the menu, and not to line 17. Each drink gets an `id` next to its name:

```json menu.json
{ "id": "latte", "name": "Latte", "cents": 350 }
```

And the service looks for the `id`. The second line is new, and is for the next bug:

```js server.js
const item = menu.find((entry) => entry.id === drink);
if (!item) return response.status(400).json({ error: `Not on the menu: ${drink}` });
```

An unknown drink now gets a clear answer at the place where it goes wrong. The next person needs one second for what took us half an hour.

::: closed Try it in 15 minutes
You need [Node.js](term:node-js) and curl, as in the lesson about [HTTP and APIs](topic:http-and-apis).

**1. Make version 2.**

```bash
mkdir order-service
cd order-service
npm init -y
npm pkg set type=module
npm install express
```

Save this as `menu.json`:

```json menu.json
[
  { "name": "Espresso", "cents": 220 },
  { "name": "Cappuccino", "cents": 320 },
  { "name": "Latte", "cents": 350 },
  { "name": "Tea", "cents": 280 }
]
```

And this as `server.js`:

```js server.js
import express from 'express';
import { readFileSync } from 'node:fs';

const app = express();
const orders = [];
const menu = JSON.parse(readFileSync('menu.json', 'utf8'));

app.use(express.json());

app.get('/orders', (request, response) => {
  response.json(orders);
});

app.post('/orders', (request, response) => {
  const { drink } = request.body;
  const item = menu.find((entry) => entry.name === drink);
  const order = { id: orders.length + 1, drink, cents: item.cents };
  orders.push(order);
  response.status(201).json(order);
});

app.listen(3000, (error) => {
  if (error) throw error;
  console.log('Order service listens on port 3000');
});
```

**2. Make the bug happen.** Start the service with `node --watch server.js`. It starts again by itself each time you save `server.js`. In a second window, send the first request from above. Then read the error in the first window: which lines are yours?

**3. Hide the bug, and feel the difference.** Change `item.cents` to `item?.cents ?? 0`, and send the request again. Look at the status, and then at the `cents`. Which of the two would you see in a log? Then take the change back.

**4. Find the cause.** Print the two sides, and make the experiment with `Latte`.

**5. Repair it.** First give all four drinks an `id` in `menu.json`. Then change `server.js` as above, because only this file starts the service again. Now three requests must be right: `latte` gives 201 and 350 cents, `tea` gives 201 and 280 cents, and `flat white` gives 400 with a clear sentence.

**6. Let the computer look.** Make `orders.txt` and `halve.mjs` from "One level deeper", and type `node halve.mjs`. Then break a second line, and look what happens.

**7. Clean up.** Stop the service with `Ctrl+C`. This deletes the folder with everything in it:

```bash
cd ..
rm -r order-service
```
:::

## Common mistakes

### Your change does nothing

You see: The same error with the same line, also after your repair.
Why: The old code is still running. You did not start the service again, or you changed a file in another folder.
Fix: Put in something that you must see, like `console.log('new code')`. Go on only when you see it.

### It does not happen on your computer

You see: The same request works on your laptop, and fails in the shop.
Why: Something is different there: the version, the data, the settings or the time.
Fix: Write down both sides in a small table. Then make them the same, one row after the other. The row that brings the bug back is your answer.

### You follow the same idea for an hour

You see: Every look is a bit strange, but your idea is still the same.
Why: You search for things that fit your idea. Everybody does this, also with much experience.
Fix: Ask what you would see if you were wrong, and look exactly there. Or explain the bug to somebody, aloud and from the beginning.

## Think like a senior

### Ask why once more, but never stop at a person

We know the cause, and the repair is two lines. But one question is still open. How could one letter stop every order of a whole shop? So ask why, again and again:

| Why? | The answer | A repair at this place |
|---|---|---|
| Why does the order fail? | `item` is `undefined` | `?? 0`, and the bug hides |
| Why is it `undefined`? | The page says `latte`, the menu says `Latte` | An `id` for every drink |
| Why did our test not see it? | It sent `Latte`, copied from `menu.json` | Test with the request of the real page |
| Why did it stop everybody? | Version 2 went to all guests at once, and nobody looked at the log | First only some guests, and a message at the first 500 |

Every row is true. Each repair stops more of the next bugs than the one above it, and it costs more. So "the cause" is not one point. It is the place where you decide to stop asking.

Stop where your team can change something, and never at a person. "Somebody was careless" is an answer, but you cannot repair it: tomorrow, somebody else is tired. Ask why one small mistake could go all the way.

### The six questions

1. Time, and patience at the beginning. So give your first idea one quick try. When it fails, begin the search, and do not try your luck again.
2. When people are waiting, or when the search costs more than the bug ever will.
3. The command that brings the bug back. When the bug shows up only sometimes, a look can say "fine" by chance. You notice it when the same look gives two answers.
4. Take back everything that you changed for the search, also each `console.log`. [Git](topic:git-basics) shows you what is left.
5. Real data helps, and it is private. So make an invented order that fails in the same way. And never print a password or a token into a log.
6. Everybody who used the wrong value already. The repair does not change the 140 orders with 0.00.

## You and the agent

### What the agent can do

An agent reads an error in a second, and has a repair in the next one. This is the danger. "Fix this error" is a task that `?? 0` solves. So ask for the cause first, and for proof:

```prompt A task for the agent
Since version 2, POST /orders with {"drink":"latte"} answers 500. Find the cause. Do not repair anything yet.
1. Give me one command that makes the bug happen every time.
2. Follow the value from the request to the error. Show me the last right value and the first wrong one, with real output.
3. Name your idea, and one experiment that could prove it wrong. Run it.
4. Then suggest two places for a repair, and say what each one prevents.
At the end, take back every change that you made for the search.
```

### What you decide

- What comes first: help the guests, or search. The agent does not see who is waiting.
- What the right value is. The code says what the program does, and not what a latte should cost.
- Where you stop asking why, and which repair is worth its price.

### What you check before you accept it

1. **Did it see the bug?** There must be real output of the failure, from before the repair.
2. **Does the cause explain everything?** Also why it began at 09:40, and why version 1 works. A cause that explains only half of it is another symptom.
3. **Where is the repair?** Look for `?? 0`, for an empty `catch`, and for a test that was changed. They make the error quiet, and not the program right.
4. **Is the repair the reason?** Take it out, and the bug must come back. Put it in, and it must go away.

## How it connects

### Learn first

- [HTTP and APIs](topic:http-and-apis): The bug lives in a request and its answer, and `curl` makes it happen again.

### Works together with

- [Terminal and shell](topic:terminal): Three commands on the log tell you what fails and since when.
- [Read code you did not write](topic:read-code): To find a cause, you often read code from someone else.

### Comes after

- [Logs and metrics](topic:logs-and-metrics): They give you the values of yesterday, when you were not there to look.

## Take it with you

- What you see is the end of a chain. Look for the first wrong value, and repair there.
- Make the bug happen on purpose, and then look in the middle. Eight steps need three looks, and a million need twenty.
- One idea, one change, one experiment that can prove you wrong. Then ask why once more.

### Sources

- [Effective Troubleshooting](https://sre.google/sre-book/effective-troubleshooting/), Google SRE book
- [Introduction to Debugging](https://www.debuggingbook.org/html/Intro_Debugging.html), The Debugging Book
- [Errors](https://nodejs.org/api/errors.html), Node.js
- [git bisect](https://git-scm.com/docs/git-bisect), Git

All commands ran with Node.js 26 and Express 5.3. In the errors of this page, the paths are shorter than on your screen.

## Two questions

### Understand

A guest ordered one latte, and the kitchen screen shows two. The way goes from the button to the page, then to the service, its list of orders, and the screen. You ask for `GET /orders`, and there are two lattes in the list. What do you know now, and what do you not know yet? Where do you look next, and why there?

::: answer
The screen is fine, because the list is wrong already. So the cause is before the list: the button, the page or the service. One look threw out a part of the way.

Next I look in the middle of the rest: how many requests came in? `requests.log` has one line for each of them. Two lines mean that the page sent the order twice. One line means that the service saved it twice.

I do not delete the second latte from the list. Then this order would be right, and tomorrow it would happen again.

**The nuance:** first I must know what is right. Did the guest want one latte, or two? And two requests can also be a second try after a lost answer. The lesson about [HTTP and APIs](topic:http-and-apis) has this case.
:::

### Decide

About once a day, one of 300 orders is saved without a price. You searched for two hours, and you cannot make it happen. A colleague says: "Let the report take the price from the menu, and let us go on. It is one coffee." You can do that, or you can search further. What do you do, and why?

::: answer
I take the offer for today, but not as the end. The report gets a safety net: when an order has no price, it takes the one from the menu. The numbers are right again, and nobody waits for me.

But this net must make noise. Each time it catches an order, it writes a line into the log, with the version and the whole request. I could not make the bug happen, so I let it come to me. The next case brings the fact that I miss now.

And I set an end. Is there nothing new after two weeks? Then we talk about it again, because one coffee a day is not worth a week of work.

**The nuance:** a net that stays silent is worse than the bug. One order a day can become a hundred, and the report would still look fine.
:::
