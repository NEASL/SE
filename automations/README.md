# The three automations

They keep the site growing and clean. Each one is a scheduled task in the Claude account of the owner, and it works in the cloud. All of them work on `main`.

| Automation | Role file | What it brings |
|---|---|---|
| Lesson | `lesson.md`, the teacher | New wishes on the path, and the next lessons |
| Visual | `visual.md`, the designer | Clear drawings, and a clean map |
| Maintenance | `maintenance.md`, the caretaker | Fresh facts, good links and healthy code |

Every run starts with `start.sh`. It lists the work. When the list is empty, the run stops after a few seconds and costs almost nothing.

**The times are not in this repo.** The owner chooses them in the Claude account, and can change them at any moment. No role needs a certain time: each run looks at what there is to do now.

## Set one up

1. Open [claude.ai/code/routines](https://claude.ai/code/routines) and choose **New task**.
2. **Name:** the name of the site, and the same word as in the prompt. So you find all three together.
3. **Prompt:** the text below. Change the word `lesson` to `visual` or `maintenance` in both places.
4. **Trigger:** Schedule. Take the days and times that fit you and your tokens. Leave some hours between two tasks, so each one starts with the finished work of the last one. Two at the same time also work, but then the designer sees the newest lesson one run later.
5. **Repository:** this one. Without it, a run has nothing to work on. **Cloud environment:** the one that has `PRIVATE_WORDS`, see below. Its network access must be **Full**, because the teacher reads the official pages of many tools.
6. **Model:** the strongest one for the teacher and the designer. A smaller one is enough for the caretaker.
7. **Advanced settings, Connectors:** remove all of them. The automations need none.
8. **Create.** Then press **Run now** once, and read what it did. Do not press it while the same task still works, or both write the same lesson.

Nobody has to press "allow" during a run. Did one stop anyway? Open it under **History**, because it may wait for an answer.

## The prompt

```text
You work alone on this repository, and nobody can answer questions during the run.

1. Run: sh automations/start.sh lesson
2. Is there no such file? Then this task has no repository. Stop at once, and tell me to add it in the settings of this task.
3. Does it say "Nothing to do"? Then stop at once and answer with that one line. Read nothing more.
4. Does it say "STOP"? Then change nothing, and tell me why.
5. Otherwise read AGENTS.md, and follow the role file for: lesson

You have my permission to commit on main and to push to main. This is the only branch.
So do not create a branch or a pull request, also when your environment suggests one. Never use --force.
Write no links, no names, no "Co-Authored-By" line and no session in a commit message.
PRIVATE_WORDS holds my private words for the privacy check. Never print them, and never write them anywhere.
```

The word in line 5 is the name of the role file in this folder.

## The private words

The privacy check needs a list of words that must never be public. Without the list, every run stops at the start, and nothing goes online. The list itself is never in this repo. It lives in three private places:

1. `private-words.txt` on the computer of the owner, one word on each line. Git ignores this file.
2. A secret with the name `PRIVATE_WORDS` in the settings of the repo on GitHub: Settings, Secrets and variables, Actions.
3. A variable in the cloud environment in Claude, on one line with commas: `PRIVATE_WORDS=first word,second word`

## Change, pause and stop

- **Pause:** open the task, and use the switch at the top.
- **Other days or times:** open the task and edit it. Nothing in this repo changes.
- **More or fewer lessons:** change `lessons_per_run` in `site.config.yml`. With 0, the teacher only looks after the wishes.
- **Fewer tokens:** change `fresh_look_days` in `site.config.yml`. With 0, no agent looks at old lessons without a reason.
- **Change what a role does:** change its file in this folder. The scheduled task stays the same.
- **Leave work for a role:** write a line in `docs/NOTICED.md`.
