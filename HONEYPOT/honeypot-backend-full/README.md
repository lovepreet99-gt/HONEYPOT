# Honeypot Backend

A simple Flask + MongoDB backend for a honeypot attack monitoring
system. No Docker required for the backend itself — only MongoDB runs
in a container.

## Files

| File | What it does |
|---|---|
| `app.py` | Entry point. Starts the Flask server. |
| `routes.py` | Every API endpoint (login, stats, search, alerts, the fake honeypot login). |
| `database.py` | Connects to MongoDB, gives easy access to each collection. |
| `models.py` | Shapes data into consistent documents before saving / sending to the frontend. |
| `logger.py` | Saves attack attempts and checks for brute-force patterns. |
| `honeypot.py` | The bait logic called when someone hits the fake login endpoint. |
| `requirements.txt` | List of Python libraries this project needs. |

## First-time setup

```powershell
cd honeypot-backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

## Start MongoDB (Docker)

```powershell
docker run -d -p 27018:27017 --name backend-mongo mongo:7
```

(Using port 27018 here in case another MongoDB container is already
using the default 27017 on your machine.)

## Tell Flask where MongoDB is

Before running the server, set the connection string to match the
port above:

```powershell
$env:MONGO_URI = "mongodb://localhost:27018/"
```

(This only lasts for the current terminal session — set it again
next time you open a new terminal.)

## Run the server

```powershell
python app.py
```

Server runs at `http://localhost:5000`.

## Test it

```powershell
Invoke-RestMethod -Uri http://localhost:5000/api/health
```

## Create your admin account (first time only)

```powershell
Invoke-RestMethod -Uri http://localhost:5000/api/auth/register -Method Post -ContentType "application/json" -Body '{"username": "admin", "password": "yourpassword"}'
```

## Log in

```powershell
Invoke-RestMethod -Uri http://localhost:5000/api/auth/login -Method Post -ContentType "application/json" -Body '{"username": "admin", "password": "yourpassword"}'
```

Returns a `token` — your React frontend's `api.js` automatically
attaches this to every request once it's saved in `localStorage`.

## Simulate a fake attack (to generate test data)

```powershell
Invoke-RestMethod -Uri http://localhost:5000/api/honeypot/login -Method Post -Body "username=root&password=123456" -ContentType "application/x-www-form-urlencoded"
```
