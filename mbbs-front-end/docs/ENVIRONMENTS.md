# Environments & Production/Development Sync Process

This repository separates **Production** and **Development** cleanly while sharing the exact same application codebase.

---

## 1. Environment Matrix

| Setting | Production (`main` branch) | Development (`development` branch / `dev` repo) |
| :--- | :--- | :--- |
| **Branch / Remote** | `origin/main` | `origin/development` (and `dev/main` when a separate GitHub repo is attached) |
| **`src/environments/environment.ts`** | `production: true` | `production: false` |
| **`angular.json` (`build.defaultConfiguration`)** | `"production"` | `"development"` (source maps enabled, unminified) |
| **`angular.json` (`serve.defaultConfiguration`)** | `"production"` | `"development"` |
| **Student & CSE APIs** | `https://api.mbbs.net/api/v1`, `https://api2.mbbs.net/api/v1` | `https://api.mbbs.net/api/v1`, `https://api2.mbbs.net/api/v1` (or `http://localhost:3000/api/v1` for local backend) |
| **PeopleIndex Webhooks** | Live intake keys (`Website Enquiry` & `Portal Onboarding`) | Same intake keys + `npm run verify:webhooks` dry-run `/test` check |

---

## 2. How to Work & Sync Code

1. Make feature/bugfix changes on **`main`** (or merge into `main`), verify tests & production build, and push `origin/main`.
2. Run the automated sync script from `main`:
   ```bash
   npm run sync:dev
   ```
   What [`scripts/sync-dev-env.mjs`](../scripts/sync-dev-env.mjs) does automatically:
   - Merges the latest `main` code into `development`.
   - Applies the Development environment settings (`production: false` in [`environment.ts`](../src/environments/environment.ts), `"development"` default configuration in [`angular.json`](../angular.json)).
   - Commits if needed, pushes `origin/development`, and switches you back to `main`.

---

## 3. Connecting a Separate Development GitHub Repository (Optional)

If you create a separate empty GitHub repo (for example `https://github.com/mbbsnetofficial-commits/mbbs-front-end-dev.git`), attach it once as the `dev` remote:

```bash
git remote add dev https://github.com/mbbsnetofficial-commits/mbbs-front-end-dev.git
```

From that point onward, every run of `npm run sync:dev` automatically pushes the synced development branch to **both** `origin/development` and `dev/main`.
