# Backend requirements for EduTrust auth redesign

## WhatsApp OTP (implemented as mock)

Frontend calls:
- `POST /auth/request-otp` `{ phone, countryCode }`
- `POST /auth/verify-otp` `{ phone, countryCode, otp, firstName?, lastName? }`

Mock backend accepts any phone, always issues OTP `123456` (also returned as `debugOtp` for Expo testing).  
**Production:** integrate WhatsApp Business API / Twilio / MSG91. Enforce:
- OTP expiry (60s)
- Max 3 attempts (server-side)
- Rate limiting per phone / IP
- Never return `debugOtp`

## Social OAuth (UI only)

Login screen shows Google / Apple / LinkedIn / Meta buttons.  
They currently surface a clear message that OAuth is not configured.

**Required for production:**
- OAuth client IDs / secrets for each provider
- Backend endpoints e.g. `POST /auth/oauth/{provider}` that exchange authorization codes for EduTrust JWTs
- Deep-link / Expo AuthSession configuration on mobile

## Phone users

Phone-only users are stored with synthetic email `{digits}@phone.edutrust.local`.  
Extend the User model with a real `phone` field when moving off the in-memory store.
