## In short

`.zshrc` is a text file with commands, in your home folder. The [shell](term:shell) zsh runs all of them each time you open a terminal window, before you can type. So your settings and your short names for long commands are always there, like the first cell of a notebook that runs by itself. `cat ~/.zshrc` shows you your own file: normal commands, one below the other.

## The problem

With the programs from [the last lesson](topic:terminal), one line tells you what is broken in the coffee shop, and how often:

```bash
grep ' 500 ' requests.log | cut -d ' ' -f 3 | sort | uniq -c
```

```text Output
     20 /orders
```

You want to know this every morning, but you do not want to type it again. So you give the line a short name, an [alias](term:alias):

```bash
alias errors="grep ' 500 ' requests.log | cut -d ' ' -f 3 | sort | uniq -c"
```

Now you type `errors`, and the answer is there. The next morning you open a new window, go into the same folder, and type `errors` again:

```text Output
zsh: command not found: errors
```

Nobody deleted anything. The short name was only in the memory of yesterday's shell, and that shell is gone.

### What people did before

- **Type it again.** In every new window, line after line. One day you forget one, or you type it wrong.
- **Copy it from a note.** Nobody has to remember the line. But every day still begins with the same copying.

### Why this was the solution

zsh does the typing for you. Each time it starts for a person, it looks for the file `.zshrc` in your home folder, and runs every line.

The dot in the name hides the file, so a normal `ls` does not show it. And `rc` is an old short form of "run commands".

The price is that the file works in silence. A line from last year still runs in every new window, and nobody sees it. Is something strange, and only on your computer? Then look here first.

Keep this picture in your head:

- **The file:** normal commands. While nobody runs them, they do nothing.
- **A new window:** a new zsh starts, and runs the file once, from top to bottom.
- **An open window:** it ran the file when it started, and does not look again. A notebook does the same with a module that you import and then change.

## See it

Here are three lines to try: your alias, a value with the name of the log, and the same value with `export`. You can write each one in three places, and one of them is the [script](term:script) `report.sh`, a file with commands. [cron](term:cron) is a timer, and it starts this script every morning at 06:00. Guess before you tap: which place also works for cron?

## How it works

This happens when you open a window:

1. **The terminal starts a new zsh.** This [process](term:process) has none of your short names, and it knows nothing about your other windows.
2. **zsh looks for its files.** First comes the one for everybody on this computer, from the folder `/etc`. Then comes your own, `~/.zshrc`.
3. **It runs your file from top to bottom.** When two lines set the same thing, the later one wins.
4. **It shows the prompt.** Only now you can type. So a slow line in the file makes you wait in every new window.

After a change, you tell an open window to run the file once more:

```bash
source ~/.zshrc
```

### Three kinds of lines

- **A short name:** `alias errors="..."`. The quotes keep the long line in one piece. It is only text: when a command begins with `errors`, zsh puts the long line in its place.
- **A value:** `LOG=~/coffee-shop/requests.log`. There is no space next to the `=`. In a later line, `$LOG` gives you the value.
- **A value for programs:** `export LOG=~/coffee-shop/requests.log`. Now it is an [environment variable](term:environment-variable), and every program that you start gets a copy. In Python, this is `os.environ["LOG"]`.

### PATH, the list of folders

In the last lesson, the shell went through a list of folders to find a program. This list is a value too, and its name is [PATH](term:path-variable). There is a `:` between the folders.

You have a small program of your own, `send-report`, in the folder `~/bin`. By its name alone, the shell finds it only when this folder is in the list. So your file needs one more line, and it matters how you write it:

::drawing path

`$PATH` stands for the list as it was. When you forget it, your line makes a new list with only one folder. And `which -a python3` shows you every folder that has this program, the winner first.

### One level deeper

A script can know your value, but never your short name. And cron knows neither. Why?

Every window and every script is a process of its own, and it does not see the memory of another one. Your values can reach it at only one moment: the start. You know the list from the last lesson: a new program gets its words, a folder, three channels, and a copy of the settings. `export` decides what is in this copy.

Here is the proof. `zsh -c` starts a second zsh, a child, and lets it run one line:

```bash
LOG=requests.log
zsh -c 'echo "The child has [$LOG]"'
export LOG
zsh -c 'echo "The child has [$LOG]"'
zsh -c 'LOG=other.log; echo "The child has [$LOG]"'
echo "My window has [$LOG]"
```

```text Output
The child has []
The child has [requests.log]
The child has [other.log]
My window has [requests.log]
```

The first child got nothing, because the value had no `export` yet. The second one got a copy. The third one changed its copy, and your window did not notice.

So a value goes down, from the process that starts to the one that is started. It never goes back up, and never to the side. If you know `subprocess.run(command, env=values)` from Python: `export` puts a name into these `values`, for every command that comes after it.

That is also why `source` exists. It starts no child. Your own zsh reads the lines, as if you typed them here.

::: guess For a Python project you type `source .venv/bin/activate`. What does `zsh .venv/bin/activate` do?
Nothing that you can see. The file `activate` puts the folder `.venv/bin` in front of `PATH`. Here a child does that with its own copy, and then it ends.

Your window still has the old list, so `python` is still the old one. With `source`, your own zsh runs the file, and the new list stays.
:::

::: closed Which other files are there, and what does bash read?
When it starts, zsh can read four files from your home folder, in this order:

| File | Who reads it |
|---|---|
| `.zshenv` | Every zsh, also one that runs a script |
| `.zprofile` | A login shell. On a Mac, every new Terminal window starts one |
| `.zshrc` | Every zsh that works with a person |
| `.zlogin` | A login shell again, at the end |

Most people need only `.zshrc`. And `.zshenv` looks like the answer for cron, because a script reads it too. But then its lines run in every zsh script on your computer, and nobody who reads the script sees that.

bash has the same idea with other names: `.bashrc` for a window, and `.bash_profile` for a login shell.
:::

::: simplified
cron first starts a small shell with the name `sh`, and that one starts your script. So there is one more process in between. The rule stays the same: a copy at the start, and nothing else.
:::

## Example

This is a complete `.zshrc` for your work on the coffee shop app:

```zsh .zshrc
# My own small programs
export PATH="$HOME/bin:$PATH"

# Where the log is. My scripts read this value too
export LOG=~/coffee-shop/requests.log

# What is broken, and how often
alias errors="grep ' 500 ' $LOG | cut -d ' ' -f 3 | sort | uniq -c"

# Allow notes like these in lines that I paste
setopt interactive_comments
```

`LOG` is the whole path now, because a new window starts in your home folder, and not in `coffee-shop`. And it stands above the alias, because in double quotes zsh fills in `$LOG` at the moment when it runs that line. In single quotes, it would do this each time you type `errors`.

Load the file, and then ask:

```bash
source ~/.zshrc
```

```bash
errors
```

```text Output
     20 /orders
```

Now the owner of the shop wants two numbers every morning at 06:00. So the app gets a new piece, the script `report.sh`:

```zsh report.sh
requests=$(grep -c . $LOG)
errors=$(grep -c ' 500 ' $LOG)
echo "$requests requests, $errors errors"
```

`$( )` puts the output of a command into the line, and `grep -c .` counts all lines that are not empty. You try the script, and it works:

```bash
zsh ~/coffee-shop/report.sh
```

```text Output
100 requests, 20 errors
```

So you give it to cron. `crontab -e` opens the table of cron, and you add one line: minute 0, hour 6, every day.

```text crontab
0 6 * * * zsh ~/coffee-shop/report.sh > ~/report.txt
```

Would you go home now? In "Think like a senior" you see what the owner gets the next morning.

::: closed Try it in 15 minutes
You need zsh. A Mac has it already. On Ubuntu and in WSL, `sudo apt install zsh` installs it.

Your real file stays as it is. zsh looks for its files in another folder when the variable `ZDOTDIR` names one. So you can practise in your own folder, and nothing can break.

**1. Make the folder and the log.** It is the same log as in the last lesson:

```bash
cd ~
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

**2. Write a `.zshrc` in this folder.** Copy the complete file from above, and open the small editor nano:

```bash
nano .zshrc
```

Paste the text. `Ctrl+O` and Enter save it, and `Ctrl+X` closes nano. Now start a second zsh that reads this file:

```bash
ZDOTDIR=$PWD zsh
```

You see almost no difference, but now you are in a new shell. Type `errors`, and the answer is there.

**3. Add a line, and see who knows it.**

```bash
echo 'alias orders="grep -c POST $LOG"' >> .zshrc
orders
```

This fails with `command not found: orders`. Your zsh ran the file before the change. So let it run the file again:

```bash
source .zshrc
```

Now type `orders` once more. It says 50.

**4. Make the script.** Open nano with `nano report.sh`, and paste the three lines from above. Then run it twice, first as you, and then like cron:

```bash
zsh report.sh
env -i PATH=/usr/bin:/bin zsh report.sh < /dev/null
```

```text Output
100 requests, 20 errors
0 requests, 0 errors
```

Can you say why? Then write `LOG=~/coffee-shop/requests.log` above the three lines, and run both again. Now they say the same.

**5. Clean up.** First leave the second shell with `exit`. Then delete the practice folder:

```bash
cd ~
rm -r coffee-shop
```

**6. Now your real file, if you like.** `touch` makes the file when it is not there yet, and `cp` keeps a copy:

```bash
touch ~/.zshrc
cp ~/.zshrc ~/.zshrc.backup
nano ~/.zshrc
```
:::

## Common mistakes

### I changed the file, and nothing happens

You see: `zsh: command not found: errors`. But the line is in the file, and you saved it.
Why: Your window ran the file when it opened. It does not look again.
Fix: Type `source ~/.zshrc`, or open a new window.

### Suddenly no command works

You see: `zsh: command not found: ls`, and the same for almost every command.
Why: A line in your file makes a new `PATH` and forgets the old one, like `export PATH="$HOME/bin"`.
Fix: Type `PATH=/usr/bin:/bin`, and this window works again. Then open the file, and write `:$PATH` behind your folder.

### zsh says "bad assignment"

You see: `/home/you/.zshrc:3: bad assignment` in every new window. And nothing below this line works.
Why: There is a space next to the `=`, like in `alias errors = "..."`. zsh stops there, and skips the rest of the file.
Fix: Take out the spaces. The number in the message is the line, here line 3.

### My short name does not work in a script

You see: `report.sh:1: command not found: errors`
Why: A script has its own zsh, and that one works without a person. So it skips `.zshrc`, and an alias is never in the copy.
Fix: Write the whole command into the script. Do not load your `.zshrc` there, because then the script works only on your computer.

### The file is not there

You see: `cat: /home/you/.zshrc: No such file or directory`
Why: On a new computer, nobody has made this file yet. zsh also works without it.
Fix: `touch ~/.zshrc` makes an empty one. To see it, type `ls -A ~`, because a normal `ls` hides names that begin with a dot.

## Think like a senior

### The report says 0 errors, and nobody notices

The next morning, the report is there:

```text Output in report.txt
0 requests, 0 errors
```

It looks like a quiet night. But 20 orders failed, and nothing tells you: there is no message, and the exit code is 0.

No line in `report.sh` says where the log is. In your window it worked, because the script got a copy of your `LOG`. cron never reads your `.zshrc`, so there `$LOG` is empty. For a shell, an empty value is no mistake. The word disappears, and `grep` gets no file name. So it reads channel 0, finds nothing there, and counts 0.

| What reaches the script? | You start it | cron starts it |
|---|---|---|
| Your short names | no | no |
| Your exported values | yes | no |
| `PATH` | your long list | `/usr/bin:/bin` |
| The current folder | where you are | your home folder |

You do not have to wait until 06:00 to see this. `env -i` starts a program without your values. Here it gets only the short `PATH` of cron, and an empty channel 0:

```bash
env -i PATH=/usr/bin:/bin zsh ~/coffee-shop/report.sh < /dev/null
```

```text Output
0 requests, 0 errors
```

A missing program is loud: `command not found: send-report`. A missing value is quiet, and the answer looks good. So what a script needs stands in the script itself. Here it is one line at the top: `LOG=~/coffee-shop/requests.log`.

The same test helps before a server, an editor or an agent runs your script. They all have other settings than your window.

### The six questions

1. No money, but time. Every line runs in every new window. `time zsh -i -c exit` shows how long your start takes.
2. For everything that a script, a server or a colleague needs. And for a value that you need once: type it in the window, and it is gone with the window.
3. `PATH`. A new tool puts its folder in front, and suddenly another version of a program runs. `which -a node` shows all places.
4. A window that is open still has the old settings, so leave one open while you change the file. From there you put your copy back. And `zsh -f` starts a zsh that skips your file.
5. The file is plain text, and every program that you start gets the exported values. So no password and no token belongs in it. Many people even keep this file in a public Git repo with the name `dotfiles`.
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

- If the agent may read the file at all. Most agents send what they read to a server, so take out passwords and tokens first.
- Where a line belongs. What only you type is for `.zshrc`. What a script or a colleague needs is for the project.
- Which tools may write in it. Many installers add their own lines. Is there a `(base)` in front of your prompt? It comes from the lines of `conda init`.

### What you check before you accept it

1. `zsh -n ~/zshrc-new/.zshrc` reads it without running it. It finds a missing quote, but not a wrong name.
2. `diff ~/.zshrc ~/zshrc-new/.zshrc` shows every line that is different. You can say why for each one.
3. Keep a copy of the old file. Leave your window open until a second one opens without a message, and `ls` works in it.

## How it connects

### Learn first

- [Terminal and shell](topic:terminal): It shows what the shell does with one line. This file is a list of such lines.

### Works together with

- [npm](topic:npm): The shell finds a tool that npm installed only when its folder is in `PATH`.

## Take it with you

- `.zshrc` is a list of commands. Every new window runs it once, before your first line.
- A process gets a copy of the exported values at its start. Nothing goes back up, and nothing goes to the side.
- What only you type belongs in `.zshrc`. What a script needs stands in the script.

### Sources

- [zsh manual, startup files](https://manpages.debian.org/trixie/zsh-common/zsh.1.en.html), zsh and Debian
- [Use zsh as the default shell on your Mac](https://support.apple.com/en-us/102360), Apple
- [Use environment variables in Terminal on Mac](https://support.apple.com/guide/terminal/use-environment-variables-apd382cc5fa-4f58-4449-b20a-41c53c006f8f/mac), Apple
- [Shell Execution Environment](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_13), The Open Group
- [crontab](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/crontab.html), The Open Group

All commands ran with zsh 5.9 and the cron of Ubuntu 24.04. zsh is the standard shell on a Mac since macOS 10.15.

## Two questions

### Understand

In the morning you start Jupyter from a terminal window. Later you add `export LOG=...` to `.zshrc`. In your notebook, `os.environ["LOG"]` says `KeyError: 'LOG'`. You type `source ~/.zshrc` in a window, and you restart the kernel. The error is still there. Why, and what helps?

::: answer
Jupyter got a copy of the exported values when it started this morning, and `LOG` was not there yet. Jupyter starts every kernel. So a new kernel gets a copy of the same old values.

`source` changed only the window where I typed it. Nothing goes from there to a program that runs already.

So I stop Jupyter, and start it again from a window that knows `LOG`.

**The nuance:** `os.environ["LOG"] = "..."` in the first cell works at once, without a restart. But only this kernel knows it, and the programs that it starts. The next notebook begins without it.
:::

### Decide

You type `errors` every morning. From Monday on, a colleague looks at the log too. And next month the order service gets a second error, 503, that you want to count as well. You can send your line, and your colleague puts it into their own `.zshrc`. Or you write a script, and put it into the folder of the app. What do you choose, and what does it cost you?

::: answer
I write the script. Two copies of one line will be different some day. Next month I add the 503 to my own line, and forget the other one. Then we have two numbers, and nobody knows which one is right.

It costs me a bit of work. The script must say itself where the log is, and somebody must look after it. For a line that only I use, this would be too much. So my other short names stay in my file.

Is the script not ready on Monday? Then I send the line first, because that takes a minute. And my own `errors` stays, but from then on it only starts the script.

**The nuance:** it works in my window, and that proves nothing. My window has `LOG`, and the window of my colleague does not. So I run the script once with `env -i` before I give it away.
:::
