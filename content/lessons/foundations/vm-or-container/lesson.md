## In short

A [virtual machine](term:virtual-machine), or VM, is a whole computer made of software. It starts its own [kernel](term:kernel), the core of an [operating system](term:operating-system), and then your program. A [container](term:container) is only your program. It runs on the kernel that is there already, and this kernel hides the other programs from it.

## The problem

Our shop has one server, and version 1 of the order service runs on it. After the trouble with version 2, we want to test the repair on the same server. So we start a second order service there:

```text Output of the second one
Error: listen EADDRINUSE: address already in use :::3000
```

A [port](term:port) belongs to one program at a time, and version 1 has port 3000 already. This is only the first problem of two programs on one computer:

- They use the same files. A test order can end up in the real list.
- They share the memory. When version 2 takes too much, the kernel must stop a program, and it can be version 1.
- They can reach each other. Whoever breaks into one of them is soon in the other one too.

So we need a wall between programs on the same computer.

### What people did before

- **One computer for each program.** No wall is better. But a computer that waits for guests costs as much as one that works.
- **Everything on one server.** This is cheap, until two programs need the same port, or two versions of the same library.
- **One VM for each program.** One strong server can hold many of them. But each VM needs its own memory, its own updates and its own time to start.

### Why this was the solution

Look at what a VM brings along: a second kernel. But the server has a kernel already. And when a program wants to open a file or a port, it must ask this kernel anyway.

So the kernel itself can build the wall. It gives each program its own answers. Linux learned this in many small steps, and since 2013, [Docker](topic:docker) makes it simple to use.

This has a price: all containers stand on one kernel. When it stops, they all stop. When somebody breaks into it, they are all open.

Keep this picture in your head:

- **Kernel:** gives programs their files, memory and network. No program gets them without asking.
- **VM:** brings its own kernel. The wall is thick, and there is a whole system behind it.
- **Container:** a normal process with walls, on the kernel of the [host](term:host). The host is the computer that it runs on.

## See it

Each square is one copy of the order service, and the line under it is its kernel. On the left it runs in VMs, on the right in containers. Guess before you tap: one kernel stops. How many copies are gone on each side?

## How it works

Both walls use the same fact: **a program must ask the kernel for everything.** It cannot read a file or send an answer by itself. Such a question is called a system call. On Linux, `strace` shows them. The command `cat menu.txt` asks more than 40 times, and these three questions do the work:

```text Output of strace cat menu.txt, three lines
openat(AT_FDCWD, "menu.txt", O_RDONLY)  = 3
read(3, "latte 3.50\ntea 2.80\n", 131072) = 20
write(1, "latte 3.50\ntea 2.80\n", 20) = 20
```

1. **In a VM, another kernel answers.** A program on the host, the hypervisor, lends it some [processors](term:processor), some memory, and a big file as its disk. A kernel starts on this, as on a real computer. Then come all the small programs of a system, and at the end yours.
2. **In a container, the same kernel answers, but not with everything.** It starts your program like any other one. But for the question "which files are there?", the program gets only its own. For "what is running?", it gets only itself. Linux calls such a view a namespace.
3. **A limit comes on top.** "At most 256 MB" is a second feature of the kernel, called a cgroup. It counts what a program takes. When it takes more, the kernel stops it.

How does this look from the inside? We started the same small Linux twice on one server, once as a container and once as a VM. Ask both the same question:

::drawing same-question

::: simplified
A modern kernel does notice that it runs in a VM. Then it uses a faster way to the disk and to the network, made for this case.
:::

### One level deeper

Is a container a thing at all? Start one that only waits, and look at it from the inside:

```bash
docker run -d --name shop alpine sleep 1234
docker exec shop ps
```

```text Output of the second command
PID   USER     TIME  COMMAND
    1 root      0:00 sleep 1234
    7 root      0:00 ps
```

Every [process](term:process) has a number, the PID. Number 1 is always the first program of a computer. So for itself, `sleep` is the reason why this computer exists.

Now look from the outside. With `--pid=host`, a container starts without this one wall, and sees everything that runs on the host:

```bash
docker run --rm --pid=host alpine ps | grep "[s]leep 1234"
```

```text Output
  962 root      0:00 sleep 1234
```

This is no copy. It is the same process, and the kernel keeps two numbers for it: 962 for the host, and 1 for everybody in the same namespace.

So a container is not a box with a program in it. It is a program, and the kernel wrote down which walls it has: one for files, one for processes, one for the network, and some more. Every wall can be left out, as we did with `--pid=host`.

::: guess On a Mac, `uname -r` prints `25.2.0`. What does `docker run --rm alpine uname -r` print there?
Another number, like `7.0.14`. It is the version of a Linux kernel, and macOS has a different kernel.

A container cannot bring a kernel, so there must be one already. That is why Docker Desktop starts a small VM with Linux in the background. All your containers run in it. So on a Mac you always have both, a VM and the containers in it.

On a Linux server, both commands print the same number.
:::

## Example

Back to our server. It has 4 GB of memory, and four programs must run on it: version 1, version 2 for the test, the monthly report, and a tool of another company for the taxes.

**Who trusts whom?** The first three are our own code. When one of them does something stupid, we repair it. We cannot read the code of the tool, and it changes with every update.

**What does it cost?** We measured one copy of the order service on a server with Debian:

| For one copy | In a VM | In a container |
|---|---|---|
| Processes that start before it | about 120 | 0 |
| Memory without it | 205 MB | almost 0 |
| Memory for the service | 24 MB | 24 MB |

**So we decide.** Our three programs become containers. Together, they need less memory than one empty VM. The tool gets a VM. It costs 205 MB more, and it is the price for a wall that is not our own kernel.

And the problem with the port? Every container has its own network, with its own port 3000:

```bash
docker run -d --name orders-1 -m 256m \
  -p 3000:3000 order-service:1
docker run -d --name orders-2 -m 256m \
  -p 127.0.0.1:3001:3000 order-service:2
```

This time, both start. The first line with `-p` sends port 3000 of the server to port 3000 in the first container. The second one uses port 3001. With `127.0.0.1` in front, only the server itself can reach it, so no guest lands in the test. And `-m 256m` is the limit for the memory.

::: closed Try it in 15 minutes
You need Docker. The page [Get Docker](https://docs.docker.com/get-docker/) shows how to install it, and the next lesson explains what it does.

**1. Ask whose kernel it is.**

```bash
uname -r
docker run --rm alpine uname -r
docker run --rm alpine cat /etc/os-release
```

Are the first two numbers the same? Then your terminal and the container use one kernel. Are they different? Then you found the hidden VM.

**2. Find the two numbers.** Run the three commands from "One level deeper". Then use the last one again without `| grep "[s]leep 1234"`. Now you see everything that runs on the host. The brackets are a trick: with them, `grep` does not find its own line.

**3. Run into the limit.** This loop doubles a text until the memory is full. The limit is 32 MB, so your computer is safe:

```bash
docker run --name greedy -m 32m alpine \
  sh -c 'x=a; while true; do x=$x$x; done'
echo $?
docker inspect -f '{{.State.OOMKilled}}' greedy
```

```text Output
137
true
```

There is no other message, because the program had no time to write one. OOM means "out of memory".

**4. Ask how much memory there is.** The limit is 32 MB. What stands under `total`?

```bash
docker run --rm -m 32m alpine free -m
```

**5. Clean up.**

```bash
docker rm -f shop greedy
docker image rm alpine
```
:::

## Common mistakes

### The program is gone, and there is no error

You see: `docker ps -a` says `Exited (137)`, and the log of the program ends in the middle.
Why: It wanted more memory than its limit, so the kernel stopped it. 137 is 128 + 9, and signal 9 is one that no program can refuse.
Fix: Look at `docker stats` while it works. Then give it more, or let it need less. Many programs also need their own setting, because they see the memory of the whole host.

### The new image does not close the hole

You see: A security scan finds an old Linux kernel. You build all images again with the newest Linux, and the scan says the same.
Why: An image has no kernel. All containers use the one of the host.
Fix: Update the host, and start it again. All containers on it stop for this moment, so plan it.

### I repaired it in the container, and now it is broken again

You see: You opened a shell in the container and changed a setting. It worked, but after the next update the old setting is back.
Why: A VM often lives for years, like a real computer. A container starts again from its image, each time.
Fix: Change the file that says how the image is built. Then build it again, and start a new container.

### It only works with --privileged

You see: The container is not allowed to do something. A page on the internet says: add `--privileged`. Now it works.
Why: With this option, the program gets nearly every right on the host. We tried it on our test server: one line from inside the container stopped the whole server.
Fix: Find the one right that it needs, and give it only this one, with `--cap-add` or `--device`.

## Think like a senior

### Usually you have both

"VM or container" sounds like a choice. But look below a normal app in the cloud. The provider gives you a VM, and your containers run in it. Each wall has its own work:

| Who shares a computer? | The wall between them |
|---|---|
| Programs of one team | Containers, each with a limit |
| The test and the real guests | Containers, or two VMs when a test may stop the whole server |
| Customers who do not know each other | A VM for each of them |

So there are two better questions: **what may stop together, and who must never reach whom?** Where nobody needs a wall, a normal process is enough.

And the border moves. A VM can also be very small, with one program and without old hardware. With [Firecracker](https://firecracker-microvm.github.io/), a VM needs less than 5 MB for itself, and your code can run after 125 milliseconds. So "VMs are slow" is true for a whole server, and not for the idea.

### The six questions

1. A VM costs memory and updates, and each one again. A container costs trust in one kernel.
2. No container for a Windows program on Linux, for a special driver, or for code of strangers. No VM for each of ten small programs of one team.
3. The memory. One container without a limit can take it all, and then the kernel stops somebody. You notice it by the 137.
4. The program does not know where it runs. So you change the place, and not the code. Moving the data takes the time.
5. The kernel of the host is the wall of all containers, so update it first. And let the program run as a normal user.
6. When a VM starts again, one program is away. When the host starts again, everything on it is away.

## You and the agent

### What the agent can do

An agent knows every option of `docker run`. But it does not know who wrote a program, or which data must never leave. So say it, and ask for numbers:

```prompt A task for the agent
Four programs must run on one server with 4 GB of memory:
- order service, version 1 (real guests) and version 2 (a test). Our code.
- monthly report. Our code, and it reads all orders.
- a tool for the taxes. Another company wrote it, and we cannot read it.
For each one, suggest a VM, a container or no wall.
Give me a table: who wrote it, which data it can reach, its memory, and what stops together with it.
Write "measured" or "guessed" next to each number.
Do you not know who may see which data? Then ask me. Do not start anything yet.
```

### What you decide

- Who may reach whom. This is a question about people and data, and it stands in no file.
- What may stop together, and how much this safety is worth.
- Who updates each kernel, and when. Five VMs are five updates.

### What you check before you accept it

1. **Are all walls still there?** Search for `--privileged`, `--pid=host`, `--network=host` and `docker.sock`. Each of them opens one, and the first one opens nearly everything.
2. **Does every container have a limit?** In `docker stats`, the column `LIMIT` must not show the memory of the whole host.
3. **Are the numbers measured?** Ask for the command and its output.
4. **What can the tool reach?** A VM with the password of our database needs no hole in the wall.

## How it connects

### Learn first

- [Terminal and shell](topic:terminal): You read what `ps` and `grep` print, and a wall changes exactly these answers.

### Works together with

- [Kata Containers](topic:kata-containers): It puts containers in small virtual machines, so it mixes both ideas.

### Comes after

- [Docker](topic:docker): It packs your program for a container, and starts it with all its walls.
- [On-prem](topic:on-prem): There you own the servers, and you decide what shares one of them.
- [Lima](topic:lima): It gives your Mac a VM with Linux, so you can see the kernel with your own eyes.

## Take it with you

- A VM starts its own kernel. A container is a process on the kernel that is there. `uname -r` shows you which one answers.
- The rest follows from this: the start, the memory, the updates, and what stops together.
- Containers for your own programs, and a VM around code of strangers. Most servers have both.

### Sources

- [What is a container?](https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/), Docker
- [namespaces](https://man7.org/linux/man-pages/man7/namespaces.7.html), Linux manual
- [Resource constraints](https://docs.docker.com/engine/containers/resource_constraints/), Docker
- [Firecracker](https://firecracker-microvm.github.io/), the project page

Measured with Debian 13, Alpine Linux 3.25, Docker Engine 29.10 and Node.js 26. Your numbers will be a little different.

## Two questions

### Understand

A server runs Debian. In a container on it, `cat /etc/os-release` says `Alpine Linux`, but `uname -r` prints the same as on the server. Explain how both can be true. What would you see in a VM?

::: answer
A Linux system has two parts: the kernel, and the files around it, like `cat`, `ps` and `/etc/os-release`. The files come from the image, so they are from Alpine. But an image has no kernel. So the kernel of the server answers `uname -r`.

In a VM, both parts are its own. The files are from Alpine, and the number is from the kernel that Alpine started.

**The nuance:** so the same image can work on one server and fail on another. A program that needs a new feature of the kernel does not find it on the old server, and not one file is different.
:::

### Decide

Other coffee shops like our monthly report. Each shop wants to upload its own small Python program, and our server runs them all every night. A colleague says: "One container for each shop. We know containers, and they are fast." What do you do?

::: answer
I do not want all of them on one kernel. Strangers write these programs, and one hole in the kernel would open the orders of every shop. So each run gets its own small VM, and the VM ends with the run.

But first I ask a cheaper question: do the shops need a program at all? Perhaps they only want to choose the numbers in their report. Then a file with settings is enough, and no code of strangers runs on our server.

A wall is also not everything. Each run needs a limit for memory and time, and no way into our network.

**The nuance:** the colleague is not wrong about containers. They are a good wall inside the VM of one shop, and a thin one between two shops.
:::
