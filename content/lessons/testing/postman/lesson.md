## In short

Postman is an app that saves requests to an [API](term:api), so you and your team can send them again tomorrow. Think of a notebook: each saved request is a cell, and a [collection](term:collection) is the notebook. You give it `POST {{base_url}}/orders` with its data, and a value for the gap, like the address of your laptop. You get back the whole answer, and the result of your checks: 2 executed, 0 failed.

## The problem

You tried the order service with `curl`, and the good lines went into a file:

```text requests.txt
curl http://localhost:3000/orders
curl http://localhost:3000/orders --json '{"drink":"latte"}'
curl https://coffee.example/orders --json '{"drink":"latte"}'
curl http://localhost:3000/orders -d '{"drink":"latte"}'
curl http://localhost:3000/orders --json '{"drnk":"tea"}'
```

A colleague wants to try an order too, and copies the third line. It works, and the answer is `201`. A minute later, the kitchen screen shows a latte that no guest ordered. This line asks the real shop, and not a laptop.

And there is a second problem. Today, line 4 gives a 500, and line 5 gives a 201. Is that right? The file keeps the questions, but not the right answers.

### What people did before

- **Wait for the page,** and test the service through it. When an order failed, nobody knew which of the two was wrong.
- **Write a script.** In Python, `requests` with `assert` does the job, and many teams still work this way. But every team builds its own code for addresses and reports, and only programmers can use it.

### Why this was the solution

Postman gives each part of a request its own place. What is always the same goes into a file: the method, the path and the data. What changes from place to place becomes a variable, and its value stands outside. And what is right stands next to the request, as a [test](term:test).

This has a price. The app saves collections only when you have an account, and then they also lie on the servers of Postman.

Keep this picture in your head:

- **Request:** a cell. It has a method, an address, headers, a body, and its tests.
- **Collection:** the notebook. A run goes through all its requests, from top to bottom.
- **[Environment](term:environment):** the values for one place, like your laptop or the shop.

One thing is different. In a notebook, you decide if a result is good. Here the tests decide, so a collection can also run when nobody looks.

## See it

This is one saved request, and what a run says about it. The run calls a test an [assertion](term:assertion). First break the service, and guess: will the run notice? Then save a test, break the service again, and choose the shop at the end.

## How it works

The request and the place are two text files. You see the whole request in the next part, and this is the place:

```yaml My laptop.environment.yaml
name: My laptop
values:
  - key: base_url
    value: http://localhost:3000
```

It has the form YAML: names and values like in JSON, but with indents in place of brackets. When you send the request, five things happen in this order:

1. **A script may run first.** It is JavaScript, and can prepare something, like a new `Idempotency-Key`.
2. **Postman fills the gaps.** It puts a value in the place of every `{{name}}`: in the address, the headers and the body.
3. **The request goes out from your computer,** like with `curl`. So it also reaches `localhost`.
4. **The answer comes back, and the tests run.** They are JavaScript too.
5. **The run counts** what failed: requests without an answer, broken scripts, and red tests. When all three are 0, the exit code is 0.

### Two values for the same gap

The same name can have a value in more than one place. The narrowest place wins, like a local variable in Python hides the global one:

::drawing gap

So the name of the environment is no proof. The run is, because it prints the real address.

::: guess The body is `{"drink":"{{drink}}"}`, and nobody gave a value for `drink`. What does the order service answer?
`201 Created`, with this order:

```json Output
{"id":3,"drink":"{{drink}}"}
```

A gap without a value stays in the text, and the run does not warn you. Version 1 takes every drink, so now a `{{drink}}` is on the list. In the address, the same mistake is loud, because no computer has the name `{{base_url}}`.
:::

::: closed Do I need an account?
| Where the requests are | What you can do | Who has them |
|---|---|---|
| The app, no account | Send, test, and look at your history | Only this computer |
| The app, free account | Collections and environments | You, and the servers of Postman |
| Files in your project | Run them from the terminal, also without an account | Everybody who has the project |

Files change together with the code, and everybody can read what changed. So this lesson uses files, and needs no account.
:::

::: closed One request for every row of a table
A gap can also get its value from a CSV file. The names of the columns are the names of the variables:

```text drinks.csv
drink
espresso
cappuccino
latte
tea
```

With `-d drinks.csv`, the run sends the request four times, once for each row. The test compares with the same row: `to.equal(pm.iterationData.get('drink'))`. At the end, the run counts 4 iterations.
:::

### One level deeper

What makes a test red? This one checks the number, and `pm` is the name of Postman in it:

```js Test of "New order"
pm.test('The order is made', () => {
  pm.expect(pm.response.code).to.equal(201);
});
```

`pm.expect(500).to.equal(201)` works like `assert 500 == 201` in Python: it throws an error. And `pm.test` calls your function, and catches this error. The idea fits into a few lines:

```js The idea of pm.test
function test(name, check) {
  try {
    check();
    console.log('✓ ', name);
  } catch (error) {
    console.log('failed:', name, error.message);
  }
}
```

So green does not mean "it is right". It means: "I called your function, and no error came out." Here is the proof. This request gets a 200, and its test wants 201:

```js Test of "All orders"
pm.test('The number is 201', () => {
  pm.expect(pm.response.code === 201);
});
```

```text Output
→ All orders
  GET http://localhost:3000/orders [200 OK, 235 B, 10 ms]
  ✓  The number is 201
```

The comparison is `false`, but `pm.expect(false)` asks for nothing, so nothing throws. Even `() => false` would be green. So break every new test on purpose, until you see it red. [A check that was never red](topic:work-with-agents) proves nothing.

::: guess The service started again, so its list is empty: `[]`. This test looks at every order. Is it green or red?
```js Test of "All orders"
pm.test('Every order has a drink', () => {
  for (const order of pm.response.json()) {
    pm.expect(order.drink).to.be.a('string');
  }
});
```

Green. The loop runs zero times, so nothing throws. Python says the same: `all([])` is `True`. All orders of the morning are gone, and the test is happy.

So first ask if something is there at all: `pm.expect(pm.response.json()).to.not.be.empty`. Then the run says `expected [] not to be empty`.
:::

::: simplified
There are two more places for a value: "global" is the widest, and a row of a CSV file stands between the command line and a script.
:::

## Example

This is the whole request `New order`. Its tests ask if the service says yes, and the first one also writes down the `id` of the order:

```yaml New order.request.yaml
$kind: http-request
name: New order
order: 1000
method: POST
url: '{{base_url}}/orders'
body:
  type: json
  content: '{"drink":"latte"}'
scripts:
  - type: afterResponse
    language: text/javascript
    code: |-
      pm.test('The order is made', () => {
        pm.expect(pm.response.code).to.equal(201);
        pm.variables.set('order_id', pm.response.json().id);
      });
      pm.test('It is the drink that I sent', () => {
        pm.expect(pm.response.json().drink).to.equal('latte');
      });
```

But does the service also keep the order? A second request reads the list, and looks for this `id`. It runs after the first one, because its number at `order` is higher:

```yaml All orders.request.yaml
$kind: http-request
name: All orders
order: 2000
method: GET
url: '{{base_url}}/orders'
scripts:
  - type: afterResponse
    language: text/javascript
    code: |-
      pm.test('My order is on the list', () => {
        const ids = pm.response.json().map((order) => order.id);
        pm.expect(ids).to.include(pm.variables.get('order_id'));
      });
```

The npm package `postman-cli` runs the whole collection in the terminal:

```bash
npx postman collection run \
  'postman/collections/Coffee shop' \
  -e 'postman/environments/My laptop.environment.yaml'
```

```text Output, only the important lines
→ New order
  POST http://localhost:3000/orders [201 Created, 264 B, 22 ms]
  ✓  The order is made
  ✓  It is the drink that I sent
→ All orders
  GET http://localhost:3000/orders [200 OK, 261 B, 2 ms]
  ✓  My order is on the list
```

Now version 2 is ready. It also looks up the price of every drink, and it should go online at 09:40. Before that, the same command runs once more:

```text Output with version 2
→ New order
  POST http://localhost:3000/orders [500 Internal Server Error, 1.85 KB, 37 ms]
  1. The order is made
  2. It is the drink that I sent
→ All orders
  GET http://localhost:3000/orders [200 OK, 235 B, 10 ms]
  3. My order is on the list
```

`echo $?` prints 1. You know from [the terminal](topic:terminal) what happens without this run: the guests find the bug, and the log gets 20 errors in 20 minutes. In the app, a test runs when somebody presses "Send". A script can run the collection before every new version, and stop when the exit code is 1. This is the beginning of a [pipeline](topic:ci-cd).

It works only because `New order` sends exactly what the menu page sends. So copy the request from the page, and do not invent it.

::: closed Try it in 15 minutes
You need [Node.js](term:node-js), and the Postman app from the page [Download Postman](https://www.postman.com/downloads/). You do not need an account.

**1. Make the order service.** These are the commands from the lesson about HTTP:

```bash
mkdir order-service
cd order-service
npm init -y
npm pkg set type=module
npm pkg set scripts.start='node server.js'
npm install express
```

Save this as `server.js` in the same folder, and type `npm start`:

```js server.js
import express from 'express';

const app = express();
const orders = [];

app.use(express.json());

app.get('/orders', (request, response) => {
  response.json(orders);
});

app.post('/orders', (request, response) => {
  const order = { id: orders.length + 1, drink: request.body.drink };
  orders.push(order);
  response.status(201).json(order);
});

app.listen(3000, (error) => {
  if (error) throw error;
  console.log('Order service listens on port 3000');
});
```

**2. Send an order from the app.** Open Postman. Choose "Continue without an account", and then "Open Lightweight API Client". Copy this line, and paste it into the field for the address:

```bash
curl -H 'Content-Type: application/json' -d '{"drink":"latte"}' http://localhost:3000/orders
```

Postman reads the line, and fills in the form for you. Look at the method, and at the tab "Body". Then press "Send". The answer says `201 Created`.

**3. Add a test in the app.** Open the tab "Tests", and write this line. With an account, the tab has the name "Scripts", and there you choose "Post-response":

```js Tests
pm.test('The order is made', () => pm.expect(pm.response.code).to.equal(201));
```

Send again, and look at "Test Results". Then change 201 to 200, and send once more, so you see it red.

**4. Make the collection as files.** Open a second window in the folder `order-service`. This gets the program for the terminal, and makes an empty collection and two places:

```bash
npm install --save-dev postman-cli
mkdir postman
npx postman collection new 'Coffee shop'
npx postman environment new 'My laptop'
npx postman environment new 'The shop'
```

Read the name once more: `postman-cli`. There is also a package with the name `postman`, and it comes from somebody else. npm 11 also warns you about a script of `postman-cli`, and here you can go on.

Save the two requests from above in the folder `postman/collections/Coffee shop`. Then open the two files in `postman/environments`, and give each place its address. The file for your laptop stands in "How it works". A second service on port 4000 will play the shop:

```yaml The shop.environment.yaml
name: The shop
values:
  - key: base_url
    value: http://localhost:4000
```

**5. Run it in both places.** This makes a copy of the service with another port, and starts it. So this window is busy now:

```bash
sed 's/3000/4000/' server.js > shop.js
node shop.js
```

In a third window, go into the same folder, and run the collection with the command from above. Run it again with `The shop.environment.yaml`, and look who has the orders now:

```bash
curl http://localhost:3000/orders
curl http://localhost:4000/orders
```

**6. Break the service.** In `server.js`, change `request.body.drink` to `request.body.name`, and start it again. Guess first: which of the three tests will be red? Then run the collection on your laptop.

**7. Clean up.** Stop both services with `Ctrl+C`. This deletes the folder with everything in it:

```bash
cd ..
rm -r order-service
```
:::

## Common mistakes

### I pasted my curl line, and it became a GET

You see: The address is right, but the method is `GET` and the body is empty.
Why: The line used `--json`. Postman 12.42 does not know this option of curl. It leaves it out, and says nothing.
Fix: Use the long form, with `-H 'Content-Type: application/json'` and `-d`.

### Postman cannot find the address

You see: `getaddrinfo ENOTFOUND {{base_url}}`
Why: The gap has no value. Often no environment is chosen, or the name has a typing mistake.
Fix: Choose the environment in the app. In the terminal, name its file after `-e`.

### The second run is red, and nobody changed anything

You see: `expected 2 to equal 1`
Why: The test says that the new order has the `id` 1. That is only true for the first order after a start.
Fix: Compare with something that is right in every run: the drink that you sent, or the `id` that came back a moment ago.

### There is a token in my collection

You see: Nothing. You share the collection, and everybody can use your token.
Why: You wrote a [secret](term:secret) into a header, and the header is a part of the saved request.
Fix: Keep secrets in the Local Vault of Postman, which stays on your computer. Did you share it already? Then ask for a new token, and make the old one useless.

## Think like a senior

### "It works in Postman" is only half of the answer

The menu page is ready, but every order fails. With Postman, the same order gets a 201. So the page must be wrong, or not? The browser says why in its developer tools. Click on the page with the right mouse button, and choose "Inspect" and then "Console":

```text Output in the console of the browser
Access to fetch at 'http://localhost:3000/orders'
from origin 'http://localhost:8080'
has been blocked by CORS policy: Response to
preflight request doesn't pass access control check:
No 'Access-Control-Allow-Origin' header is present
on the requested resource.
```

A browser runs code from every website that you open. Without a rule, a strange page could ask your bank, where you are logged in, and read the answer. So a page may not read answers from another [origin](term:origin). An origin is `http`, the name and the port, so `localhost:8080` and `localhost:3000` are two. Only the service can allow it, with a header in its answer. This permission is [CORS](term:cors).

::drawing cors

Two things surprise many people here:

- **An error in the page does not mean that nothing happened.** A `GET` goes out at once, the service does its work, and the browser hides the answer. For an order in JSON, the browser asks first, with `OPTIONS`. Without a permission, the order never leaves.
- **The browser protects the guest, and not the service.** With Postman or `curl`, everybody can still send an order.

So the repair belongs in the service, and not in the page. The npm package `cors` writes the header. Name only our page, and not every website in the world:

```js server.js
import cors from 'cors';

// above the first app.get
app.use(cors({ origin: 'http://localhost:8080' }));
```

Is it something else? Then compare the two requests. "Network" in the developer tools shows what the page really sent, and "Copy as cURL" makes a line for Postman.

::: closed When does the browser ask first?
It asks when a request can do more than an old HTML form. That is another method, like `DELETE`, or a header like `Content-Type: application/json`.

A form could always send a `POST` to every address. So the browser still lets such a request through without a question, and hides only the answer. We tried it with a `fetch` without the JSON header: the `POST` arrived at the service, and the page got "Failed to fetch".
:::

### The six questions

1. The app is free for one person. In December 2026, a team pays from 19 dollars a month for each person. And every saved request needs care when the API changes.
2. When one line of `curl` is enough, or when your team writes tests in Python anyway. To test the page, you need a real browser, like in [Playwright](topic:playwright).
3. The collection gets old. You notice it when a colleague follows it, and gets a 404. So run it before every new version.
4. "Send" has no way back, and an order in the real shop stays there. So send an order only to your computer or a test server.
5. A collection often holds tokens and real data of guests. With an account, it goes to the servers of Postman. And `postman-cli` also calls servers of Postman, like `events.getpostman.com`, even without an account. So ask first if this is allowed.
6. Everybody who uses your API. A good collection shows them how to ask, and what a right answer is.

## You and the agent

### What the agent can do

It reads your code, and writes the requests and tests as files. But you say which answers are right, and where it may send:

```prompt A task for the agent
Write a Postman collection "Coffee shop" for our order service, as files in postman/collections.
- One request for GET /orders, and one for POST /orders with a latte.
- One more request orders "soup". The right answer is 400.
- Every request has a test for the status code, and a test for the data.
- The address is always {{base_url}}. No token in a file.
- Do not change server.js. Send only to http://localhost:3000.
Run the collection, and show me the whole output.
Is a test red? Tell me why, and do not change the test to make it green.
```

### What you decide

- What the right answer is. When the agent reads it from the code, the tests only repeat the mistakes of the code.
- Which places exist, and which requests may never run in the shop.
- Where the collection lives: in an account, or next to the code.

### What you check before you accept it

1. **Something is red.** Our service still says 201 for "soup". Is everything green? Then look what the test really asks.
2. **The number of tests.** Three requests with two tests each make 6 assertions.
3. **The address.** The run shows the address of every request. It must begin with `http://localhost:3000`.
4. **No secrets.** This looks for them in all files, and the right answer is nothing:

```bash
grep -rniE 'token|password|bearer' postman
```

## How it connects

### Learn first

- [HTTP and APIs](topic:http-and-apis): A saved request has the same parts, and the number in the answer means the same.

### Works together with

- [Spring Boot](topic:spring-boot): It builds the order service again in Java. The same collection shows if the new one answers like the old one.
- [CI/CD pipelines](topic:ci-cd): A pipeline can run the collection before every new version.

## Take it with you

- A saved request has three parts: what is always the same, a gap for the place, and tests that say what is right.
- "0 failed" means that no test threw an error. So look how many tests ran, and see every new test red once.
- "It works in Postman" says that the service can do it. A page in a browser also needs the permission of the service.

### Sources

- [Variables](https://learning.postman.com/docs/use/send-requests/variables/variables/), Postman docs
- [Run a collection with the Postman CLI](https://learning.postman.com/docs/postman-cli/postman-cli-run-collection/), Postman docs
- [The code of pm.test](https://github.com/postmanlabs/postman-sandbox/blob/develop/lib/sandbox/pmapi-setup-runner.js), Postman on GitHub
- [Cross-Origin Resource Sharing](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS), MDN

All commands ran without an account, with Node.js 26.15, Express 5.3 and version 1.104 of `postman-cli`. The steps in the app come from Postman 12.42, and the browser was Chromium 159.

## Two questions

### Understand

A colleague shows you this test for the list of orders. It was green every day for a month, also today, when the list is empty:

```js
pm.test('No order for soup', () => {
  for (const order of pm.response.json()) {
    pm.expect(order.drink !== 'soup');
  }
});
```

Find two reasons why it stays green. How do you repair it, and how do you prove that it works now?

::: answer
A test is red only when an error comes out of its function. Here, nothing can throw.

First, `pm.expect(...)` alone asks for nothing. With a soup on the list, the comparison is `false`, and the test is still green. It must be `pm.expect(order.drink).to.not.equal('soup')`.

Second, the list is empty today, so the loop runs zero times. So the run first makes an order, and another test looks if this order is on the list.

For the proof, I order a soup on my laptop. Now the run must say `expected 'soup' to not equal 'soup'`.

**The nuance:** the green month told us nothing, but it felt like proof. A test that cannot fail is worse than no test, because nobody looks any more.
:::

### Decide

The repaired version 2 goes online tomorrow, while the shop is open. One colleague wants to run the collection against the shop right after the start, because only the shop is real. Another one wants to run it only on a laptop before, because every run in the shop makes a real latte. What do you do first, what do you do next, and why?

::: answer
First on the laptop, with exactly the files that go online. There I can send as many orders as I like, and a red run costs nothing. When it is red, version 2 does not go online.

But a green laptop is not the shop. The address, the settings and the data can be different there. So right after the start, I send `All orders` to the shop. It only reads, so I can repeat it as often as I like.

Then I send one real order by hand, and tell the kitchen before. I read the whole answer, and look at the log. The collection does not run again and again in the shop.

**The nuance:** a test order in the shop is real data. It is in the daily report and in the revenue of the month. So agree how to find it and take it out, before you send the first one.
:::
