## In short

`.zshrc` is a text file with commands. The [shell](term:shell) zsh runs them each time you open a new terminal window, so your short names and settings are always there. Think of the opening list on the wall of our coffee shop: whoever opens in the morning reads it, and does every line. A new line on the list counts from the next morning.

## The problem

Every evening you count the drinks with `sort orders.txt | uniq -c`. You are tired of typing it, so you give it a short name. Such a name is called an [alias](term:alias):

```bash
alias drinks='sort orders.txt | uniq -c'
```

Now you type `drinks`, and the list is there. The next evening you open a new window and type `drinks` again. It does not work any more.

::drawing two-windows

### What people did before

- **Type it again.** In every new window, line after line. One day you forget one.
- **Copy it from a note.** Nobody has to remember it, but every day still begins with the same copying.

### Why this was the solution

zsh does the copying for you. Each time it starts for a person, it looks for the file `.zshrc` in your home folder. It runs every line in there, as if you typed it. Then it is your turn.

The price is that the file works in silence. A line from last year still runs in every new window, and you do not see it. Is something strange, and only on your computer? Then look here first.

Keep this picture in your head:

- **The file:** a list of normal commands, one below the other.
- **A new window:** a new zsh starts, and runs the list from top to bottom.
- **An open window:** it ran the list when it started. It does not look again.

## See it

You add the short name `drinks` to `.zshrc`, and you save the file. Now `drinks` is used in four places. Where does it work? Guess first, and then tap.

## How it works

The name already says what the file is:

::drawing name

1. **You open a window.** The terminal starts a new zsh in it.
2. **zsh looks for its files.** First comes the one for everybody on this computer, from the folder `/etc`. Then comes your own, `~/.zshrc`.
3. **It runs your file from top to bottom.** When two lines set the same thing, the later one wins.
4. **It shows the prompt.** Only now you can type. So a slow line in the file makes you wait in every new window.

### Three kinds of lines

Most lines are one of these:

- **A short name:** `alias drinks='...'` gives a long line a short name.
- **A value for programs:** `export EDITOR=nano` sets an [environment variable](term:environment-variable). That is a value with a name, and every program that you start can read it.
- **A folder with programs:** `export PATH="$HOME/bin:$PATH"` adds a folder to [PATH](term:path-variable).

The last one looks strange, but it is the most important one. In [Terminal and shell](topic:terminal), the shell went through a list of folders to find a program. `PATH` is that list, with a `:` between the folders. And `$HOME` is another way to write `~`.

So the line says: first my own folder `~/bin`, and then the list as it was. Now the shell also finds `send-list`, a small program that you put there:

::drawing path

::: closed What are .zprofile and .zshenv?
zsh knows more files like this one. The difference is who reads them:

| File | Who reads it |
|---|---|
| `.zshenv` | Every zsh, also one that runs a script |
| `.zprofile` | A login shell. On a Mac, every new Terminal window starts one |
| `.zshrc` | Every zsh that works with a person |

Keep `.zshenv` almost empty. Its lines run in every script on your computer, and nobody expects that.
:::

## Example

This is a complete `.zshrc` for somebody who works on the coffee shop app:

```zsh .zshrc
# Short names for long lines
alias drinks='sort orders.txt | uniq -c'

# Programs that need an editor open nano
export EDITOR=nano

# My own small programs
export PATH="$HOME/bin:$PATH"

# Allow notes like this one in a line that I paste
setopt interactive_comments
```

A line that starts with `#` is a note for people, and zsh skips it.

After a change, tell the open window to run the file once more:

```bash
source ~/.zshrc
```

Now this window knows the short name:

```bash
drinks
```

```text Output
      1 cappuccino
      1 espresso
      3 latte
      1 tea
```

::: closed Try it in 15 minutes
You need zsh. A Mac has it already. On Ubuntu and in WSL, `sudo apt install zsh` installs it.

Your real file stays as it is. zsh looks for its files in another folder when the variable `ZDOTDIR` names one. So you can practise in an empty folder, and nothing can break.

**1. Make a folder with orders and a small `.zshrc`.**

```bash
mkdir zshrc-practice
cd zshrc-practice
printf '%s\n' latte espresso latte tea cappuccino latte > orders.txt
echo "alias drinks='sort orders.txt | uniq -c'" > .zshrc
ls -A
```

`ls -A` also shows the names that begin with a dot.

**2. Start a second zsh that reads this file.**

```bash
ZDOTDIR=$PWD zsh
```

You see almost no difference, but now you are in a new shell. Type `drinks`, and the list is there.

**3. Add a line, and see who knows it.**

```bash
echo "alias best='drinks | sort -rn'" >> .zshrc
best
```

This fails with `command not found: best`. The shell ran the file before your change. So let it run the file again:

```bash
source .zshrc
```

Now type `best` once more, and it works.

**4. Use the short name in a script.** A [script](term:script) is a file with commands. This one has one line:

```bash
echo best > evening.sh
zsh evening.sh
```

It fails too, and here `source` does not help. Give the script the whole command:

```bash
echo 'sort orders.txt | uniq -c | sort -rn' > evening.sh
zsh evening.sh
```

**5. Clean up.** First leave the second shell:

```bash
exit
```

Then delete the practice folder:

```bash
cd ..
rm -r zshrc-practice
```

**6. Now your real file, if you like.** `touch` makes the file when it is not there yet, and `cp` keeps a copy. In nano, `Ctrl+O` and Enter save, and `Ctrl+X` closes.

```bash
touch ~/.zshrc
cp ~/.zshrc ~/.zshrc.backup
nano ~/.zshrc
```
:::

## Common mistakes

### I changed the file, and nothing happens

You see: `zsh: command not found: drinks`. But the line is in the file, and you saved it.
Why: Your window ran the file when it opened. It does not look again.
Fix: Type `source ~/.zshrc`, or open a new window.

### Suddenly no command works

You see: `zsh: command not found: ls`, and the same for almost every other command.
Why: A line in your file makes a new `PATH` and forgets the old one, like `export PATH="$HOME/bin"`.
Fix: Type `PATH=/usr/bin:/bin`, and this window works again. Then open the file, and write `:$PATH` behind the folder.

### zsh says "bad assignment"

You see: `.zshrc:3: bad assignment`, in every new window.
Why: There is a space next to the `=`, like in `alias drinks = '...'`. The shell cuts the line at every space.
Fix: Take out the spaces. The number in the message is the line, here line 3.

### My short name does not work in a script

You see: `evening.sh:1: command not found: drinks`
Why: A [script](term:script) is a file with commands. The zsh that runs it works without a person, so it skips `.zshrc`.
Fix: Write the whole command into the script. Do not load your `.zshrc` there, because then the script works only on your computer.

### I cannot find the file

You see: There is no `.zshrc` in your home folder.
Why: Names that begin with a dot are hidden. And on a new computer, the file may not be there yet.
Fix: `ls -A ~` shows hidden names too. Is it missing? Then `touch ~/.zshrc` makes an empty one.

## Think like a senior

### The script works for me, and fails for the timer

You know now that a script skips your `.zshrc`. So `evening.sh` has no short names in it. It counts the drinks and gives the list to `send-list`, your own program in `~/bin`. You test it in your window, and it works. In the evening, a timer on the computer starts the same script, and it fails with `command not found: send-list`.

The script is the same. The difference is who started it. Every program gets a copy of the exported values from the shell that starts it. Your window had read `.zshrc`, so the script got your long `PATH`. The timer never reads your file, so its `PATH` is short.

| What reaches the script? | You start it | A timer starts it |
|---|---|---|
| Your short names | no | no |
| Exported values, like `PATH` | yes | no |

So a script can need your `.zshrc` without reading it, and you do not notice. Test it like a stranger. `env -i` starts a program with none of your values:

```bash
env -i zsh evening.sh
```

What works like this does not need your file. A timer, a server or a colleague can run it too, when the same programs are there.

### The six questions

1. No money, but time. Every line runs in every new window. `time zsh -i -c exit` shows how long your start takes.
2. For everything that a script, a server or a colleague needs. And for a value that you need once. Type that in the window, and it is gone with the window.
3. `PATH`. A new tool puts its folder in front, and suddenly another version of a program runs. `which -a node` shows all places, and the first one wins.
4. Keep a copy before every change. When nothing works any more, `zsh -f` starts a shell that skips your file.
5. It is plain text, and every program that you start gets the exported values. So no password and no token belongs in it. Many people also put this file online, and forget what is inside.
6. Nobody, and that is the trap. Your colleague does not have your file, so some things work only for you.

## You and the agent

### What the agent can do

It can explain a file that grew over years, and write a cleaner one. Let it work on a copy:

```prompt A task for the agent
Explain my file ~/.zshrc, with one short sentence for each line.
- Do not change it. Write a cleaner version to ~/zshrc-new/.zshrc.
- Take out only lines that do nothing, and say why for each one.
- Keep the order of all lines that change PATH.
- Test the new version: ZDOTDIR=~/zshrc-new zsh -i -c 'echo it works'
Then show me the difference between the two files.
```

### What you decide

- If the agent may read the file at all. Most agents send what they read to a server. So look for passwords and tokens first, and take them out.
- Where a line belongs. Only you need it while you type? Then it is for `.zshrc`. A script or a colleague needs it? Then it belongs in the project.
- Which tools may write in it. Many installers add their own lines.

### What you check before you accept it

The new file is not in use yet, so take your time:

1. `zsh -n ~/zshrc-new/.zshrc` reads it without running it. It finds a missing quote, but not a wrong name.
2. `diff ~/.zshrc ~/zshrc-new/.zshrc` shows every line that is different. You can say why for each one.
3. Keep a copy of the old file, and put the new one in its place. Leave your window open until a second one opens without a message, and `ls` works in it.

## How it connects

### Learn first

- [Terminal and shell](topic:terminal): It shows what the shell does with one line. This file is a list of such lines.

### Works together with

- [npm](topic:npm): The shell finds a tool that npm installed only when its folder is in `PATH`.

## Take it with you

- `.zshrc` is a list of commands. Every new window runs it before your first line.
- An open window does not know your change, and a script never reads the file.
- The file belongs only to you. What a script or a colleague needs belongs in the project.

### Sources

- [zsh manual, startup files](https://manpages.debian.org/trixie/zsh-common/zsh.1.en.html), zsh and Debian
- [Use zsh as the default shell on your Mac](https://support.apple.com/en-us/102360), Apple
- [Use environment variables in Terminal on Mac](https://support.apple.com/guide/terminal/use-environment-variables-apd382cc5fa-4f58-4449-b20a-41c53c006f8f/mac), Apple

All commands ran with zsh 5.9 on Linux. zsh is the standard shell on a Mac since macOS 10.15.

## Two questions

### Understand

You add a short name to `.zshrc` and save the file. The window that is open does not know it. A new window does, and a script does not. Explain why, for all three.

::: answer
zsh runs `.zshrc` once, when it starts for a person.

The open window started before my change, so it ran the old list. A new window starts a new zsh, and this one runs the new list. A script gets its own zsh too, but no person types there. So it skips the file.

**The nuance:** exported values still reach a script that I start from my window, because every program gets a copy of them. So a script can look independent, and still need my file.
:::

### Decide

Every evening you type `drinks`, a short name from your `.zshrc`. From Monday on, a colleague closes the shop on some evenings. The owner also wants the list at six o'clock every day, without anybody typing. You can send your colleague your line for their own `.zshrc`. Or you can write a script and put it into the folder of the app. What do you do first, what do you do next, and why?

::: answer
First I send the line, if my colleague closes tonight. It takes a minute, and the work gets done.

Next I write `evening.sh` and put it into the folder of the app. A timer never reads a `.zshrc`, so a short name cannot help there. And two copies of one line will be different some day. Then we have two lists, and nobody knows which one is right.

My own `drinks` stays, but now it only starts the script. So there is one place to repair.

**The nuance:** a timer starts in another folder, and with a short `PATH`. So the script goes to its own folder first, with `cd`. And I test it once with `env -i`, before I trust it.
:::
