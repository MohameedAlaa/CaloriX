<p align="center">
  <img src="docs/banner.svg" alt="CaloriX: Egyptian dishes are typed in Arabic, and each one shows its calories" width="100%" />
</p>

<p align="center">
  <a href="https://calorix-nutrition.vercel.app"><strong>calorix-nutrition.vercel.app</strong></a>
</p>

CaloriX tracks what you eat against calorie and macro targets worked out from your own body, activity and goal. You can search 8,000 foods in English or Arabic, photograph a plate, or tell the AI coach what you ate.

| Dashboard | Meals |
| :---: | :---: |
| <img src="screenshots/dashboard.png" alt="Dashboard with today's calories, macros and meals" width="440" /> | <img src="screenshots/meals.png" alt="Meals grouped by breakfast, lunch and snack" width="440" /> |
| **Food search in Arabic** | **Metrics** |
| <img src="screenshots/search.png" alt="Searching for chicken in Arabic" width="440" /> | <img src="screenshots/metrics.png" alt="Calories per day for 30 days" width="440" /> |
| **AI Coach** | **Photo analysis** |
| <img src="screenshots/chat.png" alt="AI coach start page" width="440" /> | <img src="screenshots/photo.png" alt="Photo upload" width="440" /> |

<sub>Screenshots show sample data.</sub>

## Features

- **Targets**: BMR, TDEE and daily macros from your profile, for weight loss, maintenance or muscle gain.
- **Meals**: pick a food and a portion in grams, and the nutrients follow. Edit, delete and undo, for any day.
- **Food search**: USDA foods plus 24 Egyptian dishes such as koshari, foul and molokhia. Suggests similar foods.
- **Metrics**: 7, 30 and 90 days of calories, macro split, streak and days on target.
- **AI**: meal ideas from your ingredients, nutrition estimates from a photo, and a coach that knows your targets and can log, delete and update for you.
- **Account**: sign up with an emailed code or with Google, sign in with a password, a code or Google, reset a forgotten password, or delete the account with all its data.

## How it works

```mermaid
flowchart LR
    Site["React site<br/>Vercel"] -->|JSON + JWT| API["FastAPI<br/>Render"]
    API --> DB[("PostgreSQL<br/>Supabase")]
    API --> ML["Food table and<br/>scikit-learn models"]
    API --> Gemini["Google Gemini"]
    API --> Brevo["Brevo<br/>emailed codes"]
```

| Part | Built with |
| --- | --- |
| `frontend/` | React 18, Vite 8, React Router 7, Tailwind CSS 3 |
| `backend/app/` | FastAPI, SQLAlchemy 2, Pydantic 2, Alembic migrations in `backend/migrations/` |
| `backend/ml_pipeline/` | Data cleaning and model training with pandas and scikit-learn |
| `backend/tests/` | pytest, on SQLite and PostgreSQL, with local stand-ins for Gemini, Google sign-in and email |

## Run it locally

You need Python 3.11 and Node.js 20.19 or newer.

Backend, on http://127.0.0.1:8000 (interactive API docs at `/docs`):

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: .\venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
cp .env.example .env            # the optional keys are explained there
alembic upgrade head
uvicorn app.main:app --reload
```

Frontend, on http://localhost:5173, in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Checks, also run by GitHub Actions:

```bash
cd backend && ruff check . && python -m pytest
cd frontend && npm run lint && npm run build
```

To put it online, follow [DEPLOY.md](DEPLOY.md).

**How sign-in works.** Google and emailed codes are each off until their keys are set (see [DEPLOY.md](DEPLOY.md)); the site asks the API which are on. A code lasts 10 minutes, allows 5 tries, is stored hashed, and only works in the browser that asked for it. If an address was never confirmed, the first person to prove it is theirs gets the account and any earlier password on it is dropped.

To try both offline, run `python -m tests.fake_accounts` in `backend/` and set `BREVO_API_URL=http://127.0.0.1:9098/email`, `BREVO_API_KEY=x` and `EMAIL_FROM=hello@example.com`. The code sent to an address is at `http://127.0.0.1:9098/last-code?<address>`.

## Food data and models

**Data.** The source is USDA FoodData Central (Foundation and SR Legacy). In the raw export, 58% of the rows held kilojoules in the calories column, about four times too high. `ml_pipeline/clean_data.py` compares each row with the energy its own macros give, converts the wrong ones, and drops rows without macros, which leaves 8,016 foods.

**Egyptian dishes.** USDA has none, so 24 are added from [typical recipes](backend/ml_pipeline/data/egyptian_dishes.json): the USDA values of the ingredients divided by the cooked weight. They are estimates, and the app labels them so in the search.

**Food-group classifier.** TF-IDF on the name plus the share of energy from each macro, into logistic regression, 18 groups.

| Measured on | Accuracy |
| --- | --- |
| Foods whose whole family was left out of training (5-fold) | 82.9% |
| 74 everyday names, such as "grilled chicken breast", never used in training | 94.6% |
| Always guessing the largest group, for comparison | 25.8% |

**Similar foods.** Name similarity blended with distance in nutrients per 100 g.

Both models together are under 5 MB. To rebuild them:

```bash
cd backend
python -m ml_pipeline.clean_data && python -m ml_pipeline.train
```

## API

All paths start with `/api/v1`. Everything except health and the ways to sign in needs `Authorization: Bearer <access_token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health`, `/health/ready` | Is the API up; can it reach the database |
| `POST` | `/auth/register`, `/auth/login`, `/auth/refresh` | Create an account, get tokens, renew them |
| `GET` | `/auth/config` | Whether Google and emailed codes are set up |
| `POST` | `/auth/google` | Sign in or up with Google's credential |
| `POST` | `/auth/code`, `/auth/code/resend`, `/auth/code/verify` | Email a code to sign in or reset the password; use it |
| `GET` | `/auth/me` | The signed-in user |
| `POST` | `/auth/password`, `/auth/delete-account` | Change the password, delete the account |
| `GET` `POST` | `/profile` | Read or save the profile and its targets |
| `GET` `POST` | `/meals` | A day's meals and totals (`?target_date=`), log a meal |
| `PUT` `DELETE` | `/meals/{id}` | Edit or delete a meal |
| `GET` | `/metrics?range=7D` | Also `30D` and `90D` |
| `GET` | `/ml/foods?q=` | Food search |
| `POST` | `/ml/predict`, `/ml/similar-foods` | Food group, similar foods |
| `POST` | `/ai/suggest-meals`, `/ai/analyze-image` | Meal ideas, photo estimate |
| `GET` `POST` | `/ai-chat/sessions` | List or start chats |
| `GET` `DELETE` | `/ai-chat/sessions/{id}` | Read or delete a chat |
| `PUT` | `/ai-chat/sessions/{id}/title` | Rename a chat |
| `POST` | `/ai-chat/sessions/{id}/message` | Talk to the coach |

## Known limits

- Photo estimates cannot see oil, sauces or what is under the top layer.
- The numbers are for general wellness, not medical advice.

## Author

**Mohamed Alaa** — Computer Engineering student, AI and machine learning

- GitHub: [github.com/MohameedAlaa](https://github.com/MohameedAlaa)
- LinkedIn: [linkedin.com/in/mohameedalaa](https://www.linkedin.com/in/mohameedalaa/)

## License

[MIT](LICENSE)
