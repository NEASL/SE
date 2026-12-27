## In short

npm brings the code of other people into your project, with one command. You ask for a package and say which versions are fine for you. npm chooses the exact versions, also for every package behind it. It writes them into a lock file, so another computer can get exactly the same code.

## The problem

In January, you write a small program for the coffee shop app: the order service. It answers every browser that asks for the orders. Most of this work is the same in every app of the world, so you take Express. That is a [package](term:package): code that other people wrote and share.

It works, and you send your two files, `server.js` and `package.json`, to a colleague. The colleague opens them in December. One command gets the packages, and one starts the service:

```bash
npm install
npm start
```

```text Output
TypeError: option limit "none" is invalid
    at normalizeOptions (…/node_modules/body-parser/lib/utils.js:54:11)
    at createApplication.json (…/node_modules/body-parser/lib/types/json.js:49:29)
    at file:///…/server.js:6:17
```

On your laptop, the same two files still start. And you never chose a package with the name `body-parser`.

### What people did before

- **Download and copy.** You put a file from a website into your project. Nobody wrote down its version, and the next missing file was your problem.
- **One place for the whole computer.** This is like `pip install` without a virtual environment. It works until one project needs version 4, and another one needs version 5.

### Why this was the solution

npm gives each project its own folder for packages, and two files that describe it. You ask for one package, and npm also gets everything that this package needs. It all comes from the npm [registry](term:registry), a public server that keeps every version.

npm comes together with [Node.js](term:node-js), the program that runs JavaScript outside of a browser.

This has a price. One line lets the code of many strangers into your project, and somebody must look after the new versions.

Keep this picture in your head:

- **`package.json` is what you ask for.** Mostly this is a range, like "Express 5.2.1 or newer, but not 6".
- **`package-lock.json` is what you got.** It has the exact version of every single package. People call it the [lock file](term:lock-file).
- **`node_modules` is the code itself.** You can delete this folder, and npm fills it again.

## See it

This is what your colleague got in December. Move the day back: since when does the service not start? Then go to December again, and find a way to make it start there. Guess first: is it enough to write `5.2.1`, without the sign `^`?

## How it works

You stand in the folder of your project, and type `npm install express`. Then npm does four things:

1. **It asks the registry** for the versions of Express, and takes the newest one that fits.
2. **It does the same for everything behind it.** Express 5.3.0 needs 28 other packages, and some of them need others again.
3. **It fills `node_modules`.** Every package gets a folder with its code.
4. **It writes down the result.** `package.json` gets one new line, and the lock file gets 65 exact versions.

::drawing files

In Python, `pip freeze` gives you such a list of exact versions. npm writes its list by itself at every install, and reads it at the next one.

The line `import express from 'express'` makes Node.js look for a folder `express` in `node_modules`. You do not activate anything, as you do with a virtual environment.

::: guess Your code says import qs from 'qs', but package.json does not name qs. Does it run?
Yes, today it runs. Express needs `qs`, so npm made this folder too, and Node.js only looks for the folder.

But nobody promised it to you. When a new Express does not need `qs` any more, the folder is gone, and your code stops. So everything that you import belongs in your own `package.json`.
:::

### Which versions may npm take?

The line in `package.json` is `"express": "^5.3.0"`. The three numbers are a message from the people who make the package:

- **The first number** goes up when your old code can break.
- **The second number** goes up for something new, and your old code still works.
- **The third number** goes up for a repair.

This agreement is called [semantic versioning](term:semantic-versioning). The sign in front says how far npm may go, and `npm install` writes `^` for you. Try it, and try the others too:

::drawing range

::: simplified
When the first number is 0, the sign `^` is stricter. Then the second number must stay the same too, so `^0.7.1` never becomes `0.8.0`.
:::

### Same again, or something new?

- **`npm ci`** makes `node_modules` new, exactly from the lock file. Do the two files not match? Then it stops. The letters stand for a clean install.
- **`npm install`** follows the lock file too. But where something is missing or does not match, it chooses again, and changes the file.
- **`npm install express`** adds a package to both files. `npm uninstall express` takes it out again.
- **`npm update`** takes the newest versions that your ranges allow, and `npm outdated` only shows them.

So a server and a new colleague use `npm ci`. You use the others when you want a change, and have time to test it.

### Short names for the whole project

In the last lesson, your short names were in [your .zshrc file](topic:zshrc), so only you had them. A line in `package.json` belongs to everybody who has the project:

```json package.json
"scripts": {
  "start": "node server.js"
}
```

Now `npm start` runs `node server.js`. Any other name needs the word `run`, like `npm run report`.

::: closed Why does my shell not find a tool from npm?
Some packages bring a command, like Prettier, which makes code tidy:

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

### One level deeper

Two packages can ask for versions that do not fit together. `pip` stops then, because one environment has only one version of each package. npm goes on.

It puts every package into the top folder `node_modules`. Only when another version is there already, and does not fit, npm puts a second one inside the package that needs it. You can see this when you install Express 5.2.1 today. It still asks for the old `content-type`, but the new `body-parser` asks for the new one:

::drawing folders

Node.js looks from the inside to the outside. It begins next to the file that says `import`, and then goes up, folder by folder. So each of the two gets the version that it needs. `npm ls` shows who needs which one:

```bash
npm ls content-type
```

```text Output
order-service@1.0.0 …/order-service
└─┬ express@5.2.1
  ├─┬ accepts@2.0.0
  │ └─┬ negotiator@1.1.0
  │   └── content-type@2.1.0
  ├─┬ body-parser@2.4.0
  │ └── content-type@2.1.0
  ├── content-type@1.0.5
  └─┬ type-is@2.1.0
    └── content-type@2.1.0
```

Now you can explain a number in "See it". With `5.2.1`, the other laptop has 68 packages and not 65, because three of them bring their own `content-type`. npm does not warn you about it. And one day, a repair must reach all four.

::: closed How does npm know that nobody changed a package?
The lock file has more than the version. These are the lines for `qs`:

```json package-lock.json
"version": "6.17.2",
"resolved": "https://registry.npmjs.org/qs/-/qs-6.17.2.tgz",
"integrity": "sha512-bvpC1/FAyCs9N4zOou5SfKHfyzEnDadNuspMmBKFU7enxU6Mx2DMtDhXavBs2G3SC1SpyDhJkOk5InIIMMEksw=="
```

`integrity` is a fingerprint. npm calculates it from the file that it downloads. When somebody changes one letter in the file, the fingerprint is completely different. Then npm stops with the code `EINTEGRITY`, and installs nothing.

So the lock file makes sure that you get the same code, and not only the same number. It does not say if this code is good.
:::

## Example

You want to help your colleague. This is your whole `server.js` from January. Whoever asks for `/orders` gets the list of orders, and the list is still empty:

```js server.js
import express from 'express';

const app = express();
const orders = [];

app.use(express.json({ limit: 'none' }));
app.get('/orders', (request, response) => {
  response.json(orders);
});

app.listen(3000, (error) => {
  if (error) throw error;
  console.log('Order service listens on port 3000');
});
```

The line with `express.json` reads the orders that a page will send later. You wanted no limit for their size, so you wrote `'none'`. Express calls the function at the end when the service listens, and also when this did not work.

**On your laptop**, you type `npm start`, and the service starts:

```text Output
> order-service@1.0.0 start
> node server.js

Order service listens on port 3000
```

You open `http://localhost:3000/orders` in the browser, and see an empty list: `[]`. [localhost](term:localhost) is the name of your own computer. 3000 is the [port](term:port), a number that belongs to one program at a time. So the browser reaches the order service, and no other program. What the two say to each other is the topic of [HTTP and APIs](topic:http-and-apis).

**On both laptops**, you ask for the package from the error. The first answer is yours, and the second one is from your colleague:

```bash
npm ls body-parser
```

```text Output
└─┬ express@5.2.1
  └── body-parser@2.2.2
```

```text Output
└─┬ express@5.3.0
  └── body-parser@2.4.0
```

Now you send your third file, `package-lock.json`. Your colleague puts it next to the other two and types `npm ci`, and the service starts.

You could stop here. But the error also names line 6 of your own `server.js`. The word `none` was never allowed. The old `body-parser` said nothing about it and switched the limit off, so your service takes an order of 50 MB. Since 2.3.0, it tells you. **So the mistake was in your own line, and the other laptop found it.** Without the word, the limit is 100 KB:

```js server.js
app.use(express.json());
```

This line works with both versions. Now you can take the new ones with `npm update`, and send the new lock file too.

::: closed Try it in 15 minutes
You need Node.js. The page [Download Node.js](https://nodejs.org/en/download) shows how to install it, and npm comes with it. `node -v` and `npm -v` show your versions.

**1. Go back to January.** `npm init -y` writes a `package.json`, and `npm pkg set` changes a line in it. With `--before`, npm takes only versions that were out on this day:

```bash
mkdir order-service
cd order-service
npm init -y
npm pkg set type=module
npm pkg set scripts.start='node server.js'
npm install express --before 2026-01-20
```

The first `npm pkg set` allows the word `import` in your code. Now look at what you got. One line in `package.json`, and 65 folders:

```bash
cat package.json
ls node_modules
```

**2. Start the service.** Save the long `server.js` from above in this folder, with `limit: 'none'`. Then type `npm start`, and open `http://localhost:3000/orders` in your browser. `Ctrl+C` stops the service.

**3. Now you are the colleague.** Make a second folder with only two files, and install there:

```bash
mkdir ../colleague
cp package.json server.js ../colleague
cd ../colleague
npm install
npm start
```

The service stops with the `TypeError`. Look at the reason:

```bash
npm ls body-parser
```

**4. Send the lock file.** Now the service starts here too. Stop it with `Ctrl+C`:

```bash
cp ../order-service/package-lock.json .
npm ci
npm start
```

**5. Repair the line, and take the new versions.** Change the line in `server.js` to `app.use(express.json());`. Now `npm outdated` shows what is waiting, but only for the packages that you asked for yourself. `npm update` also takes the packages behind them, and that is 20 or more:

```bash
npm outdated
npm update
npm start
```

**6. Clean up.** Stop the service with `Ctrl+C`. This deletes both folders, and later lessons make the project again:

```bash
cd ..
rm -r order-service colleague
```
:::

## Common mistakes

### Node.js cannot find the package

You see: `Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'express'`
Why: There is no folder `express` in `node_modules`. You have the project, but nobody installed anything on this computer.
Fix: Type `npm ci`. Does the message come back? Then `package.json` does not name it, and you type `npm install express`.

### npm works in the wrong folder

You see: `npm start` says `Could not read package.json`. Or worse, `npm install express` works, and your project still does not have Express.
Why: npm works in the folder where your shell stands. Is there no `package.json` here, and none in a folder above? Then `npm install express` makes a new one, without a question.
Fix: `pwd` shows where you are. Go to your project with `cd`, and delete the three new things in the wrong folder.

### npm ci stops with a long list

You see: `npm ci` says that `package.json` and `package-lock.json` are not `in sync`.
Why: Somebody changed `package.json` by hand, and the lock file does not know about it.
Fix: Type `npm install` once, and test the app. Then send both files, always together. Never send `node_modules`, because some packages hold a program for one kind of computer only.

### Port 3000 is taken already

You see: `Error: listen EADDRINUSE: address already in use :::3000`
Why: Another program has this port. Mostly it is the same service, in a second window.
Fix: Stop the other one with `Ctrl+C`. If you do not find it, `lsof -i :3000` shows its name and number.

## Think like a senior

### A version number is a promise, and nobody checks it

`body-parser` went from 2.2.2 to 2.3.0. Only the second number changed, and that means: your old code still works. But yours did not. Did they break the promise?

No. They promise it for everything that is in their docs, and `none` never was. Nobody can promise it for your app, so a senior tests the app after every update. When something is strange, `npm diff` shows what really changed:

```bash
npm diff --diff=body-parser@2.2.2 --diff=body-parser@2.3.0 | grep invalid
```

```text Output
+    throw new TypeError(`option limit "${String(options.limit)}" is invalid`)
```

And sometimes the makers are wrong too. On 1 December 2025, Express 5.2.0 broke apps that did nothing wrong. Version 5.2.1 took it back, less than five hours later.

So the lock file keeps a bad version away from you. But it keeps a repair away too. In December, `npm audit` says about your lock file from January: `4 vulnerabilities (1 moderate, 2 high, 1 critical)`. These are holes in the security, and in January nobody had reported them yet. **The lock file does not keep you safe. It lets you choose the day, and then you must really choose one.**

::: closed What does a senior ask before the install?
You chose one name, and 64 others came along. All of them run with your rights: they can read your files, and use your network. So the questions come before the install, and not after it:

| Question | A good sign |
|---|---|
| Do I need it? | Node.js cannot do it, and I would need much more than ten lines |
| What comes along? | Only a few packages |
| Who looks after it? | More than one person, and there was a new version this year |
| How old is this version? | At least some days, so others had time to find a problem |

After an install, npm often says `found 0 vulnerabilities`. This means that nobody has reported one yet. It does not mean that somebody looked.
:::

### The six questions

1. No money, but time. 65 packages get older every day, and somebody must look after them.
2. When Node.js can do it already, or when ten lines of your own do the same.
3. A new version, somewhere deep in the tree. It works for you, and fails for your colleague. `npm ls` with the name from the error shows the difference.
4. Take both files from the last day when it worked, and type `npm ci`. So keep them in [Git](topic:git-basics), together with your code.
5. Some packages want to run a script while you install them. npm 11 runs it and warns you, and npm 12 stops it until you say yes. And never write a password or a token into `package.json`.
6. Everybody who installs the project, and every server that runs it. So a change of the lock file is a change of the app.

## You and the agent

### What the agent can do

It finds packages and writes the code around them. But it likes to install things, so set the limits first:

```prompt A task for the agent
The order service should show the time of each order, like "25 Dec, 14:05".
- First show me how to do it with Node.js alone.
- Do you still want a package? Tell me who looks after it, how old its last version is, and what comes along. Then wait for my yes.
- Never delete package-lock.json, and never change it by hand.
At the end, run npm ci and npm start, and show me the output.
```

### What you decide

- Which package comes in. Adding one takes a second. Taking it out after a year can take a week.
- When you take new versions. A calm day is better than the hour before the shop opens.
- What belongs to the project, and what belongs only to your computer.

### What you check before you accept it

1. **The name, before the install.** `npm view express` shows what a package is, how old it is, and who looks after it. An agent can invent a name that sounds right, and a stranger can put bad code under exactly that name.
2. **The list.** `npm ls` shows only packages that you said yes to. Did npm say `added 200 packages` for one small task? Then ask why.
3. **The fresh start.** `npm ci` and then `npm start` work. So it also runs for a colleague.

## How it connects

### Learn first

- [Terminal and shell](topic:terminal): You start npm from there, and it works in the folder where your shell stands.

### Works together with

- [The .zshrc file](topic:zshrc): The shell finds a tool from `npm install -g` only when its folder is in `PATH`.
- [Docker](topic:docker): The Dockerfile of our order service installs its packages with `npm ci`.
- [Nexus Repository](topic:nexus): It can be the one place where a whole team gets its npm packages.

### Comes after

- [Bootstrap](topic:bootstrap): It is a package too, with ready-made styles for your page.
- [State management](topic:state-management): The tools for bigger pages come with npm, and so does everything they need.

## Take it with you

- `package.json` is what you ask for, and the lock file is what you got. Without the lock file, the day of the install decides.
- `npm ci` gives you the same again, or it stops. `npm update` gives you something new, so test your app after it.
- One name brings many strangers. So choose before the install, and not after it.

### Sources

- [package-lock.json](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/), npm docs
- [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/), npm docs
- [Semantic Versioning 2.0.0](https://semver.org/), semver.org
- [Release notes of Express](https://github.com/expressjs/express/releases), the Express team
- [The hole behind the wrong limit](https://github.com/advisories/GHSA-v422-hmwv-36x6), GitHub Advisory Database

All commands ran with Node.js 26.15 and npm 11.21 on Linux, in December 2026. Your numbers can be higher, because new versions come out.

## Two questions

### Understand

Your lock file says Express 5.2.1, and `package.json` says `"express": "^5.2.1"`. In the meantime, 5.3.0 came out. Three colleagues get your whole project, with the lock file. One types `npm ci`, one types `npm install`, and one types `npm update`. Which Express does each one get, and which of your files are different after that?

::: answer
With `npm ci` and with `npm install`, both get 5.2.1. The lock file matches `package.json`, so npm has no reason to choose again. No file changes.

With `npm update`, the third one gets 5.3.0, and also newer versions of the packages behind it. This changes the lock file. `package.json` stays the same, because `^5.2.1` allows 5.3.0 already.

**The nuance:** so nobody can see in `package.json` what really runs. When somebody gives you a change, look at the lock file too. A few hundred changed lines there are new code in your app.
:::

### Decide

It is one hour before the shop opens, and `npm audit` shows four holes in the packages of the order service. One of them is `critical`. The command `npm audit fix` repairs them in a few seconds. Do you do it now, or tonight after the shop closes? Both can be right, so say what you would look at first.

::: answer
First I read what the holes mean for us. `npm audit` prints a link for each one, so that takes ten minutes. The critical one is in `proxy-addr`, and it needs a special setting that our service does not have. So for us, it can wait.

But a `high` one is in `body-parser`. There, one bad request can stop every service that uses `express.json()`, and ours does. So I do not want to wait until tonight.

I keep a copy of the lock file, and type `npm audit fix`. Then I start the service, and test it with one order. Does it work? Then we open with it. Does it not work after 20 minutes? Then I bring back the old lock file, type `npm ci`, and do it tonight.

**The nuance:** the word `critical` is for all apps of the world, and nobody at npm knows yours. In our case, the hole that really was open since January is the size limit that `none` switched off. Its mark is only `low`.
:::
