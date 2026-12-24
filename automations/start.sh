#!/bin/sh
# Every automation starts with this:  sh automations/start.sh lesson
#
# It takes the newest version of "main", gets the tools, and says what there is to do today.
# It never throws work away: when it finds work that is not on GitHub, it stops.
set -eu
role=${1:?"say who asks: lesson, visual or maintenance"}

stop() {
  echo "STOP: $1 Change nothing, and tell the owner."
  exit 1
}

[ -z "$(git status --porcelain)" ] || stop "There are changes that are not in a commit."

# Take the whole history, because the privacy check reads all of it.
main="+refs/heads/main:refs/remotes/origin/main"
git fetch --quiet --unshallow origin "$main" 2>/dev/null || git fetch --quiet origin "$main"

if git show-ref --quiet --verify refs/heads/main && [ -n "$(git log --oneline origin/main..main)" ]; then
  stop "Your \"main\" has commits that are not on GitHub."
fi
git switch --quiet --force-create main origin/main

# Every commit has the public noreply address of the owner, and no other name.
git config user.name NEASL
git config user.email 321566083+NEASL@users.noreply.github.com
git config commit.gpgsign false

npm ci --silent
npm run --silent todo -- "$role"
