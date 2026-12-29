# Overture

A concert hall: strings you can pluck, posters drawn in code, a seat map that never sells a seat twice, and tickets with a QR code.

**Live:** https://overture-pi-one.vercel.app

## What it does

- A hero of twenty-six strings that swing when you cross them
- A map of the hall where every seat is a real button, with its row, number and price for screen readers
- “Find” picks the best free seats side by side; a quiet note when a choice would leave a seat alone between two parties
- Seats are held for ten minutes with a countdown, then go back by themselves
- Tickets with a QR code, ready to print; seats can be given back up to the day before
- No account needed: a visitor becomes a guest, and keeps the tickets if they sign up later

## How it is built

- Next.js 16 (App Router): pages are Server Components, changes are server actions, and forms work before the scripts arrive
- Supabase for accounts and data, reached only from the server. The key in `.env.production` is the project's public one, made to be seen: Row Level Security is what protects the data.
- Tailwind CSS 4, Radix UI, Zod
- English and Arabic, light and dark, each language with its own addresses
- Holding and selling happen in database functions under one lock for each evening, and a seat is part of the primary key of `tickets`, so two people can never both get it
- The rest of the audience is made up from a hash, so the hall is never empty and always answers the same

## Run it

```bash
pnpm install
cp .env.example .env.local   # your Supabase project's URL and publishable key
pnpm dev
```

Run `supabase/migrations` on the project, add the `overture` schema under **Settings → Data API → Exposed schemas**, and turn on **Authentication → Sign In / Up → Allow anonymous sign-ins**.

`pnpm check` runs the formatting, lint, type and test checks.
