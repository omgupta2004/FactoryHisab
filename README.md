# Factory Hisab

A React + Vite web application for managing daily expense photo uploads from 3 factories. Deployed on Vercel, uses Supabase for cloud storage. No authentication, no login — direct access only.

## SUPABASE SETUP INSTRUCTIONS
1. Create free account at supabase.com
2. New Project → name: factory-hisab, region: ap-south-1 (Mumbai)
3. Go to Storage → New Bucket → name: "factory-hisab" → enable Public
4. Storage → Policies → New Policy → allow INSERT and SELECT with expression: true
5. Settings → API → copy Project URL and anon/public key
6. Add both as Vercel Environment Variables before deploying

## Local Development
1. Clone this repository
2. Run `npm install`
3. Copy `.env.example` to `.env` and fill in your Supabase credentials
4. Run `npm run dev` to start the local server

## Tech Stack
- Frontend: React 18 + Vite
- Storage: Supabase Storage
- Routing: react-router-dom v6
- Hosting: Vercel
