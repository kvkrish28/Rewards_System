# Architecture

```text
[Customer / Factory Box QR or Code]
               |
               v
     [Customer Portal (UI)]
               |
      (Rate Limit + Validation)
               v
[BoxRewards Service / app.js] <---> [Owner Console (Batches, CSV, Revoke)]
               |
               v
[Database: localStorage (Demo) / PostgreSQL (schema.sql)]
```

## Core Tables
- `customers`: Loyalty balance and tier state
- `batches`: Factory production runs and point values
- `codes`: One-time redeemable box codes (`active` | `redeemed` | `revoked`)
- `redemptions`: Immutable proof-of-purchase ledger (`UNIQUE(code)`)
- `fraud_events` & `audit_logs`: Security and owner monitoring trail
