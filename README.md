# Vellum — MERN Stack Digital Library & Google Books-Style Reader

A modern, editorial **Digital Library** built with **MongoDB, Express.js, React, and Node.js (MERN)**. Designed like a calm Google Books reading atelier where users can register, browse the full books catalog, explore the **Top 10 Most Viewed Books** leaderboard, save favorites, and read **10+ rich pages** per book in an interactive reader.

## Features
- **User Registration & Login (`JWT` + `bcryptjs`)**: Secure authentication, personal shelf, saved favorites, reading progress, page bookmarks, and margin notes.
- **Books Catalog Module (`/books`)**: Search by title, author, description, or tag; filter by 8 categories; sort by views, rating, newest, or title; switch between grid and list views; publish new 10-page books.
- **Top 10 Most Viewed Module (`/top-10`)**: Real-time leaderboard powered by MongoDB `viewCount` tracking, featuring a Top 3 Podium, #4–#10 ranked rows, and popularity share bars.
- **Google Books-Style Interactive Reader (`/read/:id`)**:
  - Every seeded book contains **10 full chapter pages**.
  - Single-page & Two-page book spread toggle.
  - 4 Reading Themes (Ivory Vellum, Warm Sepia, Crisp White, Midnight Ink).
  - Font size (`A-` / `A+`) and Editorial Serif / Clean Sans typeface toggles.
  - Table of Contents drawer, In-Book Full-Text Search, Page Bookmarks, and Margin Notes.

## Quick Start

1. **Install dependencies** (root, server, and client):
   ```bash
   npm install
   npm run install:all
   ```

2. **Ensure MongoDB is running** locally on `mongodb://127.0.0.1:27017` (or set `MONGODB_URI` in `server/.env`).

3. **Run both Backend & Frontend**:
   ```bash
   npm run dev
   ```
   - Backend API: `http://localhost:5000` (automatically seeds 14 books × 10 pages + demo user on first start!)
   - Frontend App: `http://localhost:5173`

## Demo Reader Account
- **Email**: `reader@vellum.io`
- **Password**: `Reader@123`

## Cloud Deployment (Render Backend + Vercel Frontend)

### 1. Database (MongoDB Atlas)
1. Create a free MongoDB Atlas cluster and copy your connection string (`MONGODB_URI`).
2. Allow network access (`0.0.0.0/0` in Atlas Network Access) so Render can connect.

### 2. Backend on Render
- Connect this GitHub repo in Render (you can use the root `render.yaml` Blueprint or create a **Web Service** manually):
  - **Root Directory**: `server`
  - **Build Command**: `npm install`
  - **Start Command**: `npm start`
  - **Health Check Path**: `/api/health`
- **Environment Variables**:
  - `MONGODB_URI`: Your MongoDB Atlas URI
  - `JWT_SECRET`: Any strong random string
  - `CLIENT_URL`: Your Vercel URL (e.g. `https://your-app.vercel.app`)
  - `ALLOW_VERCEL_PREVIEWS`: `true`

### 3. Frontend on Vercel
- Import this GitHub repo in Vercel:
  - **Root Directory**: `client`
  - **Framework Preset**: `Vite`
  - **Build Command**: `npm run build`
  - **Output Directory**: `dist`
- **Environment Variable**:
  - `VITE_API_URL`: Your Render backend URL (e.g. `https://your-api.onrender.com/api`)
- After Vercel gives you the live URL, set `CLIENT_URL` on Render to that Vercel URL and redeploy if needed.
