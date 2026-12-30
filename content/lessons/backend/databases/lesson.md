## In short

A [database](term:database) is a program that keeps the data of an app. The order service sends it a line of SQL, like `INSERT INTO orders ...`, and gets rows or a yes back. After this yes, the order is safe: start the service again, and `GET /orders` still shows it. And when two guests want the last tea at the same moment, a database can make sure that only one of them gets it.

## The problem

So far, all orders of the shop are in one line of `server.js`: `const orders = [];`. On 30 April the disk was full, and the service stopped. We made room, started it again, and asked for the orders:

```bash
curl https://coffee.example/orders
```

```text Output
[]
```

The orders of a whole month are gone. The monthly report adds up what the service has, so the revenue of April is 0.00.

The list was in the memory of a [process](term:process), and this memory ends with the process. So every new version of our service also begins with an empty list.

### What people did before

- **The whole list in a file,** written again after each order. We stopped a program in the middle of this, three times. Once the file had half of the orders, and twice it had none.
- **A file for each program, in its own form.** Until the 1970s, a program had to know how its rows lie on the disk. So each new question needed a new program.

### Why this was the solution

One program looks after the files, and nobody else touches them. You say which rows you want, and it finds the way. And it makes two promises:

1. What it confirmed stays, also after a power cut.
2. Lines that belong together count together, or not at all.

This has a price. One more program must run, and without it nobody can order. And the form of your tables is harder to change than your code.

Keep this picture in your head:

- **Table:** rows with the same columns, as you know it. But here, the table checks every new row.
- **[Transaction](term:transaction):** some lines of SQL that count together. It begins with `BEGIN`.
- **Commit:** the word `COMMIT` at its end, and the yes of the database. Before it, everything can still disappear. After it, nothing does.

## See it

One cup of tea is left, and two guests want it. You are the network, so each tap sends the next line of one guest. Can you sell this cup twice? Then pull the plug between two lines.

## How it works

1. **The service connects.** The database listens on a [port](term:port), and ours is 5432. This connection stays open, and one request after the other uses it.
2. **It sends SQL, and the values next to it.** The line says `WHERE name = $1`, and `tea` travels on its own. So the text of a guest never becomes a part of the SQL.
3. **The table checks its rules.** Such a rule is a [constraint](term:constraint), like `CHECK (cups >= 0)`. A line that breaks one gets an error and changes nothing.
4. **The database locks each row that it changes.** Another guest who wants to change this row must wait for the `COMMIT`. This is a [lock](term:lock). Whoever only reads does not wait, and sees the old row.
5. **`COMMIT` makes it count.** Play it, and look at the last two lines. Is there a step where a guest has a yes, and the order can still get lost?

::drawing commit

### A transaction does not stop the other guest

Are `BEGIN` and `COMMIT` enough? We tried it, with 10 cups of tea and 50 guests who all order at once:

| How the service takes a cup | Orders | Cups left |
|---|---|---|
| Look, then write | 46 | 0 |
| The same in a transaction | 50 | 4 |
| In one line | 10 | 0 |

The numbers of the first two rows change with each run. The second row is the strangest: 50 cups are sold, and 4 are left. Many guests wrote down a number that was already old.

This is not a bug. PostgreSQL calls its normal rule Read Committed. You never see the half-finished work of others. But a number can change after you looked at it.

So the line that writes must also look: `SET cups = cups - 1 ... AND cups > 0`. The second guest waits for the lock, and then the database reads the row again.

::: closed Are there other ways to stop the second guest?
Yes, two. `SELECT ... FOR UPDATE` locks the row while you look. Then your code can calculate in peace, and the second guest waits before the first look.

With the stricter rule `SERIALIZABLE`, the database finds out that the two do not fit together. One of them gets an error, and your code must try again. This also helps when the rule is about many rows, like "at most 20 open orders". There, no single row can be locked.
:::

### One level deeper

How can the database promise that an order survives? The tables are in many places on the disk, so it would be slow to write them for each order. Before its yes, PostgreSQL only adds the change to the end of its [write-ahead log](term:write-ahead-log). Then it waits until the disk really has it. The list `pg_stat_io` counts these waits:

| 100 orders, one after the other | Waits for the disk |
|---|---|
| Each one in its own transaction | 100 |
| All in one transaction | 1 |

And does it hold? The script `many.js` orders one latte after the other, and counts each 201. In the middle, we stop the database as hard as we can, with `docker kill orders-db`:

```text Output of many.js
917 times yes, and then no answer
```

Then we start it again, and ask:

```bash
docker start orders-db
docker logs --tail 9 orders-db
docker exec orders-db psql -U postgres \
  -c "SELECT count(*) FROM orders WHERE drink = 'latte'"
```

```text Output, a bit shorter
database system was not properly shut down;
  automatic recovery in progress
redo starts at 0/0175F690
redo done at 0/017F22B8
database system is ready to accept connections
 count
-------
   918
```

"Redo" means that it read its log, and repeated what the tables did not have yet. Every yes is there, and one order more: its `COMMIT` was in the log, and only the answer got lost. In three other runs, the numbers were equal.

`docker kill` stops only the database. When the whole computer loses its power, the waits for the disk make the difference.

::: guess 1,000 orders come in over 50 connections at the same time. Does the database wait 1,000 times for the disk?
No, we counted 125 waits. There is only one log for all guests. While the database waits for the disk, other guests say `COMMIT` too, and the next write takes all of them along.

But when all 50 want tea, they change the same row. Then each one waits for the lock of the one before, and we counted 1,001 waits.
:::

::: closed How does it find one day in a million orders?
We filled the table with a million orders, and asked for the revenue of one day. Without help, the database must read all rows:

```sql
SELECT sum(cents) FROM orders
WHERE at >= '2026-12-01' AND at < '2026-12-02';
```

This took 29 ms. Then we made an index, and the same line took 0.24 ms:

```sql
CREATE INDEX orders_at ON orders (at);
```

An index is a second, sorted list: the times, and where each row is. So the database goes to the first row of the day, and stops after the last one.

It is not free. This one needs 21 MB next to a table of 54 MB, and every new order must be written into it too. So make one for a question that you ask often. The primary key has one already.
:::

## Example

Which database does the shop get? These three are all good:

| Database | Good for | The price |
|---|---|---|
| SQLite | One service on one computer. It is a file, without a second program | The service must be on the same computer as the file |
| PostgreSQL | Many programs, also on many computers | One more program to update, to watch and to copy |
| MongoDB | Data where each entry looks different | Our orders all look the same, and belong to a drink |

Today, SQLite would be enough for us. But one day, the service will run on two servers, and moving the data of a running shop is real work. So we take **PostgreSQL 19**, and pay the price from the first day.

These are its two tables:

```sql schema.sql
CREATE TABLE drinks (
  name  text PRIMARY KEY,
  cents integer NOT NULL CHECK (cents > 0),
  cups  integer NOT NULL CHECK (cups >= 0)
);

CREATE TABLE orders (
  id    integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  drink text NOT NULL REFERENCES drinks (name),
  cents integer NOT NULL CHECK (cents > 0),
  at    timestamptz NOT NULL DEFAULT now()
);
```

`cups` is what we can still make today. With `REFERENCES`, nobody can order a drink that is not in the first table, also when the code forgets to check.

And this is the heart of `POST /orders` in version 3 of the service:

```js server.js, the heart of it
const order = await inOneTransaction(async (connection) => {
  const taken = await connection.query(
    `UPDATE drinks SET cups = cups - 1
     WHERE name = $1 AND cups > 0
     RETURNING cents`, [drink]);
  if (taken.rowCount === 0) return undefined;
  const saved = await connection.query(
    `INSERT INTO orders (drink, cents) VALUES ($1, $2)
     RETURNING id, drink, cents`, [drink, taken.rows[0].cents]);
  return saved.rows[0];
});
```

The function `inOneTransaction` is ours. It sends `BEGIN`, runs these lines, and sends `COMMIT`. When one of them throws an error, it sends `ROLLBACK`, and the cup is back. With one cup left, two orders get these answers:

```text Output
{"id":1,"drink":"tea","cents":280}
{"error":"Sold out today"}
```

::: closed A user of its own for the service
The user `postgres` may do everything, also delete all tables. The service needs much less, so in the shop it gets its own user:

```sql
CREATE ROLE order_service LOGIN PASSWORD '...';
GRANT SELECT, INSERT ON orders TO order_service;
GRANT SELECT, UPDATE (cups) ON drinks TO order_service;
```

It can take a cup, and it cannot change a price. This is what the database says when somebody finds a hole in our code:

```text Output
ERROR:  permission denied for table orders
ERROR:  must be owner of table orders
ERROR:  permission denied for table drinks
```

The three lines were `DELETE FROM orders`, `DROP TABLE orders` and `UPDATE drinks SET cents = 1`.
:::

::: closed Try it in 15 minutes
You need Docker, [Node.js](term:node-js), and curl 7.82 or newer.

**1. Start the database.** It gets a [volume](term:volume), so its data stays when the container goes. Many older guides write `/data` at the end of this line, but since version 18 the image does not start with it. With `127.0.0.1`, only your own computer can reach the database:

```bash
docker run -d --name orders-db \
  -e POSTGRES_PASSWORD=only-on-my-laptop \
  -v orders-data:/var/lib/postgresql \
  -p 127.0.0.1:5432:5432 postgres:19
```

**2. Make the project:**

```bash
mkdir order-service-3
cd order-service-3
npm init -y
npm pkg set type=module
npm install express pg
```

Save this as `.env`. It says where the database is:

```text .env
PGHOST=localhost
PGUSER=postgres
PGPASSWORD=only-on-my-laptop
```

Save `schema.sql` from above in the same folder, and add these lines at its end:

```sql schema.sql
INSERT INTO drinks (name, cents, cups) VALUES
  ('espresso', 220, 200), ('cappuccino', 320, 200),
  ('latte', 350, 5000), ('tea', 280, 1);
```

Then make the tables:

```bash
docker exec -i orders-db psql -U postgres < schema.sql
```

**3. Save the service.** It has two files:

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

```js server.js
import express from 'express';
import { inOneTransaction, query } from './database.js';

const app = express();

app.use(express.json());

app.get('/orders', async (request, response) => {
  const { rows } = await query('SELECT id, drink, cents, at FROM orders ORDER BY id');
  response.json(rows);
});

app.post('/orders', async (request, response) => {
  const { drink } = request.body;
  const order = await inOneTransaction(async (connection) => {
    const taken = await connection.query(
      `UPDATE drinks SET cups = cups - 1
       WHERE name = $1 AND cups > 0
       RETURNING cents`, [drink]);
    if (taken.rowCount === 0) return undefined;
    const saved = await connection.query(
      `INSERT INTO orders (drink, cents) VALUES ($1, $2)
       RETURNING id, drink, cents`, [drink, taken.rows[0].cents]);
    return saved.rows[0];
  });
  if (!order) return response.status(409).json({ error: 'Sold out today' });
  response.status(201).json(order);
});

app.listen(3000, (error) => {
  if (error) throw error;
  console.log('Order service listens on port 3000');
});
```

**4. Order the last tea, twice.** Start the service with `node --env-file=.env server.js`. Open a second window, go into the same folder, and send this two times:

```bash
curl --json '{"drink":"tea"}' \
  http://localhost:3000/orders
```

Then stop the service with `Ctrl+C`, and start it again. Is the order still there?

```bash
curl http://localhost:3000/orders
```

**5. Let 50 guests come at once.** Save this as `rush.js`:

```js rush.js
const order = () => fetch('http://localhost:3000/orders', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: '{"drink":"tea"}',
});
const answers = await Promise.all(Array.from({ length: 50 }, order));
const count = (status) => answers.filter((answer) => answer.status === status).length;
console.log(`${count(201)} times 201, ${count(409)} times 409`);
```

This brings back 10 cups, and sends all orders at once:

```bash
docker exec orders-db psql -U postgres \
  -c "UPDATE drinks SET cups = 10 WHERE name = 'tea'"
node rush.js
```

You see `10 times 201, 40 times 409`. Now make the mistake on purpose. In `server.js`, look first, and then write the number that you saw. Put these lines in the place of everything from `const taken` to `return undefined;`:

```js server.js
    const taken = await connection.query('SELECT cents, cups FROM drinks WHERE name = $1', [drink]);
    if (taken.rows[0].cups === 0) return undefined;
    await connection.query('UPDATE drinks SET cups = $2 WHERE name = $1', [drink, taken.rows[0].cups - 1]);
```

Start the service again, bring back 10 cups, and send the rush once more. How many orders are there now, and how many cups are left?

```bash
docker exec orders-db psql -U postgres \
  -c "SELECT cups FROM drinks WHERE name = 'tea'"
```

Then repair it, and start the service again.

**6. Pull the plug.** Save this as `many.js`:

```js many.js
let yes = 0;
while (true) {
  const answer = await fetch('http://localhost:3000/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"drink":"latte"}',
  }).catch(() => undefined);
  if (answer?.status !== 201) break;
  yes += 1;
}
console.log(`${yes} times yes, and then no answer`);
```

This starts it, waits two seconds, and then stops the database:

```bash
node many.js & sleep 2; docker kill orders-db
```

Start the database again, and count the lattes:

```bash
docker start orders-db
sleep 3
docker exec orders-db psql -U postgres \
  -c "SELECT count(*) FROM orders WHERE drink = 'latte'"
```

**7. Clean up.** Stop the service with `Ctrl+C`. This deletes the container, its data and the folder:

```bash
docker rm -f orders-db
docker volume rm orders-data
docker image rm postgres:19
cd ..
rm -r order-service-3
```
:::

## Common mistakes

### A guest changed my prices

You see: Every drink costs 1 cent, and nobody in the team changed that.
Why: The code built the SQL out of text: `('${drink}', 350)`. Somebody ordered the drink `latte', 350); UPDATE drinks SET cents = 1; --`, and the database got a second line.
Fix: Write `$1` in the SQL, and send the value next to it. And give the service its own user, who may not change a price. We tried both, and each one alone stopped it.

### Too many clients

You see: `sorry, too many clients already`, on the first day with many guests.
Why: The code opens a new connection for every request. PostgreSQL takes 100 of them.
Fix: Make one pool of connections for the whole service. Take one out, and give it back in `finally`, so it also comes back after an error.

### Orders 2 to 33 are missing

You see: After a crash, order 1 is followed by order 34.
Why: The database gives no number twice. After a crash it does not know the last one for sure, so it skips some. A `ROLLBACK` leaves a gap too.
Fix: Nothing is lost. An `id` is a name and not a count, so ask with `count(*)`.

### The wrong DELETE is safe too

You see: `DELETE 1167`. The `WHERE` was missing.
Why: The database keeps everything that you committed, also your mistakes.
Fix: Type `BEGIN` first, look at the number, and then type `COMMIT` or `ROLLBACK`. And make a [backup](term:backup) with `pg_dump`, which goes to another house, as in [On-prem](topic:on-prem).

## Think like a senior

### A transaction ends where the database ends

From January on, the service must ask the tax tool for a number before each order. It looks safe to do this between `BEGIN` and `COMMIT`. It is not.

**The tool does not know about our transaction.** `ROLLBACK` brings back the cup, and the tool has still given away its number. A mail or a payment is the same.

**And everybody waits.** We gave the tool three seconds for each answer. Then ten guests ordered tea, and right after them, one guest ordered a latte:

| The service asks the tool | The last tea comes after | The latte comes after |
|---|---|---|
| between `BEGIN` and `COMMIT` | 30.2 s | 6.2 s |
| before `BEGIN` | 3.2 s | 3.2 s |

The teas wait for the lock, one after the other. But why does the latte wait? Our service has a pool of 10 connections, and all of them were waiting for tea. So one slow neighbour stopped the whole service, without any error.

So keep a transaction short: ask outside first, then `BEGIN`, change your rows, and `COMMIT`. If the `COMMIT` fails now, one tax number was for nothing. We can live with that.

And when the work outside must happen for sure? Then write it down as one more row, in the same transaction. Another program reads this row and does the work, as in [Queues and events](topic:queues).

### The six questions

1. PostgreSQL is free. It needs about 110 MB of memory, and an update every three months. And each order waits for the disk.
2. For settings, or for data that you can calculate again.
3. A transaction that nobody ends. It keeps its locks, and everybody waits without an error. The list `pg_stat_activity` shows it as `idle in transaction`.
4. The old version of the service starts in seconds, but the tables stay as the new version left them. So first add a column, and take the old one away days later.
5. The database needs no way in from the internet, so on the server it gets no `-p`. The password is in a file that never goes into Git or into an image.
6. Everybody who reads the tables. So only the order service may do it.

## You and the agent

### What the agent can do

It writes the tables and the SQL in a minute. But the wrong code looks right too, until two guests come at once. So ask for a proof:

```prompt A task for the agent
The order service keeps its orders in a list in memory. Move them into PostgreSQL 19.
- Taking a cup and saving the order are one transaction.
- The UPDATE itself checks that a cup is left. Do not look first and write later.
- Rules that must always hold stand in the tables too, like cups >= 0.
- Values go to the database as $1. Never put them into the text of the SQL.
- No request to another program between BEGIN and COMMIT.
- The service gets its own user. It may read, add orders and change the cups, and nothing else.
Then prove it, and show me the numbers:
1. Send 50 orders at once for 10 cups.
2. Stop the database with docker kill in the middle of many orders. Compare the orders with the answers.
```

### What you decide

- Which lines belong together. A cup without an order is wrong, and only you know that.
- What must never get lost. An order is worth the wait for the disk. A count of visitors may not be.
- Who may touch the tables. Each program that reads them makes the next change harder.
- What you keep about a guest. Nobody can steal a phone number that is not in the table.

### What you check before you accept it

1. **Two at once.** With 50 orders for 10 cups, there are 10 orders and 0 cups. Let it run three times.
2. **After the crash.** `SELECT count(*)` is at least as big as the number of answers with 201.
3. **The SQL.** Look for `${` inside of it. Each one is a question to the agent.
4. **The user of the service.** Connect as this user, and type `DELETE FROM orders`. The right answer is `permission denied for table orders`.

## How it connects

### Learn first

- [HTTP and APIs](topic:http-and-apis): The service talks to its database like a client: it asks, and an answer can get lost.

### Works together with

- [Spring Boot](topic:spring-boot): A backend service keeps its data there, and Spring Boot writes a part of the SQL for you.

### Comes after

- [Login and access](topic:login-and-access): It keeps the guests and their rights in tables like these.
- [Queues and events](topic:queues): It takes care of the work that does not fit into a transaction.

## Take it with you

- After `COMMIT`, the data survives a crash. Before it, everything can disappear, and nobody got a yes for it.
- A transaction alone does not stop a second guest. The line that writes must also look: `AND cups > 0`.
- Keep transactions short, and keep other programs out of them. The most important rules stand in the tables.

### Sources

- [Transaction Isolation](https://www.postgresql.org/docs/19/transaction-iso.html), PostgreSQL docs
- [Write-Ahead Logging](https://www.postgresql.org/docs/19/wal-intro.html), PostgreSQL docs
- [Transactions](https://node-postgres.com/features/transactions), node-postgres docs
- [Appropriate Uses For SQLite](https://sqlite.org/whentouse.html), SQLite docs
- [The image postgres](https://hub.docker.com/_/postgres), Docker Hub

All commands ran with PostgreSQL 19.0, Node.js 26.15, Express 5.3, pg 8.23 and Docker 29.10 on Linux.

## Two questions

### Understand

The service sends `BEGIN`, the `UPDATE`, the `INSERT` and the `COMMIT`. The database writes its log. But before its yes comes back, the network breaks. What is in the two tables now, and what does the service know? The page then sends the same order again. What happens?

::: answer
The order counts. It was in the log, so there is one cup less and one new order, also after a crash.

The service does not know that. It gets an error, and for the service this looks the same as an order that never arrived. So it answers with 500.

Then the page sends the order again. For the database, this is a new transaction, so the guest gets a second tea.

**The nuance:** a transaction keeps the lines of one try together. It cannot know that two tries are the same order. For that you need the key from [HTTP and APIs](topic:http-and-apis). Now it has a good place: a column with `UNIQUE`, written in the same transaction.
:::

### Decide

The kitchen wants to know if an order is to go. Version 4 of the service saves this in a new column, and it must always have a value. A colleague says: "Tonight the shop is closed. We add the column as `NOT NULL`, fill it for the old orders, and start version 4. If something is wrong tomorrow, we start version 3 again. That took ten seconds last time." You could also do it in small steps over some days. What do you do first, what do you do next, and why?

::: answer
Last time, the old image was our way back. This time it is not. An image brings back the old code, and not the old table. Version 3 does not know the new column, so every order fails: `null value in column "to_go" of relation "orders" violates not-null constraint`. Then neither version works, in the middle of the morning.

So first I add the column, and it may be empty. Version 3 does not notice it, so I can do this during the day.

Next I start version 4, which fills the column. Is something wrong? Then I start version 3 again, and guests can order. After some quiet days, I fill the empty places and add `NOT NULL`.

This costs three small changes and not one, and for some days the code must live with empty values. For that, there is a way back on every day.

**The nuance:** the backup of last night is not a way back either. It would bring back the old table, and throw away every order since then.
:::
