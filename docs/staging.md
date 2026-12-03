# Staging and releases

`main` is staging. Production only changes when a GitHub Release is published.

| | Staging | Production |
| --- | --- | --- |
| URL | dev.formula-k.tn (behind Vercel login) | www.formula-k.tn |
| Git branch | `main` | `production` (moved only by the Release workflow) |
| Vercel environment | Preview, git branch `main` | Production (Vercel's production branch is `production`) |
| Neon branch | `staging`, a copy of production | `main` |
| Migrations | `migrate-staging` in `database.yml`, on every merge to `main` | `release.yml`, when a release is published |
| Meta Pixel | off | on (`src/lib/metaPixel.ts` enables it only on Vercel Production) |
| Search engines | blocked (`robots.ts` returns `Disallow: /` on preview) | indexed |

## Day to day

1. Branch from `main`, open a PR into `main`. CI verifies migrations; Vercel
   builds a PR preview (on the staging database).
2. Merge. Vercel deploys dev.formula-k.tn and `migrate-staging` migrates the
   staging database. Test there.

## Release

1. GitHub → **Releases → Draft a new release**.
2. **Choose a tag**: type a new one (e.g. `v2026.12.15`), target **`main`**.
   Generate release notes if you like.
3. **Publish release**. The Release workflow (Actions tab):
   - checks the commit is on `main` and newer than what production runs,
   - migrates the production database,
   - fast-forwards `production` to that commit, and Vercel deploys formula-k.tn.

Drafts do nothing. If `main` holds something that must not ship yet, revert it
on `main` first (or release an earlier commit of `main` that is still newer than
production).

**Rollback**: Vercel → Deployments → the previous production deployment →
**Instant Rollback**. Releasing an older commit fails on purpose: `production`
only moves forward. Migrations are not rolled back, so keep schema changes
backward compatible (add columns before using them, drop them a release later).

**Hotfix**: PR into `main`, check on dev.formula-k.tn, publish a release.

## Reset the staging data

The Neon branch `staging` is a copy-on-write child of production. To throw away
everything done on staging and start again from today's production data:

- Neon console → Branches → `staging` → **Reset from parent**, or
- `npx neonctl branches reset staging --parent --project-id <NEON_PROJECT_ID>`

The connection string does not change, so nothing in Vercel or GitHub needs
updating. After a reset, re-run `migrate-staging` (Actions → Database → Run
workflow on `main`): `main` usually carries migrations production doesn't have yet.

## What staging shares with production

Staging data starts as a copy of production, so it holds real customer names,
phones and emails. Treat it as production data: don't share the admin login.

- **R2 media**: staging reads the production bucket with a read-only token, so
  images show but uploads and deletes fail on staging. Never give staging a
  read-write token: deleting a media item there would delete the production file.
- **SMTP**: the same sender. Anything that sends mail from staging (password
  reset, order mail) reaches the real address in the copied data.
- **PAYLOAD_SECRET**: shared, so the copied users can log in to staging.

## Setup (done once, kept for reference)

- **Neon**: branch `staging` from the production branch. The Vercel Neon
  integration is connected to **Production only**.
- **GitHub**: environment `staging` with secret `STAGING_DATABASE_URL` (pooled
  URL of the Neon `staging` branch). Repository secrets `DATABASE_URL` and
  `PAYLOAD_SECRET` serve the Release workflow.
- **Vercel → Settings → Git**: Production Branch = `production`.
- **Vercel → Environment Variables, Preview** (all branches): `DATABASE_URL` =
  the staging URL, so PR previews never touch production data.
- **Vercel → Environment Variables, Preview, git branch `main`**:
  `NEXT_PUBLIC_SERVER_URL` and `PAYLOAD_PUBLIC_SERVER_URL` =
  `https://dev.formula-k.tn`, `GLOW_PREVIEW_PHONES` = the testers' numbers,
  `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` = a Cloudflare R2 token with
  **Object Read only**. Branch-scoped values override the all-branches ones.
- **Vercel → Domains**: `dev.formula-k.tn` assigned to git branch `main`; OVH
  CNAME `dev` → the value Vercel shows.
- **GitHub rulesets**: `main` requires a PR; `production` blocks force pushes
  and deletions.
