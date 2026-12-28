<p align="center">
  <img src="docs/banner.svg" alt="CaloriX — Precision AI Nutrition Tracking & Intelligence" width="100%" />
</p>

<p align="center">
  <a href="https://calorix-nutrition.vercel.app"><strong>Live Demo: calorix-nutrition.vercel.app</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18.3-10b981?style=flat-square&logo=react&logoColor=white" alt="React 18" />
  <img src="https://img.shields.io/badge/Vite-5.4-0b1612?style=flat-square&logo=vite&logoColor=6ee7b7" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-0b1612?style=flat-square&logo=tailwindcss&logoColor=38bdf8" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Three.js-WebGL-0b1612?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/GSAP-ScrollTrigger-0b1612?style=flat-square&logo=greensock&logoColor=10b981" alt="GSAP" />
  <img src="https://img.shields.io/badge/FastAPI-0.115-059669?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/SQLAlchemy-2.0-0b1612?style=flat-square&logo=sqlalchemy&logoColor=f59e0b" alt="SQLAlchemy" />
  <img src="https://img.shields.io/badge/Gemini_2.5_Flash-Vision_%26_Tools-f59e0b?style=flat-square&logo=googlegemini&logoColor=050a08" alt="Gemini 2.5 Flash" />
  <img src="https://img.shields.io/badge/scikit--learn-RF_%2B_TF--IDF-0b1612?style=flat-square&logo=scikitlearn&logoColor=fbbf24" alt="scikit-learn" />
</p>

---

## Overview

**CaloriX** is a full-stack AI nutrition tracking and metabolic intelligence platform. It pairs a **React 18 + Vite + Three.js + GSAP** frontend with a **FastAPI + SQLAlchemy** backend, local **scikit-learn** ML models trained on **8,094 USDA foods**, and **Google Gemini 2.5 Flash** for food image nutrition analysis, ingredient-driven meal suggestions, and a tool-calling AI Nutrition Coach.

**Live Application:** [https://calorix-nutrition.vercel.app](https://calorix-nutrition.vercel.app)

---

## Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend (React 18 · Vite · Tailwind · Three.js · GSAP)"]
        UI["Landing 3D Orb & Auth"]
        AppPages["Dashboard · Meals · AI Vision · AI Coach · Metrics"]
        Axios["Axios JWT Client (cx_token)"]
    end

    subgraph API["Backend (FastAPI · /api/v1)"]
        Auth["Auth & Profile (/auth, /profile)"]
        Meals["Meals & Metrics (/meals, /metrics)"]
        MLApi["ML Routes (/ml)"]
        AIApi["AI Vision & Coach (/ai, /ai-chat)"]
    end

    subgraph Core["Data, ML & Generative AI"]
        DB[("SQLite / SQLAlchemy\nUsers · Profiles · Meals · Chats")]
        ML["scikit-learn MLService\n• 8,094 USDA Foods\n• 300-Tree RF (15 features)\n• TF-IDF + NearestNeighbors"]
        Gemini["Google Gemini 2.5 Flash\n• Vision Plate Analysis\n• Meal Suggestions\n• Function-Calling Coach\n  (add_meal, delete_meal, update_weight)"]
    end

    UI --> Axios
    AppPages --> Axios
    Axios -->|Bearer JWT| Auth
    Axios -->|Bearer JWT| Meals
    Axios -->|Bearer JWT| MLApi
    Axios -->|Bearer JWT| AIApi

    Auth --> DB
    Meals --> DB
    MLApi --> ML
    AIApi --> Gemini
    AIApi <-->|7-day Context & Tool Mutations| DB
```

---

## Core Capabilities

- **Authentication & Personal Metabolic Engine** — JWT bearer authentication (`bcrypt` hashing), profile calibration with automatic **BMR**, **TDEE**, and daily macro targets (Weight Loss, Maintenance, Muscle Gain).
- **Daily Meal Ledger & Analytics** — Date-scoped meal logging, edit/delete operations, real-time daily calorie & macro totals, and **7D / 30D / 90D** nutrition trend analytics.
- **USDA Food Search & Hybrid Recommender** — Instant search across **8,094 USDA Foundation + SR Legacy foods** paired with Euclidean `NearestNeighbors` + `TF-IDF` similar-food discovery.
- **Meal-Type Classification** — `RandomForestClassifier` (300 trees, 15 engineered features) categorizing nutrition profiles into `Breakfast`, `Lunch`, `Dinner`, or `Snack`.
- **Gemini 2.5 Flash AI Vision & Meal Ideas** — Upload JPEG, PNG, WebP, or HEIC plate photos (up to 10 MB) for detected food items, ingredients, macro/calorie estimates, and confidence scores; generate recipe ideas tailored to remaining daily macros.
- **Tool-Calling AI Nutrition Coach** — Multi-session persistent chat with automatic history summarization, grounded in the user's profile and 7-day meal history, capable of executing `add_meal`, `delete_meal`, and `update_weight` tool calls directly against the database.

---

## Product Screenshots

| Dashboard | Meal Tracker |
| :---: | :---: |
| <img src="screenshots/dashboard.png" alt="CaloriX Dashboard" width="440" /> | <img src="screenshots/meals.png" alt="CaloriX Meal Tracker" width="440" /> |

| AI Vision (Upload & Analysis) | AI Vision (Nutritional Breakdown) |
| :---: | :---: |
| <img src="screenshots/vision1.png" alt="CaloriX AI Vision Upload" width="440" /> | <img src="screenshots/vision2.png" alt="CaloriX AI Vision Breakdown" width="440" /> |

| AI Coach | Nutrition Metrics |
| :---: | :---: |
| <img src="screenshots/chat.png" alt="CaloriX AI Coach" width="440" /> | <img src="screenshots/metrics.png" alt="CaloriX Metrics" width="440" /> |

---

## Machine Learning Pipeline

All model parameters and dataset figures below are verified directly against `backend/app/ml/metadata.json`, `backend/app/services/ml_service.py`, `backend/train_recommender.py`, and the serialized `.pkl` artifacts.

### Dataset
- **Source**: `backend/app/ml/CaloriX_Nutrition_Dataset_Clean.csv` (**USDA Foundation + SR Legacy**, **8,094 food records**, ~3.74 MiB).
- **Placeholder Metadata Notice**: The schema includes `cuisine`, `is_vegan`, `is_vegetarian`, and `is_halal` columns for forward compatibility, but in the current USDA export `cuisine` is `"Unknown"` and all three boolean dietary flags are `False` across all 8,094 rows pending richer dietary annotation.

### Meal-Type Classifier (`best_meal_classifier.pkl`)
- **Architecture**: scikit-learn `Pipeline` (`ColumnTransformer` with `StandardScaler` on 13 numeric features + `OneHotEncoder(handle_unknown='ignore')` on 2 categorical features → `RandomForestClassifier`).
- **Estimators**: **300 trees** (`n_estimators=300`, `random_state=42`).
- **Input Features (15 total)**:
  - **5 base nutrition inputs**: `serving_size_g`, `calories`, `protein_g`, `carbs_g`, `fat_g`
  - **8 derived density & ratio features**: `protein_density`, `fat_density`, `carb_density`, `calorie_density`, `protein_ratio`, `fat_ratio`, `carb_ratio`, `energy_density`
  - **2 categorical inputs**: `category`, `cuisine`
- **Target Classes**: `Breakfast`, `Lunch`, `Dinner`, `Snack`
- **Evaluation Caveat**: The classifier records `0.8079` (80.79%) validation accuracy in `metadata.json`. Because USDA Foundation/SR Legacy foods do not carry natural mealtime labels, these target labels were **rule-derived from nutritional/category heuristics**; accordingly, 80.79% measures fidelity to the rule-derived USDA labeling scheme rather than real-world human eating-habit accuracy.

### Content-Based Food Recommender (`food_recommender.pkl`)
- **Architecture**: `NearestNeighbors(n_neighbors=20, metric="euclidean", algorithm="brute")` fit on the horizontal concatenation of:
  - **13 standardized numeric features** (`StandardScaler`, weighted by `numeric_weight = 0.5`)
  - **TF-IDF text vectors** (`TfidfVectorizer(stop_words="english", max_features=8000)` over `food_name`, `category`, and `cuisine`)
- **Storage & Git LFS**: Serialized artifact is **~184 MB** (~175.7 MiB on disk) and is tracked via **Git LFS** (`.gitattributes`). Make sure Git LFS is installed and pulled before running the backend locally.

### Serialized Artifacts (`backend/app/ml/`)

| Artifact | Approx. Size | Description |
| --- | --- | --- |
| `food_recommender.pkl` | ~184 MB (175.7 MiB, Git LFS) | NearestNeighbors + TF-IDF + StandardScaler + food lookup frame |
| `best_meal_classifier.pkl` | ~63 MB (60.2 MiB) | 300-tree `RandomForestClassifier` preprocessing pipeline |
| `CaloriX_Nutrition_Dataset_Clean.csv` | ~3.9 MB (3.7 MiB) | Cleaned USDA Foundation + SR Legacy dataset (8,094 foods) |
| `feature_scaler.pkl` | < 10 KB | Preprocessor dictionary for dataset feature scaling |
| `label_encoder.pkl` | < 1 KB | `LabelEncoder` mapping class IDs to meal labels |
| `metadata.json` | ~1 KB | Model version (`2.0`), 15 feature names, class labels, and metrics |

---

## API Reference (`/api/v1`)

### Health & Authentication
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Service health check |
| `POST` | `/api/v1/auth/register` | Register a new user (`username`, `email`, `password`) |
| `POST` | `/api/v1/auth/login` | Authenticate and return JWT `access_token` + `refresh_token` |
| `GET` | `/api/v1/auth/me` | Retrieve the currently authenticated user |

### User Profile
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/v1/profile` | Fetch user physical profile, BMR, TDEE, and macro targets |
| `POST` | `/api/v1/profile` | Create or update user profile and recalculate metabolic targets |

### Meals & Analytics
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/v1/meals?target_date=YYYY-MM-DD` | Fetch daily summary and logged meals for a date |
| `POST` | `/api/v1/meals` | Log a new meal entry |
| `PUT` | `/api/v1/meals/{meal_id}` | Update an existing meal entry |
| `DELETE` | `/api/v1/meals/{meal_id}` | Delete a logged meal entry |
| `GET` | `/api/v1/metrics?range=7D\|30D\|90D` | Consolidated calorie, macro compliance, and trend metrics |

### Machine Learning
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/v1/ml/foods?q=<query>&limit=10` | Search the 8,094-food USDA dataset by name |
| `POST` | `/api/v1/ml/predict` | Predict meal category (`Breakfast` / `Lunch` / `Dinner` / `Snack`) |
| `POST` | `/api/v1/ml/similar-foods` | Find top-K similar foods via hybrid TF-IDF + numeric neighbors |

### AI Vision & Coach (Gemini 2.5 Flash)
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/v1/ai/analyze-image` | Multipart upload (`JPEG`, `PNG`, `WebP`, `HEIC`, ≤ 10 MB) for macro estimation |
| `POST` | `/api/v1/ai/suggest-meals` | Generate 3–5 macro-fitted recipes from available ingredients |
| `GET` / `POST` | `/api/v1/ai-chat/sessions` | List or create AI Coach chat sessions |
| `GET` / `DELETE` | `/api/v1/ai-chat/sessions/{session_id}` | Fetch session message history or delete session |
| `PUT` | `/api/v1/ai-chat/sessions/{session_id}/title` | Rename a chat session |
| `POST` | `/api/v1/ai-chat/sessions/{session_id}/message` | Send a prompt to the tool-calling AI Coach |

---

## Project Structure

```text
calorixx/
├── docs/
│   └── banner.svg                          # Animated dark-mode-native SVG hero banner
├── screenshots/                            # Application UI captures
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── router.py                   # /api/v1 router registry
│   │   │   └── v1/                         # auth, profile, meals, ml, ai, ai_chat, metrics, health
│   │   ├── auth/                           # JWT token utilities & dependencies
│   │   ├── core/config.py                  # Pydantic Settings configuration
│   │   ├── database/                       # SQLAlchemy engine & session dependency
│   │   ├── models/                         # User, UserProfile, Meal, ChatSession, ChatMessage
│   │   ├── schemas/                        # Pydantic v2 request/response schemas
│   │   ├── services/                       # ml_service, ai_service, ai_tools, chat_service, etc.
│   │   ├── ml/                             # USDA CSV, metadata.json, serialized models (LFS)
│   │   └── main.py                         # FastAPI app factory
│   ├── train_recommender.py                # Script to rebuild food_recommender.pkl
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── NutritionOrbCanvas.jsx      # Interactive Three.js WebGL macro orbital centerpiece
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── GuestRoute.jsx
│   │   │   └── ai/
│   │   ├── context/AuthContext.jsx         # Auth state & cx_token hydration
│   │   ├── layouts/MainLayout.jsx          # Navigation shell & responsive mobile drawer
│   │   ├── pages/                          # Home, Login, Register, Dashboard, MealTracker,
│   │   │                                   # AIAssistant, AIChat, Metrics, Profile
│   │   ├── services/                       # Axios API clients
│   │   ├── App.jsx
│   │   └── index.css                       # Botanical Obsidian tokens & utility primitives
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
└── render.yaml                             # Render backend deployment spec
```

---

## Local Setup

### Prerequisites
- **Python 3.11+**
- **Node.js 18+** & **npm**
- **Git LFS** (required to download `backend/app/ml/food_recommender.pkl`, ~184 MB)
- A **Google Gemini API key** for AI Vision, Meal Suggestions, and AI Coach endpoints

### 1. Clone & Pull LFS Artifacts

```bash
git clone https://github.com/MohameedAlaa/calorixx.git
cd calorixx
git lfs install
git lfs pull
```

> If you want to regenerate `food_recommender.pkl` locally from the CSV instead, run `python train_recommender.py` inside `backend/` after installing Python dependencies.

### 2. Backend Setup (`backend/`)

```bash
cd backend
python -m venv venv

# Windows (PowerShell)
.\venv\Scripts\Activate.ps1
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
```

Copy `backend/.env.example` to `backend/.env` and configure your secrets:

```env
APP_NAME=CaloriX
DEBUG=true
DATABASE_URL=sqlite:///./calorixx.db
SECRET_KEY=replace-with-openssl-rand-hex-32
CORS_ORIGINS=["http://localhost:5173"]
GEMINI_API_KEY=your-gemini-api-key-here
```

Start the FastAPI server (matches the frontend default `http://localhost:8000/api/v1` and Vite `/api` proxy):

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Interactive OpenAPI docs will be available at `http://127.0.0.1:8000/docs`.

### 3. Frontend Setup (`frontend/`)

```bash
cd frontend
npm install
```

Optionally create `frontend/.env` if your backend runs on a non-default URL:

```env
VITE_API_URL=http://localhost:8000/api/v1
```

Start the Vite dev server:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser. To produce an optimized production bundle:

```bash
npm run build
```

---

## Known Limitations & Honest Caveats

- **Rule-Derived Meal Labels**: `best_meal_classifier.pkl` is trained on rule-derived USDA meal-type labels (`Breakfast`, `Lunch`, `Dinner`, `Snack`) rather than crowd-sourced or clinical eating-time logs.
- **Placeholder Dietary & Cuisine Fields**: `cuisine` is currently `"Unknown"` and `is_vegan` / `is_vegetarian` / `is_halal` are `False` across all 8,094 USDA records; dietary filtering will require an annotated dataset pass.
- **AI Vision Portion Variance**: Single-photo nutrition estimates from Gemini 2.5 Flash depend on visible portion cues and hidden ingredients (oils, sauces, dressings).
- **No Token Refresh Route Yet**: `/api/v1/auth/login` returns both `access_token` and `refresh_token`, while active auth routes currently expose `/register`, `/login`, and `/me`.
- **SQLite Default Storage**: Local development uses SQLite (`calorixx.db`); production deployments with concurrent writes should point `DATABASE_URL` to PostgreSQL (`psycopg2-binary` is already included in `requirements.txt`).

---

## Author

**Mohamed Alaa** — Full-Stack Developer & AI/ML Engineer

- GitHub: [github.com/MohameedAlaa](https://github.com/MohameedAlaa)
- LinkedIn: [linkedin.com/in/mohameedalaa](https://www.linkedin.com/in/mohameedalaa/)

## License

MIT License
