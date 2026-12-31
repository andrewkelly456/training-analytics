# Andrew Kelly Ironman Training Analytics

![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white) ![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white) ![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white) ![AWS](https://img.shields.io/badge/AWS-232F3E) ![Lambda](https://img.shields.io/badge/Lambda-FF9900) ![S3](https://img.shields.io/badge/S3-569A31) ![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white) [![CI](https://github.com/andrewkelly456/training-analytics/actions/workflows/ci.yml/badge.svg)](https://github.com/andrewkelly456/training-analytics/actions/workflows/ci.yml)

Hi my name is Andrew Kelly and I've decided to suffer. 

I am training for a full Ironman Triathlon which consists of a 2.4 mile swim, 112 mile bike ride, and a marathon all back to back (140.6 miles total). My race is in Jacksonville, Florida on May 16th, 2027.

I built a full-stack training analytics app to monitor my training, and it is fully responsive, working on every screen size from phones to desktops. Basically after every workout, from the current date (12/28/2026) to race day (5/16/2027), I will text my AI agent about my workout. The agent will then update my workouts CSV file and send it straight to my AWS API. The API validates the data and then replaces the saved file in S3. The dashboard then refreshes on its own so no manual upload or page reload is needed. The dashboard shows weekly hours and miles, total hours and miles, and a bar chart to give you a nice visual. 

The backend is a Python REST API (FastAPI) running on AWS Lambda behind API Gateway. It stores the current training CSV in S3. An AI agent sends the updated file to the API, which replaces the copy in S3. The frontend is React and TypeScript, built with Vite and hosted on Vercel. Infrastructure is defined with AWS SAM, tests run in GitHub Actions, and CloudWatch alerts on API errors.

The dashboard is at [https://training-analytics-seven.vercel.app/](https://training-analytics-seven.vercel.app/).

## Architecture

![Architecture diagram](docs/architecture.svg)

## Tech stack

| Area | Tools |
|---|---|
| Frontend | React 19, TypeScript, Vite, custom CSS and SVG animated bar charts |
| Hosting | Vercel (frontend, deploys automatically on every push) |
| Backend | Python 3.13, FastAPI, Pydantic, Mangum (Lambda adapter), boto3 |
| AWS | Lambda, API Gateway (HTTP API), S3, CloudWatch (Logs and alarms), SNS |
| Infrastructure | AWS SAM (CloudFormation) |
| Automation | Hermes AI agent: updates the CSV and sends it to the API |
| Testing | pytest and moto (backend), Vitest and React Testing Library (frontend) |
| CI | GitHub Actions |

## API

| Method | Path | Description |
|---|---|---|
| GET | `/csv` | Returns the saved training CSV, or 404 if nothing is saved yet. The dashboard calls this every 15 seconds |
| PUT | `/csv` | Replaces the saved CSV. Requires the secret key in an `X-Upload-Key` header. Returns the imported and failed row counts, and refuses a file with no valid rows |

### CSV format

```
date,activity_type,duration_min,distance,distance_unit,avg_hr
2026-11-24,run,45,5.1,mi,152
2026-11-26,swim,40,1800,yd,
```

- `distance_unit` is `mi` or `yd`, and is required whenever a distance is given.
- `distance` and `avg_hr` (average heart rate) are optional.
- Invalid rows (for example a negative duration) are counted as failed and skipped by the dashboard. A file with no valid rows is refused and nothing is saved. A sample file is in `backend/sample_data/workouts.csv`.

## Design decisions

- **One CSV, replaced on every update.** The live data is a single CSV file in S3. Each update replaces the whole file, so nothing can be counted twice and no database is needed. I started with a DynamoDB version and simplified it, because the data is small.
- **The agent talks to the API, not the dashboard.** The dashboard's Upload button only changes the page in one browser. Sending the file to the API is the one reliable way to change what everyone sees.
- **A secret key protects updates.** Anyone can view the dashboard, but only a request with the secret key can change the data. The key is never stored in git.
- **Bad files can't erase good data.** A file with no valid rows is refused, and the saved copy stays as it was.
- **The dashboard checks for changes every 15 seconds.** This is simpler and cheaper than a live connection, and a new workout appears within seconds.
- **The browser does the math.** The backend stores and checks the file. The dashboard adds up the hours and miles, converting swim yards to miles (1,760 yd per mile).
- **Low cost, tight permissions.** Everything is pay-per-use, logs expire after 14 days, the S3 bucket blocks all public access, and the Lambda can only use its own resources.

## Testing and CI

- **38 automated tests:** 20 backend and 18 frontend.
- **Backend tests** cover `GET /csv` and `PUT /csv` (a wrong or missing key is rejected, a file with no valid rows is refused, and each update replaces the last), CSV parsing and validation, the CORS rules and the S3 code. AWS is faked with `moto`, so tests need no credentials and can't touch a real account.
- **Frontend tests** cover the totals math (hours, miles, yards converted to miles, and the Monday-to-Sunday week range) and the dashboard itself: it loads the saved data, refreshes on its own when the data changes, keeps what's on screen if a check fails, and stops checking when the page closes. The API is mocked.
- **GitHub Actions** runs the backend tests, then the frontend lint, tests and production build, on every push and pull request.

## Observability and Incident Test

Lambda sends its logs to CloudWatch Logs, which keeps them for 14 days. An alarm watches API Gateway's server-error metric (`5xx`) every minute, and if there is at least one error, SNS emails me.

**Incident test.** I broke production on purpose by pointing the function's `BUCKET_NAME` setting at a bucket that doesn't exist. `GET /csv` returned 500 errors while `/health` still said `ok`. About a minute after the first error, the alarm went off and SNS emailed me, and the log showed `NoSuchBucket: The specified bucket does not exist`. I restored the setting, `GET /csv` returned my data again, and the alarm went back to OK a minute later.

## How to Run the Dashboard Yourself

### Run it locally

> I built this on Windows, so the commands below are for Windows (PowerShell). The macOS and Linux versions are shown next to them.

Get the code:

```
git clone https://github.com/andrewkelly456/training-analytics.git
cd training-analytics
```

**Backend (Python 3.13)**

```
cd backend
python -m venv .venv                # macOS/Linux: python3 -m venv .venv
.venv\Scripts\Activate.ps1          # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
pytest
uvicorn app.main:app --reload       # http://127.0.0.1:8000/csv
```

Locally there is no S3, so the API keeps the CSV in memory and loads `sample_data/workouts.csv` when it starts. That means the dashboard has data right away.

To try an update:

1. Set a secret key (any text you like) in the terminal, then start the server.
2. Change what's in `sample_data/workouts.csv`, for example by adding a row.
3. In a second terminal, from the `backend` folder, send the file with the `curl` command.

```
$env:UPLOAD_KEY = "any-long-secret"                  # macOS/Linux: export UPLOAD_KEY=any-long-secret
uvicorn app.main:app --reload

# in a second terminal, from the backend folder:
curl.exe -X PUT http://127.0.0.1:8000/csv -H "X-Upload-Key: any-long-secret" --data-binary "@sample_data/workouts.csv"
```

On macOS/Linux, use `curl` instead of `curl.exe`. The key in the `curl` command has to match the one you set. The API replaces its copy with your file, and the dashboard updates within 15 seconds. The data lives only in memory, so restarting the server loads `sample_data/workouts.csv` again.

**Frontend (Node 24)**, in a second terminal:

```
cd frontend
npm install
copy .env.example .env.local        # macOS/Linux: cp .env.example .env.local
```

Open `.env.local` and set `VITE_API_URL=http://127.0.0.1:8000`, then:

```
npm run dev                         # http://localhost:5173
npm test
```

### Deploy to AWS

Requires an AWS account, plus the AWS CLI and SAM CLI configured with credentials.

```
cd infra
sam build
sam deploy --guided --parameter-overrides "AlertEmail=you@example.com UploadKey=your-secret-key"
```

Notes:

- `AlertEmail` receives alarm notifications. AWS sends a confirmation email that you must accept.
- `UploadKey` is the secret that allows changes to the data. Use at least 20 characters (letters, numbers and hyphens are safest). AWS hides it, and it should never be committed to git. Anyone updating the CSV sends it in the `X-Upload-Key` header.
- Before deploying, add your frontend's address to `ALLOWED_ORIGINS` in `infra/template.yaml`. It is a comma-separated list that currently allows `localhost` and my Vercel site.
- The stack outputs the API address. Set it as `VITE_API_URL` for the frontend.
- To host the frontend, import the repo on Vercel, set the root directory to `frontend`, and add `VITE_API_URL` as an environment variable.
- To update the data, send the CSV to `<api address>/csv` with a `PUT` request, the same as the local example.
