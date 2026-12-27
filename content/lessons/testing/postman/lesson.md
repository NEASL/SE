## In short

Postman is an app that sends requests to an [API](term:api) and shows you the whole answer, without a web page. You can save a request, change one thing in it, and send it again tomorrow. Think of the recipe cards in our coffee shop: somebody wrote down once how a good latte works, and now everybody can make the same one.

## The problem

The order service can take orders, but the menu page is not ready yet. Does `POST /orders` work? You try it with `curl`, and you try it often:

::drawing long-line

Tomorrow you look for this line again. And a colleague asks: "How do I send an order?"

### What people did before

- **Wait for the page.** They clicked through the finished page to test the service. When something failed, nobody knew which of the two was wrong.
- **Keep long lines in a file.** `curl` can send everything. But one missing quote breaks the line, and soon every colleague has another version of it.

### Why this was the solution

Postman turns the request into a form. The method, the address, the headers and the body have their own fields. The answer stands right below, with its number and its data. And the filled form is a thing that you can save, name and share.

This has a price. Without an account, the app only sends requests, and it cannot save them in order. With a free account it can, but then your saved work also lies on the servers of Postman. And a saved request gets old when the API changes, so somebody must look after it.

Keep this picture in your head:

- **Request:** one card. It holds everything that the service needs to know.
- **[Collection](term:collection):** the box with the cards that belong together.
- **[Environment](term:environment):** the place where you use the cards, like your laptop or the real shop.

## See it

Here is one saved card, and there are two places. Before you tap, look only at the card. Can you see who will make the latte?

## How it works

1. **You fill in the form.** These are the parts of [every request](topic:http-and-apis): the method, the address, the headers and the body.
2. **Postman fills the gaps.** `{{base_url}}` is a variable, a name with a value behind it. The value comes from the environment that you chose.
3. **It sends the request.** The app does this from your own computer, like `curl`. So it can also reach `localhost`.
4. **It shows everything that comes back:** the status code, the time, the headers and the body.
5. **It runs your [tests](term:test).** They are a few lines of JavaScript that belong to the card. They compare the answer with what you expect.

::drawing fill-the-gap

### Where the cards live

| Place | What you can do | Who has the cards |
|---|---|---|
| The app, no account | Send, and look at your history | Only this computer |
| The app, free account | Collections and environments | You, and the servers of Postman |
| Files in your project | Send them from the terminal, also without an account | Everybody who has the project |

The last way is new since March 2026. A card is a small text file then. So it can change together with the code, and you can read it without Postman.

::: simplified
Postman can do much more, like watching an API all day, or writing its documentation. You do not need any of it now. Cards, a box and a place are enough.
:::

::: closed Why does the website of Postman not reach my localhost?
There is also a Postman in the browser. But a browser has its own rules for what a website may ask, and part 7 shows the most important one. So the website needs a helper program on your computer, the Postman Desktop Agent. The app does not need it. That is why this lesson uses the app.
:::

## Example

The order service gets its first card. It is a file in the project, in the folder `postman/collections/Coffee shop`:

```yaml New order.request.yaml
$kind: http-request
name: New order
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
        pm.response.to.have.status(201);
      });
      pm.test('It is the drink that I sent', () => {
        pm.expect(pm.response.json().drink).to.equal('latte');
      });
```

The upper half is the request. The lower half has two tests, and `pm` is the name of Postman in them. The first test looks at the number, and the second one looks at the data.

Postman also has a program for the terminal, in the npm package `postman-cli`. It sends all cards of a collection, one after the other:

```bash
npx postman collection run \
  'postman/collections/Coffee shop' \
  --env-var base_url=http://localhost:3000
```

This is the important part of its answer:

```text Output
POST http://localhost:3000/orders [201 Created, 264 B, 19 ms]
Pass  The order is made
Pass  It is the drink that I sent
```

The address is not in the card. It comes from outside, so the same card also works for the test server.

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

**3. Add a test.** Open the tab "Tests", and write this line. With an account, the tab has the name "Scripts", and there you choose "Post-response":

```js Tests
pm.test('The order is made', () => pm.response.to.have.status(201));
```

Send again, and look at "Test Results". Now change 201 to 200, and send once more. A good test can also say no.

**4. Make a card that belongs to the project.** Open a second terminal in the folder `order-service`. This gets the program for the terminal, and makes an empty collection:

```bash
npm install --save-dev postman-cli
mkdir postman
npx postman collection new 'Coffee shop'
```

Read the name once more: `postman-cli`. There is also a package with the name `postman`, and it comes from somebody else. npm 11 also warns you about a script of `postman-cli`, and here you can go on.

Save `New order.request.yaml` from above in the folder `postman/collections/Coffee shop`. Then run the collection, with the command from above.

**5. Break it.** In your card, change `equal('latte')` to `equal('tea')`, and run it again. Read the last lines of the answer:

```text Output
AssertionError  It is the drink that I sent
                expected 'latte' to equal 'tea'
```

**6. Clean up.** Stop the service with `Ctrl+C`. This deletes the folder with everything in it:

```bash
cd ..
rm -r order-service
```
:::

## Common mistakes

### I pasted my curl line, and it became a GET

You see: The address is right, but the method is `GET` and the body is empty.
Why: The line used `--json`. Postman 12.42 knows many options of curl, but not this one. It leaves it out, and says nothing.
Fix: Use the long form, with `-H 'Content-Type: application/json'` and `-d`. Then look at the method before you send.

### Postman cannot find the address

You see: `Error: getaddrinfo ENOTFOUND {{base_url}}`
Why: The variable has no value, so Postman looks for a machine with the name `{{base_url}}`. Often no environment is chosen.
Fix: Choose the environment in the app, or give the value with `--env-var` in the terminal.

### The run is fine, but the service is broken

You see: `500 Internal Server Error` in the output, and a 0 under "failed" at the end.
Why: The card has no test. Then only one thing counts: did any answer come? A 500 is an answer too.
Fix: Give every card at least two tests, one for the number and one for the data.

### There is a token in my collection

You see: Nothing. You share the collection, and everybody can use your token.
Why: You wrote a [secret](term:secret) into a header, and the header is a part of the card.
Fix: Keep secrets in the Local Vault of Postman, which stays on your computer. Did you share it already? Then ask for a new token, and make the old one useless.

## Think like a senior

### "It works in Postman" is only half of the answer

The menu page is ready now, but ordering fails. You send the same order with Postman, and get 201. So the page must be wrong, or not? The browser has its own answer. You find it in the developer tools, under "Console":

```text Console of the browser
Access to fetch at 'http://localhost:3000/orders'
from origin 'http://localhost:8080'
has been blocked by CORS policy: ...
```

A browser protects its user. A page from one address may not read answers from another address, unless that other address allows it. The rule for this is [CORS](term:cors). Our page comes from port 8080, and the service has port 3000. For a browser, these are two different addresses.

Postman is not a page, so this rule does not exist there. And there are more differences:

| What | Postman | The menu page |
|---|---|---|
| CORS | does not matter | the service must allow the page |
| The data | what you typed | what the code of the page made |
| The token | the one that you pasted | the one of this guest |

So a 201 in Postman proves something, but not everything. It says that the service can do it. It does not say that the page asks in the same way. Does it work here and fail there? Then put both requests next to each other. In the developer tools, "Network" shows what the page really sent.

### The six questions

1. The app is free for one person. In December 2026, a team pays from 19 dollars a month for each person. And every card needs care when the API changes.
2. When one line of curl is enough. And when you want to know if the page works, because that needs a real browser, like in [Playwright](topic:playwright).
3. The cards get old. The API changes, nobody opens the box, and one day the cards show an old way. So run them after every change.
4. "Send" has no way back. An order in the real shop stays there. So keep the cards that change something for your own computer and the test server.
5. A collection often holds tokens and real data of guests. With an account, saved requests go to the servers of Postman. So ask first if this is allowed.
6. Everybody who uses your API. A good collection shows them how to ask, and they do not have to read your code.

## You and the agent

### What the agent can do

It reads your code, and writes the cards and the tests as files. But tell it which answers are right, and where it may send:

```prompt A task for the agent
Write a Postman collection "Coffee shop" for our order service, as files in postman/collections.
- One request for GET /orders, and one for POST /orders with a latte.
- One more request sends an order without a drink. The right answer is 400.
- Every request has a test for the status code, and a test for the data.
- The address is always {{base_url}}. No password and no token in a file.
- Do not change server.js. Send only to http://localhost:3000.
Run the collection, and show me the whole output.
Is a test red? Then tell me why. Do not change the test to make it green.
```

### What you decide

- What the right answer is. When the agent reads it from the code, the tests only repeat the mistakes of the code.
- Which places exist, and from which one a test may never send.
- Where the cards live: in an account, or next to the code.

### What you check before you accept it

1. **One test is red.** Our service still says 201 for an order without a drink. Is everything green, and you did not repair that yet? Then ask the agent what it changed.
2. **Every card has tests.** Read their names in the output. A card without a test stays green with every answer.
3. **The address.** The run shows the full address of each request. It must begin with `http://localhost:3000`.
4. **No secrets.** This looks for them in all cards, and the right answer is nothing:

```bash
grep -rniE 'token|password|bearer' postman
```

## How it connects

### Learn first

- [HTTP and APIs](topic:http-and-apis): A card has the same parts as every request, and the number in the answer means the same.

### Works together with

- [Spring Boot](topic:spring-boot): It builds the order service again in Java. The same cards show if the new one answers like the old one.

## Take it with you

- A request is a card, a collection is the box, and the environment is the place. Look at the place before you press "Send".
- A card without a test only says that some answer came. Test the number and the data.
- "It works in Postman" says that the service can do it. It does not say that the page can.

### Sources

- [Postman quick start](https://learning.postman.com/docs/getting-started/first-steps/sending-the-first-request/), Postman docs
- [Lightweight API Client](https://learning.postman.com/docs/getting-started/basics/using-api-client/), Postman docs
- [Variables](https://learning.postman.com/docs/use/send-requests/variables/variables/), Postman docs
- [Run a collection with the Postman CLI](https://learning.postman.com/docs/postman-cli/postman-cli-run-collection/), Postman docs
- [Cross-Origin Resource Sharing](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS), MDN

I ran all of this with Postman 12.42 without an account, and with its program for the terminal, version 1.104. What needs an account comes from the docs.

## Two questions

### Understand

Every evening, a collection runs against the order service. Every evening it says "0 failed". Then you see that the service answered with 500 the whole week. How is that possible, and what do you change?

::: answer
The cards had no tests. Without a test, a run only asks if any answer came. A 500 is an answer, so nothing failed.

I give each card two tests. One checks the status code, and one checks the data. Then I break something on purpose, and look if the run turns red.

**The nuance:** a test for the number alone is not enough. Our service once said 201 for an order without a drink. So the number was good, and the order was useless.
:::

### Decide

The shop opens in an hour. The new menu page says "Error" for every order, and the console names CORS. In Postman, the same order works. A colleague found a line that repairs it at once: the service allows every website in the world. You could also allow only the address of the menu page, but you must first look up how that works. What do you do first, what do you do next, and why?

::: answer
First I read the whole message in the console. It names both addresses. So I know which page asks, and that the service does not allow it yet. The page has no mistake, and I leave it alone.

Next I allow only the address of the menu page. The code is as short as the line of my colleague, and an hour is enough to look it up. I test it with the real page in a browser, because Postman cannot see this problem.

The line of my colleague works as well. But after the opening, nobody remembers to take it out. Then every website may use the service from the browser of our guests.

**The nuance:** CORS protects the guests in their browsers, and not the service. With Postman or curl, everybody can still send an order. Who may order is another question, and [JWT](topic:jwt) is a part of its answer.
:::
