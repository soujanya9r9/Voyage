# Backend — AI Trip Planner

FastAPI service that wraps Azure OpenAI and persists generated itineraries to SQLite.

## Setup

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env   # then fill in your Azure OpenAI values
```

## Run

```bash
uvicorn app.main:app --reload --port 8000
```

- Swagger UI: http://localhost:8000/docs
- Health check: http://localhost:8000/api/health

## Endpoints

| Method | Path                        | Purpose                                           |
|--------|-----------------------------|---------------------------------------------------|
| POST   | `/api/itineraries`          | Generate + save a new itinerary (body: TripRequest) |
| GET    | `/api/itineraries`          | List saved trips                                  |
| GET    | `/api/itineraries/{id}`     | Fetch one saved trip                              |
| DELETE | `/api/itineraries/{id}`     | Delete a saved trip                               |

## Environment variables

See `.env.example`. The Azure OpenAI deployment must support Chat Completions with JSON output (e.g., `gpt-4o-mini`, `gpt-4o`, `gpt-4.1`).
