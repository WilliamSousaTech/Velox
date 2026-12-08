<div align="center">

# VELOX Seminovos

**A used-motorcycle dealership website with an AI sales assistant that pre-qualifies financing leads.**

Vix, the assistant, answers questions from the real catalogue, collects six data points one at a time, and turns them into a scored lead and a showroom appointment in the seller's dashboard.

[![CI](https://github.com/WilliamSousaTech/Velox/actions/workflows/ci.yml/badge.svg)](https://github.com/WilliamSousaTech/Velox/actions/workflows/ci.yml)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?logo=javascript&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-serverless-000?logo=vercel)
![Gemini](https://img.shields.io/badge/Gemini-primary-4285F4?logo=googlegemini&logoColor=white)
![Groq](https://img.shields.io/badge/Groq%20Llama%203.3-fallback-F55036)
![Firebase](https://img.shields.io/badge/Firestore-leads-FFCA28?logo=firebase&logoColor=black)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](LICENSE)

[Português](docs/README.pt-BR.md)

<img src="images/readme-hero.webp" alt="VELOX home page: large VELOX MOTO title over a night photo of a motorcycle, with buttons to talk to the Vix AI and see the stock" width="760">

</div>

> A fictional dealership in Teresina, Brazil, built as the final project of a *Web Development with AI* course.

## Features

| | |
|---|---|
| **Vix, AI sales assistant** | Natural conversation grounded in the catalogue, payment options and store events; asks for name, WhatsApp, income, down payment, trade-in and urgency, one at a time. |
| **Structured hand-off** | When all six items are collected the model emits a `<VELOX_DATA>{…}</VELOX_DATA>` block, parsed by the page into a pre-analysis report. |
| **Lead score 0–100** | Computed in the browser from instalment/income ratio (40), down payment (30), trade-in (15) and urgency (15): hot ≥ 80, warm 50–79, cold < 50. |
| **Seller dashboard** | Firebase Auth login, live Firestore list of leads with status pipeline (new → contacted → negotiating → closed). |
| **Provider fallback** | Gemini first; if it fails or times out, the same conversation goes to Groq (Llama 3.3 70B). |
| **SEO and accessibility** | Open Graph, Schema.org, ARIA labels, keyboard navigation, 320–1920 px layouts. |

<img src="images/readme-estoque.webp" alt="Catalogue section with motorcycle cards showing engine, top speed, power and year" width="760">

## Architecture

```mermaid
flowchart LR
    B["Browser<br/>script.js"] -->|messages + bike name| G["/api/chat<br/>Gemini"]
    B -. on failure .-> Q["/api/chat-groq<br/>Llama 3.3 70B"]
    G --> L["lib/vix.js<br/>validate · build prompt<br/>rate limit"]
    Q --> L
    B -->|lead| FS[("Firestore<br/>/leads")]
    S["Seller<br/>Firebase Auth"] --> FS
```

## Security work

- **No open AI proxy.** The system prompt is built on the server from [`lib/vix.js`](lib/vix.js); the API ignores any prompt sent by the browser and only accepts `user`/`assistant` messages (max 30, 1,500 chars each) and a bike name that must exist in the catalogue.
- **Real timeouts.** The Gemini call receives the `AbortSignal`, so the 10 s limit actually cancels it; errors return a generic message and the details stay in the server log.
- **Stored-XSS fix.** Leads come from a public form, so every field is escaped before it is rendered in the seller dashboard.
- **Least-privilege Firestore rules** ([`firestore.rules`](firestore.rules)): anyone can *create* a well-formed lead, but only users listed in `/vendedores/{uid}` can read them or change their status.
- Per-IP rate limit (20 requests/min) on both AI endpoints.

## Run it

```bash
npm install
npm test             # prompt building, validation, rate limit, handler, catalogue in sync
npx vercel dev       # site + /api on localhost:3000 (GEMINI_API_KEY and GROQ_API_KEY as env vars)
```

To enable the seller dashboard, publish `firestore.rules` and create one document per seller at `/vendedores/<auth uid>` in the Firebase console.

## Authors

**João Cláudio Bezerra Rodrigues** and **William Sousa** · ISC License
