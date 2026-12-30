## In short

A [test](term:test) is a small program that runs your code, and compares the answer with the right one. The kinds differ in how much of the app runs: a [unit test](term:unit-test) calls one function, and an [integration test](term:integration-test) sends a real request to the service. An [end-to-end test](term:end-to-end-test) taps on a button in a real browser. You start all of them with `node --test`, and here they take 1, 60 and 250 ms.

## The problem

Version 2 of the order service had a test, and it was green. It asked for the price of a `Latte`, and got 350. But the menu page sends `latte`, with a small letter. So from 09:40 on, every order failed:

```text requests.log
09:39 POST /orders 201 12ms
09:40 POST /orders 500 31ms
```

You know this morning from [Find the cause of a bug](topic:find-the-cause). The function was right, and the page was right. What was wrong lay between them, and no test ever went there.

### What people did before

- **Try it by hand.** Order each drink, and look at the kitchen screen. This takes ten minutes, so for a small change nobody does it.
- **A team of testers at the end.** They found the bug some weeks later, when nobody remembered the change.
- **One robot that clicks through everything.** It ran the whole night. In the morning something was red, and nobody knew where to look.

### Why this was the solution

Programs check the program, and they come in sizes. The small ones run after every change that you make. The big ones prove that the parts fit together.

It is worth the work. At Google, a team had to take back more than 80% of its new versions because of bugs. Then every change needed a test. After a year, there were only half as many emergency repairs.

This has a price. A test is code too, so somebody must write it, read it, and change it when the app changes.

Keep this picture in your head:

- **Unit test:** your test calls a function, and nothing else is there.
- **Integration test:** the real service runs, and your test sends it a request.
- **End-to-end test:** everything runs, and your test does what a guest does.

## See it

Here is one bug in one real line of our app. Which of the three tests will find it? Guess first, and then run them. Two of the six bugs may surprise you, because a green test and an unhappy guest fit together.

## How it works

Each kind begins at another place of the app, and runs everything behind it:

1. **The unit test imports a function.** It brings its own data, like a menu with one drink. There is no service, no file and no network.
2. **The integration test starts the service.** It asks the computer for any free [port](term:port), sends an order, and then asks for the list. Now the real `menu.json` is a part of the test.
3. **The end-to-end test starts a browser,** without a window. It opens the page, looks for the button "Latte", and taps on it. Then it waits for the text that a guest would read.

::drawing inside

From this follow two rules, and the six bugs show both of them. **A test finds a bug only in something that it runs.** And it finds it **only when it asks for it**. A test that orders a latte says nothing about the price of a tea.

### How many of each?

- **Many unit tests,** for all the cases of a rule: 5 cents, 205 cents, a drink that does not exist.
- **Some integration tests,** one for each answer that the service can give.
- **Few end-to-end tests,** only for the ways that must never break. In our shop, this is ordering a drink.

People draw this as a pyramid, with the many small ones at the bottom.

::: closed Which words do other people use?
The names are not the same everywhere, so ask what a team means.

- Some say "integration test" when two functions work together. Others mean two services.
- An "API test" or "service test" is often our integration test. The collection in [Postman](topic:postman) is one too, but it asks a service that is running already.
- Google uses sizes. A small test runs in one process, a medium one on one computer, and a large one anywhere.
- "Regression test" and "smoke test" say why you run it, and not how big it is. The first one guards against an old bug. The second one asks right after the start if anything works at all.
:::

### One level deeper

Where does the time go? We measured each step alone:

| What a test does | Time |
|---|---|
| Call `euros(205)` | 0.0001 ms |
| Send a request to a running service | 0.9 ms |
| Open the page, tap, and read the answer | 140 ms |
| Before that, once: start the browser | 70 ms |

A function call stays in the same [process](term:process). A request goes to the network and back. And a page needs a browser with six processes, three files from the service, and then the request. So one page costs as much as a million calls.

A big test also tells you less. The capital letter, the missing digit and the dead button are three different bugs. The end-to-end test says the same about all of them:

```text Output
Timeout 2000ms exceeded.
  - waiting for getByText('Your latte is coming: 3.50')
```

It stands at the end of a long way, so it sees only the [symptom](term:symptom). It also waits for two seconds before it gives up. For the missing digit, the unit test stands right next to the [cause](term:cause):

```text Output
'3.5' !== '3.50'
```

::: guess One end-to-end test takes 0.7 seconds, with everything around it. How long do 100 of them take?
Not 70 seconds, but 14. The browser starts only once, and then each test gets a new, empty page in it.

And 100 unit tests? One takes 0.05 seconds, and 100 take 0.08. Nearly all of it is the start of Node.js. So you never have to save on small tests, and you always have to on big ones.
:::

::: simplified
In this lesson, the service of the test runs in the same process as the test itself. In a bigger app it runs in its own container, and often with a database next to it. Then the start takes seconds.
:::

## Example

The order service gets its three tests. Each one is a file, and Node.js brings the program that runs them. The unit test:

```js unit.test.js
test('the price has two digits at the end', () => {
  equal(euros(350), '3.50');
  equal(euros(205), '2.05');
});
```

`equal` is like `assert` in Python: it throws an error when the two are not the same. The integration test starts the real service. With `listen(0)`, it gets any free port:

```js integration.test.js
test('a new order is on the list', async (t) => {
  const server = app.listen(0);
  t.after(() => server.close());
  const address = `http://localhost:${server.address().port}/orders`;

  const answer = await fetch(address, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"drink":"latte"}',
  });
  equal(answer.status, 201);

  const list = await fetch(address);
  deepEqual(await list.json(), [{ id: 1, drink: 'latte', cents: 350 }]);
});
```

And this is the heart of the end-to-end test, with the package [Playwright](topic:playwright):

```js page.test.js, the heart of it
await page.getByRole('button', { name: 'Latte' }).click();
await page.getByText('Your latte is coming: 3.50')
  .waitFor({ timeout: 2000 });
```

Now one command runs everything:

```bash
node --test
```

```text Output, a bit shorter
✔ a new order is on the list (59ms)
✔ a guest orders a latte (256ms)
✔ a latte costs 350 cents (0.7ms)
✔ the price has two digits at the end (0.2ms)
ℹ pass 4
ℹ fail 0
```

::: closed Try it in 15 minutes
You need [Node.js](term:node-js).

**1. Make the project.** The last line gets a browser for Playwright, and that is a big download:

```bash
mkdir coffee-tests
cd coffee-tests
mkdir menu-page
npm init -y
npm pkg set type=module
npm install express playwright
npx playwright install chromium
```

**2. Save the service.** It has three files. It also hands out the page, so both have the same address:

```json menu.json
[
  { "id": "espresso", "cents": 220 },
  { "id": "cappuccino", "cents": 320 },
  { "id": "latte", "cents": 350 },
  { "id": "tea", "cents": 280 }
]
```

```js prices.js
export const priceOf = (drink, menu) => menu.find(({ id }) => id === drink)?.cents;
```

```js server.js
import express from 'express';
import { readFileSync } from 'node:fs';
import { priceOf } from './prices.js';

const menu = JSON.parse(readFileSync('menu.json', 'utf8'));
const orders = [];

export const app = express();
app.use(express.json());
app.use(express.static('menu-page'));

app.get('/orders', (request, response) => {
  response.json(orders);
});

app.post('/orders', (request, response) => {
  const { drink } = request.body;
  const cents = priceOf(drink, menu);
  if (cents === undefined) return response.status(400).json({ error: `Not on the menu: ${drink}` });
  const order = { id: orders.length + 1, drink, cents };
  orders.push(order);
  response.status(201).json(order);
});
```

**3. Save the page.** Its three files go into the folder `menu-page`:

```html menu-page/index.html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Coffee shop</title>
<h1>Order a drink</h1>
<button class="order" value="latte">Latte</button>
<button class="order" value="tea">Tea</button>
<p id="answer"></p>
<script type="module" src="order.js"></script>
</html>
```

```js menu-page/euros.js
export const euros = (cents) => (cents / 100).toFixed(2);
```

```js menu-page/order.js
import { euros } from './euros.js';

for (const button of document.querySelectorAll('.order')) {
  button.addEventListener('click', async () => {
    const answer = await fetch('/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ drink: button.value }),
    });
    const order = await answer.json();
    document.querySelector('#answer').textContent =
      `Your ${order.drink} is coming: ${euros(order.cents)}`;
  });
}
```

**4. Save the tests.** The second file is the integration test from above. Put these lines on top of it:

```js integration.test.js
import { deepEqual, equal } from 'node:assert/strict';
import { test } from 'node:test';
import { app } from './server.js';

```

The other two are complete here:

```js unit.test.js
import { equal } from 'node:assert/strict';
import { test } from 'node:test';
import { euros } from './menu-page/euros.js';
import { priceOf } from './prices.js';

test('a latte costs 350 cents', () => {
  const menu = [{ id: 'latte', cents: 350 }];
  equal(priceOf('latte', menu), 350);
});

test('the price has two digits at the end', () => {
  equal(euros(350), '3.50');
  equal(euros(205), '2.05');
});
```

```js page.test.js
import { test } from 'node:test';
import { chromium } from 'playwright';
import { app } from './server.js';

test('a guest orders a latte', async (t) => {
  const server = app.listen(0);
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());

  const page = await browser.newPage();
  await page.goto(`http://localhost:${server.address().port}`);
  await page.getByRole('button', { name: 'Latte' }).click();
  await page.getByText('Your latte is coming: 3.50').waitFor({ timeout: 2000 });
});
```

**5. Run them:** `node --test`. All four are green. With `node --test unit.test.js`, you run only one file. Compare the two times.

**6. Break it.** Put the six bugs from "See it" into your files, one at a time, and run the tests after each one. Take every bug out again. Which message helps you the most, and which one the least?

**7. Close the hole.** One of the six bugs is still free to come back. Write the smallest test that finds a tea for 28.00. The last question of this lesson is about it.

**8. Clean up.** This deletes the folder with everything in it:

```bash
cd ..
rm -r coffee-tests
```
:::

## Common mistakes

### The test is red, and the next run is green

You see: Nobody changed anything. But in 1 of 40 runs, the test finds an empty text, and not `Your latte is coming: 3.50`.
Why: The test taps, waits for a fixed 10 ms, and then reads. Most of the time, the answer is there by then.
Fix: Wait for the text, and not for a time. And repair such a test on the same day. After a week, everybody says "run it again", also when the bug is real.

### Alone it is green, together it is red

You see: The second test expects one order on the list, and finds two.
Why: Both tests use the same service, and the first order is still there.
Fix: Give each test its own start. Or let it look only for its own order, by the `id`.

### The tests are done, but the command never ends

You see: Every test has its tick, and the prompt does not come back.
Why: The service of the test still listens, so its process has something to wait for.
Fix: Say how to stop it right after you start it: `t.after(() => server.close())`.

### The tests order in the real shop

You see: 200 lattes on the kitchen screen, all at 02:00 in the night.
Why: The address came from a setting, and on this computer the setting was the real shop.
Fix: A test starts its own service, and takes its address from there. Never give it the password of the real shop. Then such a mistake can only fail.

## Think like a senior

### A fake answers as you believe

The end-to-end test needs the whole service. So many teams put a [fake](term:fake) in its place. With one line, the browser no longer sends the request, and the test gives the answer itself:

```js page.test.js, with a fake
await page.route('**/orders', (route) => route.fulfill({
  json: { id: 1, drink: 'latte', cents: 350 },
}));
```

This is fast, and it can show things that are hard to get, like a service that breaks. But then a colleague gives a field in the service a better name: `cents` becomes `price`. The integration test changes in the same minute. We did this, and ran everything:

| Test | Result |
|---|---|
| Two unit tests | green |
| Integration test, with the new name | green |
| Page test with the fake | green |
| End-to-end test, with nothing replaced | red |

And a guest reads: `Your latte is coming: NaN`.

The fake still says `cents`, because nobody told it. It is a copy of what you believed on the day when you wrote it. So a test with a fake proves this: my page is right, if the service is as I think.

This is why every important way needs one test with nothing replaced. And when two teams build the two sides, [Pact](topic:pact) checks that the fake and the real service still agree.

### The six questions

1. A test often takes as long to write as the code. And everybody waits for the tests, many times a day.
2. For a script that you run once. And never an end-to-end test for each of 100 prices, because a unit test does that.
3. The end-to-end tests, after a new text or on a slow day. You notice it when somebody says: "Run it again."
4. When a test is red, the old version stays online. And when a test guards nothing any more, delete it, and say why.
5. Also test what must not work, like an order without a permission. And no real names or passwords, because the tests lie next to the code.
6. Everybody who changes the code. When the tests take longer than a coffee break, people begin to skip them.

## You and the agent

### What the agent can do

It writes tests fast, and it wants them green. A fake is the shortest way to that, and so is a test that repeats what the code does. So set limits, and ask for red:

```prompt A task for the agent
Write tests for our order service, with node:test and Playwright.
- Unit tests for priceOf and euros. Take the edges: 5 cents, 205 cents, a drink that is not on the menu.
- Integration tests for each answer of POST /orders: 201 and 400. Start the real service on a free port.
- One end-to-end test: a guest orders a latte and reads the price.
- No fakes. If you need one, ask me first.
- Do not change the code of the app. Did you find a bug? Tell me, and leave the test red.
Then break the app in three places, one after the other. Show me which test turns red, and take each change back.
```

### What you decide

- Which ways through the app must never break. Only these get an end-to-end test.
- What the right answer is. If the agent reads it from the code, it also copies the bug.
- How long one run may take. Below a minute, people run it before every change.
- What happens on red. If a red version may go online "only today", you have no tests any more.

### What you check before you accept it

1. **Red once.** Break one line yourself, as in [Give work to an agent](topic:work-with-agents). A test that stays green guards nothing.
2. **The fakes.** Each line that this finds is a part that no test runs:

```bash
grep -nE 'mock|route\(|fulfill' *.test.js
```

3. **Ten times.** `for i in {1..10}; do node --test || break; done` stops when a test is red only sometimes.

## How it connects

### Learn first

- [HTTP and APIs](topic:http-and-apis): An integration test sends a real request, and reads the number and the data.

### Comes after

- [CI/CD pipelines](topic:ci-cd): They run all tests after every change, so nobody can forget them.
- [What to test, and what not](topic:what-to-test): It chooses the few tests that are worth it.
- [Playwright](topic:playwright): It is one tool for the biggest tests, and it shows how to wait in the right way.
- [Pact](topic:pact): It checks the place between two services, without starting both.

## Take it with you

- A test finds a bug only in what it runs, and only when it asks for it.
- Small tests are fast and point at the cause. Big tests are slow, and prove that the parts fit together. So write many small ones and few big ones.
- A fake answers as you believe. For every important way, keep one test with nothing replaced.

### Sources

- [Test runner](https://nodejs.org/docs/latest-v26.x/api/test.html), Node.js docs
- [Best practices](https://playwright.dev/docs/best-practices), Playwright docs
- [Testing overview](https://abseil.io/resources/swe-book/html/ch11.html), from the book Software Engineering at Google
- [The practical test pyramid](https://martinfowler.com/articles/practical-test-pyramid.html), martinfowler.com

All tests ran with Node.js 26.15, Express 5.3, Playwright 1.66 and Chromium 159 on Linux. That computer had a browser already, so we did not run the line `npx playwright install`.

## Two questions

### Understand

A colleague cleans up `server.js`, and deletes the line `app.use(express.json());`. Which of our three kinds of tests turn red, and why does one stay green? Which red one do you read first?

::: answer
Without this line, the service cannot read the order. `request.body` is `undefined`, and the service breaks with a 500.

The integration test is red, because it sends a real request: `500 !== 201`. The end-to-end test is red too. The page gets no order, so the text never comes, and the test waits for two seconds.

The unit tests stay green. They call the functions directly, so they never go through `server.js`.

I read the integration test first. It is the smallest red one, so it is the closest to the cause, and the 500 says that the problem is in the service.

**The nuance:** the green ones help too. They say that the prices are still right, so half of the search is over before it begins.
:::

### Decide

This morning a tea cost 28.00, because somebody typed one zero too much into `menu.json`. All tests were green. A colleague wants an end-to-end test for each of the four drinks, with the right price in it. "Only this shows what a guest really pays." Another one wants one small test that reads the real `menu.json`, and checks that every price is between 1.00 and 10.00. What do you do first, what do you do next, and why?

::: answer
First I repair the price and bring it online, and we give the money back. A test does not help the guests of this morning.

Next I take the small test. For each drink in the file, it is one line: `ok(cents >= 100 && cents <= 1000, id)`. It runs in a millisecond, and it also covers the drinks of next year.

The four end-to-end tests would find it too. But then every price stands in two places. Whoever changes the menu must also change the test, and copies the same wrong number into it. They also take half a second more, on every run.

The small test has a price too. A tea for 2.08 is between 1.00 and 10.00, so it stays green.

**The nuance:** no test knows the right price of a tea. Only a person does. So for a new price, a second person looks at the change. A test can only say that something cannot be true.
:::
