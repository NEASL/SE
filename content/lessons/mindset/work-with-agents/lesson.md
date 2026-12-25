## In short

An [agent](term:agent) is a program that takes your task and does the steps by itself: it reads files, writes code and runs commands. What you do not say, it guesses, and at the end it says "done". So a good task has a goal, limits, and a check. Think of a new helper on the first day in our coffee shop: fast and friendly, but nobody told them which guest cannot eat nuts.

## The problem

The owner of the shop wants a stamp card, and writes on a sign: "Ten coffees, one free." You give this sentence to an agent. Two minutes later it says: "Done. All [tests](term:test) pass."

In the evening, a guest has ten coffees on the card, and pays for all ten. Nobody is happy.

::drawing two-meanings

The code has no mistake in it. It does what the agent understood, and nobody saw that there were two meanings.

### What people did before

- **Type everything yourself.** You understood every line, because you wrote it. But the typing took most of the day.
- **Copy from a website or a chat.** You got one piece at a time, and put it into your files. So you saw each piece, but you also did every small step by hand.

### Why this was the solution

An agent does the steps in the middle alone. So your work moves to the two ends. At the start you say what you want, and at the end you check what you got.

This has a price. The middle is fast now, but the two ends are not, and an unclear task can cost you more time than typing. And the work is yours, also when you did not type it.

Keep this picture in your head:

- **Goal:** what must be true at the end, with an example.
- **Limits:** what must stay as it is.
- **Check:** how you will see that it is right. You choose it before the work begins.

## See it

Here is the sentence from the sign, and an agent that got nothing else. Add one piece after the other. Look at the price for ten coffees, and also at what the agent says.

## How it works

1. **The agent collects its [context](term:context).** That is everything it can see at this moment: your words, some of your files, and the answers of commands. What is only in your head is not there.
2. **A [language model](term:language-model) chooses the next step.** It learned from a huge number of texts, and writes what fits best. Is there a gap in your task? Then it takes what is usual in the world, and not what is usual in your shop.
3. **The agent does this step.** It reads a file, changes one, or runs a command. What happened goes into the context too.
4. **It starts again at step 2, until the work looks done.** "Looks" is the important word. Without a check, the agent has only its own feeling for that.

::drawing loop

A guess looks the same as knowledge. The agent writes both in the same friendly words, so you cannot hear the difference.

::: simplified
A real agent does not always guess wrong. Often it finds the answer in your files, and sometimes it asks. But you do not know which one it was before you look.
:::

### From a sentence to a task

| Part | The question | For the stamp card |
|---|---|---|
| Goal | What must be true at the end? | The 10th, the 20th and the 30th coffee are free. With 10 coffees, you pay 9 |
| Limits | What must stay as it is? | Only `stamps.js` changes. No new package |
| Check | How do I see that it is right? | The agent runs my examples, and shows me the answers |

The example is the strongest part. "One free" has two meanings, but "10 coffees, pay 9" has only one.

### How much do you check?

You cannot read everything with the same care. So ask what a mistake would cost, and if there is a way back:

- **Only you use it, and you can do it again:** try it once.
- **Other people trust it, like a price:** bring your own examples, and read every line that changed.
- **There is no way back, like deleting or sending:** look before it happens, and not after it.

::: closed Do I have to write the limits every time?
No. An agent starts every new conversation without a memory, but many agents first read a file in your project. Its name is often `AGENTS.md`. Some tools use their own name, like `CLAUDE.md`.

Write there what is true for every task: how to run the checks, and which files nobody may touch. Keep it short, because the agent reads all of it every time.

A rule in this file is a request, and not a lock. Must something never happen? Then do not only write it down. Take away the right to do it, in the settings of the agent.
:::

## Example

The agent got only the sentence from the sign. This is its code. `Math.floor` cuts off everything behind the point, so 0.9 becomes 0:

```js stamps.js
// Ten coffees, one free
export const coffeesToPay = (coffees) => coffees - Math.floor(coffees / 11);
```

It also wrote a test. That is a small program that runs your code, and compares the answer with the right one:

```js test.js
import { coffeesToPay } from './stamps.js';

console.log('11 coffees, pay 10:', coffeesToPay(11) === 10 ? 'ok' : 'WRONG');
```

You run it with `node test.js`, and it is green:

```text Output
11 coffees, pay 10: ok
```

Now you do your part. Before you read the code, you ask the owner: what do 9, 10 and 20 coffees cost? The answers are 9, 9 and 18. You write them down as your own check:

```js check.js
import { coffeesToPay } from './stamps.js';

const examples = [[9, 9], [10, 9], [20, 18]];

for (const [coffees, right] of examples) {
  const pays = coffeesToPay(coffees);
  console.log(`${coffees} coffees, pay ${pays}:`, pays === right ? 'ok' : `WRONG, it must be ${right}`);
}
```

```text Output
9 coffees, pay 9: ok
10 coffees, pay 10: WRONG, it must be 9
20 coffees, pay 19: WRONG, it must be 18
```

You found it before the guests did. Now do not write "this is wrong, try again". Give the agent the piece that was missing: "The tenth coffee is free. 10 coffees, pay 9."

::: closed Try it in 15 minutes
You need [Node.js](term:node-js), and an editor for text. An agent is nice to have, but it works without one.

**1. Make a folder, and take over the work of the agent.**

```bash
mkdir stamp-card
cd stamp-card
```

Save `stamps.js` and `test.js` from above in this folder. Then run the test of the agent:

```bash
node test.js
```

**2. Bring your own check.** Save `check.js` from above, and run it. Two lines are wrong.

```bash
node check.js
```

**3. Repair the code.** Change the `11` in `stamps.js` to `10`. Then run both once more:

```bash
node test.js
node check.js
```

Your check is green now. Look at the test of the agent: it is green too, like before. Part 7 says why this is important.

**4. Do you have an agent?** Make a new, empty folder, and start the agent there. Give it only this sentence: "Write stamps.js for our stamp card. Ten coffees, one free." Do it three times, in three new conversations. Did it ask you? Did it choose the same meaning each time?

**5. Now give it the whole task** from part 8. Compare how long you need for the check.

**6. Clean up.** This deletes the folder with everything in it:

```bash
cd ..
rm -r stamp-card
```
:::

## Common mistakes

### It says "done", and it does not work

You see: "Done. Everything works." And the first thing that you try fails.
Why: The work looked done to the agent. Nobody asked for a proof, so maybe it never ran the code.
Fix: Ask for the command and its whole output. For everything that matters, run the command yourself.

### I wanted one change, and got ten

You see: The one thing that you wanted is there. But nine other files are different too.
Why: The task had no limit. The agent saw things that it could make nicer, and did it.
Fix: Take the other changes back. Next time, name the files that it may change.

### Every repair breaks something else

You see: You say "still wrong" for the third time, and it gets worse.
Why: All the wrong tries are still in the context. The agent reads them again each time, and builds on them.
Fix: After two tries, begin a new conversation. Write a better first task, with everything that you learned.

### The result is too big to check

You see: 800 new lines. You scroll through them, and say yes because you are tired.
Why: The task was too big. A big task also has more gaps for a guess.
Fix: Cut it into pieces that you can check in ten minutes.

## Think like a senior

### A green test can prove nothing

Look at the test of the agent once more: 11 coffees, pay 10. It is green with the wrong code. You repair the code, and it is still green. So it says nothing about your question.

| Coffees | Wrong code | Right code | What you learn |
|---|---|---|---|
| 9 | pay 9 | pay 9 | nothing |
| 10 | pay 10 | pay 9 | which one you have |
| 11 | pay 10 | pay 10 | nothing |

There are two reasons:

1. **The code and the test have the same author.** Who misunderstands the rule writes the mistake down twice. Then the two agree, and everything is green.
2. **The example is in the wrong place.** A good example stands where two meanings give different answers. That is often at an edge: the last coffee that you pay, and the first one that is free.

So the examples must come from somebody who knows the rule, and not from the one who wrote the code. And trust a check only after you saw it fail once.

### The six questions

1. An agent costs money for every task. The bigger price is your attention, because checking is slower than making.
2. When you cannot say how you would check the result. Or when you want to learn the thing yourself, because then the typing is the lesson.
3. Your own care. After ten good results, you stop looking at the next one. Can you explain the last change in one sentence? If not, it began already.
4. Take small steps, and keep the last good version in [Git](topic:git-basics). What an agent sent or deleted does not come back.
5. Most agents send what they read to a server, so keep passwords away from them. And a text from a website can hold a hidden order for your agent. So give it only the rights that the task needs.
6. Your colleagues. They read the change later, and they ask you about it, not the agent.

## You and the agent

### What the agent can do

It does the typing, looks through many files, and never gets tired. This is the whole task for the stamp card:

```prompt A task for the agent
Goal: a function coffeesToPay(coffees) in stamps.js, for our stamp card.
The 10th, the 20th, the 30th coffee and so on are free.
Examples: 9 coffees, pay 9. 10 coffees, pay 9. 20 coffees, pay 18.

Limits: change only stamps.js. Do not change check.js. No new package.

Check: run "node check.js", and show me the whole output.

Before you start, tell me the rule in your own words. If something is open, ask me first.
```

### What you decide

- What "right" means. Only the owner and you know the rule, so the examples come from you.
- How big one task is. You can only be responsible for as much as you can check.
- What may happen without your yes. Reading is cheap, and deleting or sending is not.
- When it is good enough. The agent can always go on, and always finds something to change.

### What you check before you accept it

1. **The rule, before the code.** Read how the agent says it in its own words. A wrong idea is cheap to repair now.
2. **Your examples.** Run `node check.js` yourself.
3. **One example that you kept for yourself.** Code can be right only for the three numbers in the task. So try a number that is not there: 30 coffees, pay 27.
4. **What else changed.** `ls -lt` shows the newest files at the top. Is there a file that you did not expect?
5. **Your own understanding.** Say in one sentence what the new code does. You cannot? Then ask, before you say yes.

## How it connects

### Works together with

- [Terminal and shell](topic:terminal): Many agents work with commands. When you can read them, you can follow what the agent does.
- [Code review](topic:code-review): The work of an agent ends with a review, like every other change.
- [Good questions and a short design note](topic:design-note): A clear note about the goal and the limits is also a good task for an agent.

## Take it with you

- A task has a goal with an example, limits, and a check. What is missing gets a guess.
- "Done" is only a word. A proof is an output that you can read, for an answer that you already know.
- The agent does the work, and you are responsible for it. So never take more than you can check.

### Sources

- [Best practices](https://learn.chatgpt.com/guides/best-practices), Codex docs from OpenAI
- [Best practices for Claude Code](https://code.claude.com/docs/en/best-practices), Anthropic
- [Best practices for using GitHub Copilot to work on tasks](https://docs.github.com/en/copilot/tutorials/cloud-agent/get-the-best-results), GitHub docs
- [AGENTS.md](https://agents.md/), the open format for the rules of a project
- [Prompt injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/), OWASP

These pages are from December 2026, and they change often. All code ran with Node.js 26.15. The answers of the agent are a story: yours can say something else.

## Two questions

### Understand

An agent writes a function, and also a test for it. The test is green. Why can the function still be wrong? And what do you do, so that you notice it?

::: answer
The agent understood the rule in one way, and used it for both. When this way is wrong, the function and the test have the same mistake. So green only means that the two agree.

I bring my own examples, from somebody who knows the rule. I choose them where two meanings give different answers, like the tenth coffee. And I run them myself.

**The nuance:** an agent can also write code that is right only for my examples. Or it changes the check until it is green. So nobody may change my check, and I keep one example for myself.
:::

### Decide

The shop opens in ten minutes, and the sign with the stamp card hangs on the door. The agent says: "Done. All tests pass." You can let a second agent check the work. This takes one minute, and it often finds real mistakes. Or you ask the owner for three examples, but the owner is busy and does not like questions now. What do you do first, what do you do next, and why?

::: answer
First I ask the owner one short question: "A guest has ten coffees. Does this guest pay nine or ten?" It takes half a minute, and only the owner can answer it. I run the code with this number.

Next I let the second agent look at the rest. It is good at things that I forget, like a guest with 0 coffees.

Is there no answer before the shop opens? Then the stamp card starts tomorrow, and today we collect the stamps on paper. A late start is cheaper than wrong prices in front of the guests.

**The nuance:** the second agent reads the same sentence, so it has the same gap. It can find a mistake in the code, but not in the question. It helps much more when I also give it the examples of the owner.
:::
