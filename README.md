# Gridgrove

Gridgrove is a miniature electricity laboratory. Select one of ten homes, switch on a device, and advance the city clock to see the change in its meter, temperature and rupee bill. The illustrated city, house interiors and appliance sprites are original procedural artwork.

## Run locally

Use Python 3.11+ and Node.js 22+. From the project root, create a virtual environment and activate it. On Windows PowerShell use the following commands.

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
npm ci
npm run build
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

On macOS or Linux, create the environment with `python3 -m venv .venv` and activate it with `source .venv/bin/activate`. Open [Gridgrove](http://127.0.0.1:8000). For live frontend edits, leave the API on port 8000 and run `npm run dev` in another terminal. Open Vite’s printed URL.

## Try an experiment

1. Select Maple Cottage and open **Add**. Choose Television (100 W), then turn the new appliance on.
2. Keep the city in manual mode. Select **1 hour** and press **Advance**. Inspect the television for its 0.10 kWh reading.
3. Open **Energy lab**, select Maple Cottage, and adjust the reduction slider for that television. The bill difference uses the configured marginal tariff.
4. Open **Workshop** and combine a heating element with a temperature sensor. In **Rules**, add a temperature threshold and a switch-off action. Save the template, add it to the home and try it with accelerated time.
5. Use **World settings** to change resident schedules or tariffs, import the [sample world](examples/default-world.json), export your experiment or reset the city.

The clock starts paused at 08:00 on 1 January 2026. Play advances the shared clock from elapsed browser time. Closing the page ends playback. Each browser cookie identifies an independent saved city. Fixed and additional monthly charges apply even at zero kWh. The sample tariff is illustrative.

## Project guide

| Location | Contents |
|---|---|
| [Simulation engine](backend/engine.py) | Device composition, thermal integration, city time, residents and billing |
| [HTTP service](backend/main.py) | Validated world commands, atomic SQLite storage and production frontend |
| [React application](frontend/main.tsx) | Map controls, household inspector, energy lab and world settings |
| [Appliance workshop](frontend/Workshop.tsx) | Visual component and rule editor, local templates and JSON exchange |
| [Learning guide](docs/learning-guide.md) | Reading order, system architecture, UML and OOP walkthrough |
| [Physics reference](docs/physics.md) | Equations, parameter assumptions and model limits |
| [College report](docs/project-report.md) | Project report and presentation walkthrough |
| [Deployment guide](docs/deployment.md) | Docker and free hosting instructions |

## Verification

```sh
python -m unittest discover -s tests -v
npm run build
```

The API exposes `GET /api/world` for display, `GET /api/world?export=true` for portable state and `POST /api/world` for one command per transaction. For example, send `{"action":"advance","seconds":3600}` with the session cookie and the JSON content type. Set `CITY_DB` to choose a SQLite file. The container accepts `PORT` (default 8000).

