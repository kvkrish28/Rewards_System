# BoxRewards — Customer Loyalty Rewards System (Assignment 2)

A web-based customer loyalty and anti-fraud rewards platform for a factory selling physical products in boxes.

## Included Files
- `index.html` — Main UI shell (Customer Portal, Owner Console, Database Inspector)
- `styles.css` — Responsive dark/light theme styling
- `app.js` — Application logic, anti-fraud rate limiter, batch generator, CSV export, and `localStorage` persistence
- `schema.sql` — Production-ready relational database schema (PostgreSQL / SQLite compatible)
- `ASSUMPTIONS.md` — Documented design assumptions
- `AI_LOG.md` — Key AI prompts, mistakes caught, and fixes
- `ARCHITECTURE.md` — System architecture diagram and data flow
- `.env.example` — Placeholder environment configuration

## How to Run Locally
Open `index.html` in any modern browser, or run a local static server:
```bash
python3 -m http.server 8080
```
Then visit `http://localhost:8080`.
