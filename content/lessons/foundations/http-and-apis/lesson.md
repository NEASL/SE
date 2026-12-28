## In short

An [HTTP](term:http) request is a function call to a program on another computer. `GET /orders` is like `get_orders()`, and `POST /orders` with the data `{"drink":"latte"}` is like `create_order(drink="latte")`. A number like `200` comes back and says how it went, often with some data. All the calls that a program takes are its [API](term:api), and you can make one with a single line: `curl http://localhost:3000/orders`.

## The problem

The order service keeps all orders in its memory. In `server.js`, this is one line:

```js server.js
const orders = [];
```

Now the owner of the shop writes a small Python script to count the orders:

```python count.py
print(len(orders))
```

The last line of the error says:

```text Output
NameError: name 'orders' is not defined
```

You know this from notebooks. A table from one notebook does not exist in the next one, because each has its own [process](term:process) with its own memory. Here the two programs are even on different computers, and in different languages. So how does the list get to the script, or to the kitchen screen?

### What people did before

- **Everybody reads the same file or table.** Then somebody renames a column, and every program that reads it breaks.
- **A call that hides the network.** Some tools made it look like a normal function. So the code had no plan for the day when no answer came.

### Why this was the solution

HTTP makes the call a text with a fixed form. Every language can send a text, so the page, the kitchen screen and the script all ask in the same way. The code behind it stays hidden: we can write the service again in Java, and nobody who asks will notice.

But the network does not disappear. So a request is not quite a function call:

| Question | Function call | Request |
|---|---|---|
| How long does it take? | 0.00002 ms | almost 1 ms on the same computer, and more over the internet |
| Can it fail halfway? | No, you get a result or an error | Yes, a message can get lost |
| Do you know if it ran? | Yes, always | Not when no answer comes |

We measured both times in Python. There is one more price: the service speaks only when somebody asks. So the kitchen screen must ask again and again.

Keep this picture in your head:

- **Request:** the call. It names a function, and brings the data for it.
- **Answer:** what comes back: first a number, and often data. Its official name is response.
- **API:** the list of calls that a service takes, like the functions of a package.

## See it

Here you see both sides of the network at the same time. One latte is on the list already. Send it once more, or choose another request, and guess first what will come back.

## How it works

These are the parts of a request, and of its answer:

::drawing messages

1. **Your program connects.** It needs an address and a [port](term:port), like `localhost:3000`. The program that waits there is the [server](term:server).
2. **The first line names the function.** `POST` is the method, and `/orders` is the path. `GET` means "show me", and `POST` means "here is something for you". Both words decide together, so `GET /orders` is a different call.
3. **The headers describe the request.** `Content-Type: application/json` says that the data is [JSON](term:json). You know it from `json.dumps` in Python: a dictionary as text, with double quotes.
4. **After an empty line comes the body.** It holds the arguments of your call. A `GET` usually has none.
5. **The service goes through `server.js` from top to bottom.** `express.json()` turns the body into an object. Then the first function that fits the method and the path runs.
6. **One answer goes back.** Its first line brings the [status code](term:status-code).

### The first digit says who must act

In Python, a wrong call stops your program with an error. Here a 500 is an answer like any other, so your code must look at the number:

| Number | What it means | What to do |
|---|---|---|
| 200,&nbsp;201 | It worked. After 201, something new exists | Go on |
| 400,&nbsp;404 | The request is wrong | Change the request |
| 500,&nbsp;503 | The service has a problem | Look into the service |
| none | No answer came | Look if the service runs |

The service chooses this number itself, so it can be the wrong one. Leave out the `Content-Type` in "See it": the request is wrong, and still the answer is 500.

### Every request stands alone

Read the request above again. Which line says who is asking? None. In a notebook, the next cell still knows your variables. Here nothing stays from the last request, except what our code put on the list. So a page must say who it is every time, and [JWT](topic:jwt) is one way to do that.

::: closed How does the service write requests.log?
In [Terminal and shell](topic:terminal), you searched a file with one line for each request. This is the code that writes it. It stands before `express.json()`, so every request comes here first:

```js server.js
const log = createWriteStream('requests.log', { flags: 'a' });

app.use((request, response, next) => {
  const start = performance.now();
  response.on('finish', () => {
    const time = new Date().toTimeString().slice(0, 5);
    const ms = Math.round(performance.now() - start);
    log.write(`${time} ${request.method} ${request.path} ${response.statusCode} ${ms}ms\n`);
  });
  next();
});
```

At the top of the file, you also need `import { createWriteStream } from 'node:fs';`. The line `next();` hands the request on to the next line of `server.js`. When the answer is on its way, the service writes one line:

```text requests.log
17:15 POST /orders 201 13ms
17:15 GET /orders 200 1ms
17:15 GET /order 404 2ms
17:15 POST /orders 500 2ms
```
:::

::: closed What do 301, REST and HTTP/2 mean?
**Numbers with a 3 in front** are for the browser. 301 means that the thing has a new address, and the browser goes there by itself. 304 means that nothing changed, so the browser takes its own copy.

**REST** is a style for APIs. The path names a thing, like `/orders`, and the method says what happens to it. Next to `GET` and `POST` there are `PUT` to replace a thing, `PATCH` to change a part of it, and `DELETE` to remove it. In daily work, people call almost every API with HTTP and JSON a "REST API". The original idea asks for more than that.

**HTTP/2 and HTTP/3** are newer versions. They pack the same message so that only programs can read it, and many requests share one connection at the same time. The method, the path, the headers and the status code mean the same as here. In this lesson you see HTTP/1.1, because you can read it.
:::

::: simplified
On the internet, two more things happen. The name of the server becomes a number, its IP address. And the text is encrypted on its way: that is the `s` in `https`.
:::

### One level deeper

Between the two programs is a connection. They use it almost like an open file: one writes bytes, and the other reads them in the same order. HTTP/1.1 is only an agreement about this text.

Here is the proof: a server without Express that knows nothing about HTTP. It prints what comes in, and answers with a text that we typed by hand:

```js raw.js
import { createServer } from 'node:net';

const answer = [
  'HTTP/1.1 200 OK',
  'Content-Length: 24',
  '',
  '{"id":7,"drink":"latte"}',
].join('\r\n');

createServer((connection) => {
  connection.on('data', (bytes) => {
    console.log(bytes.toString());
    connection.write(answer);
  });
}).listen(4000);
```

Send it an order with `curl`, a small program that makes one request:

```bash
curl --json '{"drink":"latte"}' \
  http://localhost:4000/orders
```

`curl` shows `{"id":7,"drink":"latte"}`, and does not notice that nobody made an order. And `raw.js` prints every sign that came in:

```text Output
POST /orders HTTP/1.1
Host: localhost:4000
User-Agent: curl/8.5.0
Content-Type: application/json
Accept: application/json
Content-Length: 17

{"drink":"latte"}
```

So Express does no magic. It reads such a text, calls your function, and writes a text back.

And why `Content-Length`? A file has an end, but a connection stays open for the next request. So the text must say how long its body is.

::: guess In raw.js, you promise `Content-Length: 40`, but you still send 24 bytes. What does curl do?
It waits, because 16 bytes are missing. Give it a limit of five seconds:

```bash
curl --max-time 5 \
  http://localhost:4000/orders
```

Then it says `Operation timed out after 5002 milliseconds with 24 out of 40 bytes received`. Without a limit, it was still waiting after six minutes, and `requests` in Python too.

When the server stopped, Python said `IncompleteRead(24 bytes read, 16 more expected)`. Maybe you know this error from a big download. Now you know where its numbers come from.
:::

## Example

Until now, the order service can only show orders. These lines in `server.js` let it take one:

```js server.js
app.use(express.json());

app.post('/orders', (request, response) => {
  const order = { id: orders.length + 1, drink: request.body.drink };
  orders.push(order);
  response.status(201).json(order);
});
```

The first line puts the JSON from the body into `request.body`. The function after it makes an order, puts it on the list, and sends it back with the number 201.

With `-i`, `curl` also shows the first line and the headers. A few are left out here:

```bash
curl -i --json '{"drink":"latte"}' \
  http://localhost:3000/orders
```

```text Output
HTTP/1.1 201 Created
Content-Type: application/json; charset=utf-8
Content-Length: 24

{"id":1,"drink":"latte"}
```

`--json` makes it a `POST`, and adds the right header. The `\` means that the command goes on in the next line. `GET /orders` and `POST /orders` are now the whole API of our service.

And the script of the owner? Now it asks the service:

```python count.py
import requests

answer = requests.get('http://localhost:3000/orders', timeout=5)
answer.raise_for_status()
print(len(answer.json()))
```

```text Output
1
```

`raise_for_status()` turns a 4 or a 5 into a normal Python error. Without `timeout=5`, the script can wait forever. In a notebook, `pd.read_json('http://localhost:3000/orders')` sends the same `GET`, and makes a table of the answer.

::: closed Try it in 15 minutes
You need [Node.js](term:node-js), and curl 7.82 or newer. Macs and most Linux computers have curl already, and `curl --version` shows yours.

**1. Make the project.** You know these commands from the lesson about [npm](topic:npm):

```bash
mkdir order-service
cd order-service
npm init -y
npm pkg set type=module
npm pkg set scripts.start='node server.js'
npm install express
```

Save this as `server.js` in the same folder:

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

**2. Start it, and order.** Type `npm start`. Does it say `EADDRINUSE`? Then another program has this port already, often your own service in an older window. If all is well, this window is busy now, so open a second one, and go into the same folder. Send the order from above. Maybe your shell prints a `%` after the answer: it only means that the text ended without a new line. Then open `http://localhost:3000/orders` in your browser. This is a `GET`. The script `count.py` from above works too, if your Python has `requests`.

**3. Make three mistakes on purpose.** Look at the first line of each answer, and at the message:

```bash
curl -i http://localhost:3000/order
curl -i http://localhost:3001/orders
curl -i -d '{"drink":"latte"}' \
  http://localhost:3000/orders
```

The first path does not exist. At the second port nobody listens, so there is no number at all. The third one sends the same data as before, but `-d` does not say that it is JSON. The next part shows how to repair it.

**4. Be the server yourself.** Save `raw.js` from above in the same folder, and start it in a third window with `node raw.js`. Send it the order from above. Then open `http://localhost:4000/orders` in your browser, and see how much more a browser says about itself. For the guess, change the 24 to 40, and start `raw.js` again.

**5. Lose an answer.** Now the order service writes the order down at once, but it answers five seconds later. Change the last line of `app.post`:

```js server.js
  setTimeout(() => response.status(201).json(order), 5000);
```

Stop the service with `Ctrl+C`, and start it again. The list is empty now, because it was only in the memory of the process. Then order in the second window, and wait for at most two seconds:

```bash
curl --max-time 2 \
  --json '{"drink":"latte"}' \
  http://localhost:3000/orders
```

Did the order arrive? Guess first, and then look:

```bash
curl http://localhost:3000/orders
```

"Think like a senior" is about this moment.

**6. Clean up.** Stop both servers with `Ctrl+C`. This deletes the folder with everything in it:

```bash
cd ..
rm -r order-service
```
:::

## Common mistakes

### The service runs, but the answer is 404

You see: `Cannot GET /order`
Why: The request arrived, but no function has this method and this path.
Fix: Compare both with the code, letter by letter. The address line of a browser always sends a `GET`.

### The data is right, but the answer is 500

You see: `TypeError: Cannot read properties of undefined (reading 'drink')`
Why: The request does not say that its data is JSON, so `express.json()` skips it. This happens with `curl -d`, `data=` in Python, or a `fetch` without headers.
Fix: Send the header `Content-Type: application/json`. `curl --json` and `json=` in Python do that for you.

### It looks like JSON, but the answer is 400

You see: `SyntaxError: Expected property name or '}' in JSON at position 1`
Why: The data has single quotes, like `{'drink': 'latte'}`. Python prints a dictionary like this, but it is not JSON.
Fix: Let a function write the text: `json.dumps` in Python, or `JSON.stringify` in JavaScript.

### The page says thank you, but there is no order

You see: "Your latte is coming" on the phone, and nothing on the list.
Why: `fetch` fails only when no answer comes. A 500 is an answer, so the page goes on. `requests` in Python does the same.
Fix: Look at the number first. In JavaScript, `response.ok` is true only from 200 to 299.

## Think like a senior

### No answer does not mean that nothing happened

The service is slow today. It writes an order down at once, but its answer takes five seconds. This guest waits only two:

```bash
curl --max-time 2 \
  --json '{"drink":"latte"}' \
  http://localhost:3000/orders
```

```text Output
curl: (28) Operation timed out after 2002 milliseconds with 0 bytes received
```

Did the order fail? `curl http://localhost:3000/orders` shows `[{"id":1,"drink":"latte"}]`. So the latte is there. A time limit ends the waiting, and not the work. "No answer" can mean three things: the request got lost, the service stopped in the middle, or only the answer got lost. For the guest, all three look the same.

The page could help, and try again by itself. Is this a good idea? Lose some messages, and count the lattes:

::drawing lost

So before you send something again, ask what happens when it arrives twice:

- **"Show me the orders":** nothing, because reading changes nothing.
- **"Order 17 is ready":** nothing, because it is still ready.
- **"One more latte":** there are two lattes.

The first two are [idempotent](term:idempotent): twice has the same effect as once. `GET` promises this, and `POST` does not. That is why your browser asks you before it sends a form with `POST` again.

The third one needs a key. The page makes a random text for this one order, and sends it with every try: `Idempotency-Key: 7f3a`. In SQL, this would be a column with `UNIQUE`. When the key comes again, the service adds nothing, and gives the first answer once more. Payment services like Stripe work this way.

But the page must make the key before the first try, and keep it. With a new key for each try, the guest still gets two lattes.

::: closed The service with a key, in code
The new lines remember the first answer for each key:

```js server.js
const answers = new Map();

app.post('/orders', (request, response) => {
  const key = request.get('Idempotency-Key');
  if (answers.has(key)) return response.status(201).json(answers.get(key));
  const order = { id: orders.length + 1, drink: request.body.drink };
  orders.push(order);
  if (key) answers.set(key, order);
  response.status(201).json(order);
});
```

Send this twice. Both times you get order 1, and the list has one latte:

```bash
curl --json '{"drink":"latte"}' \
  -H 'Idempotency-Key: 7f3a' \
  http://localhost:3000/orders
```

In a real shop, the keys belong into the database, next to the orders. Here they are gone after a restart. Many services use this name for the header. It is on its way to be a standard, but in December 2026 it is still a draft.
:::

### The six questions

1. Time. A thousand requests of 50 ms, one after the other, take 50 seconds. So ask once for the whole list.
2. When both parts are in the same program, because a function is faster and safer.
3. The time. A service often gets slow before it stops, and then everybody who waits gets slow too. So set a limit for the waiting, and count the answers with a 5.
4. You cannot take back an API that others use. Add new things, and keep the old ones until nobody asks for them.
5. Anybody can send a request, not only your page. So the service checks everything, and uses `https` on the internet. Never put a secret into the path, because it lands in the log.
6. Everybody who sends you requests. Rename `drink` to `name`, and the page, the kitchen screen and the script break on the same day.

## You and the agent

### What the agent can do

It writes a new request in a minute, and it knows all the status codes. But others build on your API, so you decide its form:

```prompt A task for the agent
Our order service takes every drink, also "soup". Change POST /orders in server.js.
- The menu is: espresso, cappuccino, latte, tea.
- Another drink, or no drink at all, gets 400 and {"error":"This drink is not on the menu."}
- The same for a request that forgets to say it is JSON.
- Such a request does not change the list.
- GET /orders and the answer for a good order stay as they are.
- Change only server.js. No new package.
Then send one good and three bad requests with curl -i, and show me the output and the list.
```

### What you decide

- The form of the API: paths, names and numbers. A change is cheap today, and expensive when others use it.
- What a stranger may read in an error. Our 500 shows the folders of the server to everybody.
- How long the page waits, and what it does when no answer comes.

### What you check before you accept it

1. **A good order works like before.** Send the latte once more. You get 201, and the same names.
2. **A bad order gets 400, and not 200.** Send "soup", and also a typing mistake like `{"drnk":"latte"}`. Today it gets 201.
3. **The list tells the truth.** `curl http://localhost:3000/orders` shows only the good orders.

## How it connects

### Works together with

- [HTML and CSS](topic:html-and-css): The browser gets a page with the same kind of request.
- [State management](topic:state-management): Much of the data on a page comes from a server.
- [Pact](topic:pact): It checks that two services still agree on their requests and answers.

### Comes after

- [Postman](topic:postman): It sends requests like curl does, but in a window, and you can save them.
- [Find the cause of a bug](topic:find-the-cause): It follows one order through the whole app, to the step that breaks it.
- [Kinds of tests](topic:kinds-of-tests): Some call a function, and others send real requests.
- [Architecture in one picture](topic:architecture): It draws all parts of an app, and many arrows between them are requests.
- [Databases](topic:databases): They keep the orders when the service starts again.
- [Spring Boot](topic:spring-boot): It builds the same order service in Java, with the same API.

## Take it with you

- A request is a function call as a text: a first line, headers, an empty line and a body.
- Read the number first. With a 4, look at the request. With a 5, look at the service.
- No answer does not mean that nothing happened. Before you send something again, ask what happens when it arrives twice.

### Sources

- [Overview of HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview), MDN
- [HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html), the standard RFC 9110 from the IETF
- [HTTP/1.1](https://www.rfc-editor.org/rfc/rfc9112.html), the standard RFC 9112 from the IETF
- [Idempotent requests](https://docs.stripe.com/api/idempotent_requests), Stripe docs

All commands ran with Node.js 26.15, Express 5.3, curl 8.5, and Python 3.13 with requests 2.34 on Linux.

## Two questions

### Understand

A guest taps on "Latte", and closes the page half a second later. The service has the request already, but its answer is not back yet. Is there a latte on the list in the end? What happens to the answer? And why would it not matter for `GET /orders`?

::: answer
Yes, there is a latte. The request arrived, so the function runs to its end. Our code never looks if somebody is still waiting.

It still writes its answer, with 201 and the order. But the connection is closed, so nobody reads it. The guest has no answer, and the kitchen makes a latte.

`GET /orders` only reads. Nobody gets the list, and nothing has changed.

**The nuance:** closing a page is not the same as "cancel my order". For that, the API needs its own request, and the page must send it before it closes.
:::

### Decide

The Wi-Fi in the shop is bad, so the menu page sends an order again when no answer comes. Now the kitchen gets double lattes every day. A colleague has a quick repair for today: the service throws an order away when the same drink came in the last ten seconds. A key for each order takes until tomorrow, because the page and the service must both change. What do you do first, what do you do next, and why?

::: answer
First I stop the page from sending again by itself. This is one line, and it ends the double lattes today. When no answer comes, the page says: "We do not know if your order arrived. Please ask at the counter."

I do not take the quick repair. Two guests can order a latte in the same ten seconds, and then one of them gets nothing. You know this from data: when you drop all rows that look the same, you also lose real ones.

Next comes the key. It says which request is the same one, and not only which one looks the same. Then the page may try again.

**The nuance:** the two mistakes are not equally bad. Everybody sees a double latte. An order that was thrown away is silent, and the page even said 201.
:::
