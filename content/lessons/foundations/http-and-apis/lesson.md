## In short

[HTTP](term:http) is the set of rules for how two programs talk over a network: one sends a request, and the other sends an answer. An [API](term:api) is the list of requests that a program understands, and what it answers. Think of the counter in our coffee shop: you order from the menu, the barista answers, and you never go into the kitchen.

## The problem

The order service keeps the list of orders. Now three others need this list: the menu page on the phone of a guest, the screen in the kitchen, and a small script of the owner.

::drawing three-askers

How do they all ask for the same thing?

### What people did before

- **Everybody reads the same file.** This works on one computer. But when somebody changes the form of the lines, every program that reads them breaks.
- **Go to the other computer.** Before the web, you logged in on the machine that had the information. Often you had to learn a new program there too.

### Why this was the solution

HTTP gives everyone the same form: one question, one answer. Whoever asks needs only the address, and the list of requests that are allowed. The code behind it stays hidden. So we can write the service again in Java, and the menu page does not notice it.

This has a price. Inside one program, an answer takes almost no time, and it cannot get lost. Over a network it takes longer, and sometimes no answer comes. And the service speaks only when somebody asks. So the page must ask again to see if the coffee is ready.

Keep this picture in your head:

- **Request:** the question. It says what you want to do, and with which thing.
- **Answer:** a number that says how it went, and often some data. Its official name is response.
- **API:** the menu. It lists the requests that the service takes, and what comes back.

## See it

A guest taps once on the phone, to order a latte. Play what happens, and then go back to step 4. What does the service know at this moment, and what does the guest know?

## How it works

A request and its answer have almost the same form:

::drawing messages

1. **The page connects.** It needs an address and a [port](term:port), like `localhost:3000` on your own computer. Behind this port, our order service waits for requests.
2. **It says what it wants.** The first word is the method. `GET` means "show me", and `POST` means "here is something for you". Then comes the path, `/orders`, which names the thing.
3. **It describes the data.** Every line that does this is called a header. `Content-Type: application/json` says that the data is [JSON](term:json), a text form for names and values. Almost every language can read it. The data itself is called the body.
4. **The service looks for the right function.** The method and the path decide together. So `GET /orders` and `POST /orders` are two different requests.
5. **It does the work, and sends one answer.** The answer begins with the [status code](term:status-code), a number with three digits. Then come its own headers and its own body.

### The first digit says who must act

| Number | What it means | What to do |
|---|---|---|
| 200,&nbsp;201 | It worked. With 201, there is something new | Go on |
| 400,&nbsp;404 | The request is wrong | Change the request. The same one again rarely helps |
| 500,&nbsp;503 | The service has a problem | Look into the service first |

### Every request stands alone

After the answer, HTTP is done. The next request of the same guest looks like the request of a stranger. The order is still there, but only because our code put it on a list.

So a page that wants to be known must say who it is, with every request. [JWT](topic:jwt) is one way to do that.

::: simplified
Two steps are missing here. On the internet, the name of a [server](term:server) is first turned into a number, its IP address. And the messages are encrypted on their way: that is the `s` in `https`.
:::

::: closed What do 301, REST and HTTP/2 mean?
**Numbers with a 3 in front** are for the browser. 301 means that the thing has a new address, and the browser goes there by itself. 304 means that nothing changed, so the browser takes its own copy.

**REST** is a style for APIs. The path names a thing, like `/orders`, and the method says what happens to it. Next to `GET` and `POST` there are `PUT` to replace a thing, `PATCH` to change a part of it, and `DELETE` to remove it. In daily work, people call almost every API with HTTP and JSON a "REST API". The original idea asks for more than that.

**HTTP/2 and HTTP/3** are newer versions. They pack the same message into a smaller form, so many requests can travel at the same time. The method, the path, the headers and the status code mean the same as here. In this lesson, you see HTTP/1.1, because a person can read it.
:::

## Example

Until now, the order service can only show orders. Now it learns to take one. These lines are new in `server.js`:

```js server.js
app.use(express.json());

app.post('/orders', (request, response) => {
  const order = { id: orders.length + 1, drink: request.body.drink };
  orders.push(order);
  response.status(201).json(order);
});
```

The first line reads JSON from the body, and puts it into `request.body`. The rest answers `POST /orders`. It makes an order, puts it on the list, and sends it back with the number 201.

You can try it without a web page. `curl` is a small program that sends one request, and shows the answer:

```bash
curl -i --json '{"drink":"latte"}' \
  http://localhost:3000/orders
```

The `\` means that the command goes on in the next line. With `--json`, curl sends a `POST` with the right header. With `-i`, it shows more than the body. A few headers are left out here:

```text Output
HTTP/1.1 201 Created
Content-Type: application/json; charset=utf-8
Content-Length: 24

{"id":1,"drink":"latte"}
```

Now ask for the whole list. Without `--json`, curl sends a `GET`:

```bash
curl http://localhost:3000/orders
```

```text Output
[{"id":1,"drink":"latte"}]
```

These two requests are the whole API of our service:

| Request | What it does | The answer |
|---|---|---|
| `GET /orders` | shows all orders | 200, and a list |
| `POST /orders` | makes one order | 201, and the new order |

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

**2. Start it, and order.** Type `npm start`. This window is busy now, so open a second one. Send both requests from above. Then open `http://localhost:3000/orders` in your browser. It is the same `GET`.

**3. Make three mistakes on purpose.** Look only at the first line of each answer:

```bash
curl -i http://localhost:3000/order
curl -i http://localhost:3001/orders
curl -i -d '{"drink":"latte"}' http://localhost:3000/orders
```

The first path does not exist. At the second port, nobody listens. The third one sends the same data, but `-d` does not say that it is JSON. The next part explains all three.

**4. Lose an answer.** Now the service writes the order down at once, but it answers five seconds later. Change the last line of `app.post`:

```js server.js
  setTimeout(() => response.status(201).json(order), 5000);
```

Stop the service with `Ctrl+C`, and start it again. The list is empty now, because it was only in the memory of the program. Then order in the second window, and wait for at most two seconds:

```bash
curl --max-time 2 --json '{"drink":"latte"}' \
  http://localhost:3000/orders
```

```text Output
curl: (28) Operation timed out after 2002 milliseconds with 0 bytes received
```

Did the order arrive? Guess first, and then look:

```bash
curl http://localhost:3000/orders
```

Part 7 is about this moment.

**5. Clean up.** Stop the service in the first window. This deletes the folder with everything in it:

```bash
cd ..
rm -r order-service
```
:::

## Common mistakes

### The service runs, but the answer is 404

You see: `Cannot GET /order`
Why: The service got your request. But it has no function for this method and this path.
Fix: Compare both with the code, letter by letter. The address line of a browser always sends a `GET`, so you cannot try a `POST` there.

### There is no number at all

You see: `curl: (7) Failed to connect to localhost port 3001`
Why: Nobody listens at this port, so nobody could answer.
Fix: Look at the window of the service. Is it still running, and on the same port?

### I sent a drink, and the service says 500

You see: `TypeError: Cannot read properties of undefined (reading 'drink')`
Why: The request did not say that its data is JSON. So `express.json()` left it alone, and there is no `request.body`.
Fix: Send the header `Content-Type: application/json`, like curl does with `--json`. And the number should begin with 4, because the request is wrong. Part 8 repairs that.

### The page says thank you, but there is no order

You see: "Your latte is coming" on the phone, and nothing on the list.
Why: In a browser, the code sends requests with `fetch`. It complains when no answer comes. But a 500 is an answer too.
Fix: Look at the number before you use the data. In JavaScript, `response.ok` is true only from 200 to 299.

## Think like a senior

### No answer does not mean that nothing happened

A guest orders a latte. After five seconds there is still no answer, and the page stops waiting. What happened to the order? There are three stories:

| What went wrong | What the page sees | Is it on the list? |
|---|---|---|
| The request got lost | no answer | no |
| The service stopped in the middle | no answer | maybe |
| The answer got lost | no answer | yes |

From the outside, all three look the same. In the last one, the guest taps again and gets two lattes.

So before you send something again, ask one question: what happens when it arrives twice?

- **"Show me the orders":** nothing. Reading does not change anything.
- **"Order 17 is ready":** nothing. After the second time, order 17 is still ready.
- **"One more latte":** a second latte.

The first two are [idempotent](term:idempotent): twice has the same effect as once. `GET` promises this, and `POST` does not. Your browser knows it too. When you reload a page after you sent a form with `POST`, it asks you first.

For the third one, there is a trick. The page gives each order its own number, before it sends it. When the same number comes again, the service makes no second order, and sends the first answer once more. Payment services like Stripe work this way.

### The six questions

1. No money. But every request takes time and can fail, so the page needs a plan for "slow" and for "no answer".
2. When both parts are in the same program, because a function is faster and safer. For news without a question, like in a chat, there are WebSockets.
3. The time. A service often gets slow before it stops, and everybody who waits for it gets slow too. So set a limit for the waiting, and count the answers that begin with 5.
4. You cannot take back an API that others use. So add new things, and leave the old ones until nobody asks for them any more.
5. Anybody can send a request, not only your page. So the service checks everything that comes in. On the internet, use only `https`. And never put a secret into an address, because it can land in a log.
6. Everybody who sends you requests. Rename `drink` to `name`, and the menu page, the kitchen and the script of the owner break on the same day.

## You and the agent

### What the agent can do

It writes a new request in a minute, and it knows all the status codes. But others build on the form of your API, so the form comes from you:

```prompt A task for the agent
Our order service takes every drink, also "soup". Change POST /orders in server.js.
- The menu is: espresso, latte, cappuccino, tea.
- Another drink, or no drink at all, gets the number 400 and {"error":"This drink is not on the menu."}
- Such a request does not change the list.
- GET /orders and the answer for a good order stay exactly as they are.
- Change only server.js. No new package.
Then send one good and two bad requests with curl -i, and show me the whole output and the list.
```

### What you decide

- The form of the API: the paths, the names and the numbers. A change is cheap today, and expensive when others use it.
- What a stranger may read in an error. It should help the guest, and not show your code.
- How long the page waits, and what it does when no answer comes.

### What you check before you accept it

1. **A good order works like before.** Send the latte from part 5. You get 201, and the same names.
2. **A bad order gets 400.** Send "soup", and also a typing mistake like `{"drnk":"latte"}`. Our first version says 201, and makes an order without a drink.
3. **The list tells the truth.** `curl http://localhost:3000/orders` shows only the good orders.
4. **The number tells the truth.** Read the code: is a mistake sent with 200? Then every page thinks that it worked.

## How it connects

### Works together with

- [State management](topic:state-management): Much of the data on a page comes from a server, over HTTP.
- [Pact](topic:pact): It writes down which requests and answers two services agreed on, and checks both sides.

### Comes after

- [Postman](topic:postman): It sends requests like curl does, but you can save them, and see everything in one window.
- [Kinds of tests](topic:kinds-of-tests): Some tests call a function, and others send real requests.
- [Spring Boot](topic:spring-boot): It builds the same order service in Java, with the same API.
- [JWT](topic:jwt): Every request stands alone, so it brings a ticket that says who is asking.

## Take it with you

- One program asks, and the other one answers. HTTP is the form of the talk, and the API is the list of what you can ask.
- Read the number first. With a 4 in front, look at the request. With a 5 in front, look at the service.
- No answer does not mean that nothing happened. Before you send something again, ask what happens when it arrives twice.

### Sources

- [HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html), the standard RFC 9110 from the IETF
- [Overview of HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview), MDN
- [Using the Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch), MDN
- [Idempotent requests](https://docs.stripe.com/api/idempotent_requests), Stripe docs
- [Answers for young people](https://www.w3.org/People/Berners-Lee/Kids.html), from the inventor of the web, W3C

All commands ran with Node.js 26.15, Express 5.3 and curl 8.5 on Linux.

## Two questions

### Understand

A guest orders a latte, and the answer gets lost on its way back. What does the page see, and what does the service know? And why is the same problem harmless for `GET /orders`?

::: answer
The page sees no answer. For the page, this looks the same as a request that never arrived. The service knows more: the order is on its list, and it sent a 201.

When the page sends the order again, there are two lattes. `GET /orders` only reads. So the page can send it ten times, and nothing changes.

**The nuance:** a time limit does not stop the service. The page only stops waiting, and the work on the other side goes on.
:::

### Decide

The Wi-Fi in the shop is bad today. Often the menu page gets no answer, and shows only "Error". A colleague wants the page to send the order again by itself, up to three times, so the guests notice nothing. You could also change only the words on the page, and send the guest to the counter. What do you do first, what do you do next, and why?

::: answer
First I change the words: "We do not know if your order arrived. Please ask at the counter." This is honest and quick, and the barista can look at the list.

I do not let the page send again yet. With bad Wi-Fi, often only the answer is missing. Then three tries can make three lattes.

Next I give each order its own number. The page makes it before the first try, and keeps it for every other try. When the service knows the number already, it sends the first answer once more. After that, the idea of my colleague is good, and we use it.

**The nuance:** the page cannot find out by looking at the list. It sees a latte there, but maybe another guest ordered it. Only a number of its own shows which order is which.
:::
