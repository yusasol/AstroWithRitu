# AstroWithRitu security and privacy launch review

Review date: 23 November 2026

## Current launch posture

The Site can be published as a public informational page. Consultations are by telephone. The monitored privacy contact is `admin@astrowithritu.com`, and the practice telephone number is `+91 92141 95430`. Public appointment and feedback submission remain disabled until a retention period, fees, and cancellation or refund terms are set. `PUBLIC_INTAKE_ENABLED` must remain unset/false until those launch gates are complete. The local development preview permits submissions only when Vite development mode and `LOCAL_DEV=true` are both active.

Payment notes written before encryption are plaintext. The first owner read of the payment ledger rewrites an unprefixed note to `enc:v1:` ciphertext using the intake key. A prefixed note that cannot be decrypted is left unchanged. Removing a customer's personal details is not complete erasure. Birth details, contact details, payment notes, and the UTR are removed. Amount, method, status, and dates stay on a redacted customer shell because no retention period has been chosen and there is no decided reason to keep the UTR. Saved service rows change from `In person` or `Online` to `Telephone` only when `drizzle/0004_telephone_service_mode.sql` is applied, not because the seed default changed. Retention period, fees, and cancellation or refund terms are still unset and must not be invented.

## Security controls implemented

- Customer name/contact, birth details, consultation question and UPI reference are encrypted with AES-GCM before D1 storage. Repeat-customer lookup uses keyed HMAC rather than a plaintext contact index.
- Admin pages and `/api/admin` routes verify the Cloudflare Access JWT in `Cf-Access-Jwt-Assertion` (signature via the team JWKS, plus issuer, audience, expiry, and `ADMIN_EMAIL`). The Access email header is not accepted. The local bypass requires both a development build and `LOCAL_DEV=true`.
- Admin pages and API responses are private/no-store. The Worker adds CSP, HSTS on HTTPS, frame denial, MIME sniffing protection, a strict referrer policy, and a restricted permissions policy.
- Public request handlers reject oversized payloads and cross-origin booking submissions and include a honeypot. They are additionally disabled in production until explicitly enabled.
- Payment records are created as PENDING. Only the authenticated owner can verify a payment after checking the receiving account; UTR is encrypted.
- Fictional sample testimonials, placeholder email/phone/location, and demo prices are removed from the hosted content by migration. No invented reviews are published.
- Google Fonts were removed; no advertising or analytics code is included. Optional YouTube playback uses the privacy-enhanced embed host.

## Required before collecting real customer data

1. Publish Ritu's valid privacy contact and business contact details.
2. Set and follow a specific retention schedule, including a process for access/correction/deletion requests.
3. Confirm consultation fees, appointment hours, cancellation/reschedule/refund terms, and UPI ID before entering them in the admin. Consultations are by telephone.
4. Configure Cloudflare edge rate limiting or an equivalent anti-abuse control for booking and feedback endpoints before setting `PUBLIC_INTAKE_ENABLED=true`.
5. Review the full privacy/consumer terms with an India-qualified professional. This implementation is a technical review, not a legal opinion or certification.
6. Set the production `INTAKE_ENCRYPTION_KEY` as a secret and keep a secure recovery copy. Rotating it without re-encrypting existing rows makes stored intake unreadable.
7. Complete DNS ownership/SSL validation for `astrowithritu.com` at the registrar and verify HTTPS before advertising the domain.

## Indian privacy-law readiness

The Digital Personal Data Protection Act, 2023 and Rules, 2025 have phased commencement. The Gazette notifications state that many core processing obligations are scheduled for 18 months after 13 November 2025. This Site follows data minimisation, purpose notice, consent, encryption and owner-only access in advance; exact applicability and launch obligations should be confirmed by counsel.

Official sources:
- DPDP Act commencement notification: https://egazette.gov.in/WriteReadData/2025/267647.pdf
- DPDP Rules notification: https://egazette.gov.in/WriteReadData/2025/267650.pdf
