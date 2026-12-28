## In short

The [terminal](term:terminal) is a window for text, and the [shell](term:shell) is the program that reads what you type there. A command is a function call: `grep 500 requests.log` means `grep("500", "requests.log")`. The shell finds the program `grep`, starts it with these two texts, and shows what it prints. One thing is not like in your code: the shell can change your line before the program starts.

## The problem

It is 10 o'clock, and a guest of the coffee shop writes: "I cannot order anything." The menu page looks fine. But the order service writes one line into the file `requests.log` for every request, and since this morning that file has 100 lines. These are four of them:

```text requests.log
09:39 GET /menu 200 4ms
09:39 POST /orders 201 12ms
09:40 GET /menu 200 4ms
09:40 POST /orders 500 31ms
```

Each line has the time, what the browser asked for, a number for the answer, and the time it took. `POST /orders` is a new order. The numbers 200 and 201 mean that it worked, and 500 means that the service broke.

So what is broken, since when, and how often? With your eyes and the mouse, this takes minutes. Five minutes later there are new lines, and you begin again.

::: closed Make this file on your computer
Then you can try everything on this page. On a Mac, press Command and the space bar, type `Terminal`, and press Enter. On Windows, first [install WSL](https://learn.microsoft.com/en-us/windows/wsl/install), which gives you a real Linux terminal.

This makes a folder, goes into it, and writes the 100 lines with two loops:

```bash
mkdir coffee-shop
cd coffee-shop
for minute in {10..39}; do
  echo "09:$minute GET /menu 200 4ms"
  echo "09:$minute POST /orders 201 12ms"
done > requests.log
for minute in {40..59}; do
  echo "09:$minute GET /menu 200 4ms"
  echo "09:$minute POST /orders 500 31ms"
done >> requests.log
```

The sign `>` sends the text into a file, and not into your window. When the file is there already, `>` replaces everything in it. `>>` adds the text at the end.
:::

### What people did before

- **Paper cards.** Before there were terminals, people gave their program to the computer room on a stack of cards. The answer came back on paper, hours later.
- **Clicks.** A window with buttons shows you what is possible. But you cannot save a click, repeat it tomorrow, or send it to a colleague.
- **A notebook.** It is great for questions about data. But this file is on a server, and there is no notebook. Almost every server has a shell.

### Why this was the solution

A command is text. So you can save it, change one word, and run it again in five minutes. You can send it to a colleague, and you can read what an agent wants to do. The programs are small, and they read and write text too. So you can put one behind the other.

This has a price. The terminal shows you an empty line, and you must know the words. And it does what you say at once, without asking if you are sure.

Keep this picture in your head:

- **Terminal:** the window. It takes your keys and shows text. It knows no commands.
- **Shell:** the program in the window. It turns your line into a finished call. On a Mac it is zsh, and on many Linux computers it is bash.
- **Program:** it gets a list of texts, does the work, prints text, and ends. `grep` and `git` are programs.

## See it

A real shell never shows you the call that it makes out of your line. This small one does. Take an example, or type your own line. Each time, guess first: which words does the program get?

## How it works

A command has a fixed order: first the program, and then everything that it gets. A word that begins with a hyphen is an option. It changes how the program works.

::drawing one-line

1. **The shell shows its [prompt](term:prompt).** This is a short text that often ends with `%` or `$`. It means: I am ready for you.
2. **You press Enter, and the shell cuts your line into words.** It cuts at every space that is not in quotes.
3. **It replaces the short signs.** `*.log` becomes the names of all files here that end with `.log`. The sign `~` becomes your home folder, the one with your own files.
4. **It looks for the program.** It goes through a list of folders, and takes the first file with the right name. `which grep` shows you what it finds.
5. **It starts the program and waits.** A program that is running is called a [process](term:process). It writes its answer into the same window.
6. **The program ends, and the prompt is back.** No prompt means that something is still running.

### You are always in a folder

A shell has a current folder, like a notebook. The name `requests.log` means: the file with this name in this folder. So the same line can work here, and fail one folder further.

These commands are enough for the first week:

| You want to | You type |
|---|---|
| see where you are | `pwd` |
| see what is here | `ls` |
| go into a folder | `cd coffee-shop` |
| go one folder up | `cd ..` |
| read a file | `cat requests.log` |
| read how a program works | `man grep`, and `q` to leave |

Two keys save most of the typing. `Tab` completes a name that you began, and the arrow up brings back your last line.

::: closed Why is cd not a program?
Most commands are programs, so they are files on your disk. `cd` is different, because it is a part of the shell:

```bash
type cd
type grep
```

```text Output
cd is a shell builtin
grep is /usr/bin/grep
```

Every process has its own current folder. When the shell starts a program, that program can only change its own folder. Then it ends, and the shell is still in the old one. So the shell must do this step itself.
:::

### One level deeper

What does it mean that the shell "starts a program"? It hands over four things. And when the program ends, one number comes back.

::drawing hands-over

In your window, an answer and an error look the same. But they come out of two channels: 1 is for the answer, and 2 is for errors. Send the answer into a file, and you see the difference:

```bash
grep -c 500 requests.log missing.log > count.txt
echo $?
cat count.txt
```

```text Output
grep: missing.log: No such file or directory
2
requests.log:20
```

The sign `>` moves only channel 1. So the clean answer is in the file, and the error is still in your window. The `2` in the middle is the exit code of `grep`, and `$?` holds it until the next command. For `grep`, 0 means "found", 1 means "nothing found", and 2 means "something went wrong". Scripts and agents look at this number first.

::: guess What is in the file after `sort requests.log > requests.log`?
Nothing. All 100 lines are gone.

The shell prepares everything before the program starts. So it opens the file for the answer first, and that empties the file. Then `sort` starts, and reads a file without lines.

The safe way has two steps. Write into a new file, and look at it. Then give it the old name with `mv`.
:::

::: simplified
A real log also has the day in every line, and often more words. And the shell has more signs than these, like `&&` and brackets. You will meet them when you need them.
:::

## Example

Back to the guest who cannot order. How often did the service break today? `grep` finds the lines with a text, and with `-c` it only counts them:

```bash
grep -c ' 500 ' requests.log
```

```text Output
20
```

The spaces inside the quotes belong to the search. Without them, `500` would also find an answer that took `1500ms`.

Since when? The sign `|` is called a [pipe](term:pipe). It hands the text of the left program to the right one, and not to your window. `head -n 1` lets only the first line through:

```bash
grep ' 500 ' requests.log | head -n 1
```

```text Output
09:40 POST /orders 500 31ms
```

And what is broken, everything or only one thing? Take the words 2 to 4 of every line, and count how often each combination is there:

```bash
cut -d ' ' -f 2-4 requests.log | sort | uniq -c
```

```text Output
     50 GET /menu 200
     30 POST /orders 201
     20 POST /orders 500
```

If you know SQL: `cut` chooses the columns, and `sort` with `uniq -c` is a `GROUP BY` with `COUNT(*)`. But why does it need `sort`? Build the pipe yourself, and then take `sort` out again:

::drawing pipe

Three short lines, and you know much more than "I cannot order". The menu works. New orders fail, and the first one failed at 09:40. So now you have a good question for your team: what changed at 09:40?

::: closed Try it in 15 minutes
You need the file `requests.log`. The block "Make this file on your computer" in part 2 shows you how.

**1. Answer the three questions.** Run the three lines from above, one after the other.

**2. Does every order fail, or only some of them?** Look for the last one that worked, and compare the time:

```bash
grep ' 201 ' requests.log | tail -n 1
```

**3. Watch a log while it grows.** `tail -f` shows the end of a file, and then every new line at once:

```bash
tail -f requests.log
```

Open a second window, go into the same folder with `cd`, and let a new order come in:

```bash
echo "10:05 POST /orders 201 12ms" >> requests.log
```

The line appears in the first window. Press `Ctrl+C` there to stop.

**4. Make three mistakes on purpose.** Then you know them when they come. First a typing mistake, then the right line in the wrong folder:

```bash
gerp 500 requests.log
cd ..
grep -c 500 requests.log
cd coffee-shop
```

And last a line without the name of a file. Press `Ctrl+C` to get out:

```bash
grep 500
```

Can you say what happened each time? The next part has the answers.

**5. Clean up.** This deletes the folder with everything in it. So read the name once more before you press Enter.

```bash
cd ..
rm -r coffee-shop
```
:::

## Common mistakes

### The shell says "command not found"

You see: `zsh: command not found: gerp`
Why: The shell went through its whole list of folders. No program there has this name.
Fix: Is the name in the message a typing mistake? If not, the program is not installed, or its folder is not in the list. [The .zshrc file](topic:zshrc) shows how to add one.

### The file is there, but the program cannot find it

You see: `grep: requests.log: No such file or directory`. But you can see the file on your screen.
Why: The program looks in the current folder of your shell, and that is another one.
Fix: `pwd` shows where you are, and `ls` shows what is there. Then go to the right folder with `cd`.

### A name with a space breaks the command

You see: `cat new menu.txt` complains about a file `new` that nobody has.
Why: The shell cuts the line at every space. So `cat` gets two names, `new` and `menu.txt`.
Fix: Put the name in quotes: `cat "new menu.txt"`. Or give the file a name without a space, like `new-menu.txt`.

### The same line is counted more than once

You see: `uniq -c` shows `1 GET /menu 200` again and again.
Why: `uniq` reads line by line, and compares each one only with the line before it. So it needs almost no memory, also for a very big file.
Fix: Put `sort` before it. Then the same lines are neighbours.

### The prompt does not come back

You see: You press Enter, and then nothing. There is no answer and no prompt.
Why: The program is still running. It needs time, or it waits for a text from you. `grep 500` without a file does that.
Fix: Press `Ctrl+C`. It sends the program a [signal](term:signal) to stop. On a Mac this is the key Control, not Command.

## Think like a senior

### The program cannot see where a word came from

In "See it", `rm` got a finished list of names, and never your star. So `rm` cannot protect you, because it does not know what you typed:

| You type | `rm` gets |
|---|---|
| `rm *.log` | the names of all logs |
| `rm * .log` | the name of every file in the folder, and then `.log` |
| `rm "*.log"` | one name with a star in it, and no file has it |

For the second line, zsh asks if you are sure. bash does not ask, and in a [script](term:script) nobody asks. So use the star with `ls` first, look at the names, and only then use it with `rm`.

Now one step further. This makes a file with a strange name, and then lists everything:

```bash
touch ./-l
ls *
rm ./-l
```

Suddenly the list is in the long form, with dates and sizes. And the new file is not in it. The shell wrote its name into the line, and `ls` read it as the option `-l`.

A name was data, and it became an instruction. With SQL, the same mistake is called an injection. So when a script or an agent builds a command out of names or out of a text from a user, ask: what if this text looks like an option? With `ls -- *` you say: from here on, there are only names.

### The six questions

1. No money, but practice. The first days feel slow, because nothing on the screen helps you.
2. To look at something, like a photo or a chart. And when the answer needs real calculations. Then a notebook or a program is better. Google's guide draws the line for scripts at 100 lines.
3. One program in the middle of a pipe. The exit code comes from the last one only. So `grep` can fail, and the line still looks fine. `set -o pipefail` changes that.
4. You cannot. `rm` does not know the Trash, and `mv` and `>` replace a file without a question. So make a copy first, or keep the folder in [Git](topic:git-basics).
5. Every line runs with all your rights, also one from a website or an agent. And most shells keep your lines in a history file, so never type a password into a command.
6. Everybody who uses your line. The same program can have other options on a Mac than on a Linux server. So try the line where it must work.

## You and the agent

### What the agent can do

Most coding agents use the same programs as you, and know hundreds of options. So you do not have to. Say what you want to know, and set the limits:

```prompt A task for the agent
The file requests.log has one line for each request, like this one:
09:40 POST /orders 500 31ms
Some guests cannot order. Find out what fails, how often, and since when.
- Use programs that every Mac and Linux computer has.
- Only read. Do not change or delete any file.
- Before each line, say what you expect to see. After it, say what you saw.
At the end, tell me what you know for sure, and what is only a guess.
```

### What you decide

- Which commands may run without a question. Reading is cheap. Everything that deletes, replaces, installs or sends something should ask you first.
- Where the agent may work. The folder of one project is enough.
- What needs a copy first. An agent is fast, also in the wrong direction.

### What you check before you accept it

The agent shows you a line and waits for your yes. These questions take ten seconds:

1. **What does it change?** Read the first word of every command, also behind each `|`, `;` and `&&`. `ls`, `cat` and `grep` only read. `rm`, `mv` and the sign `>` change something.
2. **What does the shell make of it?** Is there a star? Then look at the names with `ls`.
3. **Is there a way back?** Without a copy, the answer is no.
4. **Is the answer right?** Check it in a second way. The groups from above must be as many as the lines in the file: 50, 30 and 20 make 100. `wc -l requests.log` counts those.

## How it connects

### Works together with

- [Work with agents](topic:work-with-agents): Many agents work with commands in a terminal, so you can follow what they do.
- [Find the cause of a bug](topic:find-the-cause): The search begins with three commands on the log.

### Comes after

- [The .zshrc file](topic:zshrc): It gives your long lines short names, in every new window.
- [npm](topic:npm): You use it from the terminal, to install code that others wrote.
- [Git basics](topic:git-basics): It gives your files the way back that the shell does not have.
- [VM or container](topic:vm-or-container): It asks a computer three questions in the terminal, and the answers show a wall.

## Take it with you

- A command is a function call with texts. The shell makes the call, and the program does the work.
- The shell changes your line first, and then the program starts. So look at the names with `ls` before `rm` gets them.
- There is no undo. Look first, keep a copy, and then press Enter.

### Sources

- [Shell Command Language](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html), The Open Group
- [Terminal User Guide](https://support.apple.com/guide/terminal/welcome/mac), Apple
- [Command line crash course](https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Environment_setup/Command_line), MDN
- [Shell Style Guide](https://google.github.io/styleguide/shellguide.html), Google

All commands ran with zsh 5.9 and bash 5.2 on Linux. On a Mac, an answer can have fewer spaces, and an error can have other words.

## Two questions

### Understand

You type `grep -c 500 *.log > count.txt` and press Enter. What does the shell do before `grep` starts, and what does `grep` get? One of the logs cannot be opened. Where do you see that, and why?

::: answer
The shell cuts the line into words. It puts the names of all files that end with `.log` in the place of the star, and it opens `count.txt` for the answer. Then it looks for `grep` in its list of folders, starts it, and waits.

So `grep` gets `-c`, `500` and the names of the files. It never sees the star, and it does not know about `count.txt`.

I see the error in my window, because errors come out of channel 2, and `>` moves only channel 1. The exit code is 2, so a script can see it too.

**The nuance:** when no file fits, the shells are different. zsh stops and says `no matches found`. bash leaves the star in the line, and the program gets it after all.
:::

### Decide

The folder of the coffee shop is full of old logs. Your agent wants to clean up, and asks for your yes: `rm *.log`. It has worked well all day, and you want to go home. You can say yes now, or you can look first. What do you do first, what do you do next, and why?

::: answer
First I look, because `rm` has no way back. `ls *.log` takes one second, and it shows me the names behind the star. I see `requests.log`. That is the log of today, and we still need it to find out why orders fail.

So I say no to this line, and ask for a smaller step: move the old logs into a folder with the name `old`. When nobody misses them after a week, we delete that folder.

I do not read every line with the same care, because then I would soon stop reading. A line that only reads may run. A line that deletes gets my full attention, also at the end of a good day.

**The nuance:** the agent may be in another folder than my window. Then my `ls` shows other files than its `rm` deletes. So I let it show me `pwd` and `ls` in its own shell.
:::
