## In short

The [architecture](term:architecture) of an app is its parts, and who needs whom. In a picture, each box is something that runs or keeps data, and each arrow begins at the part that asks: `kitchen screen → order service`. When a part is gone, you go back along the arrows, and you know who notices it. You have seen such a picture at the end of every lesson here, and now you learn to read it and to draw your own.

## The problem

A colleague cleans up the order service. `GET /orders` gives all orders, but the menu page only sends `POST /orders`. Does the kitchen still use the first one? A search in the folder of the service finds nothing:

```bash
grep -ri kitchen order-service
```

So the colleague deletes these lines. The next morning, the log looks like this:

```text requests.log
08:02 POST /orders 201 14ms
08:02 GET /orders 404 1ms
08:02 GET /orders 404 1ms
08:02 GET /orders 404 1ms
08:02 POST /orders 201 1ms
```

The guests order, and each of them gets a 201. But the kitchen screen asks with `GET /orders`, again and again, so it stays empty. Nobody makes a latte. And next month, the monthly report will fail too.

The colleague did look. But the code of a part shows only what this part needs. **It never shows who needs this part.**

### What people did before

- **One picture with everything.** Servers, files and tables, with lines between them. No line says what it means, so only the one who drew it can read it.
- **A language with many rules,** like UML. Every shape has an exact meaning. But few people learned all of them, and many teams stopped drawing.
- **No picture.** "The code is the truth." But the truth is in five folders, and nobody reads them all before a small change.

### Why this was the solution

The [C4 model](term:c4-model) has few rules, and one question for each picture. It has four levels, and each one opens a box of the level above, like a map when you zoom in. Its own website says that the first two are enough for most teams.

This has a price. The picture leaves out nearly everything, and it gets old with every change. So keep it small, and keep it next to the code.

Keep this picture in your head:

- **Box:** a program that runs, or a place that keeps data. A file or a function is not a box.
- **Arrow:** "needs". It begins at the part that asks, and it has words that say what for.
- **Border:** what is inside belongs to us. Outside are the people, and the systems that we cannot change.

## See it

This picture stands in "How it connects" of every lesson. Here you can tap on a part to take it away. One part stops almost everything, and others can be gone for a day without one unhappy guest. Which ones?

## How it works

The picture above shows two ways, and its arrows show what moves. The left way works for every order. The right one works only when you change something, so you miss it on the day when the left one breaks.

For your own app, begin with the left way. From here on, an arrow means "needs". Zoom in, and look at what each level leaves out:

::drawing levels

1. **Level 1 is the context.** Your app is one box. Around it are the people who use it, and the systems of others. The tax tool runs on our server, but we cannot change it. So it stands outside.
2. **Level 2 opens the box.** Everything that must run gets its own box, and so does every place with data. C4 calls such a box a container. This is not a Docker container: the menu page is one too, and `docker ps` never shows it.
3. **An arrow begins at the part that asks.** The kitchen screen asks for the orders, so the arrow begins there. C4 also allows arrows that follow the data. Choose one of the two, and write it under the picture.
4. **Every arrow has words.** "Uses" says nothing. "Asks for all orders, again and again" says what the two parts must agree on.
5. **Then you stop.** Level 3 shows the inside of one program, and level 4 its code. Both change every week, so let an agent draw them when you need them. Are there more than about ten boxes on level 2? Then cut the picture.

### Three questions for each arrow

Designs break where two parts meet. So ask the same three questions each time, here for "Kitchen screen → Order service":

| Ask | The answer in our app |
|---|---|
| What if no answer comes? | The screen must say "no connection". An empty list would mean that there is nothing to do |
| What if the request comes twice? | Nothing happens, because a `GET` only reads |
| What does one side believe without a check? | The service answers everybody. So a stranger can read all orders too |

The third answer is a hole in our app, and [Login and access](topic:login-and-access) will close it.

### One level deeper

Where do the arrows come from? An arrow is in the code of the part that asks, and often it is an address. So you search in all folders, and not only in one:

```bash
grep -rnoE 'https?://[a-z.]+/[a-z]+' \
  --include='*.js' . | sort
```

```text Output
./kitchen-screen/kitchen.js:1:https://coffee.example/orders
./menu-page/order.js:2:https://coffee.example/orders
./monthly-report/report.js:1:https://coffee.example/orders
./monthly-report/report.js:2:https://taxes.example/months
```

Every line is one arrow, from the part on the left to what it needs on the right. Three arrows end at our service, and in its own folder there is no trace of them.

So a picture is a table with two columns. We add the database, because we plan one:

```text arrows.txt
menu-page > order-service
kitchen-screen > order-service
monthly-report > order-service
monthly-report > tax-tool
order-service > database
```

Who notices it when the database is gone? Only one line has it on the right. But then the service has a problem, and others need the service. So you go back again and again, until nobody new comes. A small program can do that:

```text Output of node who.mjs
menu-page: nobody
order-service: menu-page, kitchen-screen, monthly-report
kitchen-screen: nobody
monthly-report: nobody
tax-tool: monthly-report
database: order-service, menu-page, kitchen-screen, monthly-report
```

::: closed The program who.mjs
It reads `arrows.txt`. The set `notices` grows while the loop goes through it, so each new part gets its turn too.

```js who.mjs
import { readFileSync } from 'node:fs';

const arrows = readFileSync('arrows.txt', 'utf8').trim().split('\n').map((line) => line.split(' > '));

for (const gone of new Set(arrows.flat())) {
  const notices = new Set([gone]);
  for (const part of notices) {
    for (const [who, needs] of arrows) if (needs === part) notices.add(who);
  }
  notices.delete(gone);
  console.log(`${gone}: ${[...notices].join(', ') || 'nobody'}`);
}
```
:::

This is the deeper rule: **trouble goes back along the arrows.** All our programs are in the last line. So the database will be a [single point of failure](term:single-point-of-failure), and we know it before we have one.

::: guess From January on, the service must ask the tax tool for a number before each order. Who notices it now when the tool stops?
Everybody. There is only one new line, `order-service > tax-tool`, and the program answers:

```text Output of node who.mjs, one line
tax-tool: monthly-report, order-service, menu-page, kitchen-screen
```

Before, it was only the report, once a month.

In [VM or container](topic:vm-or-container), we gave this tool a virtual machine of its own, so it cannot read our files or take our memory. That is still right. But a wall does not help somebody who waits for an answer. So one new arrow can make an old decision too weak.
:::

::: simplified
"Notices it" does not mean "stops". Without the service, the menu page still shows the drinks. The picture says who has a problem. What they do then is a part of your design, and [When one part fails](topic:when-a-part-fails) is about that.
:::

## Example

The coffee shop gets a new file next to its code, `architecture.md`. The picture in it is a text in the language [Mermaid](term:mermaid), and GitHub draws it when you open the file:

```text architecture.md, only the picture
flowchart TD
  page["Menu page<br>HTML, on a phone"]
  kitchen["Kitchen screen<br>HTML, on a tablet"]
  report["Monthly report<br>Node.js"]
  service["Order service<br>Node.js, Express"]
  data[("Database<br>not chosen yet")]
  taxes["Tax tool<br>another company"]

  page -->|saves an order| service
  kitchen -->|asks for all orders| service
  report -->|asks once a month| service
  report -->|sends the revenue| taxes
  service -->|keeps the orders| data
```

Now a new arrow is one new line in a change. Whoever reads the change can ask: do we want this?

### Now you: a library

Take a pen, and draw level 1 and level 2 of this app:

- Readers look for a book on a web page, and reserve it.
- A colleague at the desk lends the books, on another page.
- Every night, a program looks for late books, and writes to their readers. Another company sends these mails.

::: guess Which boxes are on level 1, and which are new on level 2?
Level 1 has the library app as one box. Around it are the reader, the colleague and the company that sends the mails.

Level 2 opens the app, and there are five boxes: the page for readers, the page for the desk, the service, its database, and the program of the night. The company stays outside.

Did you draw a book? A book is data, so it is inside the database. Did you draw a server? "Think like a senior" comes back to it.
:::

Type your picture here. The two examples show two designs of the library. In the first one, the program of the night sends the mails. In the second one, the service sends one itself, each time somebody borrows a book. Take away `post` in both:

::drawing own

Both designs have nearly the same boxes. But in the second one, nobody can borrow a book when another company has a bad day. **To design means to choose which arrows exist.**

::: closed Try it in 15 minutes
You need [Node.js](term:node-js).

**1. Make four small parts.** Only their addresses matter here, so nothing in them has to run:

```bash
mkdir coffee-parts
cd coffee-parts
mkdir menu-page kitchen-screen monthly-report order-service
cat > menu-page/order.js <<'END'
export const order = (drink) =>
  fetch('https://coffee.example/orders', { method: 'POST', body: JSON.stringify({ drink }) });
END
cat > kitchen-screen/kitchen.js <<'END'
const answer = await fetch('https://coffee.example/orders');
END
cat > monthly-report/report.js <<'END'
const answer = await fetch('https://coffee.example/orders');
await fetch('https://taxes.example/months', { method: 'POST' });
END
cat > order-service/server.js <<'END'
app.get('/orders', (request, response) => response.json(orders));
END
```

**2. Look for the arrows.** First search only in the folder of the service, like the colleague did. Then use the line with `sort` from "One level deeper".

```bash
grep -ri kitchen order-service
```

**3. Go back along the arrows.** Save `arrows.txt` and `who.mjs` from above in this folder, and type `node who.mjs`. Then add the arrow of January, and run it again:

```bash
echo "order-service > tax-tool" >> arrows.txt
node who.mjs
```

**4. Look at the picture.** Save `architecture.md` from above. In front of the picture, write a line with three backticks and the word `mermaid`. Behind it, write a line with three backticks. Put the file into a project on GitHub, and open it there.

**5. Draw an app that you use every day.** Only level 1, in five minutes. Which arrow would you like to take away, and what would that cost?

**6. Clean up.** This deletes the folder with everything in it:

```bash
cd ..
rm -r coffee-parts
```
:::

## Common mistakes

### The picture shows a program that is gone

You see: A new colleague asks about a box, and nobody knows it. This program went away in spring.
Why: The picture is in a slide, and the change was in Git. Nobody opens the slide for a small change.
Fix: Keep the picture as text next to the code, and change both in the same commit. When you are not sure, compare the arrows with the addresses in the code.

### Nobody used it, so we switched it off

You see: No code asks for this address, and after a week nobody has complained. On the first day of the month, the report is empty.
Why: Some arrows are used once a month, or only after a crash. And some begin outside, at a program that is not in your folders.
Fix: Look into the log of at least one whole month. Then switch the part off for a day before you delete it, and keep its data.

### There is a password on the picture

You see: The box of the database says `10.0.0.5, admin, latte123`, and the file is in a public project.
Why: Whoever draws writes down everything that helps. But the same words also help an attacker.
Fix: Leave out addresses, accounts and passwords. A name is enough. Was a real password on it? Then change this password today.

## Think like a senior

### Two parts can stop together without an arrow

In "See it", you took away the server, and four things stopped. But no arrow ends at the server. It is only a box around the others.

An arrow does not show what two parts share. And whatever they share can stop them both in the same second:

| They share | What happens one day |
|---|---|
| a server | Its disk is full, and no program on it can write any more |
| a part that both need | The report asks for all orders of December, and the guests wait behind it |
| a password | Somebody changes it, and three programs fail in the same minute |
| a person | Only one colleague knows how to start it, and this colleague is on holiday |

Level 2 leaves out the servers on purpose. C4 has its own picture for them, the deployment diagram.

So ask two questions. Is there a way along the arrows? And what do the parts share?

### The six questions

1. Half an hour for the first picture, and a minute for each change. A wrong picture costs more than none, because people believe it.
2. For one script, or for one program that needs nothing else.
3. The truth of the picture. You notice it when nobody knows what a box is.
4. On paper, you move an arrow in a minute. In a running app, it can take weeks. So draw before you build.
5. Follow the arrows that come from outside. The menu page is our code, but it runs on the phone of a stranger. So the service must check everything that it sends.
6. Everybody with an arrow that ends at your part. The colleague did not have this list.

## You and the agent

### What the agent can do

It reads all folders and draws what it finds. But it sees only the code, and not the people and companies around it. So ask for proof, and for a list of what is missing:

```prompt A task for the agent
Draw the architecture of this app in the file architecture.md, with Mermaid.
- Two pictures: level 1 (context) and level 2 (containers) of the C4 model. Nothing below that.
- A box is a program that runs, or a place that keeps data. Say what it does in at most six words.
- An arrow begins at the part that asks. It says what for, and not "uses".
- List every arrow with the file and the line that proves it.
- Do not draw what you only guess. Make a second list: "I could not find this in the code".
- No addresses, accounts or passwords.
Then tell me: which part is a single point of failure, and which arrow surprised you?
```

### What you decide

- Where the border is. What belongs to us, and what do we only use?
- Which arrows may exist. Each new one means that two parts must agree, for years.
- Where we accept a single point of failure. A small shop can live with one database, when somebody practised how to bring it back.

### What you check before you accept it

1. **Is every arrow real?** Open the file and the line of the two arrows that you did not expect.
2. **Is a box missing?** Compare the picture with `docker ps`, and with `crontab -l` for the programs with a timer.
3. **Is the direction right?** Ask who notices it when the other side is gone. The arrow must begin there.
4. **What did the code not say?** Read the second list with somebody who works with the app.

## How it connects

### Learn first

- [HTTP and APIs](topic:http-and-apis): Most arrows are requests, and a request can stay without an answer.

### Comes after

- [API design](topic:api-design): It looks at one arrow, and asks how both sides can change without breaking the other.

## Take it with you

- A box is something that runs or keeps data. An arrow begins at the part that asks, and ends at the part that it needs.
- Trouble goes back along the arrows. Then ask what the parts share, because that has no arrow.
- Two levels are enough: the app with its neighbours, and then its programs and its data. Keep the picture as text next to the code.

### Sources

- [System context diagram](https://c4model.com/diagrams/system-context), the C4 model
- [Container diagram](https://c4model.com/diagrams/container), the C4 model
- [Notation](https://c4model.com/diagrams/notation), the C4 model
- [Flowcharts](https://mermaid.js.org/syntax/flowchart.html), Mermaid docs
- [Creating diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams), GitHub docs

All commands ran with Node.js 26.15 and Express 5.3 on Linux. The picture was drawn with Mermaid 13.0.

## Two questions

### Understand

The orders travel from the service to the kitchen screen. Why does the arrow begin at the kitchen screen? Now we turn it around: the service sends each new order to the tablet by itself. What is different in the picture, and who notices it now when the tablet is off?

::: answer
The arrow begins at the part that asks, because it needs the other one. The kitchen screen knows the address of the service. The service does not even know that there is a kitchen screen.

When the service sends the orders, it must know the tablet, and the tablet must be there. So the arrow begins at the service now. Before, nobody noticed a tablet that was off. Now the service notices it. And behind the service stands the menu page, so perhaps a guest waits for a tablet in the kitchen.

**The nuance:** the data goes in the same direction in both designs. A picture that only follows the data would look the same, and it would hide the difference. So write under your picture what an arrow means.
:::

### Decide

The owner wants a new offer: every tenth coffee is free. Another company has a service that counts the coffees. A colleague says: "Our order service asks them with each order. That is 20 lines, and the price is right at once." Or a small program of ours sends them the numbers every night, and the free coffee comes a day later. What do you choose, and why?

::: answer
First I draw both pictures. In the first one, an arrow goes from our order service to the other company. So everybody who orders a coffee needs this company too, also on a Sunday morning. In the second one, the arrow begins at a small program of the night. When the company is gone, no guest notices it today.

I begin with the second one. It costs something: a guest with ten coffees gets the free one tomorrow, and the page must say so. We can live with that. A morning without orders would be worse.

Then I look at what travels along the arrow. The company needs the number of a card and a count. It does not need a name, or which drinks somebody likes.

**The nuance:** the second design is also the one that we can leave again. Only one small program knows the other company, so we can change to another one, or count the coffees ourselves. The data that we sent is the one thing that we never get back.
:::
