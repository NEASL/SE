## In short

Login and access are two questions that a service asks before it answers. [Authentication](term:authentication) asks "who are you?", and [authorization](term:authorization) asks "may you do this?". The first one needs a password once a day, and the second one a new answer at every request. You can see the difference in the number that comes back: 401 means that the service does not know you, and 403 means that it knows you and says no.

## The problem

In [Architecture in one picture](topic:architecture), we found a hole in our app: the order service answers everybody. By now, guests can also write a note to their order. So this works for every stranger on the internet:

```bash
curl https://coffee.example/orders
```

```text Output, a bit shorter
[{"id":1,"drink":"latte","cents":350,"note":null},
 {"id":2,"drink":"tea","cents":280,"note":"No milk, I am allergic"},
```

Add up the `cents`, and you know what the shop earns. Read the notes, and you know something about the health of a guest. And our log shows nothing strange:

```text requests.log
14:02 GET /orders 200 6ms
```

Was this the kitchen screen, or a stranger? We cannot say. [Every request stands alone](topic:http-and-apis), and none of them says who is asking.

### What people did before

- **Trust the network.** "Whoever is in the Wi-Fi of the shop may ask." But our guests are in this Wi-Fi too.
- **A secret address,** like `/orders-7x9`. It stands in the history of every browser that used it, and in our log.
- **The password with every request.** HTTP has a header for this since 1996. But then each program must keep the password all day, and nobody can log out.

### Why this was the solution

You show your password once. The service gives you a long random number for today, and your browser sends it along with every request. So each request says who is asking, and the password stays at home.

This is only the first half. Now the service must still decide, at every request, if this user may do this.

It has a price. Every request needs one more look into the database, which takes 0.2 ms here. And now we keep passwords, so a thief has one more reason to come.

Keep this picture in your head:

- **Authentication:** who are you? A password goes in, and a user comes out.
- **[Session](term:session):** a row in the database that remembers this answer, until you log out or the time is over.
- **Authorization:** may this user do this, with this order? The answer is yes or no, and it is new each time.

## See it

Guest 1 has logged in, and looks at an order of their own. The service knows who is asking, and it checks the role too. Now change one number in the address. Which question did we forget?

## How it works

This is how a password becomes a number, and what the number is good for:

::drawing login

1. **The password arrives once.** The service does not keep it. It keeps a [hash](term:hash): a value that you can calculate from the password, but never back.
2. **The service writes a session, and sends its number in a [cookie](term:cookie).** This is a small text that a browser keeps for one address, and sends along with each request to it.
3. **"Who are you?"** With each request, the service looks for the row of this number. No row means 401.
4. **"May your role use this path?"** A role is a name for a group of rights. We have `guest`, `staff` and `owner`. The wrong role means 403.
5. **"Is this order yours?"** The role cannot answer this, because guest 1 and guest 2 have the same one. Only the row of the order knows it. So this question stands in the SQL.

The last two are both authorization, and they live in two places. The role is clear before we read any data, so we ask at the door. Whose order it is, we know only together with the order.

| The answer | It means | What helps |
|---|---|---|
| 401 Unauthorized | I do not know you | Log in |
| 403 Forbidden | I know you, and you may not | Nothing. A second login changes nothing |
| 404 Not Found | There is no such order for you | Nothing |

The name of 401 is misleading. It says "unauthorized", and it is about authentication.

::: closed What do the words behind the cookie do?
This is the line in the answer to a login:

```text Output
Set-Cookie: session=pHfQldVSUbCLlRO-h8AWtBjeLF2N3tnhGSVWKPdWTlY;
  Max-Age=43200; Path=/; HttpOnly; Secure; SameSite=Lax
```

- **`Max-Age=43200`:** the browser throws it away after 12 hours. The row in our table ends then too, because a thief would not throw it away.
- **`HttpOnly`:** no JavaScript on the page can read it. So a strange script in our page cannot send it home.
- **`Secure`:** the browser sends it only over HTTPS. For your own computer, most browsers make an exception.
- **`SameSite=Lax`:** a form on a strange page can send a `POST` to our shop. The browser would add the cookie, because the request goes to our address. With this word, it does not.

We tried the last one in Chromium. A strange page sent a form to our service. A cookie with `SameSite=None` came along, and the one with `Lax` did not. A link from that page still brings it, so links to your orders work.
:::

::: closed What do OAuth and OpenID Connect add?
Both bring a third party into the game.

**OAuth 2.0** lets a program do something for you, without your password. The tool for the taxes wants to read our revenue. The owner says yes once, and the tool gets its own key. It can read the revenue and nothing else, and we can take the key away again. So this is about authorization.

**OpenID Connect** stands on top of it, and is about authentication. You know it as the button "Sign in with ...". Another company checks the password, and sends us a signed message: this is user 4711. We never see a password, so nobody can steal one from us.

What both do not do: they do not know whose order number 2 is. That question stays with you.
:::

### One level deeper

What is in the cookie? Nothing about you. It is 32 random bytes, and nobody can guess them. They are not even in our table: it has only their hash, so a stolen copy of the table opens no door.

But the service does not know your browser, your phone or you. It knows a number. So whoever has the number is you. We copied the cookie of guest 2 into a small Python program that never saw a password:

```text Output
{"id":2,"drink":"tea","cents":280,"note":"No milk, I am allergic"}
```

Now it is your turn. Give the number to a stranger, and then try to get the stranger out again:

::drawing copies

::: guess The orders get long random ids, and no longer 1, 2 and 3. Do we still need to ask whose order it is?
Yes. A long id hides the door, and does not lock it.

A session number and such an id look the same, but people handle them in another way. You never show the first one. But the address of an order is in the history of the browser, in our log, and in the message "look what I ordered". Whoever gets it can read the order forever, because an address has no end and no logout.

Long ids are still good, as a second wall. With 1, 2 and 3, everybody can also count how many orders we have.
:::

::: simplified
A real login needs more: a limit for wrong tries, a way for people who forgot their password, and best a second proof next to it. In a real shop, take a finished package or another company for this part. The third question you always write yourself.
:::

## Example

First a choice that is not about code: who must log in at all? Ordering a coffee needs no name. So `POST /orders` stays open for everybody, and only whoever wants to see old orders needs an account. This is the whole plan, and in `server.js` it looks the same:

```js server.js, the list of all paths
route('POST', '/login',      EVERYBODY,                   enter);
route('POST', '/logout',     EVERYBODY,                   leave);
route('POST', '/orders',     EVERYBODY,                   takeOrder);
route('GET',  '/orders',     ['staff', 'owner'],          allOrders);
route('GET',  '/orders/:id', ['guest', 'staff', 'owner'], oneOrder);
route('GET',  '/revenue',    ['owner'],                   revenue);
```

The function `route` is ours. It asks the first two questions before each path, and only then calls the function at the end of the line. The third question is in the SQL behind `oneOrder`:

```js server.js, the third question
const { rows } = await query(
  `SELECT id, drink, cents, note FROM orders
   WHERE id = $1 AND (user_id = $2 OR $3 IN ('staff', 'owner'))`,
  [id, user.id, user.role]);
```

Do you know this pattern? In [Databases](topic:databases), the line that writes must also look: `AND cups > 0`. Here, the line that reads must also check. In both cases, the rule and the data are in one line, so nobody can forget the one without the other.

Now guest 1 asks for the two orders:

```bash
curl -b guest1.txt http://localhost:3000/orders/1
curl -b guest1.txt http://localhost:3000/orders/2
```

```text Output
{"id":1,"drink":"latte","cents":350,"note":null}
{"error":"No such order"}
```

With `-b`, curl sends the cookies from a file, like a browser does.

::: closed Try it in 15 minutes
You need Docker, [Node.js](term:node-js) 24.7 or newer, and curl 7.82 or newer.

**1. Start the database.** This is the one from the lesson about databases:

```bash
docker run -d --name orders-db \
  -e POSTGRES_PASSWORD=only-on-my-laptop \
  -v orders-data:/var/lib/postgresql \
  -p 127.0.0.1:5432:5432 postgres:19
```

**2. Make the project:**

```bash
mkdir order-service-login
cd order-service-login
npm init -y
npm pkg set type=module
npm install express pg
```

Save these two files. The first one says where the database is:

```text .env
PGHOST=localhost
PGUSER=postgres
PGPASSWORD=only-on-my-laptop
```

```sql schema.sql
CREATE TABLE drinks (
  name  text PRIMARY KEY,
  cents integer NOT NULL CHECK (cents > 0),
  cups  integer NOT NULL CHECK (cups >= 0)
);

CREATE TABLE users (
  id       integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name     text NOT NULL UNIQUE,
  role     text NOT NULL CHECK (role IN ('guest', 'staff', 'owner')),
  password text NOT NULL
);

CREATE TABLE sessions (
  hash    text PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  until   timestamptz NOT NULL DEFAULT now() + interval '12 hours'
);

CREATE TABLE orders (
  id      integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  drink   text NOT NULL REFERENCES drinks (name),
  cents   integer NOT NULL CHECK (cents > 0),
  at      timestamptz NOT NULL DEFAULT now(),
  note    text,
  user_id integer REFERENCES users (id)
);

INSERT INTO drinks (name, cents, cups) VALUES
  ('espresso', 220, 200), ('cappuccino', 320, 200),
  ('latte', 350, 200), ('tea', 280, 200);
```

**3. Save the service.** `database.js` is the same as before. `login.js` has everything about the first question, and `server.js` has the other two:

```js database.js
import { Pool } from 'pg';

// At most 10 open connections. The address and the password come from .env
const pool = new Pool();

// A lost connection must not stop the service
const note = (error) => console.error(error.message);
pool.on('error', note);
pool.on('connect', (connection) => connection.on('error', note));

export const query = (sql, values) => pool.query(sql, values);

// All lines of a transaction need the same connection
export async function inOneTransaction(work) {
  const connection = await pool.connect();
  try {
    await connection.query('BEGIN');
    const result = await work(connection);
    await connection.query('COMMIT');
    return result;
  } catch (error) {
    await connection.query('ROLLBACK').catch(note);
    throw error;
  } finally {
    connection.release();
  }
}
```

```js login.js
import { argon2, createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { query } from './database.js';

const argon2id = promisify(argon2);

// Slow on purpose: 19 MiB of memory and two rounds
const slowHash = (password, salt) => argon2id('argon2id', {
  message: String(password), nonce: salt,
  memory: 19456, passes: 2, parallelism: 1, tagLength: 32,
});

// What stands in the table: the salt, and the hash of both
export async function protect(password) {
  const salt = randomBytes(16);
  const hash = await slowHash(password, salt);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

async function fits(password, saved) {
  const [salt, hash] = saved.split(':').map((part) => Buffer.from(part, 'hex'));
  return timingSafeEqual(await slowHash(password, salt), hash);
}

const fastHash = (number) => createHash('sha256').update(number).digest('hex');
const nobody = await protect(randomBytes(16));

// A name that does not exist needs as much time as a wrong password
export async function logIn(name, password) {
  const { rows: [user] } = await query('SELECT id, password FROM users WHERE name = $1', [name]);
  const isRight = await fits(password, user?.password ?? nobody);
  if (!user || !isRight) return undefined;
  const number = randomBytes(32).toString('base64url');
  await query('INSERT INTO sessions (hash, user_id) VALUES ($1, $2)', [fastHash(number), user.id]);
  return number;
}

const numberIn = (request) => /(?:^|; )session=([^;]+)/.exec(request.get('Cookie') ?? '')?.[1] ?? '';

export async function whoIs(request) {
  const { rows: [user] } = await query(
    `SELECT users.id, users.role FROM sessions JOIN users ON users.id = user_id
     WHERE hash = $1 AND until > now()`, [fastHash(numberIn(request))]);
  return user ?? { role: 'nobody' };
}

export const logOut = (request) => query('DELETE FROM sessions WHERE hash = $1', [fastHash(numberIn(request))]);
```

```js server.js
import express from 'express';
import { inOneTransaction, query } from './database.js';
import { logIn, logOut, whoIs } from './login.js';

const app = express();
app.use(express.json());

// --- The two questions ---

export const routes = [];
const EVERYBODY = ['nobody', 'guest', 'staff', 'owner'];

// Every path says who may use it. Without this list, the service does not start
function route(method, path, may, work) {
  if (!Array.isArray(may)) throw new Error(`Who may use ${method} ${path}?`);
  routes.push({ method, path });
  app[method.toLowerCase()](path, async (request, response) => {
    const user = await whoIs(request);
    if (may.includes(user.role)) return work(request, response, user);
    if (user.role === 'nobody') return response.status(401).json({ error: 'Please log in' });
    response.status(403).json({ error: 'Not for your role' });
  });
}

// The role cannot say whose order it is. So this line needs the user too
async function orderFor(user, id) {
  if (!/^\d{1,9}$/.test(id)) return undefined;
  const { rows } = await query(
    `SELECT id, drink, cents, note FROM orders
     WHERE id = $1 AND (user_id = $2 OR $3 IN ('staff', 'owner'))`, [id, user.id, user.role]);
  return rows[0];
}

// --- What each path does ---

async function enter(request, response) {
  const number = await logIn(request.body?.name, request.body?.password);
  if (!number) return response.status(401).json({ error: 'Wrong name or password' });
  response.cookie('session', number, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 12 * 60 * 60 * 1000 });
  response.status(204).end();
}

async function leave(request, response) {
  await logOut(request);
  response.clearCookie('session').status(204).end();
}

async function takeOrder(request, response, user) {
  const { drink, note } = request.body;
  const order = await inOneTransaction(async (connection) => {
    const taken = await connection.query(
      `UPDATE drinks SET cups = cups - 1
       WHERE name = $1 AND cups > 0
       RETURNING cents`, [drink]);
    if (taken.rowCount === 0) return undefined;
    const saved = await connection.query(
      `INSERT INTO orders (drink, cents, note, user_id) VALUES ($1, $2, $3, $4)
       RETURNING id, drink, cents, note`, [drink, taken.rows[0].cents, note, user.id]);
    return saved.rows[0];
  });
  if (!order) return response.status(409).json({ error: 'Sold out today' });
  response.status(201).json(order);
}

async function allOrders(request, response) {
  const { rows } = await query('SELECT id, drink, cents, note FROM orders ORDER BY id');
  response.json(rows);
}

async function oneOrder(request, response, user) {
  const order = await orderFor(user, request.params.id);
  if (!order) return response.status(404).json({ error: 'No such order' });
  response.json(order);
}

async function revenue(request, response) {
  const { rows } = await query('SELECT sum(cents)::int AS cents FROM orders WHERE at >= current_date');
  response.json(rows[0]);
}

// --- Who may do what ---

route('POST', '/login',      EVERYBODY,                   enter);
route('POST', '/logout',     EVERYBODY,                   leave);
route('POST', '/orders',     EVERYBODY,                   takeOrder);
route('GET',  '/orders',     ['staff', 'owner'],          allOrders);
route('GET',  '/orders/:id', ['guest', 'staff', 'owner'], oneOrder);
route('GET',  '/revenue',    ['owner'],                   revenue);

app.listen(3000, (error) => {
  if (error) throw error;
  console.log('Order service listens on port 3000');
});
```

**4. Make four users.** Save this as `users.js`. All of them have the same password here, which is only fine on your own computer:

```js users.js
import { query } from './database.js';
import { protect } from './login.js';

const users = { guest1: 'guest', guest2: 'guest', kitchen: 'staff', owner: 'owner' };
for (const [name, role] of Object.entries(users)) {
  const password = await protect('only-on-my-laptop');
  await query('INSERT INTO users (name, role, password) VALUES ($1, $2, $3)', [name, role, password]);
}
process.exit();
```

```bash
docker exec -i orders-db psql -U postgres < schema.sql
node --env-file=.env users.js
node --env-file=.env server.js
```

**5. Log in.** Open a second window in the same folder. This logs in all four, and keeps each cookie in its own file:

```bash
for name in guest1 guest2 kitchen owner; do
  curl -c $name.txt http://localhost:3000/login \
    --json "{\"name\":\"$name\",\"password\":\"only-on-my-laptop\"}"
done
```

Then both guests order something:

```bash
curl -b guest1.txt http://localhost:3000/orders \
  --json '{"drink":"latte"}'
curl -b guest2.txt http://localhost:3000/orders \
  --json '{"drink":"tea","note":"No milk, I am allergic"}'
```

**6. Change the number.** Send the two requests from above. Then try `/orders` and `/revenue` with each of the four files, and once without `-b`. Guess the number first. With `curl -i`, you see it in the first line.

**7. Steal a cookie.** `cat guest2.txt` shows the number at the end of the last line. Send it by hand, as a stranger would do:

```bash
curl -H 'Cookie: session=PUT-THE-NUMBER-HERE' \
  http://localhost:3000/orders/2
```

Now delete all rows of guest 2, and send it again:

```bash
docker exec orders-db psql -U postgres \
  -c "DELETE FROM sessions WHERE user_id = 2"
```

**8. Forget a question.** Add this path to `server.js`, above `app.listen`. It looks fine, doesn't it?

```js server.js
route('GET', '/orders/:id/receipt', ['guest', 'staff', 'owner'], async (request, response) => {
  const { rows } = await query('SELECT drink, cents FROM orders WHERE id = $1', [request.params.id]);
  response.json(rows[0]);
});
```

Save this test. It starts the service by itself, so stop yours first with `Ctrl+C`:

```js access.test.js
import assert from 'node:assert';
import { test } from 'node:test';
import { routes } from './server.js';

const shop = 'http://localhost:3000';
const post = (path, body, cookie = '') => fetch(shop + path, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Cookie: cookie },
  body: JSON.stringify(body),
});

async function cookieOf(name) {
  const answer = await post('/login', { name, password: 'only-on-my-laptop' });
  return answer.headers.getSetCookie()[0].split(';')[0];
}

const guest1 = await cookieOf('guest1');
const answer = await post('/orders', { drink: 'tea' }, await cookieOf('guest2'));
const { id } = await answer.json();

for (const { method, path } of routes.filter((route) => route.path.includes(':id'))) {
  test(`${method} ${path}: guest 1 gets no order of guest 2`, async () => {
    const answer = await fetch(shop + path.replace(':id', id), { method, headers: { Cookie: guest1 } });
    assert.equal(answer.status, 404);
  });
}
```

```bash
node --env-file=.env --test --test-force-exit
```

Repair the path, until both tests are green. `orderFor` is there already. Then take the list `['guest', 'staff', 'owner']` out of it, and start the service. What happens?

**9. Clean up.** This deletes the container, its data and the folder:

```bash
docker rm -f orders-db
docker volume rm orders-data
docker image rm postgres:19
cd ..
rm -r order-service-login
```
:::

## Common mistakes

### We took the button away, and the guest still gets the revenue

You see: No guest has the button "Revenue" on the page. But `GET /revenue` with the cookie of a guest gives `{"cents":850}`.
Why: The page runs on the device of the guest. Hiding a button changes the page, and not the service.
Fix: Ask the question in the service. The page may hide the button too, but only to be nice.

### A guest orders in the name of another guest

You see: Order 4 belongs to guest 2, who was not in the shop today.
Why: The service took the user from the data: `{"drink":"tea","user_id":2}`. Everybody can write any number there.
Fix: What comes with a request is what somebody says. Take the user only from the session, and never from the body or the address.

### A stranger knows who our guests are

You see: Hundreds of wrong logins in the log. The text is always `Wrong name or password`, but some answers take 27 ms, and others 2 ms.
Why: For a name that does not exist, the service stops at once. Only for a real name does it calculate the slow hash. So the time says what the text hides.
Fix: Calculate the hash each time, also for a name that is not there. Then both take 24 ms.

### We have only hashes, and the thief has the passwords

You see: Somebody stole a copy of the table `users`. A day later, strangers log in with the right passwords.
Why: The hash was SHA-256, which is made to be fast. One core of our computer tries 3 million passwords per second with it.
Fix: Take a hash that is slow on purpose, like Argon2id. The same core tries 52 per second. And with a salt, a random value for each user, the thief must begin again for every row.

## Think like a senior

### A forgotten question makes no noise

Next week, a colleague adds a receipt: `GET /orders/:id/receipt`. The path has the right roles, and it works. But its SQL says only `WHERE id = $1`. This is what we see:

```text requests.log
14:31 GET /orders/2/receipt 200 3ms
```

Forget a bracket, and the service does not start. Forget this question, and everything works, even better than it should. No error, no red test, and no guest complains. OWASP collects the holes of real web apps. In its list of 2025, this kind is number 1, and every app that was tested had it in some form.

The database cannot help us either. For it, every request comes from one user, `order_service`, and this one must be able to read all orders.

So do not try to remember it. **Build the service so that forgetting is loud:**

1. **No rule, no start.** The function `route` needs the list of roles. Without it, the service stops at the start, with `Error: Who may use GET /orders/:id/receipt?`
2. **One way to an order.** Only the function `orderFor(user, id)` reads a single order. Whoever calls it must say for whom.
3. **A test that finds new paths by itself.** All rules are in one list, so the test walks through this list. For each path with an `:id`, guest 1 asks for an order of guest 2:

```text Output, a bit shorter
✔ GET /orders/:id: guest 1 gets no order of guest 2
✖ GET /orders/:id/receipt: guest 1 gets no order of guest 2
  200 == 404
```

Nobody wrote a test for the receipt. It was red on the first day.

### The six questions

1. Each login takes 19 ms of work and 19 MiB of memory, on purpose. And somebody must help every guest who forgot a password.
2. When nobody needs to know who it is. The menu and a normal order stay open. The safest password is the one that we never asked for.
3. The table `sessions`: without the database, nobody is logged in. Count the 401 and 403 of each hour. And many 404 from one guest mean that somebody tries all the numbers.
4. Empty the table `sessions`, and everybody must log in again. But what a stranger has read, nobody can take back.
5. The number in the cookie is as good as a password, until it ends. So it never goes into a log or an address, and it travels only over HTTPS.
6. Every program that asked without a login until today: the kitchen screen, the monthly report and the script of the owner.

## You and the agent

### What the agent can do

It writes a login in minutes, and most of it is right. But it does not know your rules, and a missing one makes no error. So give it the table, and ask for requests that must fail:

```prompt A task for the agent
Our order service answers everybody. Add a login and rules, with Node.js 26, Express 5 and PostgreSQL 19.
Who may do what:
- POST /orders: everybody, also without a login.
- GET /orders/:id: the guest who ordered it, staff and owner.
- GET /orders: staff and owner. GET /revenue: only the owner.
Limits:
- Every path names its roles in one list. A path without roles stops the start of the service.
- Whose order it is, the SQL checks. Answer 404 when it belongs to somebody else.
- The user comes only from the session, never from the body or the address.
- Passwords: Argon2id with a salt. In the table sessions stands only the hash of the number.
- A new password deletes all sessions of this user. At most 10 wrong logins per minute for one name.
Then prove it: send every path as nobody, guest 1, guest 2, staff and owner. Show me one table with all numbers.
```

### What you decide

- Who may do what. This is the table of your shop, and no package can know it.
- Who needs an account at all. Each login costs you guests, and each account is data that somebody can steal.
- Your own login, or the one of another company. With the second one, you keep no passwords. But when it is down, nobody gets in.
- How long a session lives. Twelve hours are good for the kitchen. For the revenue, one hour may be better.

### What you check before you accept it

1. **The request that must fail.** Ask for order 2 as guest 1. That your own order works proves nothing.
2. **Every path without a cookie.** The ones that answer with 200 must be exactly those that you want open.
3. **The logout.** Copy the cookie, log out, and send the copy with curl. It must be a 401.
4. **The role.** Take a role away while this user is logged in. The next request must be a 403.

## How it connects

### Learn first

- [Databases](topic:databases): The users, the sessions and the owner of each order are rows there, and the SQL checks them.

### Comes after

- [JWT](topic:jwt): It carries the answer to the first question in a signed text, so nobody must look into a table.

## Take it with you

- Two questions: who are you, and may you do this? A login answers only the first one.
- A role is not enough. For each single thing, the SQL must also ask: is it yours?
- A forgotten question makes no error. So build it in a way that the service does not start without a rule, and test the request that must fail.

### Sources

- [Broken Access Control](https://owasp.org/Top10/2025/A01_2025-Broken_Access_Control/), OWASP Top 10, 2025
- [Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html), OWASP
- [Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), OWASP
- [Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), OWASP
- [Using HTTP cookies](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies), MDN

All commands ran with Node.js 26.15, Express 5.3, pg 8.23, PostgreSQL 19.0, curl 8.5 and Docker 29.10 on Linux.

## Two questions

### Understand

Somebody from the kitchen changes to another shop. At 12:00, the owner changes the role of this user from `staff` to `guest`. The tablet at home is still logged in, and at 12:01 it asks for `GET /orders`. Then it asks for order 7, which this user ordered last week. What comes back each time, and which question decides it? And what would be different if the service wrote the role into the session at the login?

::: answer
The cookie is fine, because its row is still there. So the first question gets the same answer as before: this is user 3.

But `whoIs` reads the role from the table `users` at every request, and there it says `guest` now. So `GET /orders` is a 403. Order 7 still comes back, because its row has the id of this user.

If the role were in the session, it would be the one from this morning. Then the tablet could read all orders until the session ends, up to twelve hours later.

**The nuance:** each copy of an answer can get old. We pay 0.2 ms at every request, and for that, a change counts at once. Without the look into the table, we would be faster, and always a bit behind.
:::

### Decide

You want to close `GET /orders` for strangers, and you want to do it tonight. The log of today shows who asks for it: only the kitchen screen. Our service knows guests and the owner, but there is no role for the staff yet, and building it takes until tomorrow evening. A colleague says: "Let the tablet in the kitchen log in as the owner. Then we can close it in ten minutes." Or the orders stay open for one more day, and we do it right. What do you do first, what do you do next, and why?

::: answer
First I compare the two holes. Tonight, every stranger can read the notes, and some are about the health of our guests. With the other way, a few people in our own kitchen could see the revenue. The second hole is much smaller, so I close the first one tonight, with the owner on the tablet.

But I also write down the end of it, with a day. Tomorrow evening, the kitchen gets its own user with the role `staff`. Then the owner gets a new password, and I delete all sessions of the owner. If I skip this, the quick way stays forever. Then nobody can take the tablet away without locking out the owner, and the log calls everything "owner".

**The nuance:** the log of one day shows only who asks every day. The monthly report also needs `GET /orders`, and it would fail on the first night of the next month. The picture from [Architecture in one picture](topic:architecture) has this arrow. So I look there too, and search in the log of a whole month.
:::
