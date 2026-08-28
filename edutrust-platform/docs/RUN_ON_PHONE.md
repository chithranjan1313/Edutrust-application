# Fix: "Couldn't reach the backend at http://localhost:8000"

On a **physical phone**, `localhost` is the phone itself — not your computer.

## Steps

### 1. Start the backend so it listens on all interfaces

```bash
cd edutrust-platform/backend
# activate venv if you use one
pip install -r requirements.txt
# IMPORTANT: --host 0.0.0.0 (not 127.0.0.1 only)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 2. Find your computer's LAN IP

**Windows:** `ipconfig` → IPv4 (e.g. `192.168.1.42`)  
**Mac/Linux:** `ip addr` or `ifconfig` → e.g. `192.168.1.42`

Phone and PC must be on the **same Wi‑Fi**.

### 3. Point the app at that IP

```bash
cd edutrust-platform/mobile
EXPO_PUBLIC_API_URL=http://192.168.1.42:8000 npx expo start
```

Replace `192.168.1.42` with your real LAN IP.

Or create `mobile/.env`:

```
EXPO_PUBLIC_API_URL=http://192.168.1.42:8000
```

Then restart Expo (`r` in terminal or reload the app).

### 4. Allow firewall

Windows Firewall may block port 8000 — allow Python/uvicorn inbound on private networks.

### Auto-detect

`src/api/client.ts` tries to use the Expo Metro host IP automatically.  
If that fails, set `EXPO_PUBLIC_API_URL` explicitly as above.

### OTP test

With the mock/backend: OTP is **123456**.
