# Staging: dev.formula-k.tn

Staging is where we test and break things. Production stays clean.

| | Production | Staging |
| --- | --- | --- |
| URL | www.formula-k.tn | dev.formula-k.tn |
| Git branch | `main` | `staging` |
| Vercel environment | Production | Preview, git branch `staging` |
| Neon branch | `main` (production) | `staging`, a copy of production |
| Migrations | GitHub Action `migrate` on push to `main` | GitHub Action `migrate-staging` on push to `staging` |
| Meta Pixel | on | off (`src/lib/metaPixel.ts` enables it only on Vercel Production) |
| Search engines | indexed | blocked (`robots.ts` returns `Disallow: /` on preview) |

## Daily use

Every change goes through staging first:

1. Branch from `staging`, open the PR **into `staging`**. CI verifies migrations.
2. Merge it. Vercel deploys dev.formula-k.tn and `migrate-staging` migrates the
   staging database. Test there.
3. **Release**: open a PR from `staging` into `main` and merge it with a **merge
   commit** (never squash or rebase: `staging` would drift from `main` and every
   later release would show old commits again). The merge deploys production and
   `migrate` migrates the production database.

`staging` holds work that is not released yet, so never force-reset it.

**Hotfix**: branch from `main`, PR into `main`, then merge `main` back into
`staging` (`git switch staging && git pull && git merge origin/main && git push`).

## Reset the staging data

The Neon branch `staging` is a copy-on-write child of production. To throw away
everything done on staging and start again from today's production data:

- Neon console → Branches → `staging` → **Reset from parent**, or
- `npx neonctl branches reset staging --parent --project-id <NEON_PROJECT_ID>`

The connection string does not change, so nothing in Vercel or GitHub needs updating.
After a reset, re-run the `migrate-staging` job (Actions → Database → Run workflow on
`staging`) if `staging` carries migrations that `main` does not have yet.

## What staging shares with production

Staging data starts as a copy of production, so it holds real customer names,
phones and emails. Treat it as production data: don't share the admin login.

- **R2 media**: staging reads the production bucket with a read-only token, so
  images show but uploads and deletes fail on staging. Never give staging a
  read-write token: deleting a media item there would delete the production file.
- **SMTP**: the same sender. Anything that sends mail from staging (password
  reset, order mail) reaches the real address in the copied data.
- **PAYLOAD_SECRET**: shared, so the copied users can log in to staging.

## One-time setup (done once, kept here for reference)

1. **Neon**: create branch `staging` from the production branch. Copy its pooled
   connection string.
2. **GitHub**: create the environment `staging` and add the secret
   `STAGING_DATABASE_URL` (the string from step 1) to it.
3. **Vercel → Settings → Environment Variables**, Preview, git branch `staging`:
   - `DATABASE_URL` = the string from step 1
   - `NEXT_PUBLIC_SERVER_URL` and `PAYLOAD_PUBLIC_SERVER_URL` = `https://dev.formula-k.tn`
   - `GLOW_PREVIEW_PHONES` = the testers' numbers
   - `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` = a Cloudflare R2 token with
     **Object Read only** on the bucket
4. **Vercel → Settings → Domains**: add `dev.formula-k.tn`, assign it to the git
   branch `staging`. At OVH, add the CNAME record Vercel shows (`dev` → `cname.vercel-dns.com.`).
5. Push the `staging` branch.

Branch-scoped Preview variables override the all-branches Preview values of the
same name. `DATABASE_URL` for all Preview deployments also points at the staging
database (the Neon integration is connected to Production only), so PR previews
never touch production data.

dev.formula-k.tn is behind Vercel Authentication: sign in to Vercel to open it.
