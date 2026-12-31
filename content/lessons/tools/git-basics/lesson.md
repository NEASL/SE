## In short

Git keeps the history of a folder. When a step is done, `git commit` saves the whole folder, with one sentence that says why, and such a saved state is a [commit](term:commit). `git log` shows all of them, and you can compare two, take one back, or put the work of two people together. You need no server for this: the whole history is in the folder `.git`, next to your files.

## The problem

Since 09:40, every order fails. In [Terminal and shell](topic:terminal), three commands on the log ended with a good question: what changed at 09:40? The folder on the server should know it:

```text Output of ls
menu.json      server.old.js
package.json   server.old2.js
server.js      server.works.js
```

Which of the four files ran yesterday? Does `server.works.js` still fit this `menu.json`? No name says when, and no name says why.

There is a second problem. This week, two of us work on `server.js`. Whoever saves last wins, and the work of the other one is gone. There is no error, so nobody notices it.

### What people did before

- **Copies with a date.** Our server makes one every night, and each has 290 MB. It says how the folder was at 02:00. It never says who changed what, and why.
- **One after the other.** Older tools locked a file for the one who opened it. Nobody lost work, and everybody waited.
- **One history, on one server.** So you could not save a step without the network. And when that server broke, the history was gone.

### Why this was the solution

Git came in 2005, for the code of Linux, where very many people change the same files. With Git, everybody has the whole history on their own computer. So a commit needs no network, and it took 7 ms in our test. You make many small ones, and talk to the server later.

This has a price. Each file is in three places at once, and most of the strange moments with Git come from there. And what was in the history once is hard to get out again.

Keep this picture in your head:

- **Folder:** the files, as your editor shows them.
- **[Staging area](term:staging-area):** the next commit, as `git add` put it together.
- **History:** the commits. Each one knows the one before it.

## See it

This is a very small Git, and it gives the same answers and ids as the real one. Type a line, or take an example, and run it. First change the menu and add it, and then change it once more before you commit. Which of the two changes is in the commit?

## How it works

1. **`git init` makes the folder `.git`.** Now your folder is a [repository](term:repository). Everything that Git knows is in there. Your own files stay normal files.
2. **You work as always.** Git does not watch you. It compares only when you ask, with `git status`.
3. **`git add` copies a file into the staging area,** as it is at this moment. So you choose: two of your three changes belong together, and the third one waits.
4. **`git commit` makes a commit out of it:** all files, your name, the time, your sentence, and the id of the commit before.
5. **The branch moves on.** A [branch](term:branch) is a name for one commit, like `main`. After each commit, the name points to the new one. This is why a new branch costs nothing: it is a small file with one id in it.

### When two people push

A server can have the repository too. For you, it is a [remote](term:remote). `git push` sends your commits there, and `git pull` gets the ones of the others. What happens when two people do this on the same day?

::drawing push

Compare this with the last cup of tea in [Databases](topic:databases). There, a lock makes the second guest wait. Here nobody waits, and the second one gets a no. Both stop the same thing: that the last one wins, and nobody notices.

There is a way around it. `git push --force` says "take mine, whatever is there". Then D is gone from `main`.

### One level deeper

What is an id like `6bd7728`? A commit is a short text, and you can read it:

```bash
git cat-file -p HEAD
```

```text Output
tree 4f6a2859d87877f7080f729678e20b9e284b518b
author You <you> 1798689632 +0000
committer You <you> 1798689632 +0000

Take and show orders
```

`HEAD` means the commit where you are. `tree` is the id of the list of all files, and from the second commit on, there is also a line `parent`. Git writes the word `commit` and the length in front of this text. Then it calculates the id with SHA-1, which makes 40 signs out of any text. You can do that without Git. On a Mac, write `shasum` in the place of `sha1sum`:

```bash
(printf 'commit %s\0' "$(git cat-file -s HEAD)"
 git cat-file commit HEAD) | sha1sum
git rev-parse HEAD
```

```text Output
6bd77283798dc73f768f8c08ebf91f83f33bda2b  -
6bd77283798dc73f768f8c08ebf91f83f33bda2b
```

So the id is not a number that Git gave away. It says what is inside. And because the `parent` is inside too, each id depends on everything before it:

::drawing chain

So nobody can change an old commit in silence. `git commit --amend` looks as if it repairs the last one. In truth it makes a new commit with a new id, and moves the branch there. The old one is still in `.git`.

::: guess A folder has 10 MB. You make 1,001 commits, and each one holds the whole folder. How big is `.git`?
We tried it with 1,001 files, and changed one line each time: 11 MB. Copies of the folder would need 10 GB.

The id comes from what is inside. So a file that did not change has the same id in every commit, and Git keeps it only once. Before it packed everything with `git gc`, there were 45 MB. It does this by itself from time to time.
:::

::: simplified
SHA-1 is old. With a lot of effort, somebody can make two files with the same id. Git looks for this trick and stops, and a new repository can use the stronger SHA-256.
:::

## Example

The folder `order-service` is a repository now, and version 2 broke at 09:40. What changed?

```bash
git log --oneline
```

```text Output
6bc96e5 (HEAD -> main) Save the price with each order
e837eb9 Say when the service is ready
6500dfc Take and show orders
```

The first line is the suspect, because it is the newest. `git show` says what is in it:

```bash
git show 6bc96e5 -- server.js
```

```text Output, the important lines
-  const order = { id: orders.length + 1, drink: request.body.drink };
+  const { drink } = request.body;
+  const { cents } = menu.find(({ name }) => name === drink);
+  const order = { id: orders.length + 1, drink, cents };
```

A line with `-` went away, and a line with `+` is new. So since 09:40, the service looks for each drink in a menu. In [Find the cause of a bug](topic:find-the-cause), we found out why this fails. But the guests wait now, so first we start the old image, as in [Docker](topic:docker). Then the code must follow:

```bash
git revert --no-edit 6bc96e5
```

```text Output
[main bdac02f] Revert "Save the price with each order"
 2 files changed, 1 insertion(+), 6 deletions(-)
 delete mode 100644 menu.json
```

`git revert` deletes nothing in the history. It makes a new commit that does the opposite. So everybody can read what happened, and the idea with the price is still there for the repair.

And what belongs into the repository? Everything that a new computer cannot make by itself. The file `.gitignore` names the rest:

```text .gitignore
node_modules/
.env
```

`npm ci` makes the first one again. The second one holds the password of the database.

::: closed Try it in 15 minutes
You need Git and [Node.js](term:node-js). `git --version` shows yours. On a Mac, this line also offers to install it.

**1. Say who you are.** Git asks for a name and an address, and takes any text. Both go into each commit, and everybody who has the repository can read them. So for public work, take an address that may be public:

```bash
git config --global user.name "You"
git config --global user.email "you"
```

**2. Make a repository and its first commit:**

```bash
mkdir git-shop
cd git-shop
git init -b main shop
cd shop
echo '{"latte":350,"tea":280}' > menu.json
echo 'console.log("Order service");' > server.js
echo '.env' > .gitignore
git add .
git status
git commit -m "Take and show orders"
```

**3. Change a file twice.** Only one of the two changes is in the commit:

```bash
echo 'console.log("version 2");' >> server.js
git add server.js
echo 'console.log("version 3");' >> server.js
git commit -m "Say the version"
git show
git status
```

**4. Take a commit back.** `git restore` throws the change away that is in no commit. Then `git revert` makes the opposite of the last commit:

```bash
git restore server.js
git revert --no-edit HEAD
git log --oneline
```

**5. Work with a second person.** The server is only a folder here, and the colleague is a second copy:

```bash
git init --bare -b main ../server.git
git remote add origin ../server.git
git push -u origin main
git clone ../server.git ../colleague
```

Now both change the same line. Your colleague pushes first:

```bash
cd ../colleague
echo '{"latte":360,"tea":280}' > menu.json
git commit -am "Latte costs 3.60"
git push
cd ../shop
echo '{"latte":370,"tea":280}' > menu.json
git commit -am "Latte costs 3.70"
git push
```

Read the word behind the `!`. Then get the commit of your colleague:

```bash
git pull --no-rebase
cat menu.json
```

Git stops with `CONFLICT`, and shows both versions between `<<<<<<<` and `>>>>>>>`. It cannot know the right price. Ask your colleague, write one line into the file, and then finish it:

```bash
echo '{"latte":360,"tea":280}' > menu.json
git commit -am "Keep the price of 3.60"
git push
git log --oneline --graph
```

**6. Look for a password.** It goes into a commit, and out again. Then the last line looks one commit back:

```bash
echo 'PGPASSWORD=tiger' > .env
git add --force .env
git commit -m "Use the database"
git rm --cached .env
git commit -m "Take the password out"
git show HEAD~1:.env
```

**7. Clean up.** This deletes the folder with everything in it:

```bash
cd ../..
rm -rf git-shop
```
:::

## Common mistakes

### My last change is not in the commit

You see: The commit is online, and the repair is missing. `git status` says `Changes not staged for commit: modified: server.js`.
Why: You changed the file after `git add`. The commit took the staging area, and not your folder.
Fix: Add the file again, and make one more commit. `git diff --staged` shows before each commit what will be in it.

### Git ignores my .gitignore

You see: `node_modules/` stands in the file, and `git status` still shows files from there.
Why: `.gitignore` only counts for files that Git does not know. Somebody added these before.
Fix: `git rm -r --cached node_modules` takes them out of the next commit, and leaves them in your folder. Then commit.

### Two hours of work are gone

You see: `git restore server.js` printed nothing, and the file is like yesterday.
Why: Git put the old file into your folder. Your change was in no commit, so Git never had it.
Fix: Commit half steps too, on a branch of your own. Let an agent ask you before `git restore`, `git reset --hard` and `git clean`.

### The commits of my colleague disappeared from main

You see: `+ 78e1c56...af17c12 main -> main (forced update)`
Why: A push was rejected, and somebody sent it again with `--force`.
Fix: The old commits are still on the computer of your colleague. There, `git branch rescue 78e1c56` gives them a name again. Then tell the server to refuse a forced push to `main`.

## Think like a senior

### Deleted is not gone

When the orders moved into the database, the file `.env` with its password went into commit `4ed359c`. Then we tried to get it out again:

| What we did | Who can still read the password |
|---|---|
| Deleted `.env`, and made a new commit | Everybody with a copy. It is one commit lower |
| Made the history again without it, and used `--force` | Everybody with an old copy. And the server still had it too |
| Changed the password in the database | Everybody, but it opens nothing any more |

In the second row, `git log` was clean. But this line still worked, also on the server:

```bash
git show 4ed359c:.env
```

```text Output
PGPASSWORD=tiger
```

No branch leads to this commit any more, but Git keeps it for some weeks. On a website for repositories, it can stay even longer. And a copy on another computer never hears about your repair.

So the order is: **first change the password, and then clean up.** In a public repository, assume that somebody has read it already.

The same thing saves you on a bad day. After a wrong command, `git reflog` lists the last commits where you were, also the ones without a name. `git branch rescue 4ed359c` brings one back. Git hardly ever loses a commit. What it loses is work that you never committed.

### The six questions

1. No money. It costs some confusing days at the start, and one honest sentence for each step.
2. For big files that change often, like videos or copies of a database. Everybody would download every old version.
3. A merge that looks fine. A colleague gave `priceOf` a new name, and you used the old one in a new file. Git found no conflict, and Node.js said `does not provide an export named 'priceOf'`. So the tests run after each merge.
4. `git revert` takes a commit back, and nobody loses anything. The database does not come along: old code can meet a new table.
5. The name in a commit is only text. `git -c user.name="The owner" commit` worked, and nobody asked. So what counts is who may push to `main`, and only the server can check this.
6. Everybody with a copy. And when a [pipeline](topic:ci-cd) builds from `main`, a push is a new version for the guests.

## You and the agent

### What the agent can do

It knows all commands, also the dangerous ones. It writes good messages, and with `git bisect` it finds the commit that broke something. But it cannot know which old work still matters to you:

```prompt A task for the agent
My push to main was rejected. A colleague pushed first. Put both works together.
- First show me the commits that only I have, and the ones that only the server has.
- Never use push --force, reset --hard, clean or restore without my yes.
- Is there a conflict? Show me both versions, and say what each one wanted. I decide.
- Add files by their names, and never with "git add .".
- Run all tests after the merge, also when there was no conflict.
At the end, show me git log --oneline --graph, and prove that no commit of the two is missing.
```

### What you decide

- What belongs into one commit. You want to take it back alone one day, see [small commits](topic:small-commits).
- Who may push to `main`, and if anybody may use `--force` there.
- What never goes in: passwords, and the data of guests. There is no real way back.
- Which history may change. Your own commits before the push: yes. Commits that others have: no.

### What you check before you accept it

1. **The right files.** `git show --stat` lists the files of the last commit. One that you did not expect is a question.
2. **The right lines.** Read `git diff --staged` before the commit. It is short when the step is small.
3. **What goes out.** `git log --oneline origin/main..main` shows the commits that your next push sends.
4. **No secret.** `git log --all --oneline -- .env` must print nothing.

## How it connects

### Learn first

- [Terminal and shell](topic:terminal): Git is a program with words and options, and there `rm` has no way back.

### Works together with

- [Work with agents](topic:work-with-agents): A commit before the work is the way back when the result is wrong.
- [npm](topic:npm): The lock file goes into Git, and `node_modules` does not.

### Comes after

- [Small changes and clean commits](topic:small-commits): It asks how big a step should be.
- [Security basics](topic:security-basics): It says where a password should live.
- [CI/CD pipelines](topic:ci-cd): A push starts the tests and the way to the guests.
- [Infrastructure as code](topic:infrastructure-as-code): Then servers and networks have a history too.
- [Read code you did not write](topic:read-code): The history says why a strange line is there.

## Take it with you

- A commit takes what `git add` put into the staging area, and not what your editor shows.
- An id is calculated from what is inside, and from the commit before. So a commit never changes. Every repair makes a new one.
- What you committed is hard to lose. That is good for your work, and bad for a password.

### Sources

- [Recording Changes to the Repository](https://git-scm.com/book/en/v2/Git-Basics-Recording-Changes-to-the-Repository), the book Pro Git
- [Git Objects](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects), the book Pro Git
- [git gc](https://git-scm.com/docs/git-gc), Git docs
- [Removing sensitive data from a repository](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository), GitHub docs

All commands ran with Git 2.47.3 and Node.js 26.15 on Linux.

## Two questions

### Understand

You change the price of the latte, and type `git add prices.js`. Then you see a typing mistake, repair it in your editor, and run the tests. They are green. You type `git commit -m "New price"` and `git push`. A colleague gets your commit, and there the tests are red. Why? And how could you have seen it before?

::: answer
`git add` copied the file with the typing mistake into the staging area. My repair changed only the folder. So the commit has the mistake, and the push sent it.

My tests ran in the folder, and there the repair was in the file. So they tested something that no commit has.

`git status` shows this: `prices.js` is there twice, once as "to be committed" and once as "not staged". `git diff --staged` shows the wrong line itself.

**The nuance:** "it works on my computer" often means that my folder has more than my commits. So the honest test starts with a fresh copy of the repository. A [pipeline](topic:ci-cd) does this after each push.
:::

### Decide

On Monday morning, a colleague sees that the file `.env` is in the repository since Friday, with the password of the database. The repository is private, and five people have a copy. The colleague says: "I make the history again without the file and push it with `--force`. In ten minutes it was never there." You could also change the password. Then the service must start again, and for a minute in the busy morning nobody can order. What do you do first, what do you do next, and why?

::: answer
First I change the password, and take the bad minute. In the earlier lessons, our way back was the last good version. Here this does not help, because nobody can unread a password. As long as it opens the database, a clean history only looks safe.

Next I look into the database: did somebody log in since Friday who is not our service? Then I put `.env` into `.gitignore`, take the file out with a normal commit, and tell the others.

I leave the old history as it is. The password in it opens nothing now. New ids for everybody would cost all five an hour, and one of them could lose work.

**The nuance:** the database takes no connections from the internet, so the password alone was not enough for a stranger. This is a second wall, and it is good to have it. But "private" is only a setting. On the day when the repository becomes public, its whole history does too.
:::
