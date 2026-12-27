## In short

Docker packs your app with everything it needs into one closed package, an [image](term:image). A [container](term:container) is that package while it runs, and it runs the same way on your laptop and on a server. Think of a coffee pod: the right coffee is already inside, so every machine makes the same cup.

## The problem

The order service of our coffee shop works on your laptop. You copy the code to the test server, and there it does not start.

::drawing two-machines

### What people did before

- **A list of steps for every server.** Install this, update that, change this setting. It works until someone skips a line. After a few months, no two servers are the same.
- **A whole computer in one file,** called a [virtual machine](topic:vm-or-container). It runs the same way everywhere. But it brings its own operating system, so it is big and slow to start.

### Why this was the solution

Docker turns it around. You do not prepare each machine for your app. You pack the app with everything it needs, and you move one package.

The core of the operating system stays out of the package. All containers share the one of the machine they run on. So the package is much smaller than a virtual machine, and it starts in about a second.

Linux could put walls around a program long before Docker. What Docker added is the package, and a simple way to build it and share it.

Keep this picture in your head:

- **[Dockerfile](term:dockerfile):** a text file with the steps. You write it.
- **Image:** the package that Docker builds from those steps. It never changes.
- **Container:** the running app, started from the image. You can start one, or ten.

## See it

Version 1 of the order service is running. Now you change the code. How does the change reach your guests? Try the buttons and find out.

## How it works

1. **You write the steps.** The Dockerfile starts from a [base image](term:base-image). Ours brings a small Linux with Node.js. The next lines say which files to copy and which commands to run.
2. **Docker builds the image.** It runs the steps from top to bottom. Each step that changes files adds a [layer](term:layer), which holds only what that step changed. The image is all layers together, plus a few settings, like the command that starts the app.
3. **The image travels.** You send it to a [registry](term:registry), a store for images. The server gets it from there. Nobody has to install Node.js on the server.
4. **Docker starts a container.** It puts one thin, empty layer on top of the image, for the files that the app writes. Then it starts your program.

::drawing layers

### A container is a process, not a small computer

Your app sees its own files, its own network and its own list of programs. From the inside, it looks like a separate machine. But it is a normal [process](term:process) on the [host](term:host), the machine that runs it. Docker only puts walls around it.

The small Linux from the base image is only a set of files and tools. The [kernel](term:kernel), the core that you read about in part 2, is not in there. All containers use the one kernel of the host.

::: simplified
Our container needs a Linux kernel, but macOS and Windows have a different one. So on those computers, Docker runs a small Linux machine in the background. The lesson [Docker on Mac](topic:docker-on-mac) opens that box.
:::

::: closed Why is the second build so fast?
Docker keeps the layers of earlier builds. When a step, its files and all steps before it are the same as last time, Docker does not run it again. This is a second build, after one change in `server.js`:

```text Output
=> CACHED [2/5] WORKDIR /app
=> CACHED [3/5] COPY package.json package-lock.json ./
=> CACHED [4/5] RUN npm ci --omit=dev
=> [5/5] COPY . .
```

After the first step that changed, all later steps run again. So the order in a Dockerfile matters. Your code changes all day, but the list of packages does not. That is why the packages come first, and the code comes last.
:::

## Example

The order service gets its own image. This is the complete Dockerfile:

```dockerfile Dockerfile
# Node.js 26 on a small Linux
FROM node:26-slim

# Work in this folder from now on
WORKDIR /app

# Install the packages first
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Then add our own code
COPY . .

# Run as a normal user, not root
USER node

# The command that starts the app
CMD ["node", "server.js"]
```

`npm ci` installs the [packages](term:package) in exactly the versions from `package-lock.json`. With `--omit=dev` it leaves out the tools that only developers need.

A second file says what must stay out of the image:

```text .dockerignore
node_modules
.git
.env
```

Now build the image, and start a container:

```bash
docker build -t order-service:1 .
docker run -d --name orders \
  -p 127.0.0.1:3000:3000 order-service:1
```

The second command is done at once, but the app inside needs a moment to start. Then you can order a latte:

```bash
curl --json '{"drink":"latte"}' \
  http://localhost:3000/orders
```

```text Output
{"id":1,"drink":"latte"}
```

A `\` at the end of a line means that the command goes on in the next line. `docker run` says a lot in one command:

- `-d` runs the container in the background.
- `--name orders` gives it a name, so you can find it again.
- `-p 127.0.0.1:3000:3000` connects [port](term:port) 3000 of your computer to port 3000 of the container. With `127.0.0.1` in front, only your own computer can use it.
- `order-service:1` is the image. The part after the colon is called the tag. We use it for the version.

::: closed Try it in 15 minutes
You need Docker and Node.js on your computer. The pages [Get Docker](https://docs.docker.com/get-docker/) and [Download Node.js](https://nodejs.org/en/download) show how to install them.

**1. Make the app.** These commands create a small Node.js project:

```bash
mkdir order-service
cd order-service
npm init -y
npm pkg set type=module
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

**2. Pack it and run it.** Add the `Dockerfile` and the `.dockerignore` from above. Then build the image, start the container, and order a latte with the commands from above.

**3. Change the code.** Give every order a status:

```js server.js
const order = { id: orders.length + 1, drink: request.body.drink, status: 'new' };
```

Save the file and order again. The answer is still the old one. Do you know why?

**4. Bring version 2 to your guests.** Build it, remove the old container, and start a new one:

```bash
docker build -t order-service:2 .
docker rm -f orders
docker run -d --name orders \
  -p 127.0.0.1:3000:3000 order-service:2
```

Order again, and the answer has a status. The number starts at 1 again. The old container kept its orders in memory, so they are gone.

**5. Clean up.** This removes the container and both images:

```bash
docker rm -f orders
docker image rm order-service:1 order-service:2
```
:::

## Common mistakes

### I changed the code, but the app is still old

You see: The container gives the old answer, also after a restart.
Why: The container runs the image, not your folder. Nobody packed your change yet.
Fix: Build a new image, remove the old container, and start a new one. Step 4 in "Try it in 15 minutes" has the commands.

### The app runs, but I cannot reach it

You see: `docker logs orders` says that the service listens. But `curl` answers `Failed to connect to localhost port 3000`.
Why: A container has its own network. Port 3000 in there is not port 3000 of your computer.
Fix: Remove the container and start it with `-p 127.0.0.1:3000:3000`. The first 3000 is the port of your computer. The last one is the port in the container.

### My data is gone

You see: The app wrote a file yesterday. After today's update the file is not there.
Why: New files go into the thin layer of the container. When you remove the container, that layer goes too.
Fix: Treat every container as something that you can throw away. Keep the data outside: in a database, or in a [volume](term:volume), a folder that stays when the container goes.

### There is a password in my image

You see: Nothing, and that is the danger. Anyone who gets the image can read the password.
Why: `COPY . .` took the file `.env` along. Deleting it in a later step does not help, because the earlier layer still has it.
Fix: Put `.env` in `.dockerignore` before the first build. Give secrets to the container when it starts. Was a password already inside? Change it, because you cannot know who read it.

## Think like a senior

### The same image can still fail on another machine

In part 1 you read that a container runs the same way on your laptop and on a server. That is true for everything inside the image. A senior also looks at what comes from outside:

| Always the same | Can be different |
|---|---|
| Your code | Settings and secrets |
| Node.js and the packages | The data in the database |
| The files of the small Linux | The kernel and the [processor](term:processor) |
| The command that starts the app | The network, and how much memory there is |

One example surprises many people. You build the image on a new Mac, and the server says:

```text Output
exec /usr/local/bin/docker-entrypoint.sh: exec format error
```

`exec format error` usually means that the program is made for another type of processor. The image holds programs for the ARM processor of the Mac, but the server has an x86 processor. So you build for the server:

```bash
docker build --platform linux/amd64 -t order-service:1 .
```

The lesson behind it: when an image works here and fails there, do not start with your code. First ask what is different around it.

### The six questions

1. Docker Engine is open source. Docker Desktop needs a paid plan in larger companies. The bigger cost is work: you must rebuild every image when a security fix comes out.
2. For a small script that only you run. Or when a platform already packs the app for you, like [Cloud Foundry](topic:cloud-foundry).
3. The start. A container that stops after one second is not in the list of `docker ps`. But `docker ps -a` shows it, and `docker logs orders` says why.
4. Start the old version again. The image `order-service:1` is still there, so this takes seconds. It does not bring back data: what version 2 changed in the database stays changed.
5. No secrets in the image, and no app that runs as [root](term:root). Rebuild often with `--pull`, so you get the newest fixes of the base image. And whoever may start containers on a machine can take over that machine.
6. The people who run the servers. The image is now the thing that you hand over. So agree on its name, its port, its settings and where its logs go.

## You and the agent

### What the agent can do

It writes the Dockerfile and the `.dockerignore`, and it explains error messages. Give it your limits together with the task:

```prompt A task for the agent
Write a Dockerfile for this Node.js service.
- Start from an official slim image with a fixed version.
- Run as a normal user, not as root.
- Keep secrets, .git and node_modules out of the image.
- Build it, start it, send one request, and show me the output.
Then tell me in three lines what you chose, and why.
```

### What you decide

- The base image and its version. You will live with its updates.
- What stays out of the image.
- Which ports are open, and for whom.

### What you check before you accept it

These three commands look inside the image:

```bash
docker run --rm order-service:1 whoami
docker run --rm order-service:1 ls -A
docker image inspect order-service:1 \
  --format '{{.Os}}/{{.Architecture}}'
```

1. The first answer is not `root`. In our image it is `node`.
2. The list of files has no `.env` and nothing else that is secret.
3. The type of processor is the one of your server, like `linux/amd64`.

Then read the first line of the Dockerfile. `node:26-slim` stays on Node.js 26 and still gets security fixes. With `node:latest`, the next build can bring Node.js 27 before you are ready for it.

## How it connects

### Learn first

- [Terminal and shell](topic:terminal): You type all Docker commands there.
- [VM or container](topic:vm-or-container): It shows what a container shares with its host, and what a virtual machine does not.

### Works together with

- [npm](topic:npm): It installs the packages of the order service while Docker builds the image.

### Comes after

- [Docker on Mac](topic:docker-on-mac): It opens the small Linux machine that runs your containers on a Mac.
- [Alpine](topic:alpine): It is a very small Linux to start your images from.
- [Images and registries](topic:images-and-registries): It follows an image from your laptop to the server.
- [Docker in Docker](topic:docker-in-docker): It explains when a container should start other containers, and what that risks.

## Take it with you

- The Dockerfile is the list of steps. The image is the package. The container is the running app.
- A running container never gets your new code. Build a new image, and start a new container from it.
- The image is the same everywhere. Settings, data, kernel and processor still come from outside.

### Sources

- [Building best practices](https://docs.docker.com/build/building/best-practices/), Docker docs
- [Storage](https://docs.docker.com/engine/storage/), Docker docs
- [Port publishing and mapping](https://docs.docker.com/engine/network/port-publishing/), Docker docs
- [Multi-platform builds](https://docs.docker.com/build/building/multi-platform/), Docker docs
- [Docker and Node.js best practices](https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md), Node.js

All commands ran with Docker Engine 29.10 and Node.js 26.

## Two questions

### Understand

The order service runs fine on my laptop but fails on the test server. Why can a container image help here, and what can still be different between the two machines?

::: answer
The image holds the code, Node.js, the packages and a small Linux. So the test server runs the same files as my laptop. A missing package or an older Node.js can no longer be the reason.

Some things still come from outside: settings and secrets, the data, the network, the kernel and the type of processor.

**The nuance:** when the same image works here and fails there, the reason is around the container. So compare the settings and the network first, and read the code last.
:::

### Decide

It is Friday afternoon. Version 2 of the order service shows wrong prices, and guests complain. A colleague wants to go into the running container and repair the file there, because that is fast. You could also start version 1 again. What do you do first, what do you do next, and why?

::: answer
First I start version 1 again. It takes seconds, I know that it worked, and the guests see the right prices.

I do not repair the file inside the container. That repair is gone with the next container, and nobody finds it in Git.

Next I look for the cause, fix the code, build version 3, and test it before the guests get it.

**The nuance:** the old image does not repair old data. So I also check which orders version 2 saved with a wrong price.
:::
