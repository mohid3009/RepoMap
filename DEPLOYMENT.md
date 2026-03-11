# 🚀 Deployment Guide — repomap

To deploy **repomap** to a production environment, follow these steps for the Backend and Frontend.

---

## 1. Backend Deployment (FastAPI)

The backend needs a Python environment and access to your Gemini API key.

### Recommended Providers
- **Render** (e.g., Web Service)
- **Railway**
- **Railway/Fly.io**
- **DigitalOcean/VPS**

### Steps
1.  **Set Environment Variables**:
    - `GEMINI_API_KEY`: Your Google AI Studio key.
2.  **Commands**:
    - **Build Command**: `pip install -r requirements.txt`
    - **Start Command**: `gunicorn -w 4 -k uvicorn.workers.UvicornWorker main:app --bind 0.0.0.0:$PORT`
      *(Or `uvicorn main:app --host 0.0.0.0 --port $PORT`)*

---

## 2. Frontend Deployment (React/Vite)

The frontend needs to be built into static files and pointed to your deployed backend URL.

### Recommended Providers
- **Vercel** (Highly recommended for Vite)
- **Netlify**
- **GitHub Pages**

### Steps
1.  **Environment Variables**:
    - During the build process, set `VITE_API_BASE` to your **Backend URL** (e.g., `https://repomap-api.onrender.com`).
2.  **Commands**:
    - **Install Command**: `npm install`
    - **Build Command**: `npm run build`
3.  **Output Directory**: `dist`

---

## 3. Important Notes

- **CORS Configuration**: In `backend/main.py`, ensure the `CORSMiddleware` `allow_origins` includes your deployed Frontend URL.
  ```python
  app.add_middleware(
      CORSMiddleware,
      allow_origins=["https://your-frontend.vercel.app", "http://localhost:5173"],
      ...
  )
  ```
- **Gemini Safety**: Never commit your `.env` file to GitHub. Use the secret management system of your deployment provider.
- **Tarpit Protection**: Ensure your deployment environment doesn't have extremely strict egress limits that would block GitHub repository ZIP downloads.
