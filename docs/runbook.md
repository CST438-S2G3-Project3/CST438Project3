# Developer Runbook

Follow these steps to configure your local development environment and run the application.

## 1. Clone the Repository
Ensure you are on the default branch, which contains the latest tested version of the codebase.
\`\`\`bash
git clone https://github.com/CST438-S2G3-Project3/CST438Project3.git
cd CST438Project3
\`\`\`

## 2. Environment Configuration
We use environment variables to manage configuration. You must create a local `.env` file before starting the application.

1. Copy the example file:
   \`\`\`bash
   cp .env.example .env
   \`\`\`
2. Open `.env` and fill in the required values. *The `.env.example` file contains safe, test-only credentials that work out-of-the-box for the local database instance.*
3. **Security Warning:** The `.env` file is ignored by Git. Never commit real production secrets to the repository.

## 3. Run the Application
We use Docker Compose to orchestrate the services.

\`\`\`bash
# Build and start the containers in detached mode
docker compose up -d --build
\`\`\`

To view the application logs:
\`\`\`bash
docker compose logs -f
\`\`\`

## 4. Run the Tests
Once the application is running, you can execute the automated test suite to verify your setup.

**Backend Tests (Spring Boot):**
\`\`\`bash
cd api
./gradlew test
\`\`\`

**Frontend Tests (Expo):**
\`\`\`bash
cd app
npm test
\`\`\`

## Secret Rotation Runbook

If a `.env` file is accidentally committed, shared, or exposed, **rotate the compromised secrets immediately** before attempting to scrub Git history.

### 1. Triage: What Needs Rotation?

| Variable | Sensitivity | Action Required |
| :--- | :--- | :--- |
| `SUPABASE_SERVICE_ROLE_KEY` | **Critical** (bypasses RLS) | **Rotate immediately** |
| `SUPABASE_DB_PASSWORD` | **Critical** (direct DB access) | **Rotate immediately** |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Low (public client key) | Optional (protected by RLS) |
| `EXPO_PUBLIC_SUPABASE_URL` | Public | No rotation needed |
| `EXPO_PUBLIC_API_URL` | Public | No rotation needed |

---

### 2. Rotate Secrets in Supabase

Log in to the [Supabase Dashboard](https://supabase.com/dashboard) and select this project.

#### A. Rotate `SUPABASE_SERVICE_ROLE_KEY`
1. Go to **Project Settings** → **API Keys**.
2. **If using the legacy `service_role` JWT key:**
   - Go to **Project Settings** → **JWT Keys** (or **API** → **JWT Settings**) and click **Generate a new JWT secret**.
   - *Warning:* This invalidates **all** existing user sessions (users will be logged out) and rotates both the legacy `anon` and `service_role` keys.
3. **If using the new API Keys (`sb_secret_...`):**
   - Click **Create new secret key**, copy the new key, and update your backend/CI environments first.
   - Once deployed and verified, **revoke/delete** the leaked key.

#### B. Rotate `SUPABASE_DB_PASSWORD`
1. Go to **Project Settings** → **Database**.
2. Under **Database password**, click **Reset database password**.
3. Generate a strong password and save it in the team password manager.
4. Update any direct Postgres connection strings (`DATABASE_URL`) in your backend, ORM (e.g., Prisma/Drizzle), or migration scripts.

#### C. Rotate `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Optional)
This key is bundled into the mobile app and is safe to expose publicly as long as **Row Level Security (RLS)** is enabled on all tables. If you still want to rotate it:
1. Go to **Project Settings** → **API Keys**.
2. Create a new publishable key, update the app environment, and publish a new app build / OTA update before revoking the old key.

---

### 3. Update Environments & Redeploy

Update the rotated values in every environment where they are stored:
- **Local development:** Update `.env` and notify team members to pull the new values from the password manager.
- **Expo / EAS:** Update environment variables via the [Expo Dashboard](https://expo.dev) or CLI (`eas env:update`).
- **Backend / API host:** Update environment variables (e.g., Vercel, Render, Fly.io, AWS) and trigger a redeploy.
- **CI/CD:** Update repository secrets in **GitHub** → **Settings** → **Secrets and variables** → **Actions**.

### 4. Verify & Clean Up
1. **Verify:** Confirm the backend can connect to Supabase, database migrations/queries succeed, and the mobile app authenticates normally.
2. **Audit logs:** Check Supabase **Logs** → **API / Postgres** for unexpected activity during the exposure window.
3. **Scrub Git history (if committed):** If the `.env` file was pushed to GitHub, remove it from Git history using [`git-filter-repo`](https://github.com/newren/git-filter-repo) or the [BFG Repo-Cleaner](https://rtyley.github.io/bfg-repo-cleaner/), force-push, and verify `.env` is listed in `.gitignore`.