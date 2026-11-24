# Migrating sahir.fyi from Dad's server to Vercel

This is the step by step runbook. Do it in order. If you already followed docs/SETUP-GUIDE.html, steps 3 and 4 are done; carry on from step 5. Nothing in steps 1 to 6 affects the live site; the live site only moves in step 7, and step 8 undoes it in minutes if anything looks wrong.

Commands are for PowerShell on Windows. Lines starting with `#` are comments, not commands.

---

## Before you start (once)

You need these installed and signed in (see Phase 0 of the roadmap):

```powershell
git --version
node --version
gh auth status          # signed in to GitHub
vercel whoami           # signed in to Vercel (create the account with "Continue with GitHub")
```

**GitHub plan.** Protecting `main` and `dev` on a **private** repo needs GitHub Pro. As a registered student you can usually get Pro free through GitHub Education (education.github.com). If you would rather not, make the repo public instead; the site is public anyway, but then move `docs/CONTENT-SOURCES.md` out first because it references your weekly reports.

---

## 1. Keep a copy of what is live today

Even though the zip you have is the same site, take a snapshot of the server so you have a guaranteed fallback.

```powershell
mkdir C:\Users\sharm\Projects\sahir-fyi-live-backup-2026-11-23
sftp -i $env:USERPROFILE\.ssh\sahir_fyi sahir@3.109.208.241
```

then at the `sftp>` prompt:

```
cd site
lcd C:\Users\sharm\Projects\sahir-fyi-live-backup-2026-11-23
get -r .
bye
```

## 2. Unpack the repo

Unzip `sahir-fyi-repo.zip` into `C:\Users\sharm\Projects\` so you end up with `C:\Users\sharm\Projects\sahir-fyi`. It already contains Git history with two branches, `main` and `dev`.

```powershell
cd C:\Users\sharm\Projects\sahir-fyi
git log --oneline --all
git branch
code .
```

`code .` opens it in VS Code. From here you can ask Claude Code to do any of the following steps for you; it will read `CLAUDE.md` first.

## 3. Put it on GitHub

```powershell
gh repo create sahir-fyi --private --source . --remote origin --push
git push -u origin dev
```

Open the repo in the browser (`gh repo view --web`) and check the **Actions** tab: the **CI** workflow should run and go green on both branches.

## 4. Create the Vercel project

In the Vercel dashboard:

1. **Add New, Project**, then **Import** the `sahir-fyi` repo.
2. **Root Directory:** `apps/site` (click Edit next to it). This is important: it keeps `cv-latex`, `docs` and everything else outside the public site.
3. **Framework Preset:** Other. Leave Build Command and Output Directory empty: there is nothing to build, Vercel serves the folder as it is.
4. Click **Deploy**.
5. In **Settings, Git**, confirm **Production Branch** is `main`.
6. In **Settings, Deployment Protection**, keep **Standard Protection** on. Previews and `dev.sahir.fyi` then need your Vercel login to view, while the real production domain stays public.

You now have a working copy at a `*.vercel.app` address.

## 5. Check the Vercel copy thoroughly

Open the `.vercel.app` production URL and go through this list. Do not skip it; this is Manav's "verify, then verify again".

- [ ] Home page loads, the 3D machine scene animates, and the theme toggle switches light and dark
- [ ] About, Portfolio, Projects, News, CV and Contact all open from the menu
- [ ] Portfolio: the 3D template scene renders and the video clips play when scrolled to
- [ ] All five news posts open from the News page
- [ ] The CV PDF downloads
- [ ] The contact form opens your mail client
- [ ] A made up address such as `/nothing-here` shows your 404 page
- [ ] `/postdoc.html` redirects to the home page
- [ ] On your phone: menu works, nothing scrolls sideways

## 6. Set up the dev environment

1. Vercel, **Settings, Domains**, add `dev.sahir.fyi`, choose **Preview** and type `dev` as the Git branch.
2. Vercel shows a CNAME value. At Porkbun, **Domain Management, sahir.fyi, DNS**, add a new record: Type `CNAME`, Host `dev`, Answer = the value Vercel shows. This is a new record, so it does not touch the two existing A records.
3. Push any small change to `dev` (or redeploy it from Vercel) so the domain picks up a deployment.

Then protect the branches on GitHub, **Settings, Rules, Rulesets, New branch ruleset**:

- Target: `main` and `dev`
- Turn on: Restrict deletions, Block force pushes, Require a pull request before merging, Require status checks to pass (add **Site checks**)

## 7. Move the live domain (agree a time with Dad first)

Tell Dad you are doing it and when. Pick a quiet time. The DNS TTL is already 600 seconds, so most visitors switch within about 10 minutes, some within an hour.

1. Vercel, **Settings, Domains**, add `sahir.fyi`. When asked, also add `www.sahir.fyi` and set **www to redirect to sahir.fyi** (the sitemap uses the bare domain).
2. Vercel shows the exact records for your project. Typically the apex uses an A record (often `76.76.21.21`) and `www` uses a CNAME, but **use the values on your domain card, not these**.
3. At Porkbun, DNS for sahir.fyi:
   - Edit the A record for `sahir.fyi`: change `3.109.208.241` to the Vercel A value.
   - Delete the A record for `www.sahir.fyi`, then add a CNAME with Host `www` and the Vercel CNAME value.
   - Leave everything else alone. If you see any CAA records, tell Claude Code before continuing.
4. Wait until Vercel shows both domains as **Valid Configuration** and the certificate is issued.
5. Check from PowerShell:

```powershell
Resolve-DnsName sahir.fyi -Type A
Resolve-DnsName www.sahir.fyi
curl.exe -sI https://sahir.fyi | Select-String "HTTP|server"
```

The last line should show `server: Vercel`.

6. In GitHub, **Actions, Production smoke test, Run workflow**. It loads every key page on the real domain and fails loudly if any of them is broken.
7. Repeat the checklist in step 5 on `https://sahir.fyi`.

## 8. If anything goes wrong: roll back

At Porkbun, put the records back exactly as they were:

| Type | Host | Answer | TTL |
| --- | --- | --- | --- |
| A | sahir.fyi | 3.109.208.241 | 600 |
| A | www.sahir.fyi | 3.109.208.241 | 600 |

(and delete the `www` CNAME). Dad's server still has the site, so it comes back within the TTL. Nothing is lost.

## 9. Afterwards

- Keep Dad's copy in place for two weeks as a fallback, then tell him he can remove the `sahir.fyi` site, its certificate renewal and your SFTP login. Once DNS points away, his automatic certificate renewal for sahir.fyi will start failing, so he will want to switch it off.
- Remove the deploy from Dad's server from the roadmap: production is now Vercel only.
- Back up `C:\Users\sharm\.ssh\sahir_fyi` as the guide says, until Dad removes the login.

---

## Day to day after the move

```powershell
git switch dev
git pull
git switch -c update-news-december     # a branch for one change
# edit files, or ask Claude Code to
git add .
git commit -m "Add December news post"
git push -u origin update-news-december
gh pr create --base dev --fill
```

1. CI runs on the pull request; Vercel comments a preview link. Check it.
2. Merge into `dev`. It appears on `dev.sahir.fyi`.
3. When happy, open a PR from `dev` into `main` (`gh pr create --base main --head dev --fill`) and merge. Vercel deploys to sahir.fyi, then the smoke test runs.
4. To undo a bad release: Vercel, **Deployments**, pick the previous production deployment, **Promote** (instant rollback). Then fix forward on a branch.
