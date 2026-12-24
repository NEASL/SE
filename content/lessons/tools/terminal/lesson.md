## In short

The [terminal](term:terminal) is a window where you type commands and read the answers. The [shell](term:shell) is the program in that window: it reads your line, finds the right program, and starts it. Think of our coffee shop: the terminal is the counter, the shell is the barista, and the programs are the machines. You say one line, and the barista knows what to do.

## The problem

It is evening in the coffee shop. The file `orders.txt` holds the drinks of the day, one on each line. The owner of the shop asks: how many lattes did we sell?

You open the file and count with your finger. With 6 drinks this works. With 600 you lose count, and tomorrow evening you do it all again.

::drawing by-hand

### What people did before

- **Paper cards.** Before there were terminals, people gave their program to the computer room on a stack of cards. The answer came back later, on paper. One typing mistake, and they waited again.
- **Clicks.** Windows and a mouse came later, and they are great to look at things. But a click is hard to save, to repeat tomorrow, or to send to a colleague.

### Why this was the solution

The first terminals were machines with a keyboard, and a printer or a screen. You typed a line, and the answer came at once. Today a window plays this machine.

It is still here, because a command is text. You can save it, change one word, and run it again tomorrow. You can send it to a colleague, or read what an agent wants to do.

This has a price. A window with buttons shows you what is possible. The terminal shows an empty line, and you must know the words. And it does what you say at once, without asking if you are sure.

Keep this picture in your head:

- **Terminal:** the window. It takes your keys and shows text. It knows no commands.
- **Shell:** the program in the window. It reads your line and decides what to start. On a Mac it is zsh, and on many Linux computers it is bash.
- **Program:** it does the work, like `grep` or `git`. Then it ends, and the shell is ready for your next line.

## See it

Two days, two files with orders. You want to read both, so you type `cat *.txt`. The answer is there before you can blink, but six things happen on the way. Play them, and keep your eyes on the star.

## How it works

A command is a short sentence with a fixed order: first the program, then what it should do.

::drawing one-line

1. **The shell shows its [prompt](term:prompt).** This is a short text that often ends with `%` or `$`. It means: I am ready for you.
2. **You type a line and press Enter.** The shell cuts it into words, at every space.
3. **The shell replaces the short signs.** `*.txt` becomes the names of all files here that end with `.txt`. The sign `~` becomes your home folder, the one with your own files.
4. **It looks for the program.** It goes through a list of folders, and takes the first file with the right name. `which sort` shows you what it finds.
5. **It starts the program and waits.** A program that is running is called a [process](term:process). It writes its answer into the same window.
6. **The program ends, and the prompt is back.** No prompt means that something is still running.

### You are always in a folder

A shell stands in one folder, like you stand in one room. The name `orders.txt` means: the file with this name in this folder. So the same line can work here, and fail one folder further.

These commands are enough for the first week:

| You want to | You type |
|---|---|
| see where you are | `pwd` |
| see what is here | `ls` |
| go into a folder | `cd coffee-shop` |
| go one folder up | `cd ..` |
| read a file | `cat orders.txt` |
| read how a program works | `man sort`, and `q` to leave |

Two keys save most of the typing. `Tab` completes a name that you began, and the arrow up brings back your last line.

::: simplified
The star and `~` are not the only signs that the shell replaces. Quotes, `$` and brackets have a meaning too. You will meet them when you need them.
:::

::: closed Why is cd not a program?
Most commands are programs, so they are files on your disk. `cd` is different, because it is a part of the shell:

```bash
type cd
type sort
```

```text Output
cd is a shell builtin
sort is /usr/bin/sort
```

Every process has its own place, the folder where it stands. When the shell starts a program, that program can only change its own place. Then it ends, and the shell still stands in the old folder. So the shell must do this step itself.
:::

## Example

These are the drinks of today:

```text orders.txt
latte
espresso
latte
tea
cappuccino
latte
```

How many lattes? `grep` finds the lines with a word, and with `-c` it only counts them:

```bash
grep -c latte orders.txt
```

```text Output
3
```

The owner likes it, and now wants the number for every drink. No small program does all of this. But two of them can do it together:

```bash
sort orders.txt | uniq -c
```

```text Output
      1 cappuccino
      1 espresso
      3 latte
      1 tea
```

::drawing pipe

The sign `|` is called a [pipe](term:pipe). It hands the answer of the left program to the right one, and not to the window. `sort` puts the same drinks next to each other. `uniq -c` turns the same neighbours into one line, and counts them.

This is the big idea of the shell: small programs that do one thing well, together in one line. Tomorrow evening the same line works again, also with 600 drinks.

::: closed Try it in 15 minutes
Every program here is on your computer already. On a Mac, press Command and the space bar, type `Terminal`, and press Enter. On Windows, first [install WSL](https://learn.microsoft.com/en-us/windows/wsl/install), which gives you a real Linux terminal.

**1. Make a folder, and a file with orders.**

```bash
mkdir coffee-shop
cd coffee-shop
printf '%s\n' latte espresso latte tea cappuccino latte > orders.txt
ls
```

`printf` writes each drink on its own line. The sign `>` sends the answer into a file, and not to the window. Careful: when the file is there already, `>` replaces everything in it.

**2. Answer the owner.** Run both commands from above. Then put the best seller at the top. `sort -rn` sorts by number, and the biggest one comes first:

```bash
sort orders.txt | uniq -c | sort -rn
```

**3. Sell one more latte.** The sign `>>` adds a line at the end of a file:

```bash
echo latte >> orders.txt
```

Now press the arrow up until your line from step 2 is back, and run it again.

**4. Make three mistakes on purpose.** Then you know them when they come. First a typing mistake:

```bash
gerp latte orders.txt
```

Then the right line in the wrong folder:

```bash
cd ..
grep -c latte orders.txt
cd coffee-shop
```

And last a line without the name of a file. Press `Ctrl+C` to get out:

```bash
grep latte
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

You see: `grep: orders.txt: No such file or directory`. But you can see the file on your screen.
Why: The program looks in the folder where your shell stands, and that is another one.
Fix: `pwd` shows where you are, and `ls` shows what is there. Then go to the right folder with `cd`.

### A name with a space breaks the command

You see: `cat new menu.txt` complains about a file `new` that nobody has.
Why: The shell cuts the line at every space. So `cat` gets two names, `new` and `menu.txt`.
Fix: Put the name in quotes: `cat "new menu.txt"`. Or give the file a name without a space, like `new-menu.txt`.

### The prompt does not come back

You see: You press Enter, and then nothing. There is no answer and no prompt.
Why: The program is still running. It needs time, or it waits for a text from you. `grep latte` without a file does that.
Fix: Press `Ctrl+C`. It sends the program a [signal](term:signal) to stop. On a Mac this is the key Control, not Command.

## Think like a senior

### The program never sees your star

What does `rm` get when you type `rm *.txt`? Most people say: a star. But the shell changed the line before `rm` started. It is like "the same for all of us, please" at the counter. The barista turns this into four real orders, and the machine never hears the word "same".

You can look at the finished line. `echo` only shows its words, so nothing is deleted here:

```bash
echo rm *.txt
```

```text Output
rm menu.txt orders.txt
```

You wanted to delete the orders, and the menu would be gone too. Now look at what one space can do:

| You type | `rm` gets |
|---|---|
| `rm *.txt` | `menu.txt` and `orders.txt` |
| `rm * .txt` | every file in the folder, and then `.txt` |
| `rm "*.txt"` | one name with a star in it, and no file has it |

For the second line, zsh asks if you are sure. bash does not ask, and in a [script](term:script) nobody asks. `rm` cannot protect you either, because it does not know what you meant. So look at the line after the shell, not before it. First `ls` or `echo` with the same star, and only then `rm`.

One warning: `echo` covers only one command. What stands behind `&&`, `;`, `|` or `>` still happens.

### The six questions

1. No money, but practice. The first days feel slow, because nothing on the screen helps you.
2. To look at something, like a photo or the design of a page. And when your commands grow into a real program. Google's guide draws that line at 100 lines.
3. One command in the middle. The shell goes on with the next line, also after an error, so the end can look fine. With `&&` between two commands, the second one runs only when the first one worked.
4. You cannot. `rm` does not know the Trash, and `mv` and `>` replace a file with the same name without a question. So make a copy first, or keep the folder in [Git](topic:git-basics).
5. Every line runs with all your rights, also one from a website or an agent. And most shells keep your lines in a history file, so never type a password into a command.
6. Everybody who uses your line. The same program can have other options on a Mac than on a Linux server. So try the line where it must work.

## You and the agent

### What the agent can do

Most coding agents use the same programs as you, and know hundreds of options. So you do not have to. Say what you want to know, and set the limits:

```prompt A task for the agent
The file orders.txt has one drink on each line.
Show me how often each drink was sold, with the best seller first.
- Use one line, with programs that every Mac and Linux computer has.
- Only read. Do not change or delete any file.
- Show me the line before you run it.
Then explain each part of the line in a few words.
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
4. **Is the answer right?** Check it in a second way. All drinks together must be as many as the lines in the file, and `wc -l orders.txt` counts those.

## How it connects

### Works together with

- [Work with agents](topic:work-with-agents): Many agents work with commands in a terminal, so you can follow what they do.

### Comes after

- [The .zshrc file](topic:zshrc): It gives your long lines short names, in every new window.
- [npm](topic:npm): You use it from the terminal, to install code that others wrote.
- [Git basics](topic:git-basics): It gives your files the way back that the shell does not have.
- [Docker](topic:docker): You type all its commands in a terminal.

## Take it with you

- The terminal is the window. The shell is the program that reads your line and starts other programs.
- The shell changes your line first, and then the program starts. `echo` in front shows you the finished line.
- There is no undo. Look first, keep a copy, and then press Enter.

### Sources

- [Shell Command Language](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html), The Open Group
- [Terminal User Guide](https://support.apple.com/guide/terminal/welcome/mac), Apple
- [Command line crash course](https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Environment_setup/Command_line), MDN
- [Shell Style Guide](https://google.github.io/styleguide/shellguide.html), Google

All commands ran with zsh 5.9 and bash 5.2 on Linux. On a Mac, an answer can have fewer spaces.

## Two questions

### Understand

You type `grep -c latte *.txt` and press Enter. What does the shell do before `grep` starts, and what does `grep` get? Why is this much more important when the command is `rm`?

::: answer
The shell cuts the line into words. It puts the names of all files that end with `.txt` in the place of the star. Then it looks for `grep` in its list of folders, starts it, and waits.

So `grep` gets `-c`, `latte` and the names of the files. It never sees the star.

With `rm`, these names decide what is deleted. `rm` cannot know that I meant other files. So I look at the names first, with `ls *.txt`.

**The nuance:** when no file fits, the shells are different. zsh stops and says `no matches found`. bash leaves the star in the line, and the program gets it after all.
:::

### Decide

The folder of the coffee shop is full of old order files. Your agent wants to clean up, and asks for your yes: `rm *.txt`. It has worked well all day, and you want to go home. You can say yes now, or you can look first. What do you do first, what do you do next, and why?

::: answer
First I look, because `rm` has no way back. `ls *.txt` takes one second, and it shows me the names behind the star. I see `menu.txt`, and the menu is not old.

So I say no to this line, and ask for a smaller step: move the old orders into a folder with the name `old`. When nobody misses them after a week, we delete that folder.

I do not read every line with the same care, because then I would soon stop reading. A line that only reads may run. A line that deletes gets my full attention, also at the end of a good day.

**The nuance:** the agent may stand in another folder than my window. Then my `ls` shows other files than its `rm` deletes. So I let it show me `pwd` and `ls` in its own shell.
:::
