# FreelanceForge

AI-powered proposal writer, invoice generator, and cold email generator for freelancers. Built with React + Vite, deployed on Vercel, powered by Google's Gemini API (free tier, gemini-2.5-flash).

## What's included

- **Proposal Writer, Invoice Generator, Cold Email Generator** — three AI tools in one app
- **Real PDF export for invoices** — generated client-side from the actual form data (not parsed from AI text), so it's reliable even if the AI's wording varies. Loads on demand, so it doesn't slow down the initial page load for visitors who never touch it.
- **Friendly error handling** — rate limits, missing config, and network issues show a plain-English explanation and a Try Again button instead of a raw error string
- **Vercel Analytics** — automatic pageview tracking plus custom events for which tool gets used and whether generations succeed or fail, visible in your Vercel project's Analytics tab once deployed (no setup needed beyond deploying)
- **A short "how it works" section** on the live page, so cold traffic gets oriented before landing in form fields

## What's in this folder

```
freelanceforge/
├── api/
│   └── generate.js       ← serverless proxy that holds your Gemini API key securely
├── src/
│   ├── main.jsx           ← React entry point
│   └── FreelanceForge.jsx ← the actual app (all 3 tools live here)
├── index.html
├── package.json
├── vite.config.js
├── vercel.json
├── .gitignore
└── .env.example
```

## Why there's a serverless function

The app needs to call Google's Gemini API to generate text. If we called it directly from
the browser with your API key embedded in the code, anyone could open devtools, steal
your key, and burn through your quota. The `api/generate.js` function fixes this: it runs
on Vercel's servers, holds your key as a secret environment variable, and the browser
only ever talks to your own domain. It also translates between formats — the frontend
speaks in a simple generic shape, and this file is the only place that knows it's
actually talking to Gemini. If you ever want to swap providers again, this is the only
file that needs to change.

## Before you start: what "free" actually means here

Worth knowing upfront, not after you've launched:

- **Rate limits exist and aren't fixed.** Google's own documentation states limits "are
  not guaranteed and actual capacity may vary." As of mid-2026, Gemini 2.5 Flash's free
  tier is commonly around 10 requests/minute and roughly 250 requests/day, but Google
  has changed these numbers more than once and your actual mileage may differ. Check
  your live limits anytime at aistudio.google.com/usage.
- **Free-tier prompts may be used to improve Google's models.** If customers will paste
  in real client names or project details, that's a meaningfully different privacy
  posture than a paid tier (which excludes your data from training). Consider mentioning
  this in your product's terms if you're selling it.
- **Free tier isn't available to end users in the EU/EEA/UK/Switzerland.** If you expect
  customers from those regions, the free tier alone won't serve them.
- **If you hit 429 errors during a traffic spike** (e.g. a launch day surge), the fix is
  enabling billing in Google AI Studio, not assuming the app is broken — Gemini's paid
  tier is still inexpensive relative to most alternatives.

None of this means the free tier is a bad choice to start with — it genuinely costs
nothing and the limits are enough for steady, moderate use. It just means "free" comes
with real tradeoffs worth knowing about before a launch, not after.

## Deploy in 5 steps (10 minutes)

### 1. Get a Gemini API key
Go to **aistudio.google.com/apikey** → Create API Key. No credit card required. Copy the
key (starts with `AIza...`).

### 2. Push this folder to GitHub
```bash
cd freelanceforge
git init
git add .
git commit -m "Initial commit: FreelanceForge"
```
Create a new repo on GitHub (github.com/new), then:
```bash
git remote add origin https://github.com/YOUR_USERNAME/freelanceforge.git
git branch -M main
git push -u origin main
```

### 3. Deploy to Vercel
- Go to **vercel.com** → Sign up with GitHub (free)
- Click **Add New → Project**
- Select your `freelanceforge` repo
- Vercel auto-detects Vite — leave all settings as default
- Click **Deploy**

### 4. Add your API key to Vercel
- In your new Vercel project → **Settings → Environment Variables**
- Add:
  - Name: `GEMINI_API_KEY`
  - Value: `AIza...` (your key from step 1)
  - Environment: Production, Preview, and Development (check all three)
- Click **Save**

### 5. Redeploy
- Go to **Deployments** tab → click the **⋯** menu on the latest deployment → **Redeploy**
- (Environment variables only take effect after a redeploy)

Your app is now live at `https://freelanceforge-yourname.vercel.app` (or whatever Vercel names it).
You can add a custom domain later in Settings → Domains if you buy one.

## Testing it works

1. Open your live URL
2. Go to the Proposal Writer tab
3. Fill in a job title and description
4. Click Generate — you should see text streaming in within a few seconds
5. Try the Invoice Generator tab too — after it generates, a "⬇ PDF" button should
   appear alongside Copy and the .txt download

If you get an error mentioning `GEMINI_API_KEY`, double check step 4 of deployment and
make sure you redeployed after adding it. If you get a "You've hit the usage limit"
message with a Try Again button, that's the new error handling working as intended —
not a bug — it means you've hit either the app's internal rate limiter (8 requests/minute
per visitor) or Gemini's own free-tier limit; wait a minute and retry, or check
aistudio.google.com/usage to see your actual current quota.

Once deployed, check **your Vercel project → Analytics tab** after a few visits to see
pageviews and which tool people are using.

## Cost to run

The Gemini free tier costs nothing up to its rate limits. If you outgrow it and enable
billing, gemini-2.5-flash is priced in the lower end of the market — light enough that
even a few hundred generations in a launch week would cost a small number of dollars,
not a meaningful expense either way. Vercel's free tier covers hosting for this kind of
traffic with zero cost.

## Local development (optional)

If you want to test changes on your laptop before pushing:
```bash
npm install
cp .env.example .env.local   # then paste your real key into .env.local
npm run dev
```
Note: the `/api/generate` proxy only works when run via `vercel dev` (not plain `vite dev`),
since that's what simulates Vercel's serverless functions locally. Install the Vercel CLI
with `npm i -g vercel`, then run `vercel dev` instead of `npm run dev` if you need to test
the AI generation locally.

## Selling it

See `GUMROAD_LISTING.md`, `LAUNCH_TWEETS.md`, and `LAUNCH_CHECKLIST.md` for ready-to-use
sales copy, social posts, and a day-by-day action plan.
