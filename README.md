# Northstar Pipeline Board

A Vue 3 + TypeScript sales Kanban demo with Pinia state, drag-and-drop stage moves, virtualized deal lists, schema-driven card fields, filters, and saved views. The browser seeds 600 demo opportunities locally; the tiny Node API validates move requests and makes optimistic rollback easy to try.

## Run locally

```sh
npm install
npm run server
```

In another terminal:

```sh
npm run dev
```

Open the Vite URL (usually `http://localhost:5173`). Vite proxies `/api` requests to the Node API on port `3001`. If you change the API's `PORT`, also set `API_URL` to the corresponding URL for Vite's proxy.

## Try it

- Drag a deal card to another stage. Its stage and column totals update immediately and revert if the API rejects the move.
- Enable **Test rollback** in the board toolbar to force API errors and see the optimistic update roll back.
- Search by company, contact, owner, or role; filter by owner or $25k+ deal value.
- Save a filtered view with **Save view**; saved views are stored in browser local storage.
- Select the `···` on a deal card to reveal its schema-defined fields.

The demo API is intentionally in-memory and only validates stage moves; replace the seeded browser data and `/api/deals/stage` handler with your database when integrating a real CRM.

## Build

```sh
npm run build
```
