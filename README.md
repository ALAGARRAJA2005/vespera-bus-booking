# VESPERA — Tamil Nadu 3D Bus Booking

## Folder Structure
- `backend/` — Node.js + Express + Mongoose (MongoDB Atlas ready) REST API
- `frontend/` — React + Vite + TypeScript + Three.js 3D Coach Booking UI

---

## Local Development
1. **Terminal 1 (Backend)**:
   ```powershell
   cd backend
   npm install
   npm run dev
   ```
2. **Terminal 2 (Frontend)**:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`.

---

## 100% Free Cloud Deployment (No Credit Card Needed)

### Step 1: Free Database (MongoDB Atlas M0)
1. Go to https://www.mongodb.com/cloud/atlas and create a **Free M0 Cluster**.
2. Create a database user & password, and allow Network Access `0.0.0.0/0` (Allow Access from Anywhere).
3. Copy your connection string:
   `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/vespera_tn?retryWrites=true&w=majority`

### Step 2: Push Code to GitHub
```powershell
git init
git add .
git commit -m "Vespera Tamil Nadu 3D Bus Booking"
# Create a repo on GitHub, then push:
git remote add origin https://github.com/<your-username>/vespera-bus-booking.git
git branch -M main
git push -u origin main
```

### Step 3: Free Backend on Render (`backend/`)
1. Sign in to https://render.com with GitHub → **New +** → **Web Service**.
2. Select your repo and set **Root Directory** = `backend`, **Build Command** = `npm install`, **Start Command** = `npm start`, **Instance Type** = **Free**.
3. Add Environment Variables:
   - `MONGO_URI` = your MongoDB Atlas URI
   - `CORS_ORIGIN` = `*` (or your Vercel frontend URL later)
4. Deploy and copy your live backend URL (e.g. `https://vespera-bus-backend.onrender.com`).

### Step 4: Free Frontend on Vercel (`frontend/`)
1. Sign in to https://vercel.com with GitHub → **Add New Project**.
2. Import your repo and set **Root Directory** = `frontend`.
3. Add Environment Variable:
   - `VITE_API_URL` = `https://vespera-bus-backend.onrender.com`
4. Click **Deploy** — your 3D Tamil Nadu bus booking site is live worldwide!
