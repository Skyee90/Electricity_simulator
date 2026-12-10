"""HTTP boundary. Each visitor owns a private SQLite world, identified by a random cookie."""

import json
import os
import sqlite3
import uuid
from contextlib import closing
from dataclasses import asdict
from pathlib import Path
from calendar import monthrange
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.concurrency import run_in_threadpool
from .engine import City, Appliance, Resident, Tariff, make_appliance

app = FastAPI(title="Gridgrove")
DATABASE = os.environ.get("CITY_DB", "gridgrove.sqlite3")
STATE_KEYS = {
    "on",
    "temperature",
    "energy",
    "month_energy",
    "seconds_on",
    "run_seconds",
    "wear",
    "failure",
    "heating",
    "cycling",
    "chamber",
}


def index(value, items):
    if type(value) is not int or not 0 <= value < len(items):
        raise ValueError("Selection does not exist")
    return value


def mutate(city: City, cmd: dict) -> City:
    action = cmd["action"]
    if action == "advance":
        seconds = cmd["seconds"]
        if seconds == "month":
            seconds = monthrange(city.date.year, city.date.month)[1] * 86400
        city.advance(seconds)
        return city
    city.anchor = None  # A user edit starts a fresh integration interval.
    if action == "reset":
        return City.default()
    if action == "import":
        return City.restore(cmd["world"])
    if action == "tariff":
        city.tariff = Tariff(**cmd["tariff"])
    elif action == "auto":
        if type(cmd["value"]) is not bool:
            raise ValueError("Invalid mode")
        city.auto = cmd["value"]
    else:
        house = city.houses[index(cmd["house"], city.houses)]
        if action == "resident":
            house.resident = Resident(**cmd["resident"])
        elif action in ("add", "edit"):
            spec = cmd["spec"]
            if set(spec) & STATE_KEYS:
                raise ValueError("Expected appliance specifications")
            device = Appliance(**spec)
            if action == "add":
                if len(house.appliances) >= 24:
                    raise ValueError("This home already has 24 appliances")
                house.appliances.append(device)
            else:
                i = index(cmd["device"], house.appliances)
                old = asdict(house.appliances[i])
                house.appliances[i] = Appliance(
                    **{**spec, **{k: old[k] for k in STATE_KEYS}}
                )
        else:
            i = index(cmd["device"], house.appliances)
            device = house.appliances[i]
            if action == "remove":
                house.appliances.pop(i)
            elif action == "repair":
                device.failure = ""
                device.wear = 0
                device.temperature = city.ambient
                device.run_seconds = 0
                device.on = False
            elif action == "toggle":
                if device.failure:
                    raise ValueError("Repair the appliance first")
                device.on = not device.on
                device.run_seconds = 0
            else:
                raise ValueError("Unknown action")
    return city


def transact(session: str, command: dict | None, export: bool):
    with closing(sqlite3.connect(DATABASE, timeout=90)) as db, db:
        db.execute(
            "CREATE TABLE IF NOT EXISTS worlds(id TEXT PRIMARY KEY,data TEXT NOT NULL)"
        )
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT data FROM worlds WHERE id=?", (session,)).fetchone()
        city = City.restore(json.loads(row[0])) if row else City.default()
        if command is not None:
            city = mutate(city, command)
        if command is not None or not row:
            db.execute(
                "INSERT OR REPLACE INTO worlds VALUES(?,?)",
                (session, json.dumps(city.snapshot(), allow_nan=False)),
            )
        return city.snapshot() if export else city.view()


@app.api_route("/api/world", methods=["GET", "POST"])
async def world(request: Request, export: bool = False):
    cookie = request.cookies.get("gridgrove")
    try:
        session = str(uuid.UUID(cookie or ""))
    except ValueError:
        session = str(uuid.uuid4())
    cmd = None
    if request.method == "POST":
        if request.headers.get("content-type", "").split(";")[0] != "application/json":
            raise HTTPException(415, "JSON required")
        buf = bytearray()
        async for part in request.stream():
            buf.extend(part)
            if len(buf) > 3_000_000:
                raise HTTPException(413, "World file is too large")
        try:
            cmd = json.loads(buf)
        except (ValueError, RecursionError):
            raise HTTPException(422, "Invalid JSON")
        if not isinstance(cmd, dict):
            raise HTTPException(422, "Expected a command object")
    try:
        result = await run_in_threadpool(transact, session, cmd, export)
    except (
        ValueError,
        TypeError,
        KeyError,
        IndexError,
        AttributeError,
        OverflowError,
        RecursionError,
    ) as exc:
        raise HTTPException(422, str(exc)) from exc
    response = JSONResponse(result, headers={"Cache-Control": "no-store"})
    if session != cookie:
        response.set_cookie(
            "gridgrove",
            session,
            httponly=True,
            samesite="strict",
            max_age=31536000,
            secure=request.url.scheme == "https",
        )
    return response


if Path("dist/index.html").is_file():
    app.mount("/", StaticFiles(directory="dist", html=True), name="frontend")
