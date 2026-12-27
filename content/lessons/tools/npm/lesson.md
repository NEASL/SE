## In short

npm brings code that other people wrote into your project. It writes down what you asked for and what exactly you got, so every computer can get the same. Think of the storeroom of our coffee shop: there is a shopping list, a receipt, and a shelf with the goods.

## The problem

The guests want to order in the browser. So our shop needs a small program that answers every browser that asks: the order service. Most of that work is the same in every shop of the world, and other people solved it years ago. They share their code. Such shared code is called a [package](term:package), and ours is Express. But Express needs other packages too:

::drawing hunt

### What people did before

- **Download and copy.** You got a file from a website, and put it into your project. Nobody wrote down which version it was, and the next missing file was your problem.
- **One shelf for the whole computer.** All projects shared the same packages. That works until one project needs version 4, and another one needs version 5.

### Why this was the solution

npm gives each project its own shelf. You ask for one package, and npm also gets everything that this package needs. It all comes from the npm [registry](term:registry), a big public store. And npm keeps two lists, so nobody has to remember anything.

This has a price. With one line, you let the code of many strangers into your project. And somebody must look after the new versions, for as long as you use it.

npm comes together with [Node.js](term:node-js), the program that runs JavaScript outside of a browser.

Keep this picture in your head:

- **`package.json`:** the shopping list. It says what your project asks for, like "Express 5, and a newer 5 is fine".
- **`package-lock.json`:** the receipt. It says exactly what you got, for every single package. People call it the [lock file](term:lock-file).
- **`node_modules`:** the shelf. This folder holds the code itself. You can empty it at any time, and fill it again from the receipt.

## See it

You installed Express 5.2.1, and the order service works. Now a colleague wants to run the same project. Do you both have the same code after that? Guess first, and then tap.

## How it works

You stand in the folder of your project and type `npm install express`. Then four things happen:

1. **npm asks the registry.** It takes the newest Express, and reads what Express needs. Those packages need others again, so npm goes on until nothing is missing.
2. **It fills the shelf.** Every package gets a folder in `node_modules`.
3. **It writes both lists.** `package.json` gets one new line. The lock file gets the exact version of every package.
4. **Your code asks for the package by its name.** The line `import express from 'express'` makes Node.js look for the folder `express` in `node_modules`.

::drawing two-lists

### What the sign ^ means

The line in `package.json` is `"express": "^5.3.0"`. The three numbers are a message from the people who make the package:

::drawing version

This agreement is called [semantic versioning](term:semantic-versioning). It is a promise and not a proof, because a repair can break something too.

The sign `^` means: this version, or a newer one with the same first number. So the shopping list allows many versions. Only the receipt names one.

::: simplified
When the first number is 0, the sign `^` is stricter. Then the second number must stay the same too, so `^0.7.1` never becomes `0.8.0`.
:::

### Four commands are enough

- **`npm install express`** adds a package, and writes it in both lists.
- **`npm uninstall express`** takes it out again.
- **`npm install`** fills the shelf from the receipt. Do the two lists not fit? Then it changes the receipt.
- **`npm ci`** empties the shelf first, and fills it from the receipt. Do the two lists not fit? Then it stops.

The letters `ci` stand for a clean install. Use `npm install` when you want to change something. Use `npm ci` when you want the same again, for example on a server.

### Short names for the whole project

In the last lesson, your short names were in [your .zshrc file](topic:zshrc), so only you had them. A project has its own place for them. This line in `package.json` belongs to everybody who has the project:

```json package.json
"scripts": { "start": "node server.js" }
```

Now `npm start` runs `node server.js`. Any other name needs the word `run`, like `npm run evening`.

::: closed Why does my shell not find a tool from npm?
Some packages bring a command. Prettier is one of them, and it makes code tidy:

```bash
npm install --save-dev prettier
prettier --version
npx prettier --version
```

```text Output
zsh: command not found: prettier
3.10.3
```

The command is in `node_modules/.bin`, and this folder is not in your [PATH](term:path-variable). `npx` finds it there. The scripts in `package.json` find it too, because npm puts this folder in front of `PATH` for them.

With `--save-dev`, the package goes to a second list, for tools that only developers need. The app runs without them, so a server can leave them out.

You can also install a tool for the whole computer, with `npm install -g`. Then your colleague does not have it, or has another version. So install it in the project when the project needs it.
:::

## Example

The order service is born. It can do one thing: whoever asks for `/orders` gets the list of orders.

```js server.js
import express from 'express';

const app = express();
const orders = [{ id: 1, drink: 'latte' }];

app.get('/orders', (request, response) => {
  response.json(orders);
});

app.listen(3000, (error) => {
  if (error) throw error;
  console.log('Order service listens on port 3000');
});
```

Express does the rest. In `package.json`, these are the lines that matter:

```json package.json
"type": "module",
"scripts": { "start": "node server.js" },
"dependencies": { "express": "^5.3.0" }
```

The first line allows the word `import` in your code. Now start it:

```bash
npm start
```

```text Output
> order-service@1.0.0 start
> node server.js

Order service listens on port 3000
```

Open `http://localhost:3000/orders` in your browser, and you see the first order:

```text Output
[{"id":1,"drink":"latte"}]
```

[localhost](term:localhost) is your own computer, and 3000 is the [port](term:port), the number of the door. What happens between the browser and this door is the topic of [HTTP and APIs](topic:http-and-apis).

::: closed Try it in 15 minutes
You need Node.js. The page [Download Node.js](https://nodejs.org/en/download) shows how to install it, and npm comes with it. `node -v` and `npm -v` show your versions.

**1. Start a project.** `npm init -y` writes a `package.json`, and `npm pkg set` changes a line in it:

```bash
mkdir order-service
cd order-service
npm init -y
npm pkg set type=module
npm pkg set scripts.start='node server.js'
```

**2. Get Express, and look at what you got.**

```bash
npm install express
ls
ls node_modules
cat package.json
```

One line in `package.json`, and 65 folders on the shelf.

**3. Write the service.** Save `server.js` from above in the same folder. Then type `npm start`, and open `http://localhost:3000/orders` in your browser. `Ctrl+C` stops the service.

**4. Empty the shelf.** Delete the folder, and start again:

```bash
rm -r node_modules
npm start
```

This fails with `Cannot find package 'express'`. Now fill the shelf from the receipt:

```bash
npm ci
npm start
```

It works again, with the same versions as before. Stop it with `Ctrl+C`.

**5. Change the shopping list by hand.** This asks for an old Express, and the receipt does not know about it:

```bash
npm pkg set 'dependencies.express=^4.0.0'
npm ci
```

`npm ci` stops, and names every line that does not fit. Put the right line back, and it works:

```bash
npm pkg set 'dependencies.express=^5.3.0'
npm ci
```

**6. Clean up.** This deletes the project. Later lessons make it again.

```bash
cd ..
rm -r order-service
```
:::

## Common mistakes

### Node.js cannot find the package

You see: `Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'express'`
Why: The shelf is empty. You have the project and both lists, but nobody installed anything on this computer.
Fix: Type `npm ci`. Does the message come back? Then the package is not on the list yet, and you add it with `npm install express`.

### npm works in the wrong folder

You see: `npm start` says `Could not read package.json`. Or worse, `npm install express` works, and your project still does not have Express.
Why: npm works in the folder where your shell stands. Is there no `package.json` here, and none in a folder above? Then `npm install express` makes a new one, without a question.
Fix: `pwd` shows where you are. Go to your project with `cd`. Then delete the three new things in the wrong folder.

### npm ci stops with a long list

You see: `npm ci` says that `package.json` and `package-lock.json` are not `in sync`.
Why: The shopping list changed, but the receipt did not. Often somebody wrote a line into `package.json` by hand.
Fix: Type `npm install` once, and test the app. Then give both files to your colleagues, always together.

### The shelf travels with the project

You see: Your project is small, but you send hundreds of files. And on another computer, a tool in it does not start.
Why: You copied `node_modules` too. Some packages hold a program that is made for one kind of computer only.
Fix: Share the two lists, and never the shelf. Everybody fills their own with `npm ci`.

## Think like a senior

### You asked for one package, and got 65

Look at the answer of npm once more:

```text Output
added 65 packages, and audited 66 packages in 2s

found 0 vulnerabilities
```

You chose one name. The other 64 came along, and `npm ls --all` shows who brought them. All of them run with your rights: they can read your files, and use your network.

The last line sounds better than it is. A vulnerability is a hole in the security. npm asks the registry for the holes that people already know. So 0 means that nobody has reported one yet. It does not mean that somebody looked.

So a senior asks before the install, and not after it:

| Question | A good sign |
|---|---|
| Do I need it? | Node.js cannot do it, and I would need much more than ten lines |
| What comes along? | Only a few packages |
| Who looks after it? | More than one person, and there was a new version this year |
| How old is this version? | At least some days, so others had time to find a problem |

And the lock file? A bad version that comes out tonight does not reach you tomorrow. But a repair does not reach you either. So the lock file does not keep you safe. It lets you choose the moment, and then you must really choose one.

### The six questions

1. No money. The price is the updates: 65 packages get older every day, and somebody must look after them.
2. When Node.js can do it already, or when ten lines of your own do the same.
3. A new version, somewhere deep in the tree. It works for you, and fails for your colleague. `npm ls express` on both computers shows the difference.
4. Take both lists from the last day when it worked, and type `npm ci`. So keep them in [Git](topic:git-basics), together with your code.
5. Some packages want to run a script while you install them. npm 11 runs it and warns you, and npm 12 stops it until you say yes. And never write a password or a token into `package.json`.
6. Everybody who installs the project, and every server that runs it. So a change of the lists is a change of the app.

## You and the agent

### What the agent can do

It finds packages and writes the code around them. But an agent likes to install things, so set the limits first:

```prompt A task for the agent
The order service should show the time of each order, like "25 Dec, 14:05".
- First show me how to do it with Node.js alone, without a new package.
- Do you still want a package? Tell me its name, who looks after it, when its last version came out, and how many packages come along. Then wait for my yes.
- Never delete package-lock.json, and never change it by hand.
At the end, run npm ci and npm start, and show me the output.
```

### What you decide

- Which package comes in. Adding one takes a second, and taking it out after a year can take a week.
- When you take new versions. A calm day is better than the hour before the shop opens.
- What belongs to the project, and what only to your computer.

### What you check before you accept it

1. **The name, before the install.** `npm view express` shows what a package is, who looks after it, and when the last version came out. An agent can invent a name that sounds right, and a stranger can put bad code under exactly that name.
2. **The shopping list.** `npm ls` shows only packages that you said yes to.
3. **The number.** Read the line that starts with `added`. Did 200 packages come along for one small task? Then ask why.
4. **The fresh start.** `npm ci` and then `npm start` work. So a colleague with an empty shelf can run it too.

## How it connects

### Learn first

- [Terminal and shell](topic:terminal): npm is a program that you start from there, and it works in the folder where you stand.

### Works together with

- [The .zshrc file](topic:zshrc): The shell finds a tool that you installed for the whole computer only when its folder is in `PATH`.
- [Docker](topic:docker): The Dockerfile of our order service installs its packages with `npm ci`.
- [Nexus Repository](topic:nexus): It can be the one store where a whole team gets its npm packages.

### Comes after

- [Bootstrap](topic:bootstrap): It is a package too, with ready-made styles for your page.
- [State management](topic:state-management): The tools for bigger pages come with npm, and so does everything they need.

## Take it with you

- `package.json` says what you ask for. The lock file says exactly what you got, and `node_modules` is only the shelf.
- `npm install` may change your lists. `npm ci` gives you the same again, or it stops.
- One name brings many strangers. So choose before the install, and not after it.

### Sources

- [package-lock.json](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/), npm docs
- [npm install](https://docs.npmjs.com/cli/v11/commands/npm-install/), npm docs
- [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/), npm docs
- [npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/), npm docs
- [Semantic Versioning 2.0.0](https://semver.org/), semver.org

All commands ran with Node.js 26.15 and npm 11.21 on Linux. Your number of packages can be different, because new versions come out.

## Two questions

### Understand

Your `package.json` says `"express": "^5.2.1"`, and your lock file says 5.2.1. Then Express 5.3.0 comes out. One colleague gets both files from you, and another one gets only `package.json`. Both type `npm install`. What does each one get, and why?

::: answer
The first one gets 5.2.1, like me. The two lists fit together, so npm takes the exact versions from the lock file.

The second one gets 5.3.0. The sign `^` allows every newer version that begins with 5, and npm takes the newest one that fits.

**The nuance:** the difference goes deeper than Express. Version 5.3.0 asks for other versions of its own packages. So one missing file can change code whose name you have never seen.
:::

### Decide

After an update, the order service stops with a strange error from somewhere in `node_modules`. Yesterday it worked, and in an hour the shop opens. A colleague says: "Delete `node_modules` and `package-lock.json`, and type `npm install`. That always helps." You could also bring back both lists from yesterday, and type `npm ci`. What do you do first, what do you do next, and why?

::: answer
First I bring back both lists from yesterday, and type `npm ci`. That empties the shelf and fills it with the versions that worked. I test the service, and the shop can open.

I do not delete the lock file now. Then npm chooses again for every package, and many versions can change at the same time. Maybe the error goes away. But I do not know why, and I have new code everywhere, one hour before the guests come.

Next, on a calm day, I do the update again, one package at a time. So I see which one brings the error.

**The nuance:** the advice of my colleague is not always wrong. A lock file can be broken, and then a new one helps. But a new lock file is a big update. So I keep a copy of the old one, and test the whole app.
:::
