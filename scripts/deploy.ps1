param(
  [string]$CommitMessage = "chore: deploy Harix Industries interactive engineering showcase"
)

$ErrorActionPreference = "Stop"
$RepoSlug = "HarishNeralla2006/harix-industries"

Write-Host "==> [1/5] Verifying production build..." -ForegroundColor Cyan
npm install
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "==> [2/5] Initializing Git repository & committing files..." -ForegroundColor Cyan
if (-not (Test-Path ".git")) {
  git init -b main
} else {
  git checkout -B main
}

git add -A
git diff --cached --quiet
if ($LASTEXITCODE -ne 0) {
  git commit -m $CommitMessage
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} else {
  Write-Host "    Working tree clean; no new commit needed." -ForegroundColor DarkGray
}

Write-Host "==> [3/5] Ensuring GitHub repository $RepoSlug exists..." -ForegroundColor Cyan
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
  Write-Error "GitHub CLI (gh) is not installed. Install from https://cli.github.com/ and run 'gh auth login'."
  exit 1
}

$null = gh repo view $RepoSlug 2>$null
if ($LASTEXITCODE -ne 0) {
  gh repo create $RepoSlug --public --source=. --remote=origin
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} else {
  $null = git remote get-url origin 2>$null
  if ($LASTEXITCODE -ne 0) {
    git remote add origin "https://github.com/$RepoSlug.git"
  }
}

Write-Host "==> [4/5] Pushing to origin/main..." -ForegroundColor Cyan
git push -u origin main
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "==> [5/5] Deploying to Vercel production..." -ForegroundColor Cyan
npx --yes vercel --prod --yes
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ""
Write-Host "Deployment complete!" -ForegroundColor Green
Write-Host "Next step — permanently lock harixindustries.is-a.dev (`$0/forever):" -ForegroundColor Yellow
Write-Host "  1. Fork https://github.com/is-a-dev/register"
Write-Host "  2. Copy domain-registration/harixindustries.json -> domains/harixindustries.json"
Write-Host "  3. Open a Pull Request to https://github.com/is-a-dev/register/compare"
