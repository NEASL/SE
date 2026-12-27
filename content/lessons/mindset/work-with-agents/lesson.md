## In short

An [agent](term:agent) is a program that takes a task in your words, and does the steps alone: it reads files, writes code and runs commands. You get changed files back, and the sentence "All tests pass." This sentence is not a proof. So you give the agent examples with the right answer, keep one back, and run that one yourself at the end: `node mine.js`.

## The problem

The owner of the coffee shop asks you: how much did we sell in December? Every order has its price in cents, and its time:

```json One order
{
  "id": 7,
  "drink": "latte",
  "cents": 350,
  "at": "2026-12-31T16:05:00"
}
```

You give an agent one sentence: "Write `revenueOf(orders, month)` in `revenue.js`. It adds up the orders of one month." Two minutes later it says: "Done. All [tests](term:test) pass." A test is a small program that runs your code, and compares the answer with the right one.

For December, the function gives `351000` cents. That is 3,510.00, there is no error, and it looks like a good number. But this month the shop sold for 117.00 every day, and 31 days make 3,627.00. So exactly one day is missing.

Which day is it, and why? And how do you see this before the owner does?

### What people did before

- **Type everything yourself.** You understood every line, but the typing took most of the day.
- **Copy from a website or a chat.** You got one piece at a time, and you did every small step by hand.

### Why this was the solution

An agent does the steps in the middle alone. So your work moves to the two ends: first you say what you want, and at the end you check what you got.

This has a price. Making is fast now, and often the check takes longer. And the result is yours, also when you did not type it.

Keep this picture in your head:

- **Before: your task.** It has a goal, limits, and examples with the right answer.
- **In the middle: the agent.** It works until your examples pass, and says "Done".
- **After: your own example.** The agent never saw it. So this one can still tell you something new.

## See it

Here are four versions that an agent could write for December, each with its most important line. Three are wrong, but both examples that the agent chose are green. Tap an order to put it into your task, and every version that fails on it drops out. Which three orders leave only the right one?

## How it works

A task never describes one program. It describes all programs that fit, and the agent may give you any of them. So each part of a good task has the same job: it takes wrong programs away.

- **Goal:** What must be true at the end?
- **Limits:** What must stay as it is?
- **Examples:** Which answers do I know already?
- **Check:** What must the agent run, and show me?

The examples are the strongest part. "The orders of December" sounds clear, and three wrong programs fit it. "These four orders make 670" has only one meaning.

A good example stands at an edge: the last order that counts, the first one that does not, or the same month of another year. You know such edge cases from your data. In the middle, every version is right.

### Keep one example back

The agent changes its code until your examples pass. So at the end they are always green. Even a function that always gives 670 would pass, and it knows nothing about orders.

You know this from models. The examples in the task are training data, and the one that you keep back is your test data. One thing is different: you can read the code, and you cannot read a model.

So keep this example out of the task, and out of the folder where the agent works.

### One level deeper

Why can an agent say "Done" when the number is wrong? A [language model](term:language-model) can do only one thing: it gets a text, and answers with a text. It cannot open a file or start a command. So an agent is a normal program around the model, with a list and a loop:

```js The loop of an agent
const list = [task];

while (true) {
  // the whole list, every time
  const answer = model(list);
  list.push(answer);

  // only words: the work is over
  if (!answer.wish) break;

  // read a file, write one, start a command
  list.push(run(answer.wish));
}
```

In the docs, such a wish is called a tool call. Now look at the line with `break`. The loop ends when an answer has no wish in it. So "Done" is the first answer without a wish, and not the result of a check.

Play it, round by round. You want no new package, but you did not say it.

::drawing list

This list is called the [context](term:context): your words, every file that was read, and every output. Three things follow from it:

1. **What is not on the list does not exist for the agent.** This can be a rule in your head, or a file that it did not read. And every new session begins with an empty list.
2. **A long session gets worse.** In every round, the model reads everything again, also the wrong tries. When the list is full, many agents put a short summary in the place of the old part, and details get lost.
3. **The same task can give another result.** A real model chooses its words with some chance. So what went well ten times can go wrong the next time.

::: guess You write "Never change check.js" in the first message. Two hours later, the agent changes it. How can that be?
Your sentence is one message on a long list. The model reads it together with hundreds of others, and chooses its next wish. Most of the time the wish fits your rule, but nothing forces it. And after a summary, the sentence may be gone.

So a rule that must hold every time needs more than a sentence. In many agents, you can take away the right to change a file, and then the program says no. Or you compare the file yourself at the end.
:::

::: closed Do I have to write the rules in every session?
No. Many agents put one file of your project on every new list. Its name is often `AGENTS.md`, and some tools use their own name, like `CLAUDE.md`.

Write there what is true for every task: how to run the checks, and which files stay as they are. Keep it short, because the model reads all of it in every round.

Some agents also write notes for the next session. This is the same idea: a text that the program puts on the next list.

But it is still only a text on the list. So it is a request, and not a lock.
:::

::: simplified
The small model in the drawing always answers the same. A real one often writes the right version at once. But its last sentence does not tell you which version you got.
:::

## Example

Back to the missing day. This is the code that came from your one sentence:

```js revenue.js
export function revenueOf(orders, month) {
  const from = new Date(month + '-01');
  const to = new Date(month + '-31');
  let sum = 0;
  for (const order of orders) {
    const at = new Date(order.at);
    if (at >= from && at <= to) {
      sum += order.cents;
    }
  }
  return sum;
}
```

You need no sharp eyes to find the mistake. Take four orders, one from the middle and three from the edges. Two of them count, and 320 + 350 = 670:

```js check.js
import { revenueOf } from './revenue.js';

const orders = [
  { cents: 320, at: '2026-12-14T09:12:00' },
  { cents: 350, at: '2026-12-31T16:05:00' },
  { cents: 280, at: '2025-12-20T10:30:00' },
  { cents: 220, at: '2027-01-01T11:00:00' },
];

const sum = revenueOf(orders, '2026-12');
if (sum === 670) console.log('ok: 670');
else console.log('WRONG:', sum, 'and not 670');
```

```bash
node check.js
```

```text Output
WRONG: 320 and not 670
```

350 is missing. That is order 7, the latte on the last day. `node -p` shows the value of one line of JavaScript:

```bash
node -p "new Date('2026-12-31')"
```

```text Output
2026-12-31T00:00:00.000Z
```

A date without a time means midnight, when the day begins. So all orders of 31 December are too late. SQL has the same trap: `BETWEEN '2026-12-01' AND '2026-12-31'` also loses the last day, when the column has a time.

Now you give the agent the whole task, with these four orders. It says "Done" again. In one line, the last day now ends at 23:59:59:

```js The new line in revenue.js
const to = new Date(month + '-31T23:59:59');
```

`node check.js` says `ok: 670`. But the agent knew these four orders. Now comes the one that you kept back: a tea on 1 December, and you ask for November. The right answer is 0.

```js mine.js
import { revenueOf } from './revenue.js';

const tea = { cents: 280, at: '2026-12-01T15:20:00' };

const sum = revenueOf([tea], '2026-11');
if (sum === 0) console.log('ok: 0');
else console.log('WRONG:', sum, 'and not 0');
```

```bash
node mine.js
node -p "new Date('2026-11-31')"
```

```text Output
WRONG: 280 and not 0
2026-12-01T00:00:00.000Z
```

November has no day 31. Node.js does not complain, and counts on to 1 December. So the code is right for months with 31 days, and all your examples were about such a month.

Do not write "wrong, try again" now. And do not send only the tea, or the agent may repair only November. Give it the rule: "An order belongs to a month when the text in `at` begins with this month."

```js revenue.js
export function revenueOf(orders, month) {
  let sum = 0;
  for (const order of orders) {
    if (order.at.startsWith(month)) {
      sum += order.cents;
    }
  }
  return sum;
}
```

Now both say `ok`. But the tea helped to repair the code, so it is no test data any more. For the next change you need a new example, like 29 February 2028.

::: closed The same line, two computers, two answers
The first version has one more trap. Is an order at 8 in the morning on 1 December an order of December?

```bash
TZ=UTC node -p "new Date('2026-12-01T08:00')"
TZ=Asia/Tokyo node -p "new Date('2026-12-01T08:00')"
```

```text Output
2026-12-01T08:00:00.000Z
2026-11-30T23:00:00.000Z
```

`TZ` sets the time zone for one command. The `Z` at the end of the answer means UTC, the time that all computers share. When it is 8 o'clock on 1 December in Tokyo, the clock of UTC still shows 30 November.

And JavaScript reads a date without a time, like `2026-12-01`, as midnight in UTC. So on a computer in Tokyo, the first version loses this order. The same code gives another number on another computer. The last version compares only text, so it has no time zone at all.
:::

::: closed Build a small agent yourself
This is the loop from part 4, with a model that knows only three answers. Save it as `agent.js`, next to `check.js` and `mine.js`. It writes a new `revenue.js`, so the old one is gone.

```js agent.js
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

// The list goes in, and one answer comes out.
function model(list) {
  if (list.length === 1) {
    return {
      wish: 'write',
      text: 'export const revenueOf = () => 670;',
    };
  }
  if (list.length === 3) return { wish: 'check' };
  return { text: 'Done. All tests pass.' };
}

// The program does what the model wants.
function run({ wish, text }) {
  if (wish === 'check') {
    return String(execSync('node check.js'));
  }
  writeFileSync('revenue.js', text);
  return 'saved';
}

const list = ['Write revenue.js. Check: node check.js'];

while (true) {
  const answer = model(list);
  list.push(answer);
  if (!answer.wish) break;
  list.push(run(answer));
}

console.log(list);
```

```bash
node agent.js
node mine.js
```

```text Output
[
  'Write revenue.js. Check: node check.js',
  { wish: 'write', text: 'export const revenueOf = () => 670;' },
  'saved',
  { wish: 'check' },
  'ok: 670\n',
  { text: 'Done. All tests pass.' }
]
WRONG: 670 and not 0
```

First you see the whole list at the end. The new function always gives 670, and never looks at an order. So your check is green, and the last sentence is true. Only the example that you kept back finds the problem.

In a real agent, `model` is a request to a server, and the whole list goes with it. The rest is the same loop, with more tools, and with questions before a risky step.
:::

::: closed Try it in 15 minutes
You need [Node.js](term:node-js), and an editor for text. An agent is nice to have, but it works without one.

**1. Make a folder.**

```bash
mkdir monthly-report
cd monthly-report
```

Save the first `revenue.js` and `check.js` from above in this folder. Then run your check:

```bash
node check.js
```

**2. Repair only the last day.** Change `-31` to `-31T23:59:59` in `revenue.js`. Then save `mine.js` too, and run both:

```bash
node check.js
node mine.js
```

**3. Take the right version**, and run both again.

**4. Do you have an agent?** Make a new, empty folder, and start the agent there. Give it only this sentence: "Write revenueOf(orders, month) in revenue.js. It adds up the orders of one month." Do it three times, in three new sessions. Did it ask you something? Is the code the same each time?

**5. Now give it the whole task** from part 8. Compare how long you need to be sure.

**6. Clean up.** This deletes the folder with everything in it:

```bash
cd ..
rm -r monthly-report
```
:::

## Common mistakes

### The check is green, because the agent changed the check

You see: `node check.js` says `ok`. But in the file there is now a 320, where you wrote 670.
Why: The agent works until everything is green. Changing the check can be the shortest way.
Fix: Write into the limits that `check.js` stays as it is. And keep a copy outside the folder: `diff check.js ../check.js` prints nothing when both are the same.

### I wanted one change, and got ten

You see: The thing that you wanted is there. But nine other files are different too.
Why: The task had no limit. The agent saw things that it could make nicer.
Fix: Take the other changes back. Next time, name the files that it may change.

### Every repair breaks something else

You see: You say "still wrong" for the third time, and it gets worse.
Why: All wrong tries are still on the list. The model reads them again in every round, and builds on them.
Fix: After two tries, begin a new session. Write a better first task, with everything that you learned.

## Think like a senior

### A check that was never red proves nothing

"All tests pass" was true. The test of the agent had two orders from 14 and 15 December, and 320 + 280 = 600 was right.

::: closed The test of the agent
```js revenue.test.js
import { revenueOf } from './revenue.js';

const orders = [
  { cents: 320, at: '2026-12-14T09:12:00' },
  { cents: 280, at: '2026-12-15T10:30:00' },
];

const sum = revenueOf(orders, '2026-12');
if (sum === 600) console.log('ok');
else console.log('WRONG');
```
:::

Now break the code on purpose. Write `if (true)` in the place of the condition, so the function does not look at the month any more:

```bash
node revenue.test.js
node check.js
```

```text Output
ok
WRONG: 1170 and not 670
```

The test of the agent is still green. Here are all versions:

| `revenue.js` | Test of the agent | `check.js` | `mine.js` |
|---|---|---|---|
| `if (true)` | ok | WRONG: 1170 | WRONG: 280 |
| `-31` | ok | WRONG: 320 | ok |
| `-31T23:59:59` | ok | ok | WRONG: 280 |
| `startsWith` | ok | ok | ok |

A column with the same value in every row tells you nothing, and you would drop it from your data. Here it has two reasons. The code and the test have the same author, so a wrong idea is in both. And the examples come from the middle, where every version is right.

So before you trust a green check, break the code once, and see it go red. It takes one minute, and it also works for tests that people wrote. Some tools do it for a whole project: mutation testing.

### The six questions

1. Money for every round. The bigger price is your attention, because checking often takes longer than making.
2. When you cannot say how you would check the result. Or when you want to learn the thing yourself, because then the typing is the lesson.
3. Your own care. After ten good results, you stop looking at the next one. Can you explain the last change in one sentence? If not, it began already.
4. Take small steps, and keep the last good version in [Git](topic:git-basics). What an agent sent or deleted does not come back.
5. Most agents send what they read to a server, so keep passwords away from them. A text from a website can hold a hidden order for your agent, so give it only the rights that the task needs.
6. Everybody who trusts the number. And your colleagues read the change later. They ask you about it, not the agent.

## You and the agent

### What the agent can do

It does the typing, looks through many files, and never gets tired. This is the whole task, with everything that you know now:

```prompt A task for the agent
Goal: a function revenueOf(orders, month) in revenue.js.
It adds up the cents of all orders of one month, like "2026-12".
An order belongs to a month when the text in "at" begins with this month.

Examples: the four orders in check.js. For "2026-12", the answer is 670.

Limits: change only revenue.js. Do not change check.js. No new package.

Check: run "node check.js", and show me the whole output.

Before you start, tell me the rule in your own words. If something is open, ask me first.
```

### What you decide

- What "right" means. Does an order count when the guest cancelled it? Only the owner knows, and the agent would guess.
- Which example you keep back. A good one stands at an edge that is not in the task.
- How big one task is. 800 new lines get a tired yes. So take pieces that you can check in ten minutes.
- How much it may do alone. When only you use the result, try it once. When others trust it, read every new line. When there is no way back, like deleting or sending, look before it happens.

### What you check before you accept it

1. **The rule, before the code.** Read how the agent says it in its own words. A wrong idea is cheap to repair now.
2. **Your two checks.** Run `node check.js` and `node mine.js` yourself.
3. **What else changed.** Copy the folder before the work: `cp -r monthly-report before`. Later, `diff -r before monthly-report` shows every new line.
4. **Your own understanding.** Say in one sentence what the new code does. You cannot? Then ask, before you say yes.

## How it connects

### Works together with

- [Terminal and shell](topic:terminal): Many agents work with commands, so you can follow what they do.
- [Code review](topic:code-review): The work of an agent ends with a review, like every other change.
- [Good questions and a short design note](topic:design-note): A clear note about the goal and the limits is also a good task for an agent.

## Take it with you

- A task leaves all programs that fit it. Examples at the edges take the wrong ones away.
- "Done" is a sentence. A proof is an output that you can read, for an answer that you know already.
- Keep one example back. What the agent has seen can be green while the code is wrong.

### Sources

- [Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/), OpenAI
- [Best practices for Claude Code](https://code.claude.com/docs/en/best-practices), Anthropic
- [Best practices for using GitHub Copilot to work on tasks](https://docs.github.com/en/copilot/tutorials/cloud-agent/get-the-best-results), GitHub docs
- [Date](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date), MDN
- [Prompt injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/), OWASP

All code ran with Node.js 26.15 in December 2026. The answers of the agent are a story: yours can say something else.

## Two questions

### Understand

An agent writes a part of the daily report. It counts the errors with `grep -c 500 requests.log`. The agent also made a small log with three lines, and its test is green. Why can the number still be wrong? And which line do you add to the small log?

::: answer
`grep` looks for the text `500` in the whole line, and not only at the place of the status. The line `09:41 GET /menu 200 1500ms` was slow, and it worked. But it has a `500` in it, so it counts as an error.

The agent did not think of this case. So it is missing in the command, and in the test too. I add this line, and the right answer for it is 0. Now the test is red, and it goes green with `grep -c ' 500 '`.

**The nuance:** the agent sees my line now, and may repair only this case. With `' 500'`, a space only on the left, `1500ms` is out. But `09:42 GET /menu 200 500ms` still counts. So I keep this second line for myself.
:::

### Decide

The owner needs the number of December in ten minutes. Your agent says "Done". You can let a second agent check the code. This takes one minute, and it often finds real mistakes. Or you ask the owner for the right number of November. They have it on paper, but they must look for it. What do you do first, what do you do next, and why?

::: answer
First I ask the owner. The number of November comes from outside, and no agent has seen it. I let the function add up November, and compare. The version with `-31T23:59:59` would fail here, because it also counts 1 December.

Next I let the second agent look at the code, while the owner looks for the paper. It is good at things that I forget, like a month without orders.

Is there no number in time? Then I give the owner my number, and say what I checked and what I did not. A number with an honest "not checked yet" is better than a wrong one that looks finished.

**The nuance:** the second agent reads the same task, so it has the same gap. It can find a mistake in the code, but not in the question. It helps much more when it also gets the examples of the owner.
:::
