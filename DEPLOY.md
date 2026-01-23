# Deployment Guide: Vercel (Free Tier)

This guide will help you deploy the Kredi Agent to the web for **$0/month** using Vercel's Hobby Tier.

## Prerequisites

1.  **GitHub Account**: You already have the repo set up.
2.  **Vercel Account**: Sign up at [vercel.com](https://vercel.com) using your GitHub account.

## Step 1: Push Code to GitHub

Your local code needs to be on GitHub first.

```bash
git add .
git commit -m "Initial commit: Kredi Agent Demo"
git push -u origin main
```

## Step 2: Deploy on Vercel

1.  Go to your **[Vercel Dashboard](https://vercel.com/dashboard)**.
2.  Click **"Add New..."** -> **"Project"**.
3.  Import the `kredi-agent` repository.
4.  In the **Configure Project** screen:
    *   **Framework Preset**: Next.js (should be auto-detected)
    *   **Root Directory**: `./` (default)
    *   **Environment Variables**: You MUST copy these from your `.env.local` file.

### Required Environment Variables

Copy these values from your local `.env.local` to Vercel:

| Key | Value |
|-----|-------|
| `GEMINI_API_KEY` | *(Your key starting with AIza...)* |
| `CIRCLE_API_KEY` | *(Your Circle API key)* |
| `CIRCLE_ENTITY_SECRET` | *(Your Entity Secret)* |
| `CIRCLE_WALLET_SET_ID` | *(Your Wallet Set ID)* |
| `KREDI_VAULT_WALLET_ID` | *(Your Vault Wallet ID)* |
| `NEXT_PUBLIC_SUPABASE_URL` | *(Your Supabase URL)* |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | *(Your Supabase Anon Key)* |
| `SUPABASE_SERVICE_ROLE_KEY` | *(Your Supabase Service Role Key)* |
| `NEXT_PUBLIC_ARC_EXPLORER_URL` | `https://explorer.arc.io` |
| `NEXT_PUBLIC_APP_URL` | Leave blank for now, or set to `https://your-project.vercel.app` after deploy |

5.  Click **"Deploy"**.

## Step 3: Final Configuration

Once deployed, Vercel will give you a domain (e.g., `kredi-agent.vercel.app`).

1.  Go to your **Vercel Project Settings** -> **Environment Variables**.
2.  Edit `NEXT_PUBLIC_APP_URL` to match your new Vercel domain (e.g., `https://kredi-agent.vercel.app`).
    *   *Note: This is important for the QR codes to work correctly.*
3.  **Redeploy** (Go to Deployments -> Redeploy) for the change to take effect.

## Step 4: Update Supabase Authentication (Optional)

If you strictly used Supabase Auth (we are mostly using custom phone auth for this demo), you would need to add your Vercel URL to the **Redirect URLs** in Supabase Auth settings. For this demo, it might not be strictly necessary unless we use magic links.

---

## Cost Breakdown

- **Vercel**: **Free** (Hobby Tier)
- **Supabase**: **Free** (Tier)
- **Gemini**: **Free** (Tier)
- **Circle**: **Free** (Testnet)

**Total Cost: $0/month** 🚀
