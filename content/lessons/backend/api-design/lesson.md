## In short

An [API](term:api) is a promise to programs that you cannot change at the same moment as your own. API design means to choose its names, errors and lists so that this promise can grow. The rule behind it: an old program does not see what is new, and misses what is gone. Take `drink` out of the answer of `GET /orders`, and the kitchen screen shows the word `undefined`.

## The problem

Soon the shop sells cake too. A cake is no drink, so the field `drink` gets a better name, `item`. We change the order service, the menu page and the kitchen screen in one commit. All tests are green, and at 08:00 version 4 is online.

At 08:02, the tablet in the kitchen shows `undefined` on each new card. And a guest with the menu page on the phone wants a latte:

```text What the phone sends, and what comes back
POST /orders  {"drink":"latte"}
409 Conflict  {"error":"Sold out today"}
```

Nothing is sold out. Version 4 looks for an `item` in this request and finds none. So it looks for a drink without a name, and there is no cup left of that.

But we did change both sides! We changed them **in our folder**. The page on this phone is from yesterday, and the tablet has had its page open since Monday. No commit reaches a program that is running already.

### What people did before

- **Everything at once, at night.** All programs stop, and all start again with the new version. This works while every program is yours. The phones of guests are not.
- **A description of every letter.** In older systems, a program accepted only the exact form that it knew. So each new field was a new version, and everybody had to build again.
- **Change nothing.** After one bad morning, nobody touches the API any more. Ten years later, a cake is still a `drink`.

### Why this was the solution

The new one comes next to the old one. Then each program can change on its own day, and nobody has to meet at night.

This has a price. For some weeks or years, you have two of something. And somebody must take the old one away, or it stays forever.

Keep this picture in your head:

- **Caller:** a program that uses the API. Some callers are old, and some do not belong to you.
- **[Backward compatible](term:backward-compatible):** old callers go on working, and do not notice the change.
- **[Breaking change](term:breaking-change):** an old caller gets something that it cannot use, mostly without an error.

## See it

Three old programs read the answer of the order service, and their code stays as it is. Change the answer, and look at what they show. Which changes does nobody notice? One of them looks harmless, and is not.

## How it works

### Names, errors and lists

Four small choices decide how well an API can grow:

1. **The path names a thing, and the method says what happens.** `GET /orders` and `POST /orders` need no explanation. `/getOrderList2` does.
2. **A name says its unit.** `cents` is clear. With `price: 3.5`, somebody must ask: euros or dollars, with tax or without?
3. **An error is for two readers.** People read the text, and programs need a fixed word: `{"error":"Sold out today","code":"sold_out"}`. Then you can repair the text, and no program notices.
4. **A list has an end.** After one year, the shop has 13,140 orders. We measured the answer of `GET /orders`: 968 KB, each time. A tablet that asks every five seconds loads 700 MB in an hour.

### Whoever reads, decides

In an answer, the old caller reads. In a request, the service reads. So the same change can be safe on one way, and break on the other:

| The change | In the answer | In the request |
|---|---|---|
| A new field | Safe. Old callers do not see it | Safe only when nobody must send it |
| A field is gone | Breaks. Old callers miss it | Safe, when the service ignores it |
| A new name | Both of the above, so it breaks | Breaks. Old callers send the old name |
| A new value, like `cancelled` | Can break. Old callers do not know it | Safe. Nobody sends it yet |

A new name is the sum of two changes: one field comes, and one goes. So do them on two different days. Try it, and find the way without a problem:

::drawing move

You know these steps from the new column in [Databases](topic:databases): add, move, and only then take away. The last step is the hard one. A field that will go away one day is called [deprecated](term:deprecated). Say so early, and name a date.

### One level deeper

Why does an old program not see a new field? JSON has names, and no fixed places. `order.drink` looks for one name, and nobody asks for the others. But this is a habit of the **reader**, and no promise of JSON. We gave two new answers to three readers. JavaScript asks for `order.drink`, and Python for `order['drink']`. The third one puts the whole answer into a class, with `Order(**order)`:

| The reader | Both names | Only `item` |
|---|---|---|
| JavaScript | `latte` | `undefined` |
| Python | `latte` | `KeyError` |
| Python, with a class | `TypeError` | `TypeError` |

This class has fixed fields, so it stops at one that it does not know:

```text Output
TypeError: Order.__init__() got an unexpected keyword argument 'item'
```

So "a new field is safe" needs two sides. The service adds and does not take away, and the caller ignores what it does not know. Write this second half into your description too.

::: guess `GET /orders` is slow, so it gives only the last 50 orders now. Every name and every type is the same. Who breaks?
The monthly report. It believes that it got all orders, adds up 50 of them, and sends this number to the tax tool. No error, and a 200 in the log.

The form is the same, but the meaning is not: "all orders" became "some orders". That is why the API rules of Google say that a list needs pages from the first day. To add them later is a breaking change.
:::

::: simplified
Here, every caller speaks JSON over HTTP. Other kinds of APIs have their own rules. In gRPC, a field has a number, and the number is the promise, not the name.
:::

## Example

At 08:10, version 3 is back, and the guests can order. Now we have time. Version 5 of our service gets a second version of its **API**, next to the first one:

```bash
curl 'http://localhost:3000/v2/orders?after=12997&limit=2'
```

```text Output
{"orders":[{"id":12998,"item":"cappuccino","cents":320},
           {"id":12999,"item":"latte","cents":350}],
 "next":12999}
```

Three choices are in this answer:

- **An object around the list.** The old answer begins with `[`, and a list has no place for a new name. In an object, `next` was free, and so is the next idea.
- **Never more than 100.** The caller asks again with `after=12999`, until the list is empty. This number is called a [cursor](term:cursor).
- **A new door, and not a new house.** Inside, there is one list and one name. Only the old door translates:

```js server.js, the old door
const asBefore = ({ id, item, cents }) => ({ id, drink: item, cents });

app.get('/orders', (request, response) => {
  response.json(orders.map(asBefore));
});
```

And when may the old door go? The log knows it, because the two have different paths:

```bash
cut -d ' ' -f 3 requests.log | sort | uniq -c
```

```text Output
      4 /orders
     30 /v2/orders
```

Four requests are left. With two names in one answer, both would say `/orders`, and nobody could see who still reads `drink`.

::: closed Try it in 15 minutes
You need [Node.js](term:node-js) and curl.

**1. Make version 4,** the one from this morning. It has a year of orders in its memory:

```bash
mkdir api-shop
cd api-shop
npm init -y
npm pkg set type=module
npm install express
```

```js server.js
import { createWriteStream } from 'node:fs';
import express from 'express';

const app = express();
const menu = { espresso: 220, cappuccino: 320, latte: 350, tea: 280 };
const names = Object.keys(menu);
const log = createWriteStream('requests.log', { flags: 'a' });

// One year of orders. Inside, the new name is "item"
const orders = Array.from({ length: 13000 }, (_, index) => {
  const item = names[index % 4];
  return { id: index + 1, item, cents: menu[item] };
});

app.use(express.json());
app.use((request, response, next) => {
  const time = new Date().toTimeString().slice(0, 5);
  response.on('finish', () => log.write(`${time} ${request.method} ${request.path} ${response.statusCode}\n`));
  next();
});

app.get('/orders', (request, response) => {
  response.json(orders);
});

app.post('/orders', (request, response) => {
  const { item } = request.body;
  if (!menu[item]) return response.status(409).json({ error: 'Sold out today' });
  const order = { id: orders.length + 1, item, cents: menu[item] };
  orders.push(order);
  response.status(201).json(order);
});

app.listen(3000, (error) => {
  if (error) throw error;
  console.log('Order service listens on port 3000');
});
```

**2. Save two old programs.** They are from last week, so you never change them:

```js old-kitchen.js
const answer = await fetch('http://localhost:3000/orders');
const orders = await answer.json();
const order = orders.at(-1);
console.log(`${answer.status}, and the screen shows: ${order.drink}, order ${order.id}`);
```

```js old-page.js
const answer = await fetch('http://localhost:3000/orders', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: '{"drink":"latte"}',
});
const order = await answer.json();
console.log(answer.ok ? `Your ${order.drink} is coming: ${(order.cents / 100).toFixed(2)}` : order.error);
```

Start the service with `node server.js`. Run both in a second window, in the same folder:

```bash
node old-kitchen.js
node old-page.js
```

Look for an error. There is none, and both are wrong.

**3. Open the old door again.** Put the two blocks below in the place of `app.get` and `app.post`. Start the service again, and run both old programs once more:

```js server.js
// The old door: everything as before
const asBefore = ({ id, item, cents }) => ({ id, drink: item, cents });

app.get('/orders', (request, response) => {
  response.json(orders.map(asBefore));
});

app.post('/orders', (request, response) => {
  const item = request.body.drink;
  if (!menu[item]) return response.status(409).json({ error: 'Sold out today' });
  const order = { id: orders.length + 1, item, cents: menu[item] };
  orders.push(order);
  response.status(201).json(asBefore(order));
});
```

```js server.js
// The new door: the new name, in an object, and never more than 100
app.get('/v2/orders', (request, response) => {
  const after = Number(request.query.after ?? 0);
  const limit = Math.min(Number(request.query.limit ?? 50), 100);
  const page = orders.filter((order) => order.id > after).slice(0, limit);
  response.json({ orders: page, next: page.at(-1)?.id ?? null });
});
```

**4. Compare the two doors.** How many bytes does each one send?

```bash
curl -s -o all.json -w '%{size_download}\n' \
  http://localhost:3000/orders
curl -s -o page.json -w '%{size_download}\n' \
  http://localhost:3000/v2/orders
curl 'http://localhost:3000/v2/orders?after=12997&limit=2'
```

Then look who still uses the old one:

```bash
cut -d ' ' -f 3 requests.log | sort | uniq -c
```

**5. Your turn.** The kitchen wants to know if an order is to go. Add this without a problem for the two old programs. May the new page leave the field out? What does the service do then?

**6. Clean up.** Stop the service with `Ctrl+C`. This deletes the folder:

```bash
cd ..
rm -r api-shop
```
:::

## Common mistakes

### All tests are green, and the phones say "Sold out"

You see: The new page works with the new service, in every test. But yesterday's page does not.
Why: The tests use both sides from the same commit. In the shop, the two sides are never from the same day.
Fix: Keep the requests and the programs of the last version as a test. [Pact](topic:pact) makes this a habit for a whole team.

### We repaired a typing mistake, and the page shows the wrong text

You see: "Sold out today" is now "Sold out for today". Since then, the page says "Something went wrong".
Why: Its code has `if (answer.error === 'Sold out today')`. The text was the only thing that a program could look at.
Fix: Send a fixed word next to it, like `"code":"sold_out"`. The standard RFC 9457 has a form for such errors.

### One order is on two pages

You see: We ask for page 1 and then for page 2, and order 13137 is on both.
Why: The newest order comes first, and page 2 means "leave out five". Between the two requests came a new order, so everything moved down by one.
Fix: Do not count places. Say after which order you want to go on. Nobody can move this number.

### Everybody can read the phone numbers

You see: The table `orders` got a column `phone` for the delivery. The same day, it is in `GET /orders`.
Why: The code says `SELECT *`. So every new column is a new field for everybody, and nobody decided it.
Fix: Name each field that goes out. And hurry: as soon as one caller reads `phone`, taking it away is a breaking change.

## Think like a senior

### Everything that they can see is a promise

We make `GET /orders` a little faster, and the newest order comes first now. No field is different, and our description never said a word about the order of the list. But the kitchen makes the first card first. So the guest who has waited longest gets the coffee last.

This is known as Hyrum's law: with enough callers, somebody depends on everything that they can see. It does not matter what you promised. An order of the list, the text of an error, and even the speed become a part of the API.

So a senior shows **less**. A field that nobody can see is a field that you may still change. And when something must change, there are three ways:

| The way | Who notices it today | The price |
|---|---|---|
| A new name, at once | Every old program | None, if you can update all of them in the same minute |
| Two names in one answer | Nobody | You never see who still reads the old one |
| Version 2 next to version 1 | Nobody | Two doors to look after. But the log shows who is left |

One small change? Take two names. Three changes at the same time, or callers that you do not know? Then a version is worth its price.

### The six questions

1. Each open door needs tests, repairs and a line in the description, until the day when it closes.
2. Inside one program. There you change a name everywhere, and the tests find the place that you forgot.
3. Something silent. Old callers get a 200, and do the wrong thing with it. So run old programs against the new service.
4. You can take a new field back only until the first caller reads it. So ask for each one: who needs this, and today?
5. Version 1 needs every repair that version 2 gets. Old versions that everybody forgot are one of the ten big API risks of OWASP.
6. Everybody who calls, also people whom you do not know. Tell them the date, and send it with the header `Sunset`.

## You and the agent

### What the agent can do

It changes ten files in a minute, and then all tests are green. But it sees only your folder, and not the tablet in the kitchen. So tell it who is out there:

```prompt A task for the agent
The shop sells cake soon, so the field "drink" must become "item" in the API of the order service.
- Programs that I cannot update call this API: open pages on phones, a tablet, and a script in Python.
- First show me a table: each change in a request or an answer, and if it breaks an old caller.
- The old requests must get the same answers as today, letter by letter.
- Inside the code, there is only the new name. Translate at the old path, and nowhere else.
- Name every field that goes out. No SELECT *.
Before you change anything, save ten real requests with their answers. At the end, send them again and show me each difference.
Do not take the old name away. Tell me how I can see that nobody uses it.
```

### What you decide

- What you show at all. Every field is a promise for years.
- Two names or a version 2. It depends on who calls, and if you can reach them.
- The date when the old one goes, and what you do with a caller who is late.
- What a word means. Is a cancelled order still an order? No tool can answer this.

### What you check before you accept it

1. **Yesterday's programs.** Take the page from the last commit, and let it order a latte from the new service.
2. **The difference.** An [OpenAPI](term:openapi) file describes your API, and a tool can compare two of them. We let `oasdiff breaking` compare version 3 and version 4, and it said: ``removed the required property `items/drink` ``.
3. **The meaning.** No tool sees that a list got shorter, or that euros became cents. So read each change, and ask what an old caller believes.
4. **The log.** Who still uses the old path? Look at a whole month, because the report comes only once.

## How it connects

### Learn first

- [Architecture in one picture](topic:architecture): It shows who depends on your service. Here you look at one of these arrows.

### Works together with

- [Pact](topic:pact): A contract test finds a change that breaks the other side.

### Comes after

- [One app or many services](topic:one-app-or-services): Each cut through an app makes one more API, and one more promise.

## Take it with you

- You can never update all callers at the same moment. So the new one comes next to the old one.
- Old programs do not see what is new, and miss what is gone. Mostly they do it in silence, with a 200 in the log.
- Everything that callers can see is a promise. So show less, and choose each name as if it stays for ten years.

### Sources

- [Backwards compatibility](https://google.aip.dev/180), API Improvement Proposals from Google
- [Pagination](https://google.aip.dev/158), API Improvement Proposals from Google
- [Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457.html), the standard RFC 9457 from the IETF
- [The Sunset HTTP Header Field](https://www.rfc-editor.org/rfc/rfc8594.html), RFC 8594 from the IETF
- [Hyrum's Law](https://www.hyrumslaw.com/), Hyrum Wright

All commands ran with Node.js 26.15, Express 5.3, PostgreSQL 19.0, Python 3.13 and curl 8.5 on Linux.

## Two questions

### Understand

The next version of the service makes two changes. Each order in the answer has a new field, `table`. And whoever sends a new order must say the number of the table. An old menu page is still open on ten phones. What happens there when it shows an order, and what happens when it sends one? How would you change the plan?

::: answer
The answer is no problem. The old page reads the names that it knows, and does not see `table`.

The request breaks. The old page does not know that it must send a table, so the service says no to every order. In the answer, the page reads, and it ignores the new one. In the request, the service reads, and it wants the new one.

So the field may be missing at first. Without a table, the service takes the order, and the kitchen calls out the number. When the old pages are gone, we can ask for it.

**The nuance:** "may be missing" is a decision about the shop, and not only about the code. Somebody must say what an order without a table means. When we write nothing, each program finds its own answer.
:::

### Decide

A delivery company wants to offer our drinks in its app. It has its own programmers, and a contract with us for two years. A colleague says: "They can take `GET /orders` and `POST /orders`, as they are. When something new comes, we add a field, like always." You could also build a small API only for them, with four fields and a path of its own. That takes a week. What do you do first, what do you do next, and why?

::: answer
Until now, "add a field, and take the old one away later" was a good plan. It works because we can walk to the tablet, and because a phone loads a new page tomorrow. Here, neither is true. For two years, we cannot take anything away.

So first I ask the company what it really needs. Mostly that is little: the menu, a new order, and if it is ready.

Then I build the small API. It has only these fields, and a key of its own. The company does not see the notes of our guests, or what we earn. And behind this door we can still change our own pages every week.

The week is the price. But the colleague's way costs more, only later: after that, every field of today is a promise to somebody with a contract.

**The nuance:** small is a choice that I can still change. If they need a fifth field, I add it in an hour. A field that is too much never goes away again. So when you are not sure, leave it out.
:::
