# Assumptions

1. **Proof of Purchase**: Each physical product box contains a unique, high-entropy alphanumeric code (`BOX-XXXX-XXXX`) printed inside the packaging.
2. **Code Format**: Ambiguous characters (`0`, `O`, `1`, `I`) are excluded from generated codes to reduce customer typing errors.
3. **Anti-Fraud Policy**: Each customer/actor is capped at 5 failed code attempts per 60-second rolling window before temporary lockout.
4. **Demo Storage**: `app.js` uses `localStorage` for instant zero-backend demos, while `schema.sql` defines the target relational database schema for production deployment.
