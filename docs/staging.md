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

```bash
git switch staging
git merge my-feature-branch      # or cherry-pick what you want to try
git push                         # Vercel deploys dev.formula-k.tn, the Action migrates the staging DB
```

When it works on staging, open the PR from the feature branch to `main` as usual.
`staging` is disposable: force-reset it to `main` whenever it drifts
(`git switch staging && git reset --hard origin/main && git push --force`).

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
same name, so production's own variables don't need to change for staging to work.
