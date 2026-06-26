# Launch Checklist — Day by Day

## ✅ Already done for you
- Full React app built (3 tools: Proposal Writer, Invoice Generator, Cold Email Generator)
- Secure serverless proxy so your API key never gets exposed in the browser
- Built-in rate limiting on the backend (15 requests/min per IP) to prevent abuse
- Production build tested — compiles clean with zero errors
- Gumroad listing copy written (`GUMROAD_LISTING.md`)
- Launch social posts written for Twitter/X, Reddit, Facebook, DMs (`LAUNCH_TWEETS.md`)
- Full deployment instructions (`README.md`)

## ⏳ What only you can do (in order)

### Day 1 — Get it live (30-45 min)
1. **Create a Gemini API key** at aistudio.google.com/apikey — no credit card needed
2. **Create a GitHub account** if you don't have one → push this folder (commands in README.md)
3. **Create a Vercel account** (sign in with GitHub) → import the repo → deploy
4. **Add `GEMINI_API_KEY`** to Vercel environment variables → redeploy
5. **Test the live URL** — generate one proposal to confirm it works end to end

### Day 1-2 — List it for sale (20 min)
6. **Create a Gumroad account** → new product → paste in `GUMROAD_LISTING.md` content
7. Set price to **$12**, set delivery to your live Vercel URL (or a short explainer + link)
8. **Take 3-4 screenshots** of the app (hero section, a generated proposal, the invoice tab) for the Gumroad cover/gallery

### Day 2-3 — Make the demo video (15 min)
9. Record a **60-second screen recording** of yourself generating a real proposal live (Loom, OBS, or even your phone screen recording)
10. Keep it raw and real — no editing needed, authenticity sells better than polish here

### Day 3-7 — Distribute (this is the part that actually drives sales)
11. Post the **Twitter/X thread** (from `LAUNCH_TWEETS.md`) with your demo video attached
12. Post in **r/freelance** and **r/Upwork** (read each subreddit's self-promotion rules first — some require a minimum karma or specific flair)
13. Post in **Ghana Freelancers** and similar local Facebook groups
14. **DM 20-30 freelancers** directly using the DM template — personalize the first line each time
15. Reach out to **2-3 small freelance YouTubers/Twitter accounts** with the affiliate pitch (30% commission)

## 🎯 The math
- $12 × 167 sales ≈ $2,000
- $12 × 100 sales = $1,200 (still a strong week)
- Even a modest 5% conversion rate on 2,000 people reached = 100 sales

## 🔧 If something breaks
- **"GEMINI_API_KEY missing" error** → you forgot to redeploy after adding the env var in Vercel
- **Generation hangs or errors out** → check aistudio.google.com/usage to confirm you haven't exhausted your daily quota
- **429 "too many requests"** → could be the app's own internal limiter (resets after 1 minute) or Gemini's free-tier quota itself. Under a real launch-day spike, legitimate users genuinely can hit this on the free tier — if it happens often, enabling billing in AI Studio raises the ceiling for not much cost

## 💬 What I can still help with
I can't create accounts, accept payments, or post on social media on your behalf — those
require your own logins. But I can help you:
- Debug any deployment errors you hit (paste me the error message)
- Tweak the app's design, copy, or pricing strategy
- Write more DM variations or a follow-up email sequence for buyers
- Add new features if early users request them (e.g. PDF export, more templates)

Just come back and tell me what you're stuck on.
