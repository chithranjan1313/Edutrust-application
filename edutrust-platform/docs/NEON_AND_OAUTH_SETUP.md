# Connect Neon Postgres + OAuth (EduTrust)

Your Neon project (from console URL):
- Project: `rough-tree-61720829`
- Branch: `br-hidden-dawn-aovhvogm`

## 1. Get the Neon connection string

1. Open [Neon Console](https://console.neon.tech/app/projects/rough-tree-61720829)
2. Select branch **br-hidden-dawn-aovhvogm** (or main)
3. Click **Connect** / **Connection details**
4. Copy the **connection string** (URI), e.g.

```
postgresql://neondb_owner:YOUR_PASSWORD@ep-xxxxx.region.aws.neon.tech/neondb?sslmode=require
```

> Do **not** commit the real password. Put it only in `backend/.env`.

## 2. Configure backend

```bash
cd edutrust-platform/backend
cp .env.example .env
# Edit .env and paste DATABASE_URL=...
```

Install deps and run:

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

On startup you should see:

```
[EduTrust] Neon Postgres connected. Tables ready.
[EduTrust] Storage mode: neon-postgres
```

Health check: `GET http://localhost:8000/` → `"storage": "neon-postgres"`

Tables created automatically:
- `users`, `oauth_accounts`, `profiles`, `otps`, `documents`, `notifications`

## 3. OAuth (Google / Apple / LinkedIn / Meta)

### Backend

Set the matching env vars in `.env` (see `.env.example`).

Endpoints:
- `GET /auth/oauth/providers` — which providers are configured
- `POST /auth/oauth/login` — body:

```json
{
  "provider": "google",
  "idToken": "<from Expo AuthSession>",
  "accessToken": null,
  "firstName": null,
  "lastName": null
}
```

Backend **verifies** the token with the provider (no fake success).  
On success it creates/links the user in Neon and returns EduTrust JWTs.

### Mobile (Expo)

1. Install: `npx expo install expo-auth-session expo-crypto expo-web-browser`
2. Obtain provider token via AuthSession / native SDK
3. Call `authApi.oauthLogin({ provider, idToken })` (see `mobile/src/api/endpoints/auth.ts`)

Without client IDs configured, the API returns **503** with a clear message — it will not invent a successful login.

## 4. What stays in-memory for now

Universities catalog, shortlist, applications, SOP drafts still use the in-memory store.  
Users, phones, OTPs, OAuth links, and profiles persist in Neon when `DATABASE_URL` is set.

## Security notes

- Never return `debugOtp` in production
- Rotate `EDUTRUST_JWT_SECRET`
- Restrict CORS origins in production
- Use Neon pooled connection for serverless if needed (`-pooler` host)
