# AI Development Log

1. **Initial Architecture & UI Prompt**: Directed the AI to build a 3-tab app (Customer Portal, Owner Console, Database Inspector) matching Assignment 2 requirements.
2. **Mistake 1 — Missing Rate Limiter**: Early draft blocked reused codes but allowed unlimited brute-force guesses; fixed by adding a rolling 60-second window (max 5 failed attempts).
3. **Mistake 2 — Ambiguous Characters in Codes**: Initial code generator included `O`/`0` and `I`/`1`; fixed by restricting the alphabet to `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`.
4. **Schema Separation**: Added `schema.sql` with explicit `CHECK` constraints, `UNIQUE` redemption enforcement, and indexes for production readiness.
