#!/usr/bin/env bash
set -euo pipefail

REPO_SLUG="HarishNeralla2006/harix-industries"
COMMIT_MSG="${1:-chore: deploy Harix Industries interactive engineering showcase}"

echo "==> [1/5] Verifying production build..."
npm ci || npm install
npm run build

echo "==> [2/5] Initializing Git repository & committing files..."
if [ ! -d ".git" ]; then
  git init -b main
else
  git checkout -B main
fi

git add -A
if ! git diff --cached --quiet; then
  git commit -m "$COMMIT_MSG"
else
  echo "    Working tree clean; no new commit needed."
fi

echo "==> [3/5] Ensuring GitHub repository $REPO_SLUG exists..."
if command -v gh >/dev/null 2>&1; then
  if ! gh repo view "$REPO_SLUG" >/dev/null 2>&1; then
    gh repo create "$REPO_SLUG" --public --source=. --remote=origin
  else
    if ! git remote get-url origin >/dev/null 2>&1; then
      git remote add origin "https://github.com/$REPO_SLUG.git"
    fi
  fi
else
  echo "ERROR: GitHub CLI (gh) is not installed. Install from https://cli.github.com/ and run 'gh auth login'."
  exit 1
fi

echo "==> [4/5] Pushing to origin/main..."
git push -u origin main

echo "==> [5/5] Deploying to Vercel production..."
npx --yes vercel --prod --yes

echo ""
echo "Deployment complete!"
echo "Next step — permanently lock harixindustries.is-a.dev (\$0/forever):"
echo "  1. Fork https://github.com/is-a-dev/register"
echo "  2. Copy domain-registration/harixindustries.json -> domains/harixindustries.json"
echo "  3. Open a Pull Request to https://github.com/is-a-dev/register/compare"
