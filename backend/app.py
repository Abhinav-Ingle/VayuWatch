# # import os
# # import re
# # import gzip
# # import hmac
# # import math
# # import time
# # import threading
# # import json
# # import logging
# # from collections import defaultdict, deque
# # from datetime import datetime, timedelta, timezone
# # from types import SimpleNamespace

# # from flask import Flask, request, jsonify
# # from flask_cors import CORS
# # from flask_sqlalchemy import SQLAlchemy
# # from sqlalchemy import func, and_, text, inspect as sa_inspect
# # from apscheduler.schedulers.background import BackgroundScheduler
# # import requests

# # from google import genai
# # from google.genai import types

# # # ==========================================
# # # 1. SETUP & CONFIGURATION
# # # ==========================================
# # logging.basicConfig(level=logging.INFO)
# # logger = logging.getLogger(__name__)

# # app = Flask(__name__)
# # ALLOWED_ORIGINS = [o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "").split(",") if o.strip()]
# # # Set ALLOWED_ORIGINS on Render to your Vercel URL(s), e.g. https://vayuwatch-beta.vercel.app
# # CORS(app, resources={r"/api/*": {"origins": ALLOWED_ORIGINS or "*"}})

# # IST = timezone(timedelta(hours=5, minutes=30))


# # @app.after_request
# # def compress_json(resp):
# #     """gzip big JSON replies (the 24h history is thousands of rows; this makes it ~10x smaller)."""
# #     try:
# #         if (resp.status_code == 200 and not resp.direct_passthrough and resp.mimetype == "application/json"
# #                 and "gzip" in request.headers.get("Accept-Encoding", "").lower()
# #                 and "Content-Encoding" not in resp.headers):
# #             body = resp.get_data()
# #             if len(body) > 1024:
# #                 resp.set_data(gzip.compress(body, 5))
# #                 resp.headers["Content-Encoding"] = "gzip"
# #                 resp.headers["Vary"] = "Accept-Encoding"
# #                 resp.headers["Content-Length"] = str(len(resp.get_data()))
# #     except Exception:
# #         pass
# #     return resp

# # # Secrets come from environment variables (set them in Render -> Environment).
# # GOV_API_KEY = os.environ.get("GOV_API_KEY", "")
# # RESOURCE_ID = os.environ.get("CPCB_RESOURCE_ID", "3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69")
# # GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
# # REFRESH_TOKEN = os.environ.get("REFRESH_TOKEN", "")
# # SENSOR_API_KEY = os.environ.get("SENSOR_API_KEY", "")            # pipeline 1: your own sensors POST with this key
# # CPCB_INTERVAL_MIN = int(os.environ.get("CPCB_INTERVAL_MIN", "30"))  # pipeline 2: how often to poll CPCB
# # CPCB_PAGE_SIZE = int(os.environ.get("CPCB_PAGE_SIZE", "1000"))

# # DATABASE_URL = os.environ.get("DATABASE_URL")
# # if not DATABASE_URL:
# #     raise RuntimeError("DATABASE_URL environment variable is not set.")

# # if DATABASE_URL.startswith("postgres://"):
# #     DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+psycopg2://", 1)
# # elif DATABASE_URL.startswith("postgresql://") and not DATABASE_URL.startswith("postgresql+"):
# #     DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg2://", 1)

# # app.config["SQLALCHEMY_DATABASE_URI"] = DATABASE_URL
# # app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
# # app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {"pool_pre_ping": True, "pool_recycle": 300}

# # db = SQLAlchemy(app)

# # gemini_client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None


# # # ==========================================
# # # 2. DATABASE MODELS
# # # ==========================================
# # class AirQualityLog(db.Model):
# #     __tablename__ = "air_quality_log"

# #     id = db.Column(db.Integer, primary_key=True, autoincrement=True)
# #     station_uid = db.Column(db.String, index=True, nullable=True)
# #     timestamp = db.Column(db.DateTime(timezone=True), index=True, nullable=True)
# #     pm25 = db.Column(db.Float, nullable=True)
# #     pm10 = db.Column(db.Float, nullable=True)
# #     no2 = db.Column(db.Float, nullable=True)
# #     co = db.Column(db.Float, nullable=True)
# #     so2 = db.Column(db.Float, nullable=True)
# #     o3 = db.Column(db.Float, nullable=True)


# # class Station(db.Model):
# #     """New small table: station name + coordinates (the log table has neither)."""
# #     __tablename__ = "stations"

# #     uid = db.Column(db.String, primary_key=True)
# #     name = db.Column(db.String, nullable=True)
# #     city = db.Column(db.String, nullable=True)
# #     state = db.Column(db.String, nullable=True)
# #     lat = db.Column(db.Float, nullable=True)
# #     lon = db.Column(db.Float, nullable=True)


# # # Your own sensors (uids >= 90000) aren't in the CPCB feed, so describe them here.
# # # Fill in lat/lon if the sensor is fixed in one place. If your log table has lat/lon columns
# # # (a moving sensor), the latest logged position is used automatically.
# # # "name" here is only a fallback: the name the device itself sends (AQM-1) replaces it on the first reading.
# # CUSTOM_STATIONS = {
# #     "90001": {"name": "AQM-1", "city": "", "state": "", "lat": None, "lon": None},
# # }
# # OLD_PLACEHOLDER_NAMES = {"VayuWatch Sensor 1"}
# # _device_names = {}   # uid -> name last reported by the device (also kept in the stations table)

# # # Columns your own sensor may log in Supabase (position, temperature, humidity).
# # # Only used if they really exist in the table, so nothing breaks if they don't.
# # OPTIONAL_COLS = ("lat", "lon", "temperature", "humidity", "nh3")
# # SENSOR_EXTRAS = ("lat", "lon", "temperature", "humidity")
# # EXTRA_NUMERIC = ("temperature", "humidity")


# # def attach_optional_columns():
# #     """lat/lon/temperature/humidity are logged by your own sensors. Add the columns if the table
# #     lacks them (additive, nullable, safe on existing data), then map them onto the model."""
# #     try:
# #         actual = {c["name"].lower(): c["name"] for c in sa_inspect(db.engine).get_columns("air_quality_log")}
# #     except Exception as e:
# #         logger.error(f"column inspection failed: {e}")
# #         return
# #     if os.environ.get("AUTO_ADD_COLUMNS", "0") == "1":  # opt-in; or run the SQL in Supabase yourself
# #         for key in OPTIONAL_COLS:
# #             if key not in actual:
# #                 try:
# #                     if db.engine.dialect.name == "postgresql":
# #                         db.session.execute(text("SET LOCAL lock_timeout = '5s'"))
# #                     db.session.execute(text(f"ALTER TABLE air_quality_log ADD COLUMN {key} DOUBLE PRECISION"))
# #                     db.session.commit()
# #                     actual[key] = key
# #                     logger.info(f"Added column air_quality_log.{key}")
# #                 except Exception as e:
# #                     db.session.rollback()
# #                     logger.error(f"could not add column {key}: {e}")
# #     for key in OPTIONAL_COLS:
# #         if key in actual and not hasattr(AirQualityLog, key):
# #             setattr(AirQualityLog, key, db.Column(actual[key], db.Float, nullable=True))
# #             logger.info(f"Using optional column air_quality_log.{actual[key]}")


# # with app.app_context():
# #     try:
# #         db.create_all()  # only creates tables that don't exist yet
# #         attach_optional_columns()
# #         for _uid, _s in CUSTOM_STATIONS.items():
# #             _obj = db.session.get(Station, _uid)
# #             if _obj is None:
# #                 _obj = Station(uid=_uid)
# #                 db.session.add(_obj)
# #             for _k in ("name", "city", "state", "lat", "lon"):
# #                 if _s.get(_k) in (None, ""):
# #                     continue
# #                 if _k == "name" and _obj.name not in (None, "") and str(_obj.name) not in OLD_PLACEHOLDER_NAMES:
# #                     continue    # keep a real name (e.g. the one the device sent)
# #                 setattr(_obj, _k, _s[_k])
# #         db.session.commit()
# #     except Exception as e:
# #         logger.error(f"startup table setup failed: {e}")
# #         db.session.rollback()


# # def display_name(uid, m=None):
# #     """Human-friendly label: 'Station name, City'. Falls back to parsing 'State-City-Station' uids."""
# #     if _device_names.get(str(uid)):          # name the device itself reports (e.g. AQM-1)
# #         return _device_names[str(uid)]
# #     # The stations table may hold numbers (e.g. an older schema), so always work with text.
# #     name = str(m.name) if m and m.name not in (None, "") else None
# #     city = str(m.city) if m and m.city not in (None, "") else None
# #     if not name:
# #         parts = str(uid).split("-", 2)
# #         if len(parts) == 3 and parts[2].strip():
# #             name, city = parts[2].strip(), parts[1].strip()
# #     if not name:
# #         return str(uid)
# #     if city and city.lower() not in name.lower():
# #         return f"{name}, {city}"
# #     return name


# # # ==========================================
# # # 3. AQI LOGIC (CPCB NAQI breakpoints)
# # # ==========================================
# # # Each band: (upper concentration, upper index). Lower edge = previous band's upper.
# # BREAKPOINTS = {
# #     "PM2.5": [(30, 50), (60, 100), (90, 200), (120, 300), (250, 400)],
# #     "PM10":  [(50, 50), (100, 100), (250, 200), (350, 300), (430, 400)],
# #     "NO2":   [(40, 50), (80, 100), (180, 200), (280, 300), (400, 400)],
# #     "SO2":   [(40, 50), (80, 100), (380, 200), (800, 300), (1600, 400)],
# #     "CO":    [(1, 50), (2, 100), (10, 200), (17, 300), (34, 400)],
# #     "OZONE": [(50, 50), (100, 100), (168, 200), (208, 300), (748, 400)],
# #     "NH3":   [(200, 50), (400, 100), (800, 200), (1200, 300), (1800, 400)],
# # }
# # COLUMN_FOR = {"PM2.5": "pm25", "PM10": "pm10", "NO2": "no2", "CO": "co", "SO2": "so2", "OZONE": "o3", "NH3": "nh3"}
# # ALIASES = {"PM25": "PM2.5", "O3": "OZONE"}


# # def calculate_sub_index(pollutant, concentration):
# #     """Continuous piecewise-linear sub-index (no gaps between bands)."""
# #     pollutant = ALIASES.get(pollutant, pollutant)
# #     if concentration is None or pollutant not in BREAKPOINTS or concentration < 0:
# #         return None
# #     bands = BREAKPOINTS[pollutant]
# #     c_lo, i_lo = 0.0, 0.0
# #     for c_hi, i_hi in bands:
# #         if concentration <= c_hi:
# #             return i_lo + (i_hi - i_lo) * (concentration - c_lo) / (c_hi - c_lo)
# #         c_lo, i_lo = c_hi, i_hi
# #     # Above the top breakpoint: extend the last slope, capped at 500.
# #     prev_c, prev_i = (bands[-2] if len(bands) > 1 else (0, 0))
# #     slope = (bands[-1][1] - prev_i) / (bands[-1][0] - prev_c)
# #     return min(500.0, bands[-1][1] + slope * (concentration - bands[-1][0]))


# # def determine_aqi_category(aqi):
# #     if aqi is None: return "Unknown"
# #     if aqi <= 50: return "Good"
# #     if aqi <= 100: return "Satisfactory"
# #     if aqi <= 200: return "Moderate"
# #     if aqi <= 300: return "Poor"
# #     if aqi <= 400: return "Very Poor"
# #     return "Severe"


# # def indices_for_row(row):
# #     """Return ({'PM2.5': iAQI, ...}, overall_aqi) for one AirQualityLog row."""
# #     indices = {}
# #     for key, col in COLUMN_FOR.items():
# #         si = calculate_sub_index(key, getattr(row, col, None))
# #         if si is not None:
# #             indices[key] = round(si)
# #     aqi = max(indices.values()) if indices else None
# #     return indices, aqi


# # POLLUTANT_UNITS = {"PM2.5": "µg/m³", "PM10": "µg/m³", "NO2": "µg/m³", "SO2": "µg/m³",
# #                    "OZONE": "µg/m³", "NH3": "µg/m³", "CO": "mg/m³"}


# # def raw_values_for_row(row):
# #     """The ACTUAL measured concentrations (not the index): {'PM2.5': 35.2, 'PM10': 80.1, ...}."""
# #     out = {}
# #     for key, col in COLUMN_FOR.items():
# #         v = getattr(row, col, None)
# #         if v is not None and math.isfinite(v):
# #             out[key] = round(float(v), 2)
# #     return out


# # def _valid_position_filters():
# #     """Ignore empty GPS fixes: out-of-range values and the (0, 0) 'no fix' point."""
# #     return [AirQualityLog.lat.isnot(None), AirQualityLog.lon.isnot(None),
# #             AirQualityLog.lat.between(-90, 90), AirQualityLog.lon.between(-180, 180),
# #             (AirQualityLog.lat != 0) | (AirQualityLog.lon != 0)]


# # def latest_logged_positions(uid=None):
# #     """{station_uid: (lat, lon)} from each station's most recent log row that HAS coordinates."""
# #     if not (hasattr(AirQualityLog, "lat") and hasattr(AirQualityLog, "lon")):
# #         return {}
# #     flt = _valid_position_filters() + ([AirQualityLog.station_uid == uid] if uid else [])
# #     newest = db.session.query(AirQualityLog.station_uid.label("uid"),
# #                               func.max(AirQualityLog.timestamp).label("ts")) \
# #         .filter(*flt).group_by(AirQualityLog.station_uid).subquery()
# #     rows = db.session.query(AirQualityLog.station_uid, AirQualityLog.lat, AirQualityLog.lon) \
# #         .join(newest, and_(AirQualityLog.station_uid == newest.c.uid, AirQualityLog.timestamp == newest.c.ts)).all()
# #     return {u: (la, lo) for u, la, lo in rows}


# # def position_for(m, row, logged=None):
# #     """
# #     Where the station is, in priority order:
# #       1. the latest lat/lon recorded in the log table (your sensors; follows a moving sensor)
# #       2. the coordinates in the stations table (CPCB stations, refreshed on every CPCB fetch)
# #       3. lat/lon on the row itself
# #     """
# #     if logged and logged[0] is not None and logged[1] is not None:
# #         return logged
# #     lat = m.lat if m and m.lat is not None else getattr(row, "lat", None)
# #     lon = m.lon if m and m.lon is not None else getattr(row, "lon", None)
# #     return (lat, lon) if lat is not None and lon is not None else (None, None)


# # def ist_label(ts, fmt):
# #     return as_utc(ts).astimezone(IST).strftime(fmt) if ts else None


# # # ==========================================
# # # 4. BACKGROUND TASK (CPCB DATA FETCH)
# # # ==========================================
# # POLLUTANT_FIELD = {"PM2.5": "pm25", "PM10": "pm10", "NO2": "no2", "CO": "co",
# #                    "SO2": "so2", "OZONE": "o3", "O3": "o3", "NH3": "nh3"}


# # FETCH_LOCK = threading.Lock()
# # CPCB_STATUS = {
# #     "last_run_utc": None, "ok": None, "error": None, "api_total": None, "records_fetched": 0,
# #     "stations_seen": 0, "stations_with_coords": 0, "new_readings": 0, "already_stored": 0,
# #     "newest_cpcb_update_seen": None, "parameters_not_stored": [],
# # }


# # def parse_cpcb_time(text_value):
# #     for fmt in ("%d-%m-%Y %H:%M:%S", "%Y-%m-%d %H:%M:%S", "%d-%m-%Y %H:%M"):
# #         try:
# #             return datetime.strptime(str(text_value).strip(), fmt).replace(tzinfo=IST)
# #         except (ValueError, TypeError):
# #             continue
# #     return None


# # def as_utc(t):
# #     """Compare timestamps safely whether the DB column hands back aware or naive datetimes."""
# #     return t.replace(tzinfo=timezone.utc) if t.tzinfo is None else t.astimezone(timezone.utc)


# # def first_value(rec, *keys):
# #     for k in keys:
# #         v = rec.get(k)
# #         if v not in (None, "", "NA", "null"):
# #             return v
# #     return None


# # def _redact(msg):
# #     """Never let the data.gov.in API key reach logs or API responses."""
# #     msg = str(msg)
# #     if GOV_API_KEY:
# #         msg = msg.replace(GOV_API_KEY, "***")
# #     return re.sub(r"(api-key=)[^&\s'\")]+", r"\1***", msg)


# # CPCB_HEADERS = {
# #     "Accept": "application/json",
# #     "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
# #                   "(KHTML, like Gecko) Chrome/124.0 Safari/537.36",
# # }


# # def request_cpcb(offset, limit):
# #     try:
# #         resp = requests.get(
# #             f"https://api.data.gov.in/resource/{RESOURCE_ID}",
# #             params={"api-key": GOV_API_KEY, "format": "json", "limit": limit, "offset": offset},
# #             headers=CPCB_HEADERS, timeout=45,
# #         )
# #     except requests.RequestException as e:
# #         raise RuntimeError(f"Cannot reach data.gov.in ({type(e).__name__}): {_redact(e)}") from None
# #     if resp.status_code != 200:
# #         raise RuntimeError(f"data.gov.in returned HTTP {resp.status_code}: {_redact(resp.text[:200])}")
# #     payload = resp.json()
# #     if isinstance(payload, dict) and payload.get("error"):
# #         raise RuntimeError(f"data.gov.in error: {payload.get('error')}")
# #     return payload


# # def download_cpcb_records():
# #     records, offset, total = [], 0, None
# #     for _ in range(60):  # safety cap
# #         payload = request_cpcb(offset, CPCB_PAGE_SIZE)
# #         batch = payload.get("records") or []
# #         try:
# #             total = int(payload.get("total"))
# #         except (TypeError, ValueError):
# #             pass
# #         records.extend(batch)
# #         if not batch:
# #             break
# #         offset += len(batch)  # advance by what we GOT, in case the server caps the page size
# #         if total is not None and offset >= total:
# #             break
# #     return records, total


# # def fetch_and_save_all_india_data():
# #     """
# #     PIPELINE 2 - CPCB (data.gov.in).
# #     Runs every CPCB_INTERVAL_MIN minutes. For every station it compares the 'last_update' time
# #     reported by CPCB with what we already hold; only readings we don't have yet are inserted.
# #     """
# #     if not FETCH_LOCK.acquire(blocking=False):
# #         logger.info("CPCB fetch already running; skipping.")
# #         return dict(CPCB_STATUS, note="already running")
# #     CPCB_STATUS.update(last_run_utc=datetime.now(timezone.utc).isoformat(), ok=False, error=None,
# #                        new_readings=0, already_stored=0)
# #     try:
# #         if not GOV_API_KEY:
# #             raise RuntimeError("GOV_API_KEY is not set on this server.")

# #         records, total = download_cpcb_records()
# #         CPCB_STATUS.update(api_total=total, records_fetched=len(records))
# #         if not records:
# #             raise RuntimeError("data.gov.in returned 0 records (check the API key / resource id).")

# #         groups, stations, not_stored = {}, {}, set()
# #         for rec in records:
# #             state, city, name = rec.get("state"), rec.get("city"), rec.get("station")
# #             uid = f"{state}-{city}-{name}".replace("/", "-")
# #             ts = parse_cpcb_time(rec.get("last_update"))
# #             if ts is None:
# #                 continue  # skip rows without a valid timestamp instead of inventing one
# #             ts = ts.astimezone(timezone.utc)

# #             try:
# #                 lat, lon = float(rec.get("latitude")), float(rec.get("longitude"))
# #             except (TypeError, ValueError):
# #                 lat = lon = None
# #             stations[uid] = dict(name=name, city=city, state=state, lat=lat, lon=lon)

# #             pid = str(rec.get("pollutant_id", "")).strip().upper()
# #             field = POLLUTANT_FIELD.get(pid)
# #             if field and not hasattr(AirQualityLog, field):
# #                 not_stored.add(pid)   # CPCB sends it but the table has no column for it
# #                 field = None
# #             raw = first_value(rec, "avg_value", "pollutant_avg")  # field name differs between API versions
# #             if field and raw is not None:
# #                 try:
# #                     groups.setdefault((uid, ts), {})[field] = float(raw)
# #                 except ValueError:
# #                     pass

# #         with app.app_context():
# #             known = {}
# #             if stations:
# #                 known = {st.uid: st for st in Station.query.filter(Station.uid.in_(list(stations))).all()}
# #             for uid, info in stations.items():
# #                 obj = known.get(uid)
# #                 if obj is None:
# #                     db.session.add(Station(uid=uid, **info))
# #                 else:
# #                     obj.name, obj.city, obj.state = info["name"], info["city"], info["state"]
# #                     if info["lat"] is not None:
# #                         obj.lat, obj.lon = info["lat"], info["lon"]

# #             # Which of these (station, update-time) pairs do we already hold?
# #             existing = set()
# #             stamps = list({ts for (_, ts) in groups})
# #             if stamps:
# #                 rows = db.session.query(AirQualityLog.station_uid, AirQualityLog.timestamp) \
# #                     .filter(AirQualityLog.timestamp.in_(stamps)).all()
# #                 existing = {(u, as_utc(t)) for u, t in rows}

# #             added = skipped = 0
# #             for (uid, ts), vals in groups.items():
# #                 if not vals:
# #                     continue
# #                 if (uid, ts) in existing:
# #                     skipped += 1
# #                 else:
# #                     db.session.add(AirQualityLog(station_uid=uid, timestamp=ts, **vals))
# #                     added += 1
# #             db.session.commit()

# #         CPCB_STATUS.update(
# #             ok=True, stations_seen=len(stations), new_readings=added, already_stored=skipped,
# #             parameters_not_stored=sorted(not_stored),
# #             stations_with_coords=sum(1 for i in stations.values() if i["lat"] is not None),
# #             newest_cpcb_update_seen=(max(ts for (_, ts) in groups).astimezone(IST).strftime("%d-%m-%Y %H:%M:%S IST")
# #                                      if groups else None),
# #         )
# #         logger.info(f"CPCB: {added} new readings, {skipped} already stored, "
# #                     f"{len(stations)} stations ({CPCB_STATUS['stations_with_coords']} with coordinates).")
# #     except Exception as e:
# #         logger.error(f"CPCB fetch failed: {_redact(e)}")
# #         CPCB_STATUS.update(ok=False, error=_redact(e)[:300])
# #         try:
# #             with app.app_context():
# #                 db.session.rollback()
# #         except Exception:
# #             pass
# #     finally:
# #         FETCH_LOCK.release()
# #     return dict(CPCB_STATUS)


# # def start_scheduler():
# #     """One background job: CPCB every CPCB_INTERVAL_MIN minutes (30 by default)."""
# #     if os.environ.get("ENABLE_SCHEDULER", "1") != "1":
# #         return
# #     scheduler = BackgroundScheduler(timezone="UTC")
# #     scheduler.add_job(
# #         func=fetch_and_save_all_india_data, trigger="interval", minutes=CPCB_INTERVAL_MIN,
# #         next_run_time=datetime.now(timezone.utc),  # run once immediately on boot
# #         max_instances=1, coalesce=True,
# #     )
# #     scheduler.start()


# # start_scheduler()


# # # ==========================================
# # # 5. API ROUTES
# # # ==========================================
# # @app.route("/api/health", methods=["GET"])
# # def health():
# #     brief = {k: CPCB_STATUS.get(k) for k in ("last_run_utc", "ok", "new_readings")}
# #     return jsonify({"status": "ok", "cpcb_last_run": brief})  # details: /api/diagnostics?token=...


# # @app.route("/api/refresh", methods=["POST", "GET"])
# # def refresh():
# #     """
# #     Trigger the CPCB pipeline from an external cron (Render's free tier sleeps, so the internal
# #     scheduler cannot be relied on). Call it every 30 minutes. Runs in the background and answers
# #     immediately; add &wait=1 to run it inline and see the result.
# #     """
# #     if not REFRESH_TOKEN or request.args.get("token") != REFRESH_TOKEN:
# #         return jsonify({"status": "error", "message": "Unauthorized"}), 401
# #     if request.args.get("wait") == "1":
# #         return jsonify({"status": "done", "result": fetch_and_save_all_india_data()})
# #     threading.Thread(target=fetch_and_save_all_india_data, daemon=True).start()
# #     return jsonify({"status": "started"}), 202


# # def probe_cpcb():
# #     """Ask data.gov.in for 5 records right now and report what came back."""
# #     if not GOV_API_KEY:
# #         return {"reachable": False, "error": "GOV_API_KEY is not set"}
# #     try:
# #         payload = request_cpcb(0, 5)
# #     except Exception as e:
# #         return {"reachable": False, "error": str(e)[:300]}
# #     recs = payload.get("records") or []
# #     return {
# #         "reachable": True,
# #         "total_records_on_server": payload.get("total"),
# #         "api_updated_date": payload.get("updated_date"),
# #         "fields_in_a_record": sorted(recs[0].keys()) if recs else [],
# #         "sample_record": recs[0] if recs else None,
# #         "has_latitude_longitude": bool(recs and recs[0].get("latitude") and recs[0].get("longitude")),
# #         "average_field_found": bool(recs and first_value(recs[0], "avg_value", "pollutant_avg") is not None),
# #     }


# # @app.route("/api/diagnostics", methods=["GET"])
# # def diagnostics():
# #     """
# #     /api/diagnostics?token=REFRESH_TOKEN             -> database + last pipeline run
# #     /api/diagnostics?token=REFRESH_TOKEN&probe=1     -> also calls data.gov.in live from this server
# #     """
# #     if not REFRESH_TOKEN or request.args.get("token") != REFRESH_TOKEN:
# #         return jsonify({"status": "error", "message": "Unauthorized"}), 401

# #     custom_uids = list(CUSTOM_STATIONS)
# #     log_uids = {u for (u,) in db.session.query(AirQualityLog.station_uid).distinct().all() if u}
# #     stations = Station.query.all()
# #     st_uids = {st.uid for st in stations}
# #     missing = sorted(log_uids - st_uids)

# #     def newest(is_custom):
# #         q = db.session.query(func.max(AirQualityLog.timestamp))
# #         q = q.filter(AirQualityLog.station_uid.in_(custom_uids)) if is_custom \
# #             else q.filter(AirQualityLog.station_uid.notin_(custom_uids))
# #         ts = q.scalar()
# #         return {
# #             "newest_reading": ist_label(ts, "%d-%m-%Y %H:%M:%S") if ts else None,
# #             "minutes_ago": round((datetime.now(timezone.utc) - as_utc(ts)).total_seconds() / 60) if ts else None,
# #         }

# #     result = {
# #         "database": {
# #             "stations_in_log_table": len(log_uids),
# #             "rows_in_stations_table": len(stations),
# #             "stations_with_coordinates": sum(1 for st in stations if st.lat is not None and st.lon is not None),
# #             "log_uids_without_stations_row": len(missing),
# #             "sample_log_uids_without_stations_row": missing[:15],
# #             "sample_station_uids": sorted(st_uids)[:5],
# #             "optional_columns_in_log_table": [c for c in OPTIONAL_COLS if hasattr(AirQualityLog, c)],
# #         },
# #         "pipeline_1_custom_sensors": dict(newest(True), ingest_enabled=bool(SENSOR_API_KEY)),
# #         "pipeline_2_cpcb": dict(newest(False), last_run=CPCB_STATUS, interval_minutes=CPCB_INTERVAL_MIN,
# #                                 gov_api_key_set=bool(GOV_API_KEY)),
# #     }
# #     if request.args.get("probe") == "1":
# #         result["pipeline_2_cpcb"]["live_api_probe"] = probe_cpcb()
# #     return jsonify(result)


# # # The firmware (cannot be changed) POSTs to /api/custom-sensor WITHOUT any API key.
# # # So that route accepts keyless posts from KNOWN device uids by default (rate-limited per uid).
# # # Set LEGACY_DEVICE_OPEN=0 once the firmware can send X-API-Key / "api_key".
# # SENSOR_ALLOW_NO_KEY = os.environ.get("SENSOR_ALLOW_NO_KEY", "0") == "1"      # also opens /api/sensor/ingest
# # LEGACY_DEVICE_OPEN = os.environ.get("LEGACY_DEVICE_OPEN", "1") == "1"         # only /api/custom-sensor
# # MIN_POST_GAP_S = float(os.environ.get("MIN_POST_GAP_S", "5"))                 # per-uid flood guard
# # UID_FIELDS = ("uid", "station_uid", "station_id", "sensor_id", "device_id", "id")
# # SENSOR_ALIASES = {"pm25": "pm25", "pm2.5": "pm25", "pm2_5": "pm25", "pm10": "pm10", "no2": "no2",
# #                   "co": "co", "so2": "so2", "o3": "o3", "ozone": "o3", "nh3": "nh3",
# #                   "temp": "temperature", "temperature": "temperature", "humidity": "humidity",
# #                   "latitude": "lat", "longitude": "lon", "lat": "lat", "lon": "lon", "lng": "lon"}
# # # This hardware has only a PM sensor + BME280. It hard-codes 0.0 for the gases it cannot measure;
# # # storing those zeros would show fake "NO2 = 0" readings, so zeros for these are treated as "not measured".
# # UNMEASURED_IF_ZERO = {"no2", "co", "so2", "o3", "nh3"}
# # _last_post = {}


# # def _device_name(data):
# #     for k in ("name", "station_name", "site_name"):
# #         v = data.get(k)
# #         if isinstance(v, str) and v.strip():
# #             return re.sub(r"\s+", " ", v.strip())[:60]
# #     return None


# # def read_json_body():
# #     """Tolerant JSON reader: the firmware prints C floats, so a failed sensor yields bare nan/inf
# #     (invalid JSON). Turn those into null instead of rejecting the whole reading."""
# #     data = request.get_json(silent=True)
# #     if isinstance(data, dict):
# #         return data
# #     raw = request.get_data(as_text=True) or ""
# #     raw = re.sub(r'(?i)(?<=[:\[,])\s*-?(nan|inf|infinity)\b', ' null', raw)
# #     try:
# #         data = json.loads(raw)
# #         return data if isinstance(data, dict) else {}
# #     except ValueError:
# #         logger.warning(f"unparseable device body ({len(raw)} bytes): {raw[:200]!r}")
# #         return {}


# # def _num(v):
# #     if isinstance(v, bool):
# #         return None
# #     try:
# #         f = float(v)
# #     except (TypeError, ValueError):
# #         return None
# #     return f if math.isfinite(f) else None


# # def sensor_authorized(data, legacy_route=False):
# #     """Valid key in X-API-Key header or an "api_key" body field; keyless only where explicitly allowed."""
# #     supplied = request.headers.get("X-API-Key") or str(data.get("api_key") or "")
# #     if SENSOR_API_KEY and supplied and hmac.compare_digest(supplied.encode(), SENSOR_API_KEY.encode()):
# #         return True
# #     return SENSOR_ALLOW_NO_KEY or (legacy_route and LEGACY_DEVICE_OPEN)


# # def store_sensor_reading(data):
# #     """
# #     Save ONE reading from your own sensor as a new row (timestamped by the server).
# #     Returns (ok, info). On failure, info["note"] says exactly why nothing was stored.
# #     """
# #     uid = next((str(data[k]) for k in UID_FIELDS if data.get(k) not in (None, "")), "")
# #     if not uid and len(CUSTOM_STATIONS) == 1:
# #         uid = next(iter(CUSTOM_STATIONS))      # one sensor: the device need not send an id
# #     if uid not in CUSTOM_STATIONS:
# #         return False, {"note": f"Unknown sensor uid '{uid}'. Known: {list(CUSTOM_STATIONS)}"}

# #     cols = {}
# #     for k, v in data.items():
# #         col, n = SENSOR_ALIASES.get(str(k).lower()), _num(v)
# #         if col and n is not None and hasattr(AirQualityLog, col):
# #             cols[col] = n
# #     pollutants = {c: v for c, v in cols.items()
# #                   if c in COLUMN_FOR.values() and v >= 0 and not (c in UNMEASURED_IF_ZERO and v == 0)}
# #     if not pollutants:
# #         return False, {"note": "No pollutant values (pm25, pm10, no2, co, so2, o3) in the request."}

# #     extras = {c: v for c, v in cols.items() if c in SENSOR_EXTRAS}
# #     if "lat" in extras and "lon" in extras and not (-90 <= extras["lat"] <= 90 and -180 <= extras["lon"] <= 180
# #                                                      and (extras["lat"] or extras["lon"])):
# #         extras.pop("lat"); extras.pop("lon")           # bad / empty GPS fix
# #     nowm = time.monotonic()
# #     if nowm - _last_post.get(uid, -1e9) < MIN_POST_GAP_S:
# #         return False, {"note": f"Too frequent (min {MIN_POST_GAP_S:g}s between readings)."}
# #     try:
# #         row = AirQualityLog(station_uid=uid, timestamp=datetime.now(timezone.utc), **pollutants, **extras)
# #         db.session.add(row)
# #         db.session.commit()
# #         _last_post[uid] = nowm
# #     except Exception as e:
# #         db.session.rollback()
# #         logger.error(f"sensor store failed: {type(e).__name__}: {str(e)[:500]}")
# #         return False, {"note": f"Database error while saving: {type(e).__name__}"}
# #     dev_name = _device_name(data)
# #     if dev_name:
# #         _device_names[uid] = dev_name            # takes effect immediately
# #         try:                                      # and is saved, so it survives restarts
# #             st = db.session.get(Station, uid)
# #             if st is None:
# #                 db.session.add(Station(uid=uid, name=dev_name))
# #                 db.session.commit()
# #             elif str(st.name or "") != dev_name:
# #                 st.name = dev_name
# #                 db.session.commit()
# #         except Exception as e:
# #             db.session.rollback()
# #             logger.warning(f"could not save device name: {type(e).__name__}: {str(e)[:200]}")
# #     logger.info(f"stored reading uid={uid} cols={sorted(list(pollutants) + list(extras))}")
# #     return True, {"uid": uid, "row": row,
# #                   "ignored_fields": [k for k in SENSOR_EXTRAS
# #                                      if _num(data.get(k)) is not None and k not in extras]}


# # @app.route("/api/sensor/ingest", methods=["POST"])
# # def sensor_ingest():
# #     """
# #     Save a reading from your own sensor.
# #     POST  header: X-API-Key: <SENSOR_API_KEY>   (or "api_key" in the JSON body)
# #     {"uid": "90001", "pm25": 35.2, "pm10": 80, "no2": 20, "co": 0.8, "so2": 5, "o3": 30,
# #      "lat": 18.62, "lon": 73.80, "temperature": 29.5, "humidity": 61}
# #     """
# #     data = read_json_body()
# #     if not (SENSOR_API_KEY or SENSOR_ALLOW_NO_KEY):
# #         return jsonify({"status": "error", "message": "SENSOR_API_KEY is not configured on the server."}), 503
# #     if not sensor_authorized(data):
# #         return jsonify({"status": "error", "message": "Unauthorized"}), 401

# #     ok, info = store_sensor_reading(data)
# #     if not ok:
# #         return jsonify({"status": "error", "message": info["note"]}), 400
# #     indices, aqi = indices_for_row(info["row"])
# #     return jsonify({"status": "stored", "uid": info["uid"], "aqi": aqi,
# #                     "overall_aqi": aqi, "category": determine_aqi_category(aqi),
# #                     "prominent_pollutant": max(indices, key=indices.get) if indices else None,
# #                     "sub_indices": indices, "ignored_fields": info["ignored_fields"]})


# # @app.route("/api/custom-sensor", methods=["POST"])
# # def calculate_custom_aqi():
# #     """
# #     Calculates the AQI for the posted values AND saves the reading, so a device that already
# #     posts here keeps feeding the database. The reply says whether it was saved, and why not.
# #     """
# #     data = read_json_body()
# #     sub_indices = {}
# #     for pollutant, value in data.items():
# #         if str(pollutant).lower() in ("uid", "station_uid", "id", "lat", "lon", "latitude", "longitude",
# #                                       "temperature", "humidity", "gas_raw"):
# #             continue
# #         n = _num(value)
# #         if n is not None and n == 0 and SENSOR_ALIASES.get(str(pollutant).lower()) in UNMEASURED_IF_ZERO:
# #             continue
# #         if n is not None:
# #             key = ALIASES.get(str(pollutant).upper(), str(pollutant).upper())
# #             si = calculate_sub_index(key, n)
# #             if si is not None:
# #                 sub_indices[key] = round(si, 2)
# #     if not sub_indices:
# #         return jsonify({"error": "No valid pollutants provided.", "stored": False}), 400

# #     prominent = max(sub_indices, key=sub_indices.get)
# #     overall = round(sub_indices[prominent])

# #     if sensor_authorized(data, legacy_route=True):
# #         stored, info = store_sensor_reading(data)
# #         note = None if stored else info["note"]
# #     else:
# #         stored, note = False, ("Not saved: send the SENSOR_API_KEY (X-API-Key header or \"api_key\" field), "
# #                                "or set LEGACY_DEVICE_OPEN=1 on the server.")
# #     logger.info(f"custom-sensor post: fields={sorted(data)} stored={stored}" + (f" ({note})" if note else ""))

# #     out = {
# #         "overall_aqi": overall,
# #         "prominent_pollutant": prominent,
# #         "category": determine_aqi_category(overall),
# #         "sub_indices": sub_indices,
# #         "stored": stored,
# #     }
# #     if note:
# #         out["store_note"] = note
# #     return jsonify(out)


# # @app.route("/api/all-stations", methods=["GET"])
# # def get_all_stations():
# #     try:
# #         latest = db.session.query(
# #             AirQualityLog.station_uid.label("uid"),
# #             func.max(AirQualityLog.timestamp).label("ts"),
# #         ).filter(AirQualityLog.station_uid.isnot(None)).group_by(AirQualityLog.station_uid).subquery()

# #         wanted = ["station_uid", "timestamp", "pm25", "pm10", "no2", "co", "so2", "o3"] + \
# #                  [k for k in OPTIONAL_COLS if hasattr(AirQualityLog, k)]
# #         rows = db.session.query(*[getattr(AirQualityLog, k).label(k) for k in wanted]).join(
# #             latest, and_(AirQualityLog.station_uid == latest.c.uid,
# #                          AirQualityLog.timestamp == latest.c.ts)
# #         ).all()

# #         meta = {s.uid: s for s in Station.query.all()}
# #         logged_pos = latest_logged_positions()
# #         sites, seen = [], set()
# #         for row in rows:
# #             if row.station_uid in seen:
# #                 continue
# #             seen.add(row.station_uid)
# #             indices, aqi = indices_for_row(row)
# #             if aqi is None:
# #                 continue
# #             m = meta.get(row.station_uid)
# #             lat, lon = position_for(m, row, logged_pos.get(row.station_uid))
# #             label = display_name(row.station_uid, m)
# #             sites.append({
# #                 "uid": row.station_uid,
# #                 "site_id": label,
# #                 "station_name": label,
# #                 "city": str(m.city) if m and m.city is not None else None,
# #                 # everything the search box should match: name, city, state and the raw uid
# #                 "search": " ".join(str(x) for x in (label, m.name if m else None, m.city if m else None,
# #                                                     m.state if m else None, row.station_uid)
# #                                    if x not in (None, "")),
# #                 "current_aqi": aqi,
# #                 "lat": lat,
# #                 "lon": lon,
# #                 "last_updated": as_utc(row.timestamp).isoformat() if row.timestamp else None,
# #                 "pollutants": indices,
# #             })
# #         sites.sort(key=lambda s: s["site_id"] or "")
# #         return jsonify({"status": "success", "data": {"sites": sites}})
# #     except Exception as e:
# #         logger.exception("all-stations failed")
# #         db.session.rollback()
# #         body = {"status": "error", "message": "Database error."}
# #         if REFRESH_TOKEN and request.args.get("token") == REFRESH_TOKEN:  # owner-only: show the real cause
# #             body["detail"] = f"{type(e).__name__}: {str(e)[:600]}"
# #         return jsonify(body), 500


# # @app.route("/api/station/<uid>", methods=["GET"])
# # def get_station_latest(uid):
# #     row = AirQualityLog.query.filter_by(station_uid=uid).order_by(AirQualityLog.timestamp.desc()).first()
# #     if not row:
# #         return jsonify({"status": "error", "message": "Station not found"}), 404

# #     indices, aqi = indices_for_row(row)
# #     m = db.session.get(Station, uid)
# #     lat, lon = position_for(m, row, latest_logged_positions(uid).get(uid))
# #     readings = {}
# #     for key in EXTRA_NUMERIC:
# #         v = getattr(row, key, None)
# #         if v is not None:
# #             readings[key.upper()] = round(v, 1)
# #     raw_values = raw_values_for_row(row)
# #     return jsonify({
# #         "status": "success",
# #         "data": {
# #             "station_uid": uid,
# #             "lat": lat,
# #             "lon": lon,
# #             "site_id": display_name(uid, m),
# #             "current_aqi": aqi if aqi is not None else 0,
# #             "last_update": ist_label(row.timestamp, "%d-%m-%Y %H:%M:%S"),  # format LiveClock parses
# #             "timestamp": as_utc(row.timestamp).isoformat() if row.timestamp else None,
# #             "pollutants": indices,  # iAQI sub-indices: PM2.5, PM10, NO2, CO, SO2, OZONE, NH3 (only those measured)
# #             "raw_values": raw_values,   # the actual measured values, same keys as "pollutants"
# #             "units": {k: POLLUTANT_UNITS.get(k, "") for k in raw_values},
# #             "readings": readings,   # raw non-pollutant values: TEMPERATURE (°C), HUMIDITY (%)
# #         },
# #     })


# # def _avg(vals):
# #     vals = [v for v in vals if v is not None]
# #     return sum(vals) / len(vals) if vals else None


# # def bucket_rows(rows, bucket_seconds):
# #     """Average raw readings into fixed time buckets so frequent sensors stay chart-friendly."""
# #     buckets = {}
# #     for r in rows:
# #         buckets.setdefault(int(as_utc(r.timestamp).timestamp() // bucket_seconds), []).append(r)
# #     out = []
# #     for k in sorted(buckets):
# #         grp = buckets[k]
# #         if len(grp) == 1:
# #             out.append(grp[0])
# #             continue
# #         data = {c: _avg([getattr(g, c, None) for g in grp]) for c in list(COLUMN_FOR.values()) + list(EXTRA_NUMERIC)}
# #         data["timestamp"] = grp[-1].timestamp
# #         for c in ("lat", "lon"):
# #             data[c] = next((getattr(g, c) for g in reversed(grp) if getattr(g, c, None) is not None), None)
# #         out.append(SimpleNamespace(**data))
# #     return out


# # def row_to_item(r):
# #     indices, aqi = indices_for_row(r)
# #     item = {
# #         "time": ist_label(r.timestamp, "%d %b %H:%M"),
# #         "timestamp": ist_label(r.timestamp, "%Y-%m-%d %H:%M:%S"),
# #         "ts": int(as_utc(r.timestamp).timestamp() * 1000),
# #         "AQI": aqi if aqi is not None else 0,
# #         "raw": raw_values_for_row(r),
# #         "lat": getattr(r, "lat", None),
# #         "lon": getattr(r, "lon", None),
# #     }
# #     for key in COLUMN_FOR:
# #         item[key] = indices.get(key)  # None if not measured
# #     for key in EXTRA_NUMERIC:
# #         v = getattr(r, key, None)
# #         item[key.upper()] = round(v, 1) if v is not None else None
# #     return item


# # @app.route("/api/station/<uid>/history", methods=["GET"])
# # def get_station_history(uid):
# #     """
# #     ?hours=N        -> EVERY reading from the last N hours (measured back from the station's
# #                        latest reading). Add &bucket=1 to average them into ~90 points instead.
# #     ?start=&end=    -> every raw reading between two dates (YYYY-MM-DD, IST) - used for export.
# #     (nothing)       -> latest 48 readings.
# #     """
# #     q = AirQualityLog.query.filter(AirQualityLog.station_uid == uid, AirQualityLog.timestamp.isnot(None))
# #     start, end = request.args.get("start"), request.args.get("end")
# #     hours = request.args.get("hours", type=float)

# #     try:
# #         if start and end:
# #             start_dt = datetime.strptime(start, "%Y-%m-%d").replace(tzinfo=IST)
# #             end_dt = datetime.strptime(end, "%Y-%m-%d").replace(tzinfo=IST) + timedelta(days=1)
# #             rows = q.filter(AirQualityLog.timestamp >= start_dt, AirQualityLog.timestamp < end_dt) \
# #                     .order_by(AirQualityLog.timestamp.asc()).limit(20000).all()
# #         elif hours:
# #             hours = max(1.0, min(hours, 168.0))
# #             latest = db.session.query(func.max(AirQualityLog.timestamp)) \
# #                 .filter(AirQualityLog.station_uid == uid).scalar()
# #             if latest is None:
# #                 rows = []
# #             else:
# #                 cutoff = as_utc(latest) - timedelta(hours=hours)
# #                 rows = q.filter(AirQualityLog.timestamp >= cutoff) \
# #                         .order_by(AirQualityLog.timestamp.desc()).limit(50000).all()[::-1]
# #                 if request.args.get("bucket") == "1":
# #                     rows = bucket_rows(rows, max(60, int(hours * 3600 / 90)))  # about 90 points max
# #         else:
# #             rows = q.order_by(AirQualityLog.timestamp.desc()).limit(48).all()[::-1]
# #     except ValueError:
# #         return jsonify({"status": "error", "message": "Dates must be YYYY-MM-DD."}), 400

# #     return jsonify({"status": "success", "data": [row_to_item(r) for r in rows]})


# # @app.route("/api/station/<uid>/available-dates", methods=["GET"])
# # def get_station_available_dates(uid):
# #     local_date = func.date(func.timezone("Asia/Kolkata", AirQualityLog.timestamp))
# #     records = db.session.query(local_date).filter(
# #         AirQualityLog.station_uid == uid, AirQualityLog.timestamp.isnot(None)
# #     ).distinct().all()
# #     dates = sorted(str(r[0]) for r in records if r[0] is not None)
# #     # "data" for consistency, "available_dates" because that's what App.js reads.
# #     return jsonify({"status": "success", "data": dates, "available_dates": dates})


# # SYSTEM_PROMPT = (
# #     "You are VayuWatch, a helpful AI assistant for Air Quality Index (AQI), environmental "
# #     "monitoring and the health impacts of air pollution in India. Be concise and practical. "
# #     "If station readings are provided, base your answer on them and say so; do not invent numbers."
# # )


# # _chat_hits = defaultdict(deque)


# # def chat_rate_limited(limit=15, window=60):
# #     """Tiny in-memory limiter: `limit` messages per `window` seconds per IP."""
# #     ip = (request.headers.get("X-Forwarded-For", "").split(",")[0].strip()) or request.remote_addr or "unknown"
# #     now = time.time()
# #     hits = _chat_hits[ip]
# #     while hits and now - hits[0] > window:
# #         hits.popleft()
# #     if len(hits) >= limit:
# #         return True
# #     hits.append(now)
# #     return False


# # @app.route("/api/chat", methods=["POST"])
# # def chat():
# #     if chat_rate_limited():
# #         return jsonify({"status": "error", "message": "Too many messages. Please wait a minute."}), 429
# #     if not gemini_client:
# #         return jsonify({"status": "error", "message": "AI is not configured on the server."}), 500

# #     data = request.json or {}
# #     user_message = (data.get("message") or "").strip()[:1000]
# #     if not user_message:
# #         return jsonify({"status": "error", "message": "Message is required."}), 400

# #     context = ""
# #     uid = data.get("uid")
# #     if uid:
# #         row = AirQualityLog.query.filter_by(station_uid=str(uid)).order_by(AirQualityLog.timestamp.desc()).first()
# #         if row:
# #             indices, aqi = indices_for_row(row)
# #             context = (
# #                 f"\n\nLatest data for station '{data.get('stationName') or uid}' "
# #                 f"(updated {ist_label(row.timestamp, '%d %b %Y %H:%M')} IST): "
# #                 f"NAQI {aqi} ({determine_aqi_category(aqi)}); sub-indices {indices}."
# #             )

# #     try:
# #         response = gemini_client.models.generate_content(
# #             model="gemini-2.5-flash",
# #             contents=user_message + context,
# #             config=types.GenerateContentConfig(system_instruction=SYSTEM_PROMPT),
# #         )
# #         return jsonify({"status": "success", "reply": (response.text or "").strip()})
# #     except Exception as e:
# #         logger.error(f"Gemini API Error: {e}")
# #         return jsonify({"status": "error", "message": "Failed to generate AI response."}), 500


# # # ==========================================
# # # 6. APP EXECUTION (local only; Render uses gunicorn)
# # # ==========================================
# # if __name__ == "__main__":
# #     app.run(debug=False, port=int(os.environ.get("PORT", 5000)))











# import os
# import re
# import gzip
# import hmac
# import math
# import time
# import threading
# import json
# import logging
# from collections import defaultdict, deque
# from datetime import datetime, timedelta, timezone
# from types import SimpleNamespace

# from flask import Flask, request, jsonify
# from flask_cors import CORS
# from flask_sqlalchemy import SQLAlchemy
# from sqlalchemy import func, and_, text, inspect as sa_inspect
# from apscheduler.schedulers.background import BackgroundScheduler
# import requests

# from google import genai
# from google.genai import types

# # ==========================================
# # 1. SETUP & CONFIGURATION
# # ==========================================
# logging.basicConfig(level=logging.INFO)
# logger = logging.getLogger(__name__)

# app = Flask(__name__)
# ALLOWED_ORIGINS = [o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "").split(",") if o.strip()]
# # Set ALLOWED_ORIGINS on Render to your Vercel URL(s), e.g. https://vayuwatch-beta.vercel.app
# CORS(app, resources={r"/api/*": {"origins": ALLOWED_ORIGINS or "*"}})

# IST = timezone(timedelta(hours=5, minutes=30))


# @app.after_request
# def compress_json(resp):
#     """gzip big JSON replies (the 24h history is thousands of rows; this makes it ~10x smaller)."""
#     try:
#         if (resp.status_code == 200 and not resp.direct_passthrough and resp.mimetype == "application/json"
#                 and "gzip" in request.headers.get("Accept-Encoding", "").lower()
#                 and "Content-Encoding" not in resp.headers):
#             body = resp.get_data()
#             if len(body) > 1024:
#                 resp.set_data(gzip.compress(body, 5))
#                 resp.headers["Content-Encoding"] = "gzip"
#                 resp.headers["Vary"] = "Accept-Encoding"
#                 resp.headers["Content-Length"] = str(len(resp.get_data()))
#     except Exception:
#         pass
#     return resp

# # Secrets come from environment variables (set them in Render -> Environment).
# GOV_API_KEY = os.environ.get("GOV_API_KEY", "")
# RESOURCE_ID = os.environ.get("CPCB_RESOURCE_ID", "3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69")
# CPCB_API_BASE = os.environ.get("CPCB_API_BASE", "https://api.data.gov.in/resource")
# GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
# REFRESH_TOKEN = os.environ.get("REFRESH_TOKEN", "")
# SENSOR_API_KEY = os.environ.get("SENSOR_API_KEY", "")            # pipeline 1: your own sensors POST with this key
# CPCB_INTERVAL_MIN = int(os.environ.get("CPCB_INTERVAL_MIN", "30"))  # pipeline 2: how often to poll CPCB
# CPCB_PAGE_SIZE = int(os.environ.get("CPCB_PAGE_SIZE", "1000"))

# DATABASE_URL = os.environ.get("DATABASE_URL")
# if not DATABASE_URL:
#     raise RuntimeError("DATABASE_URL environment variable is not set.")

# if DATABASE_URL.startswith("postgres://"):
#     DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+psycopg2://", 1)
# elif DATABASE_URL.startswith("postgresql://") and not DATABASE_URL.startswith("postgresql+"):
#     DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg2://", 1)

# app.config["SQLALCHEMY_DATABASE_URI"] = DATABASE_URL
# app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
# app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {"pool_pre_ping": True, "pool_recycle": 300}

# db = SQLAlchemy(app)

# gemini_client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None


# # ==========================================
# # 2. DATABASE MODELS
# # ==========================================
# class AirQualityLog(db.Model):
#     __tablename__ = "air_quality_log"

#     id = db.Column(db.Integer, primary_key=True, autoincrement=True)
#     station_uid = db.Column(db.String, index=True, nullable=True)
#     timestamp = db.Column(db.DateTime(timezone=True), index=True, nullable=True)
#     pm25 = db.Column(db.Float, nullable=True)
#     pm10 = db.Column(db.Float, nullable=True)
#     no2 = db.Column(db.Float, nullable=True)
#     co = db.Column(db.Float, nullable=True)
#     so2 = db.Column(db.Float, nullable=True)
#     o3 = db.Column(db.Float, nullable=True)


# class Station(db.Model):
#     """New small table: station name + coordinates (the log table has neither)."""
#     __tablename__ = "stations"

#     uid = db.Column(db.String, primary_key=True)
#     name = db.Column(db.String, nullable=True)
#     city = db.Column(db.String, nullable=True)
#     state = db.Column(db.String, nullable=True)
#     lat = db.Column(db.Float, nullable=True)
#     lon = db.Column(db.Float, nullable=True)


# # Your own sensors (uids >= 90000) aren't in the CPCB feed, so describe them here.
# # Fill in lat/lon if the sensor is fixed in one place. If your log table has lat/lon columns
# # (a moving sensor), the latest logged position is used automatically.
# # "name" here is only a fallback: the name the device itself sends (AQM-1) replaces it on the first reading.
# CUSTOM_STATIONS = {
#     "90001": {"name": "AQM-1", "city": "", "state": "", "lat": None, "lon": None},
# }
# OLD_PLACEHOLDER_NAMES = {"VayuWatch Sensor 1"}
# _device_names = {}   # uid -> name last reported by the device (also kept in the stations table)

# # Columns your own sensor may log in Supabase (position, temperature, humidity).
# # Only used if they really exist in the table, so nothing breaks if they don't.
# OPTIONAL_COLS = ("lat", "lon", "temperature", "humidity", "nh3")
# SENSOR_EXTRAS = ("lat", "lon", "temperature", "humidity")
# EXTRA_NUMERIC = ("temperature", "humidity")


# def attach_optional_columns():
#     """lat/lon/temperature/humidity are logged by your own sensors. Add the columns if the table
#     lacks them (additive, nullable, safe on existing data), then map them onto the model."""
#     try:
#         actual = {c["name"].lower(): c["name"] for c in sa_inspect(db.engine).get_columns("air_quality_log")}
#     except Exception as e:
#         logger.error(f"column inspection failed: {e}")
#         return
#     if os.environ.get("AUTO_ADD_COLUMNS", "0") == "1":  # opt-in; or run the SQL in Supabase yourself
#         for key in OPTIONAL_COLS:
#             if key not in actual:
#                 try:
#                     if db.engine.dialect.name == "postgresql":
#                         db.session.execute(text("SET LOCAL lock_timeout = '5s'"))
#                     db.session.execute(text(f"ALTER TABLE air_quality_log ADD COLUMN {key} DOUBLE PRECISION"))
#                     db.session.commit()
#                     actual[key] = key
#                     logger.info(f"Added column air_quality_log.{key}")
#                 except Exception as e:
#                     db.session.rollback()
#                     logger.error(f"could not add column {key}: {e}")
#     for key in OPTIONAL_COLS:
#         if key in actual and not hasattr(AirQualityLog, key):
#             setattr(AirQualityLog, key, db.Column(actual[key], db.Float, nullable=True))
#             logger.info(f"Using optional column air_quality_log.{actual[key]}")


# with app.app_context():
#     try:
#         db.create_all()  # only creates tables that don't exist yet
#         attach_optional_columns()
#         for _uid, _s in CUSTOM_STATIONS.items():
#             _obj = db.session.get(Station, _uid)
#             if _obj is None:
#                 _obj = Station(uid=_uid)
#                 db.session.add(_obj)
#             for _k in ("name", "city", "state", "lat", "lon"):
#                 if _s.get(_k) in (None, ""):
#                     continue
#                 if _k == "name" and _obj.name not in (None, "") and str(_obj.name) not in OLD_PLACEHOLDER_NAMES:
#                     continue    # keep a real name (e.g. the one the device sent)
#                 setattr(_obj, _k, _s[_k])
#         db.session.commit()
#     except Exception as e:
#         logger.error(f"startup table setup failed: {e}")
#         db.session.rollback()


# def display_name(uid, m=None):
#     """Human-friendly label: 'Station name, City'. Falls back to parsing 'State-City-Station' uids."""
#     if _device_names.get(str(uid)):          # name the device itself reports (e.g. AQM-1)
#         return _device_names[str(uid)]
#     # The stations table may hold numbers (e.g. an older schema), so always work with text.
#     name = str(m.name) if m and m.name not in (None, "") else None
#     city = str(m.city) if m and m.city not in (None, "") else None
#     if not name:
#         parts = str(uid).split("-", 2)
#         if len(parts) == 3 and parts[2].strip():
#             name, city = parts[2].strip(), parts[1].strip()
#     if not name:
#         return str(uid)
#     if city and city.lower() not in name.lower():
#         return f"{name}, {city}"
#     return name


# # ==========================================
# # 3. AQI LOGIC (CPCB NAQI breakpoints)
# # ==========================================
# # Each band: (upper concentration, upper index). Lower edge = previous band's upper.
# BREAKPOINTS = {
#     "PM2.5": [(30, 50), (60, 100), (90, 200), (120, 300), (250, 400)],
#     "PM10":  [(50, 50), (100, 100), (250, 200), (350, 300), (430, 400)],
#     "NO2":   [(40, 50), (80, 100), (180, 200), (280, 300), (400, 400)],
#     "SO2":   [(40, 50), (80, 100), (380, 200), (800, 300), (1600, 400)],
#     "CO":    [(1, 50), (2, 100), (10, 200), (17, 300), (34, 400)],
#     "OZONE": [(50, 50), (100, 100), (168, 200), (208, 300), (748, 400)],
#     "NH3":   [(200, 50), (400, 100), (800, 200), (1200, 300), (1800, 400)],
# }
# COLUMN_FOR = {"PM2.5": "pm25", "PM10": "pm10", "NO2": "no2", "CO": "co", "SO2": "so2", "OZONE": "o3", "NH3": "nh3"}
# ALIASES = {"PM25": "PM2.5", "O3": "OZONE"}


# def calculate_sub_index(pollutant, concentration):
#     """Continuous piecewise-linear sub-index (no gaps between bands)."""
#     pollutant = ALIASES.get(pollutant, pollutant)
#     if concentration is None or pollutant not in BREAKPOINTS or concentration < 0:
#         return None
#     bands = BREAKPOINTS[pollutant]
#     c_lo, i_lo = 0.0, 0.0
#     for c_hi, i_hi in bands:
#         if concentration <= c_hi:
#             return i_lo + (i_hi - i_lo) * (concentration - c_lo) / (c_hi - c_lo)
#         c_lo, i_lo = c_hi, i_hi
#     # Above the top breakpoint: extend the last slope, capped at 500.
#     prev_c, prev_i = (bands[-2] if len(bands) > 1 else (0, 0))
#     slope = (bands[-1][1] - prev_i) / (bands[-1][0] - prev_c)
#     return min(500.0, bands[-1][1] + slope * (concentration - bands[-1][0]))


# def determine_aqi_category(aqi):
#     if aqi is None: return "Unknown"
#     if aqi <= 50: return "Good"
#     if aqi <= 100: return "Satisfactory"
#     if aqi <= 200: return "Moderate"
#     if aqi <= 300: return "Poor"
#     if aqi <= 400: return "Very Poor"
#     return "Severe"


# def indices_for_row(row):
#     """Return ({'PM2.5': iAQI, ...}, overall_aqi) for one AirQualityLog row."""
#     indices = {}
#     for key, col in COLUMN_FOR.items():
#         si = calculate_sub_index(key, getattr(row, col, None))
#         if si is not None:
#             indices[key] = round(si)
#     aqi = max(indices.values()) if indices else None
#     return indices, aqi


# POLLUTANT_UNITS = {"PM2.5": "µg/m³", "PM10": "µg/m³", "NO2": "µg/m³", "SO2": "µg/m³",
#                    "OZONE": "µg/m³", "NH3": "µg/m³", "CO": "mg/m³"}


# def raw_values_for_row(row):
#     """The ACTUAL measured concentrations (not the index): {'PM2.5': 35.2, 'PM10': 80.1, ...}."""
#     out = {}
#     for key, col in COLUMN_FOR.items():
#         v = getattr(row, col, None)
#         if v is not None and math.isfinite(v):
#             out[key] = round(float(v), 2)
#     return out


# def _valid_position_filters():
#     """Ignore empty GPS fixes: out-of-range values and the (0, 0) 'no fix' point."""
#     return [AirQualityLog.lat.isnot(None), AirQualityLog.lon.isnot(None),
#             AirQualityLog.lat.between(-90, 90), AirQualityLog.lon.between(-180, 180),
#             (AirQualityLog.lat != 0) | (AirQualityLog.lon != 0)]


# def latest_logged_positions(uid=None):
#     """{station_uid: (lat, lon)} from each station's most recent log row that HAS coordinates."""
#     if not (hasattr(AirQualityLog, "lat") and hasattr(AirQualityLog, "lon")):
#         return {}
#     flt = _valid_position_filters() + ([AirQualityLog.station_uid == uid] if uid else [])
#     newest = db.session.query(AirQualityLog.station_uid.label("uid"),
#                               func.max(AirQualityLog.timestamp).label("ts")) \
#         .filter(*flt).group_by(AirQualityLog.station_uid).subquery()
#     rows = db.session.query(AirQualityLog.station_uid, AirQualityLog.lat, AirQualityLog.lon) \
#         .join(newest, and_(AirQualityLog.station_uid == newest.c.uid, AirQualityLog.timestamp == newest.c.ts)).all()
#     return {u: (la, lo) for u, la, lo in rows}


# def position_for(m, row, logged=None):
#     """
#     Where the station is, in priority order:
#       1. the latest lat/lon recorded in the log table (your sensors; follows a moving sensor)
#       2. the coordinates in the stations table (CPCB stations, refreshed on every CPCB fetch)
#       3. lat/lon on the row itself
#     """
#     if logged and logged[0] is not None and logged[1] is not None:
#         return logged
#     lat = m.lat if m and m.lat is not None else getattr(row, "lat", None)
#     lon = m.lon if m and m.lon is not None else getattr(row, "lon", None)
#     return (lat, lon) if lat is not None and lon is not None else (None, None)


# def ist_label(ts, fmt):
#     return as_utc(ts).astimezone(IST).strftime(fmt) if ts else None


# # ==========================================
# # 4. BACKGROUND TASK (CPCB DATA FETCH)
# # ==========================================
# POLLUTANT_FIELD = {"PM2.5": "pm25", "PM10": "pm10", "NO2": "no2", "CO": "co",
#                    "SO2": "so2", "OZONE": "o3", "O3": "o3", "NH3": "nh3"}


# FETCH_LOCK = threading.Lock()
# CPCB_STATUS = {
#     "last_run_utc": None, "ok": None, "error": None, "api_total": None, "records_fetched": 0,
#     "stations_seen": 0, "stations_with_coords": 0, "new_readings": 0, "already_stored": 0,
#     "newest_cpcb_update_seen": None, "parameters_not_stored": [],
#     "source": None, "last_success_utc": None,
# }


# def parse_cpcb_time(text_value):
#     for fmt in ("%d-%m-%Y %H:%M:%S", "%Y-%m-%d %H:%M:%S", "%d-%m-%Y %H:%M"):
#         try:
#             return datetime.strptime(str(text_value).strip(), fmt).replace(tzinfo=IST)
#         except (ValueError, TypeError):
#             continue
#     return None


# def as_utc(t):
#     """Compare timestamps safely whether the DB column hands back aware or naive datetimes."""
#     return t.replace(tzinfo=timezone.utc) if t.tzinfo is None else t.astimezone(timezone.utc)


# def first_value(rec, *keys):
#     for k in keys:
#         v = rec.get(k)
#         if v not in (None, "", "NA", "null"):
#             return v
#     return None


# def _redact(msg):
#     """Never let the data.gov.in API key reach logs or API responses."""
#     msg = str(msg)
#     if GOV_API_KEY:
#         msg = msg.replace(GOV_API_KEY, "***")
#     return re.sub(r"(api-key=)[^&\s'\")]+", r"\1***", msg)


# CPCB_HEADERS = {
#     "Accept": "application/json",
#     "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
#                   "(KHTML, like Gecko) Chrome/124.0 Safari/537.36",
# }


# def request_cpcb(offset, limit):
#     try:
#         resp = requests.get(
#             f"{CPCB_API_BASE}/{RESOURCE_ID}",
#             params={"api-key": GOV_API_KEY, "format": "json", "limit": limit, "offset": offset},
#             headers=CPCB_HEADERS, timeout=45,
#         )
#     except requests.RequestException as e:
#         raise RuntimeError(f"Cannot reach data.gov.in ({type(e).__name__}): {_redact(e)}") from None
#     if resp.status_code != 200:
#         raise RuntimeError(f"data.gov.in returned HTTP {resp.status_code}: {_redact(resp.text[:200])}")
#     payload = resp.json()
#     if isinstance(payload, dict) and payload.get("error"):
#         raise RuntimeError(f"data.gov.in error: {payload.get('error')}")
#     return payload


# def download_cpcb_records():
#     records, offset, total = [], 0, None
#     for _ in range(60):  # safety cap
#         payload = request_cpcb(offset, CPCB_PAGE_SIZE)
#         batch = payload.get("records") or []
#         try:
#             total = int(payload.get("total"))
#         except (TypeError, ValueError):
#             pass
#         records.extend(batch)
#         if not batch:
#             break
#         offset += len(batch)  # advance by what we GOT, in case the server caps the page size
#         if total is not None and offset >= total:
#             break
#     return records, total


# def process_cpcb_records(records, total=None):
#     """
#     Turn raw data.gov.in records into `stations` rows + `air_quality_log` rows.
#     Shared by the server's own fetch AND by /api/cpcb/push. Must be called while holding FETCH_LOCK.
#     Only readings we don't hold yet (same station + same last_update) are inserted.
#     """
#     CPCB_STATUS.update(api_total=total, records_fetched=len(records))
#     if not records:
#         raise RuntimeError("0 CPCB records received (check the API key / resource id).")

#     groups, stations, not_stored = {}, {}, set()
#     for rec in records:
#         if not isinstance(rec, dict):
#             continue
#         state, city, name = rec.get("state"), rec.get("city"), rec.get("station")
#         uid = f"{state}-{city}-{name}".replace("/", "-")
#         ts = parse_cpcb_time(rec.get("last_update"))
#         if ts is None:
#             continue  # skip rows without a valid timestamp instead of inventing one
#         ts = ts.astimezone(timezone.utc)

#         try:
#             lat, lon = float(rec.get("latitude")), float(rec.get("longitude"))
#         except (TypeError, ValueError):
#             lat = lon = None
#         stations[uid] = dict(name=name, city=city, state=state, lat=lat, lon=lon)

#         pid = str(rec.get("pollutant_id", "")).strip().upper()
#         field = POLLUTANT_FIELD.get(pid)
#         if field and not hasattr(AirQualityLog, field):
#             not_stored.add(pid)   # CPCB sends it but the table has no column for it
#             field = None
#         raw = first_value(rec, "avg_value", "pollutant_avg")  # field name differs between API versions
#         if field and raw is not None:
#             try:
#                 groups.setdefault((uid, ts), {})[field] = float(raw)
#             except ValueError:
#                 pass

#     with app.app_context():
#         known = {}
#         if stations:
#             known = {st.uid: st for st in Station.query.filter(Station.uid.in_(list(stations))).all()}
#         for uid, info in stations.items():
#             obj = known.get(uid)
#             if obj is None:
#                 db.session.add(Station(uid=uid, **info))
#             else:
#                 obj.name, obj.city, obj.state = info["name"], info["city"], info["state"]
#                 if info["lat"] is not None:
#                     obj.lat, obj.lon = info["lat"], info["lon"]

#         # Which of these (station, update-time) pairs do we already hold?
#         existing = set()
#         stamps = list({ts for (_, ts) in groups})
#         if stamps:
#             rows = db.session.query(AirQualityLog.station_uid, AirQualityLog.timestamp) \
#                 .filter(AirQualityLog.timestamp.in_(stamps)).all()
#             existing = {(u, as_utc(t)) for u, t in rows}

#         added = skipped = 0
#         for (uid, ts), vals in groups.items():
#             if not vals:
#                 continue
#             if (uid, ts) in existing:
#                 skipped += 1
#             else:
#                 db.session.add(AirQualityLog(station_uid=uid, timestamp=ts, **vals))
#                 added += 1
#         db.session.commit()

#     CPCB_STATUS.update(
#         ok=True, last_success_utc=datetime.now(timezone.utc).isoformat(),
#         stations_seen=len(stations), new_readings=added, already_stored=skipped,
#         parameters_not_stored=sorted(not_stored),
#         stations_with_coords=sum(1 for i in stations.values() if i["lat"] is not None),
#         newest_cpcb_update_seen=(max(ts for (_, ts) in groups).astimezone(IST).strftime("%d-%m-%Y %H:%M:%S IST")
#                                  if groups else None),
#     )
#     logger.info(f"CPCB ({CPCB_STATUS['source']}): {added} new readings, {skipped} already stored, "
#                 f"{len(stations)} stations ({CPCB_STATUS['stations_with_coords']} with coordinates).")


# def _begin_cpcb_run(source):
#     CPCB_STATUS.update(source=source, last_run_utc=datetime.now(timezone.utc).isoformat(), ok=False,
#                        error=None, new_readings=0, already_stored=0)


# def _fail_cpcb_run(e):
#     logger.error(f"CPCB {CPCB_STATUS.get('source')} run failed: {_redact(e)}")
#     CPCB_STATUS.update(ok=False, error=_redact(e)[:300])
#     try:
#         with app.app_context():
#             db.session.rollback()
#     except Exception:
#         pass


# def fetch_and_save_all_india_data():
#     """
#     PIPELINE 2 (server pulls). Runs every CPCB_INTERVAL_MIN minutes.
#     NOTE: data.gov.in blocks many non-Indian cloud servers (Render included). If this keeps failing with
#     'No route to host' / 'Connection refused', run cpcb_push.py from an Indian IP instead (/api/cpcb/push).
#     """
#     if not FETCH_LOCK.acquire(blocking=False):
#         logger.info("CPCB fetch already running; skipping.")
#         return dict(CPCB_STATUS, note="already running")
#     _begin_cpcb_run("server")
#     try:
#         if not GOV_API_KEY:
#             raise RuntimeError("GOV_API_KEY is not set on this server.")
#         records, total = download_cpcb_records()
#         process_cpcb_records(records, total)
#     except Exception as e:
#         _fail_cpcb_run(e)
#     finally:
#         FETCH_LOCK.release()
#     return dict(CPCB_STATUS)


# def start_scheduler():
#     """One background job: CPCB every CPCB_INTERVAL_MIN minutes (30 by default)."""
#     if os.environ.get("ENABLE_SCHEDULER", "1") != "1":
#         return
#     scheduler = BackgroundScheduler(timezone="UTC")
#     scheduler.add_job(
#         func=fetch_and_save_all_india_data, trigger="interval", minutes=CPCB_INTERVAL_MIN,
#         next_run_time=datetime.now(timezone.utc),  # run once immediately on boot
#         max_instances=1, coalesce=True,
#     )
#     scheduler.start()


# start_scheduler()


# # ==========================================
# # 5. API ROUTES
# # ==========================================
# @app.route("/api/health", methods=["GET"])
# def health():
#     brief = {k: CPCB_STATUS.get(k) for k in ("last_run_utc", "ok", "new_readings")}
#     return jsonify({"status": "ok", "cpcb_last_run": brief})  # details: /api/diagnostics?token=...


# @app.route("/api/refresh", methods=["POST", "GET"])
# def refresh():
#     """
#     Trigger the CPCB pipeline from an external cron (Render's free tier sleeps, so the internal
#     scheduler cannot be relied on). Call it every 30 minutes. Runs in the background and answers
#     immediately; add &wait=1 to run it inline and see the result.
#     """
#     if not REFRESH_TOKEN or request.args.get("token") != REFRESH_TOKEN:
#         return jsonify({"status": "error", "message": "Unauthorized"}), 401
#     if request.args.get("wait") == "1":
#         return jsonify({"status": "done", "result": fetch_and_save_all_india_data()})
#     threading.Thread(target=fetch_and_save_all_india_data, daemon=True).start()
#     return jsonify({"status": "started"}), 202


# @app.route("/api/cpcb/push", methods=["POST"])
# def cpcb_push():
#     """
#     PIPELINE 2 (an Indian machine pushes). cpcb_push.py downloads the data.gov.in records from a machine
#     that CAN reach data.gov.in and posts them here; they are stored exactly like a normal fetch
#     (same grouping, same de-duplication). Auth: header  X-Token: <REFRESH_TOKEN>
#     Body: {"records": [...raw data.gov.in records...], "total": 1234}
#     """
#     sent = request.headers.get("X-Token") or request.args.get("token") or ""
#     if not REFRESH_TOKEN or not hmac.compare_digest(str(sent), REFRESH_TOKEN):
#         return jsonify({"status": "error", "message": "Unauthorized"}), 401
#     payload = request.get_json(silent=True)
#     records = payload.get("records") if isinstance(payload, dict) else payload
#     if not isinstance(records, list) or not records:
#         return jsonify({"status": "error", "message": 'Send JSON like {"records": [ ... ]}.'}), 400
#     if len(records) > 100000:
#         return jsonify({"status": "error", "message": "Too many records."}), 413
#     if not FETCH_LOCK.acquire(blocking=False):
#         return jsonify({"status": "busy", "message": "Another CPCB run is in progress; retry shortly."}), 409
#     try:
#         _begin_cpcb_run("push")
#         total = payload.get("total") if isinstance(payload, dict) else None
#         process_cpcb_records(records, total if isinstance(total, int) else None)
#     except Exception as e:
#         _fail_cpcb_run(e)
#         return jsonify({"status": "error", "message": _redact(e)[:300]}), 500
#     finally:
#         FETCH_LOCK.release()
#     keep = ("records_fetched", "stations_seen", "stations_with_coords", "new_readings", "already_stored",
#             "newest_cpcb_update_seen", "parameters_not_stored")
#     return jsonify({"status": "ok", **{k: CPCB_STATUS[k] for k in keep}})


# def probe_cpcb():
#     """Ask data.gov.in for 5 records right now and report what came back."""
#     if not GOV_API_KEY:
#         return {"reachable": False, "error": "GOV_API_KEY is not set"}
#     try:
#         payload = request_cpcb(0, 5)
#     except Exception as e:
#         return {"reachable": False, "error": str(e)[:300]}
#     recs = payload.get("records") or []
#     return {
#         "reachable": True,
#         "total_records_on_server": payload.get("total"),
#         "api_updated_date": payload.get("updated_date"),
#         "fields_in_a_record": sorted(recs[0].keys()) if recs else [],
#         "sample_record": recs[0] if recs else None,
#         "has_latitude_longitude": bool(recs and recs[0].get("latitude") and recs[0].get("longitude")),
#         "average_field_found": bool(recs and first_value(recs[0], "avg_value", "pollutant_avg") is not None),
#     }


# @app.route("/api/diagnostics", methods=["GET"])
# def diagnostics():
#     """
#     /api/diagnostics?token=REFRESH_TOKEN             -> database + last pipeline run
#     /api/diagnostics?token=REFRESH_TOKEN&probe=1     -> also calls data.gov.in live from this server
#     """
#     if not REFRESH_TOKEN or request.args.get("token") != REFRESH_TOKEN:
#         return jsonify({"status": "error", "message": "Unauthorized"}), 401

#     custom_uids = list(CUSTOM_STATIONS)
#     log_uids = {u for (u,) in db.session.query(AirQualityLog.station_uid).distinct().all() if u}
#     stations = Station.query.all()
#     st_uids = {st.uid for st in stations}
#     missing = sorted(log_uids - st_uids)

#     def newest(is_custom):
#         q = db.session.query(func.max(AirQualityLog.timestamp))
#         q = q.filter(AirQualityLog.station_uid.in_(custom_uids)) if is_custom \
#             else q.filter(AirQualityLog.station_uid.notin_(custom_uids))
#         ts = q.scalar()
#         return {
#             "newest_reading": ist_label(ts, "%d-%m-%Y %H:%M:%S") if ts else None,
#             "minutes_ago": round((datetime.now(timezone.utc) - as_utc(ts)).total_seconds() / 60) if ts else None,
#         }

#     result = {
#         "database": {
#             "stations_in_log_table": len(log_uids),
#             "rows_in_stations_table": len(stations),
#             "stations_with_coordinates": sum(1 for st in stations if st.lat is not None and st.lon is not None),
#             "log_uids_without_stations_row": len(missing),
#             "sample_log_uids_without_stations_row": missing[:15],
#             "sample_station_uids": sorted(st_uids)[:5],
#             "optional_columns_in_log_table": [c for c in OPTIONAL_COLS if hasattr(AirQualityLog, c)],
#         },
#         "pipeline_1_custom_sensors": dict(newest(True), ingest_enabled=bool(SENSOR_API_KEY)),
#         "pipeline_2_cpcb": dict(newest(False), last_run=CPCB_STATUS, interval_minutes=CPCB_INTERVAL_MIN,
#                                 gov_api_key_set=bool(GOV_API_KEY)),
#     }
#     if request.args.get("probe") == "1":
#         result["pipeline_2_cpcb"]["live_api_probe"] = probe_cpcb()
#     return jsonify(result)


# # The firmware (cannot be changed) POSTs to /api/custom-sensor WITHOUT any API key.
# # So that route accepts keyless posts from KNOWN device uids by default (rate-limited per uid).
# # Set LEGACY_DEVICE_OPEN=0 once the firmware can send X-API-Key / "api_key".
# SENSOR_ALLOW_NO_KEY = os.environ.get("SENSOR_ALLOW_NO_KEY", "0") == "1"      # also opens /api/sensor/ingest
# LEGACY_DEVICE_OPEN = os.environ.get("LEGACY_DEVICE_OPEN", "1") == "1"         # only /api/custom-sensor
# MIN_POST_GAP_S = float(os.environ.get("MIN_POST_GAP_S", "5"))                 # per-uid flood guard
# UID_FIELDS = ("uid", "station_uid", "station_id", "sensor_id", "device_id", "id")
# SENSOR_ALIASES = {"pm25": "pm25", "pm2.5": "pm25", "pm2_5": "pm25", "pm10": "pm10", "no2": "no2",
#                   "co": "co", "so2": "so2", "o3": "o3", "ozone": "o3", "nh3": "nh3",
#                   "temp": "temperature", "temperature": "temperature", "humidity": "humidity",
#                   "latitude": "lat", "longitude": "lon", "lat": "lat", "lon": "lon", "lng": "lon"}
# # This hardware has only a PM sensor + BME280. It hard-codes 0.0 for the gases it cannot measure;
# # storing those zeros would show fake "NO2 = 0" readings, so zeros for these are treated as "not measured".
# UNMEASURED_IF_ZERO = {"no2", "co", "so2", "o3", "nh3"}
# _last_post = {}


# def _device_name(data):
#     for k in ("name", "station_name", "site_name"):
#         v = data.get(k)
#         if isinstance(v, str) and v.strip():
#             return re.sub(r"\s+", " ", v.strip())[:60]
#     return None


# def read_json_body():
#     """Tolerant JSON reader: the firmware prints C floats, so a failed sensor yields bare nan/inf
#     (invalid JSON). Turn those into null instead of rejecting the whole reading."""
#     data = request.get_json(silent=True)
#     if isinstance(data, dict):
#         return data
#     raw = request.get_data(as_text=True) or ""
#     raw = re.sub(r'(?i)(?<=[:\[,])\s*-?(nan|inf|infinity)\b', ' null', raw)
#     try:
#         data = json.loads(raw)
#         return data if isinstance(data, dict) else {}
#     except ValueError:
#         logger.warning(f"unparseable device body ({len(raw)} bytes): {raw[:200]!r}")
#         return {}


# def _num(v):
#     if isinstance(v, bool):
#         return None
#     try:
#         f = float(v)
#     except (TypeError, ValueError):
#         return None
#     return f if math.isfinite(f) else None


# def sensor_authorized(data, legacy_route=False):
#     """Valid key in X-API-Key header or an "api_key" body field; keyless only where explicitly allowed."""
#     supplied = request.headers.get("X-API-Key") or str(data.get("api_key") or "")
#     if SENSOR_API_KEY and supplied and hmac.compare_digest(supplied.encode(), SENSOR_API_KEY.encode()):
#         return True
#     return SENSOR_ALLOW_NO_KEY or (legacy_route and LEGACY_DEVICE_OPEN)


# def store_sensor_reading(data):
#     """
#     Save ONE reading from your own sensor as a new row (timestamped by the server).
#     Returns (ok, info). On failure, info["note"] says exactly why nothing was stored.
#     """
#     uid = next((str(data[k]) for k in UID_FIELDS if data.get(k) not in (None, "")), "")
#     if not uid and len(CUSTOM_STATIONS) == 1:
#         uid = next(iter(CUSTOM_STATIONS))      # one sensor: the device need not send an id
#     if uid not in CUSTOM_STATIONS:
#         return False, {"note": f"Unknown sensor uid '{uid}'. Known: {list(CUSTOM_STATIONS)}"}

#     cols = {}
#     for k, v in data.items():
#         col, n = SENSOR_ALIASES.get(str(k).lower()), _num(v)
#         if col and n is not None and hasattr(AirQualityLog, col):
#             cols[col] = n
#     pollutants = {c: v for c, v in cols.items()
#                   if c in COLUMN_FOR.values() and v >= 0 and not (c in UNMEASURED_IF_ZERO and v == 0)}
#     if not pollutants:
#         return False, {"note": "No pollutant values (pm25, pm10, no2, co, so2, o3) in the request."}

#     extras = {c: v for c, v in cols.items() if c in SENSOR_EXTRAS}
#     if "lat" in extras and "lon" in extras and not (-90 <= extras["lat"] <= 90 and -180 <= extras["lon"] <= 180
#                                                      and (extras["lat"] or extras["lon"])):
#         extras.pop("lat"); extras.pop("lon")           # bad / empty GPS fix
#     nowm = time.monotonic()
#     if nowm - _last_post.get(uid, -1e9) < MIN_POST_GAP_S:
#         return False, {"note": f"Too frequent (min {MIN_POST_GAP_S:g}s between readings)."}
#     try:
#         row = AirQualityLog(station_uid=uid, timestamp=datetime.now(timezone.utc), **pollutants, **extras)
#         db.session.add(row)
#         db.session.commit()
#         _last_post[uid] = nowm
#     except Exception as e:
#         db.session.rollback()
#         logger.error(f"sensor store failed: {type(e).__name__}: {str(e)[:500]}")
#         return False, {"note": f"Database error while saving: {type(e).__name__}"}
#     dev_name = _device_name(data)
#     if dev_name:
#         _device_names[uid] = dev_name            # takes effect immediately
#         try:                                      # and is saved, so it survives restarts
#             st = db.session.get(Station, uid)
#             if st is None:
#                 db.session.add(Station(uid=uid, name=dev_name))
#                 db.session.commit()
#             elif str(st.name or "") != dev_name:
#                 st.name = dev_name
#                 db.session.commit()
#         except Exception as e:
#             db.session.rollback()
#             logger.warning(f"could not save device name: {type(e).__name__}: {str(e)[:200]}")
#     logger.info(f"stored reading uid={uid} cols={sorted(list(pollutants) + list(extras))}")
#     return True, {"uid": uid, "row": row,
#                   "ignored_fields": [k for k in SENSOR_EXTRAS
#                                      if _num(data.get(k)) is not None and k not in extras]}


# @app.route("/api/sensor/ingest", methods=["POST"])
# def sensor_ingest():
#     """
#     Save a reading from your own sensor.
#     POST  header: X-API-Key: <SENSOR_API_KEY>   (or "api_key" in the JSON body)
#     {"uid": "90001", "pm25": 35.2, "pm10": 80, "no2": 20, "co": 0.8, "so2": 5, "o3": 30,
#      "lat": 18.62, "lon": 73.80, "temperature": 29.5, "humidity": 61}
#     """
#     data = read_json_body()
#     if not (SENSOR_API_KEY or SENSOR_ALLOW_NO_KEY):
#         return jsonify({"status": "error", "message": "SENSOR_API_KEY is not configured on the server."}), 503
#     if not sensor_authorized(data):
#         return jsonify({"status": "error", "message": "Unauthorized"}), 401

#     ok, info = store_sensor_reading(data)
#     if not ok:
#         return jsonify({"status": "error", "message": info["note"]}), 400
#     indices, aqi = indices_for_row(info["row"])
#     return jsonify({"status": "stored", "uid": info["uid"], "aqi": aqi,
#                     "overall_aqi": aqi, "category": determine_aqi_category(aqi),
#                     "prominent_pollutant": max(indices, key=indices.get) if indices else None,
#                     "sub_indices": indices, "ignored_fields": info["ignored_fields"]})


# @app.route("/api/custom-sensor", methods=["POST"])
# def calculate_custom_aqi():
#     """
#     Calculates the AQI for the posted values AND saves the reading, so a device that already
#     posts here keeps feeding the database. The reply says whether it was saved, and why not.
#     """
#     data = read_json_body()
#     sub_indices = {}
#     for pollutant, value in data.items():
#         if str(pollutant).lower() in ("uid", "station_uid", "id", "lat", "lon", "latitude", "longitude",
#                                       "temperature", "humidity", "gas_raw"):
#             continue
#         n = _num(value)
#         if n is not None and n == 0 and SENSOR_ALIASES.get(str(pollutant).lower()) in UNMEASURED_IF_ZERO:
#             continue
#         if n is not None:
#             key = ALIASES.get(str(pollutant).upper(), str(pollutant).upper())
#             si = calculate_sub_index(key, n)
#             if si is not None:
#                 sub_indices[key] = round(si, 2)
#     if not sub_indices:
#         return jsonify({"error": "No valid pollutants provided.", "stored": False}), 400

#     prominent = max(sub_indices, key=sub_indices.get)
#     overall = round(sub_indices[prominent])

#     if sensor_authorized(data, legacy_route=True):
#         stored, info = store_sensor_reading(data)
#         note = None if stored else info["note"]
#     else:
#         stored, note = False, ("Not saved: send the SENSOR_API_KEY (X-API-Key header or \"api_key\" field), "
#                                "or set LEGACY_DEVICE_OPEN=1 on the server.")
#     logger.info(f"custom-sensor post: fields={sorted(data)} stored={stored}" + (f" ({note})" if note else ""))

#     out = {
#         "overall_aqi": overall,
#         "prominent_pollutant": prominent,
#         "category": determine_aqi_category(overall),
#         "sub_indices": sub_indices,
#         "stored": stored,
#     }
#     if note:
#         out["store_note"] = note
#     return jsonify(out)


# @app.route("/api/all-stations", methods=["GET"])
# def get_all_stations():
#     try:
#         latest = db.session.query(
#             AirQualityLog.station_uid.label("uid"),
#             func.max(AirQualityLog.timestamp).label("ts"),
#         ).filter(AirQualityLog.station_uid.isnot(None)).group_by(AirQualityLog.station_uid).subquery()

#         wanted = ["station_uid", "timestamp", "pm25", "pm10", "no2", "co", "so2", "o3"] + \
#                  [k for k in OPTIONAL_COLS if hasattr(AirQualityLog, k)]
#         rows = db.session.query(*[getattr(AirQualityLog, k).label(k) for k in wanted]).join(
#             latest, and_(AirQualityLog.station_uid == latest.c.uid,
#                          AirQualityLog.timestamp == latest.c.ts)
#         ).all()

#         meta = {s.uid: s for s in Station.query.all()}
#         logged_pos = latest_logged_positions()
#         sites, seen = [], set()
#         for row in rows:
#             if row.station_uid in seen:
#                 continue
#             seen.add(row.station_uid)
#             indices, aqi = indices_for_row(row)
#             if aqi is None:
#                 continue
#             m = meta.get(row.station_uid)
#             lat, lon = position_for(m, row, logged_pos.get(row.station_uid))
#             label = display_name(row.station_uid, m)
#             sites.append({
#                 "uid": row.station_uid,
#                 "site_id": label,
#                 "station_name": label,
#                 "city": str(m.city) if m and m.city is not None else None,
#                 # everything the search box should match: name, city, state and the raw uid
#                 "search": " ".join(str(x) for x in (label, m.name if m else None, m.city if m else None,
#                                                     m.state if m else None, row.station_uid)
#                                    if x not in (None, "")),
#                 "current_aqi": aqi,
#                 "lat": lat,
#                 "lon": lon,
#                 "last_updated": as_utc(row.timestamp).isoformat() if row.timestamp else None,
#                 "pollutants": indices,
#             })
#         sites.sort(key=lambda s: s["site_id"] or "")
#         return jsonify({"status": "success", "data": {"sites": sites}})
#     except Exception as e:
#         logger.exception("all-stations failed")
#         db.session.rollback()
#         body = {"status": "error", "message": "Database error."}
#         if REFRESH_TOKEN and request.args.get("token") == REFRESH_TOKEN:  # owner-only: show the real cause
#             body["detail"] = f"{type(e).__name__}: {str(e)[:600]}"
#         return jsonify(body), 500


# @app.route("/api/station/<uid>", methods=["GET"])
# def get_station_latest(uid):
#     row = AirQualityLog.query.filter_by(station_uid=uid).order_by(AirQualityLog.timestamp.desc()).first()
#     if not row:
#         return jsonify({"status": "error", "message": "Station not found"}), 404

#     indices, aqi = indices_for_row(row)
#     m = db.session.get(Station, uid)
#     lat, lon = position_for(m, row, latest_logged_positions(uid).get(uid))
#     readings = {}
#     for key in EXTRA_NUMERIC:
#         v = getattr(row, key, None)
#         if v is not None:
#             readings[key.upper()] = round(v, 1)
#     raw_values = raw_values_for_row(row)
#     return jsonify({
#         "status": "success",
#         "data": {
#             "station_uid": uid,
#             "lat": lat,
#             "lon": lon,
#             "site_id": display_name(uid, m),
#             "current_aqi": aqi if aqi is not None else 0,
#             "last_update": ist_label(row.timestamp, "%d-%m-%Y %H:%M:%S"),  # format LiveClock parses
#             "timestamp": as_utc(row.timestamp).isoformat() if row.timestamp else None,
#             "pollutants": indices,  # iAQI sub-indices: PM2.5, PM10, NO2, CO, SO2, OZONE, NH3 (only those measured)
#             "raw_values": raw_values,   # the actual measured values, same keys as "pollutants"
#             "units": {k: POLLUTANT_UNITS.get(k, "") for k in raw_values},
#             "readings": readings,   # raw non-pollutant values: TEMPERATURE (°C), HUMIDITY (%)
#         },
#     })


# def _avg(vals):
#     vals = [v for v in vals if v is not None]
#     return sum(vals) / len(vals) if vals else None


# def bucket_rows(rows, bucket_seconds):
#     """Average raw readings into fixed time buckets so frequent sensors stay chart-friendly."""
#     buckets = {}
#     for r in rows:
#         buckets.setdefault(int(as_utc(r.timestamp).timestamp() // bucket_seconds), []).append(r)
#     out = []
#     for k in sorted(buckets):
#         grp = buckets[k]
#         if len(grp) == 1:
#             out.append(grp[0])
#             continue
#         data = {c: _avg([getattr(g, c, None) for g in grp]) for c in list(COLUMN_FOR.values()) + list(EXTRA_NUMERIC)}
#         data["timestamp"] = grp[-1].timestamp
#         for c in ("lat", "lon"):
#             data[c] = next((getattr(g, c) for g in reversed(grp) if getattr(g, c, None) is not None), None)
#         out.append(SimpleNamespace(**data))
#     return out


# def row_to_item(r):
#     indices, aqi = indices_for_row(r)
#     item = {
#         "time": ist_label(r.timestamp, "%d %b %H:%M"),
#         "timestamp": ist_label(r.timestamp, "%Y-%m-%d %H:%M:%S"),
#         "ts": int(as_utc(r.timestamp).timestamp() * 1000),
#         "AQI": aqi if aqi is not None else 0,
#         "raw": raw_values_for_row(r),
#         "lat": getattr(r, "lat", None),
#         "lon": getattr(r, "lon", None),
#     }
#     for key in COLUMN_FOR:
#         item[key] = indices.get(key)  # None if not measured
#     for key in EXTRA_NUMERIC:
#         v = getattr(r, key, None)
#         item[key.upper()] = round(v, 1) if v is not None else None
#     return item


# @app.route("/api/station/<uid>/history", methods=["GET"])
# def get_station_history(uid):
#     """
#     ?hours=N        -> EVERY reading from the last N hours (measured back from the station's
#                        latest reading). Add &bucket=1 to average them into ~90 points instead.
#     ?start=&end=    -> every raw reading between two dates (YYYY-MM-DD, IST) - used for export.
#     (nothing)       -> latest 48 readings.
#     """
#     q = AirQualityLog.query.filter(AirQualityLog.station_uid == uid, AirQualityLog.timestamp.isnot(None))
#     start, end = request.args.get("start"), request.args.get("end")
#     hours = request.args.get("hours", type=float)

#     try:
#         if start and end:
#             start_dt = datetime.strptime(start, "%Y-%m-%d").replace(tzinfo=IST)
#             end_dt = datetime.strptime(end, "%Y-%m-%d").replace(tzinfo=IST) + timedelta(days=1)
#             rows = q.filter(AirQualityLog.timestamp >= start_dt, AirQualityLog.timestamp < end_dt) \
#                     .order_by(AirQualityLog.timestamp.asc()).limit(20000).all()
#         elif hours:
#             hours = max(1.0, min(hours, 168.0))
#             latest = db.session.query(func.max(AirQualityLog.timestamp)) \
#                 .filter(AirQualityLog.station_uid == uid).scalar()
#             if latest is None:
#                 rows = []
#             else:
#                 cutoff = as_utc(latest) - timedelta(hours=hours)
#                 rows = q.filter(AirQualityLog.timestamp >= cutoff) \
#                         .order_by(AirQualityLog.timestamp.desc()).limit(50000).all()[::-1]
#                 if request.args.get("bucket") == "1":
#                     rows = bucket_rows(rows, max(60, int(hours * 3600 / 90)))  # about 90 points max
#         else:
#             rows = q.order_by(AirQualityLog.timestamp.desc()).limit(48).all()[::-1]
#     except ValueError:
#         return jsonify({"status": "error", "message": "Dates must be YYYY-MM-DD."}), 400

#     return jsonify({"status": "success", "data": [row_to_item(r) for r in rows]})


# @app.route("/api/station/<uid>/available-dates", methods=["GET"])
# def get_station_available_dates(uid):
#     local_date = func.date(func.timezone("Asia/Kolkata", AirQualityLog.timestamp))
#     records = db.session.query(local_date).filter(
#         AirQualityLog.station_uid == uid, AirQualityLog.timestamp.isnot(None)
#     ).distinct().all()
#     dates = sorted(str(r[0]) for r in records if r[0] is not None)
#     # "data" for consistency, "available_dates" because that's what App.js reads.
#     return jsonify({"status": "success", "data": dates, "available_dates": dates})


# SYSTEM_PROMPT = (
#     "You are VayuWatch, a helpful AI assistant for Air Quality Index (AQI), environmental "
#     "monitoring and the health impacts of air pollution in India. Be concise and practical. "
#     "If station readings are provided, base your answer on them and say so; do not invent numbers."
# )


# _chat_hits = defaultdict(deque)


# def chat_rate_limited(limit=15, window=60):
#     """Tiny in-memory limiter: `limit` messages per `window` seconds per IP."""
#     ip = (request.headers.get("X-Forwarded-For", "").split(",")[0].strip()) or request.remote_addr or "unknown"
#     now = time.time()
#     hits = _chat_hits[ip]
#     while hits and now - hits[0] > window:
#         hits.popleft()
#     if len(hits) >= limit:
#         return True
#     hits.append(now)
#     return False


# @app.route("/api/chat", methods=["POST"])
# def chat():
#     if chat_rate_limited():
#         return jsonify({"status": "error", "message": "Too many messages. Please wait a minute."}), 429
#     if not gemini_client:
#         return jsonify({"status": "error", "message": "AI is not configured on the server."}), 500

#     data = request.json or {}
#     user_message = (data.get("message") or "").strip()[:1000]
#     if not user_message:
#         return jsonify({"status": "error", "message": "Message is required."}), 400

#     context = ""
#     uid = data.get("uid")
#     if uid:
#         row = AirQualityLog.query.filter_by(station_uid=str(uid)).order_by(AirQualityLog.timestamp.desc()).first()
#         if row:
#             indices, aqi = indices_for_row(row)
#             context = (
#                 f"\n\nLatest data for station '{data.get('stationName') or uid}' "
#                 f"(updated {ist_label(row.timestamp, '%d %b %Y %H:%M')} IST): "
#                 f"NAQI {aqi} ({determine_aqi_category(aqi)}); sub-indices {indices}."
#             )

#     try:
#         response = gemini_client.models.generate_content(
#             model="gemini-2.5-flash",
#             contents=user_message + context,
#             config=types.GenerateContentConfig(system_instruction=SYSTEM_PROMPT),
#         )
#         return jsonify({"status": "success", "reply": (response.text or "").strip()})
#     except Exception as e:
#         logger.error(f"Gemini API Error: {e}")
#         return jsonify({"status": "error", "message": "Failed to generate AI response."}), 500


# # ==========================================
# # 6. APP EXECUTION (local only; Render uses gunicorn)
# # ==========================================
# if __name__ == "__main__":
#     app.run(debug=False, port=int(os.environ.get("PORT", 5000)))




import os
import re
import gzip
import hmac
import math
import time
import threading
import json
import logging
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import func, and_, text, inspect as sa_inspect
from apscheduler.schedulers.background import BackgroundScheduler
import requests

from google import genai
from google.genai import types

# ==========================================
# 1. SETUP & CONFIGURATION
# ==========================================
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
ALLOWED_ORIGINS = [o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "").split(",") if o.strip()]
# Set ALLOWED_ORIGINS on Render to your Vercel URL(s), e.g. https://vayuwatch-beta.vercel.app
CORS(app, resources={r"/api/*": {"origins": ALLOWED_ORIGINS or "*"}})

IST = timezone(timedelta(hours=5, minutes=30))


@app.after_request
def compress_json(resp):
    """gzip big JSON replies (the 24h history is thousands of rows; this makes it ~10x smaller)."""
    try:
        if (resp.status_code == 200 and not resp.direct_passthrough and resp.mimetype == "application/json"
                and "gzip" in request.headers.get("Accept-Encoding", "").lower()
                and "Content-Encoding" not in resp.headers):
            body = resp.get_data()
            if len(body) > 1024:
                resp.set_data(gzip.compress(body, 5))
                resp.headers["Content-Encoding"] = "gzip"
                resp.headers["Vary"] = "Accept-Encoding"
                resp.headers["Content-Length"] = str(len(resp.get_data()))
    except Exception:
        pass
    return resp

# Secrets come from environment variables (set them in Render -> Environment).
GOV_API_KEY = os.environ.get("GOV_API_KEY", "")
RESOURCE_ID = os.environ.get("CPCB_RESOURCE_ID", "3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69")
CPCB_API_BASE = os.environ.get("CPCB_API_BASE", "https://api.data.gov.in/resource")
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
REFRESH_TOKEN = os.environ.get("REFRESH_TOKEN", "")
SENSOR_API_KEY = os.environ.get("SENSOR_API_KEY", "")            # pipeline 1: your own sensors POST with this key
CPCB_INTERVAL_MIN = int(os.environ.get("CPCB_INTERVAL_MIN", "30"))  # pipeline 2: how often to poll CPCB
CPCB_PAGE_SIZE = int(os.environ.get("CPCB_PAGE_SIZE", "1000"))

DATABASE_URL = os.environ.get("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable is not set.")

if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+psycopg2://", 1)
elif DATABASE_URL.startswith("postgresql://") and not DATABASE_URL.startswith("postgresql+"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg2://", 1)

app.config["SQLALCHEMY_DATABASE_URI"] = DATABASE_URL
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {"pool_pre_ping": True, "pool_recycle": 300}

db = SQLAlchemy(app)

gemini_client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None


# ==========================================
# 2. DATABASE MODELS
# ==========================================
class AirQualityLog(db.Model):
    __tablename__ = "air_quality_log"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    station_uid = db.Column(db.String, index=True, nullable=True)
    timestamp = db.Column(db.DateTime(timezone=True), index=True, nullable=True)
    pm25 = db.Column(db.Float, nullable=True)
    pm10 = db.Column(db.Float, nullable=True)
    no2 = db.Column(db.Float, nullable=True)
    co = db.Column(db.Float, nullable=True)
    so2 = db.Column(db.Float, nullable=True)
    o3 = db.Column(db.Float, nullable=True)


class Station(db.Model):
    """New small table: station name + coordinates (the log table has neither)."""
    __tablename__ = "stations"

    uid = db.Column(db.String, primary_key=True)
    name = db.Column(db.String, nullable=True)
    city = db.Column(db.String, nullable=True)
    state = db.Column(db.String, nullable=True)
    lat = db.Column(db.Float, nullable=True)
    lon = db.Column(db.Float, nullable=True)


# Your own sensors (uids >= 90000) aren't in the CPCB feed, so describe them here.
# Fill in lat/lon if the sensor is fixed in one place. If your log table has lat/lon columns
# (a moving sensor), the latest logged position is used automatically.
# "name" here is only a fallback: the name the device itself sends (AQM-1) replaces it on the first reading.
CUSTOM_STATIONS = {
    "90001": {"name": "AQM-1", "city": "", "state": "", "lat": None, "lon": None},
}
OLD_PLACEHOLDER_NAMES = {"VayuWatch Sensor 1"}
_device_names = {}   # uid -> name last reported by the device (also kept in the stations table)

# Columns your own sensor may log in Supabase (position, temperature, humidity).
# Only used if they really exist in the table, so nothing breaks if they don't.
OPTIONAL_COLS = ("lat", "lon", "temperature", "humidity", "nh3")
SENSOR_EXTRAS = ("lat", "lon", "temperature", "humidity")
EXTRA_NUMERIC = ("temperature", "humidity")


def attach_optional_columns():
    """lat/lon/temperature/humidity are logged by your own sensors. Add the columns if the table
    lacks them (additive, nullable, safe on existing data), then map them onto the model."""
    try:
        actual = {c["name"].lower(): c["name"] for c in sa_inspect(db.engine).get_columns("air_quality_log")}
    except Exception as e:
        logger.error(f"column inspection failed: {e}")
        return
    if os.environ.get("AUTO_ADD_COLUMNS", "0") == "1":  # opt-in; or run the SQL in Supabase yourself
        for key in OPTIONAL_COLS:
            if key not in actual:
                try:
                    if db.engine.dialect.name == "postgresql":
                        db.session.execute(text("SET LOCAL lock_timeout = '5s'"))
                    db.session.execute(text(f"ALTER TABLE air_quality_log ADD COLUMN {key} DOUBLE PRECISION"))
                    db.session.commit()
                    actual[key] = key
                    logger.info(f"Added column air_quality_log.{key}")
                except Exception as e:
                    db.session.rollback()
                    logger.error(f"could not add column {key}: {e}")
    for key in OPTIONAL_COLS:
        if key in actual and not hasattr(AirQualityLog, key):
            setattr(AirQualityLog, key, db.Column(actual[key], db.Float, nullable=True))
            logger.info(f"Using optional column air_quality_log.{actual[key]}")


with app.app_context():
    try:
        db.create_all()  # only creates tables that don't exist yet
        attach_optional_columns()
        for _uid, _s in CUSTOM_STATIONS.items():
            _obj = db.session.get(Station, _uid)
            if _obj is None:
                _obj = Station(uid=_uid)
                db.session.add(_obj)
            for _k in ("name", "city", "state", "lat", "lon"):
                if _s.get(_k) in (None, ""):
                    continue
                if _k == "name" and _obj.name not in (None, "") and str(_obj.name) not in OLD_PLACEHOLDER_NAMES:
                    continue    # keep a real name (e.g. the one the device sent)
                setattr(_obj, _k, _s[_k])
        db.session.commit()
    except Exception as e:
        logger.error(f"startup table setup failed: {e}")
        db.session.rollback()


def display_name(uid, m=None):
    """Human-friendly label: 'Station name, City'. Falls back to parsing 'State-City-Station' uids."""
    if _device_names.get(str(uid)):          # name the device itself reports (e.g. AQM-1)
        return _device_names[str(uid)]
    # The stations table may hold numbers (e.g. an older schema), so always work with text.
    name = str(m.name) if m and m.name not in (None, "") else None
    city = str(m.city) if m and m.city not in (None, "") else None
    if not name:
        parts = str(uid).split("-", 2)
        if len(parts) == 3 and parts[2].strip():
            name, city = parts[2].strip(), parts[1].strip()
    if not name:
        return str(uid)
    if city and city.lower() not in name.lower():
        return f"{name}, {city}"
    return name


# ==========================================
# 3. AQI LOGIC (CPCB NAQI breakpoints)
# ==========================================
# Each band: (upper concentration, upper index). Lower edge = previous band's upper.
BREAKPOINTS = {
    "PM2.5": [(30, 50), (60, 100), (90, 200), (120, 300), (250, 400)],
    "PM10":  [(50, 50), (100, 100), (250, 200), (350, 300), (430, 400)],
    "NO2":   [(40, 50), (80, 100), (180, 200), (280, 300), (400, 400)],
    "SO2":   [(40, 50), (80, 100), (380, 200), (800, 300), (1600, 400)],
    "CO":    [(1, 50), (2, 100), (10, 200), (17, 300), (34, 400)],
    "OZONE": [(50, 50), (100, 100), (168, 200), (208, 300), (748, 400)],
    "NH3":   [(200, 50), (400, 100), (800, 200), (1200, 300), (1800, 400)],
}
COLUMN_FOR = {"PM2.5": "pm25", "PM10": "pm10", "NO2": "no2", "CO": "co", "SO2": "so2", "OZONE": "o3", "NH3": "nh3"}
ALIASES = {"PM25": "PM2.5", "O3": "OZONE"}


def calculate_sub_index(pollutant, concentration):
    """Continuous piecewise-linear sub-index (no gaps between bands)."""
    pollutant = ALIASES.get(pollutant, pollutant)
    if concentration is None or pollutant not in BREAKPOINTS or concentration < 0:
        return None
    bands = BREAKPOINTS[pollutant]
    c_lo, i_lo = 0.0, 0.0
    for c_hi, i_hi in bands:
        if concentration <= c_hi:
            return i_lo + (i_hi - i_lo) * (concentration - c_lo) / (c_hi - c_lo)
        c_lo, i_lo = c_hi, i_hi
    # Above the top breakpoint: extend the last slope, capped at 500.
    prev_c, prev_i = (bands[-2] if len(bands) > 1 else (0, 0))
    slope = (bands[-1][1] - prev_i) / (bands[-1][0] - prev_c)
    return min(500.0, bands[-1][1] + slope * (concentration - bands[-1][0]))


def determine_aqi_category(aqi):
    if aqi is None: return "Unknown"
    if aqi <= 50: return "Good"
    if aqi <= 100: return "Satisfactory"
    if aqi <= 200: return "Moderate"
    if aqi <= 300: return "Poor"
    if aqi <= 400: return "Very Poor"
    return "Severe"


def indices_for_row(row):
    """Return ({'PM2.5': iAQI, ...}, overall_aqi) for one AirQualityLog row."""
    indices = {}
    for key, col in COLUMN_FOR.items():
        si = calculate_sub_index(key, getattr(row, col, None))
        if si is not None:
            indices[key] = round(si)
    aqi = max(indices.values()) if indices else None
    return indices, aqi


POLLUTANT_UNITS = {"PM2.5": "µg/m³", "PM10": "µg/m³", "NO2": "µg/m³", "SO2": "µg/m³",
                   "OZONE": "µg/m³", "NH3": "µg/m³", "CO": "mg/m³"}


def raw_values_for_row(row):
    """The ACTUAL measured concentrations (not the index): {'PM2.5': 35.2, 'PM10': 80.1, ...}."""
    out = {}
    for key, col in COLUMN_FOR.items():
        v = getattr(row, col, None)
        if v is not None and math.isfinite(v):
            out[key] = round(float(v), 2)
    return out


def _valid_position_filters():
    """Ignore empty GPS fixes: out-of-range values and the (0, 0) 'no fix' point."""
    return [AirQualityLog.lat.isnot(None), AirQualityLog.lon.isnot(None),
            AirQualityLog.lat.between(-90, 90), AirQualityLog.lon.between(-180, 180),
            (AirQualityLog.lat != 0) | (AirQualityLog.lon != 0)]


def latest_logged_positions(uid=None):
    """{station_uid: (lat, lon)} from each station's most recent log row that HAS coordinates."""
    if not (hasattr(AirQualityLog, "lat") and hasattr(AirQualityLog, "lon")):
        return {}
    flt = _valid_position_filters() + ([AirQualityLog.station_uid == uid] if uid else [])
    newest = db.session.query(AirQualityLog.station_uid.label("uid"),
                              func.max(AirQualityLog.timestamp).label("ts")) \
        .filter(*flt).group_by(AirQualityLog.station_uid).subquery()
    rows = db.session.query(AirQualityLog.station_uid, AirQualityLog.lat, AirQualityLog.lon) \
        .join(newest, and_(AirQualityLog.station_uid == newest.c.uid, AirQualityLog.timestamp == newest.c.ts)).all()
    return {u: (la, lo) for u, la, lo in rows}


def position_for(m, row, logged=None):
    """
    Where the station is, in priority order:
      1. the latest lat/lon recorded in the log table (your sensors; follows a moving sensor)
      2. the coordinates in the stations table (CPCB stations, refreshed on every CPCB fetch)
      3. lat/lon on the row itself
    """
    if logged and logged[0] is not None and logged[1] is not None:
        return logged
    lat = m.lat if m and m.lat is not None else getattr(row, "lat", None)
    lon = m.lon if m and m.lon is not None else getattr(row, "lon", None)
    return (lat, lon) if lat is not None and lon is not None else (None, None)


def ist_label(ts, fmt):
    return as_utc(ts).astimezone(IST).strftime(fmt) if ts else None


# ==========================================
# 4. BACKGROUND TASK (CPCB DATA FETCH)
# ==========================================
POLLUTANT_FIELD = {"PM2.5": "pm25", "PM10": "pm10", "NO2": "no2", "CO": "co",
                   "SO2": "so2", "OZONE": "o3", "O3": "o3", "NH3": "nh3"}


FETCH_LOCK = threading.Lock()
CPCB_STATUS = {
    "last_run_utc": None, "ok": None, "error": None, "api_total": None, "records_fetched": 0,
    "stations_seen": 0, "stations_with_coords": 0, "new_readings": 0, "already_stored": 0,
    "newest_cpcb_update_seen": None, "parameters_not_stored": [],
    "source": None, "last_success_utc": None,
}


def parse_cpcb_time(text_value):
    for fmt in ("%d-%m-%Y %H:%M:%S", "%Y-%m-%d %H:%M:%S", "%d-%m-%Y %H:%M"):
        try:
            return datetime.strptime(str(text_value).strip(), fmt).replace(tzinfo=IST)
        except (ValueError, TypeError):
            continue
    return None


def as_utc(t):
    """Compare timestamps safely whether the DB column hands back aware or naive datetimes."""
    return t.replace(tzinfo=timezone.utc) if t.tzinfo is None else t.astimezone(timezone.utc)


def first_value(rec, *keys):
    for k in keys:
        v = rec.get(k)
        if v not in (None, "", "NA", "null"):
            return v
    return None


def _redact(msg):
    """Never let the data.gov.in API key reach logs or API responses."""
    msg = str(msg)
    if GOV_API_KEY:
        msg = msg.replace(GOV_API_KEY, "***")
    return re.sub(r"(api-key=)[^&\s'\")]+", r"\1***", msg)


CPCB_HEADERS = {
    "Accept": "application/json",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/124.0 Safari/537.36",
}


def request_cpcb(offset, limit):
    try:
        resp = requests.get(
            f"{CPCB_API_BASE}/{RESOURCE_ID}",
            params={"api-key": GOV_API_KEY, "format": "json", "limit": limit, "offset": offset},
            headers=CPCB_HEADERS, timeout=45,
        )
    except requests.RequestException as e:
        raise RuntimeError(f"Cannot reach data.gov.in ({type(e).__name__}): {_redact(e)}") from None
    if resp.status_code != 200:
        raise RuntimeError(f"data.gov.in returned HTTP {resp.status_code}: {_redact(resp.text[:200])}")
    payload = resp.json()
    if isinstance(payload, dict) and payload.get("error"):
        raise RuntimeError(f"data.gov.in error: {payload.get('error')}")
    return payload


def download_cpcb_records():
    records, offset, total = [], 0, None
    for _ in range(60):  # safety cap
        payload = request_cpcb(offset, CPCB_PAGE_SIZE)
        batch = payload.get("records") or []
        try:
            total = int(payload.get("total"))
        except (TypeError, ValueError):
            pass
        records.extend(batch)
        if not batch:
            break
        offset += len(batch)  # advance by what we GOT, in case the server caps the page size
        if total is not None and offset >= total:
            break
    return records, total


def process_cpcb_records(records, total=None):
    """
    Turn raw data.gov.in records into `stations` rows + `air_quality_log` rows.
    Shared by the server's own fetch AND by /api/cpcb/push. Must be called while holding FETCH_LOCK.
    Only readings we don't hold yet (same station + same last_update) are inserted.
    """
    CPCB_STATUS.update(api_total=total, records_fetched=len(records))
    if not records:
        raise RuntimeError("0 CPCB records received (check the API key / resource id).")

    groups, stations, not_stored = {}, {}, set()
    for rec in records:
        if not isinstance(rec, dict):
            continue
        state, city, name = rec.get("state"), rec.get("city"), rec.get("station")
        uid = f"{state}-{city}-{name}".replace("/", "-")
        ts = parse_cpcb_time(rec.get("last_update"))
        if ts is None:
            continue  # skip rows without a valid timestamp instead of inventing one
        ts = ts.astimezone(timezone.utc)

        try:
            lat, lon = float(rec.get("latitude")), float(rec.get("longitude"))
        except (TypeError, ValueError):
            lat = lon = None
        stations[uid] = dict(name=name, city=city, state=state, lat=lat, lon=lon)

        pid = str(rec.get("pollutant_id", "")).strip().upper()
        field = POLLUTANT_FIELD.get(pid)
        if field and not hasattr(AirQualityLog, field):
            not_stored.add(pid)   # CPCB sends it but the table has no column for it
            field = None
        raw = first_value(rec, "avg_value", "pollutant_avg")  # field name differs between API versions
        if field and raw is not None:
            try:
                groups.setdefault((uid, ts), {})[field] = float(raw)
            except ValueError:
                pass

    with app.app_context():
        known = {}
        if stations:
            known = {st.uid: st for st in Station.query.filter(Station.uid.in_(list(stations))).all()}
        for uid, info in stations.items():
            obj = known.get(uid)
            if obj is None:
                db.session.add(Station(uid=uid, **info))
            else:
                obj.name, obj.city, obj.state = info["name"], info["city"], info["state"]
                if info["lat"] is not None:
                    obj.lat, obj.lon = info["lat"], info["lon"]

        # Which of these (station, update-time) pairs do we already hold?
        existing = set()
        stamps = list({ts for (_, ts) in groups})
        if stamps:
            rows = db.session.query(AirQualityLog.station_uid, AirQualityLog.timestamp) \
                .filter(AirQualityLog.timestamp.in_(stamps)).all()
            existing = {(u, as_utc(t)) for u, t in rows}

        added = skipped = 0
        for (uid, ts), vals in groups.items():
            if not vals:
                continue
            if (uid, ts) in existing:
                skipped += 1
            else:
                db.session.add(AirQualityLog(station_uid=uid, timestamp=ts, **vals))
                added += 1
        db.session.commit()

    CPCB_STATUS.update(
        ok=True, last_success_utc=datetime.now(timezone.utc).isoformat(),
        stations_seen=len(stations), new_readings=added, already_stored=skipped,
        parameters_not_stored=sorted(not_stored),
        stations_with_coords=sum(1 for i in stations.values() if i["lat"] is not None),
        newest_cpcb_update_seen=(max(ts for (_, ts) in groups).astimezone(IST).strftime("%d-%m-%Y %H:%M:%S IST")
                                 if groups else None),
    )
    logger.info(f"CPCB ({CPCB_STATUS['source']}): {added} new readings, {skipped} already stored, "
                f"{len(stations)} stations ({CPCB_STATUS['stations_with_coords']} with coordinates).")


def _begin_cpcb_run(source):
    CPCB_STATUS.update(source=source, last_run_utc=datetime.now(timezone.utc).isoformat(), ok=False,
                       error=None, new_readings=0, already_stored=0)


def _fail_cpcb_run(e):
    logger.error(f"CPCB {CPCB_STATUS.get('source')} run failed: {_redact(e)}")
    CPCB_STATUS.update(ok=False, error=_redact(e)[:300])
    try:
        with app.app_context():
            db.session.rollback()
    except Exception:
        pass


def fetch_and_save_all_india_data():
    """
    PIPELINE 2 (server pulls). Runs every CPCB_INTERVAL_MIN minutes.
    NOTE: data.gov.in blocks many non-Indian cloud servers (Render included). If this keeps failing with
    'No route to host' / 'Connection refused', run cpcb_push.py from an Indian IP instead (/api/cpcb/push).
    """
    if not FETCH_LOCK.acquire(blocking=False):
        logger.info("CPCB fetch already running; skipping.")
        return dict(CPCB_STATUS, note="already running")
    _begin_cpcb_run("server")
    try:
        if not GOV_API_KEY:
            raise RuntimeError("GOV_API_KEY is not set on this server.")
        records, total = download_cpcb_records()
        process_cpcb_records(records, total)
    except Exception as e:
        _fail_cpcb_run(e)
    finally:
        FETCH_LOCK.release()
    return dict(CPCB_STATUS)


def start_scheduler():
    """One background job: CPCB every CPCB_INTERVAL_MIN minutes (30 by default)."""
    if os.environ.get("ENABLE_SCHEDULER", "1") != "1":
        return
    scheduler = BackgroundScheduler(timezone="UTC")
    scheduler.add_job(
        func=fetch_and_save_all_india_data, trigger="interval", minutes=CPCB_INTERVAL_MIN,
        next_run_time=datetime.now(timezone.utc),  # run once immediately on boot
        max_instances=1, coalesce=True,
    )
    scheduler.start()


start_scheduler()


# ==========================================
# 5. API ROUTES
# ==========================================
@app.route("/api/health", methods=["GET"])
def health():
    brief = {k: CPCB_STATUS.get(k) for k in ("last_run_utc", "ok", "new_readings")}
    return jsonify({"status": "ok", "cpcb_last_run": brief})  # details: /api/diagnostics?token=...


@app.route("/api/refresh", methods=["POST", "GET"])
def refresh():
    """
    Trigger the CPCB pipeline from an external cron (Render's free tier sleeps, so the internal
    scheduler cannot be relied on). Call it every 30 minutes. Runs in the background and answers
    immediately; add &wait=1 to run it inline and see the result.
    """
    if not REFRESH_TOKEN or request.args.get("token") != REFRESH_TOKEN:
        return jsonify({"status": "error", "message": "Unauthorized"}), 401
    if request.args.get("wait") == "1":
        return jsonify({"status": "done", "result": fetch_and_save_all_india_data()})
    threading.Thread(target=fetch_and_save_all_india_data, daemon=True).start()
    return jsonify({"status": "started"}), 202


@app.route("/api/cpcb/push", methods=["POST"])
def cpcb_push():
    """
    PIPELINE 2 (an Indian machine pushes). cpcb_push.py downloads the data.gov.in records from a machine
    that CAN reach data.gov.in and posts them here; they are stored exactly like a normal fetch
    (same grouping, same de-duplication). Auth: header  X-Token: <REFRESH_TOKEN>
    Body: {"records": [...raw data.gov.in records...], "total": 1234}
    """
    sent = request.headers.get("X-Token") or request.args.get("token") or ""
    if not REFRESH_TOKEN or not hmac.compare_digest(str(sent), REFRESH_TOKEN):
        return jsonify({"status": "error", "message": "Unauthorized"}), 401
    payload = request.get_json(silent=True)
    records = payload.get("records") if isinstance(payload, dict) else payload
    if not isinstance(records, list) or not records:
        return jsonify({"status": "error", "message": 'Send JSON like {"records": [ ... ]}.'}), 400
    if len(records) > 100000:
        return jsonify({"status": "error", "message": "Too many records."}), 413
    if not FETCH_LOCK.acquire(blocking=False):
        return jsonify({"status": "busy", "message": "Another CPCB run is in progress; retry shortly."}), 409
    try:
        _begin_cpcb_run("push")
        total = payload.get("total") if isinstance(payload, dict) else None
        process_cpcb_records(records, total if isinstance(total, int) else None)
    except Exception as e:
        _fail_cpcb_run(e)
        return jsonify({"status": "error", "message": _redact(e)[:300]}), 500
    finally:
        FETCH_LOCK.release()
    keep = ("records_fetched", "stations_seen", "stations_with_coords", "new_readings", "already_stored",
            "newest_cpcb_update_seen", "parameters_not_stored")
    return jsonify({"status": "ok", **{k: CPCB_STATUS[k] for k in keep}})


def probe_cpcb():
    """Ask data.gov.in for 5 records right now and report what came back."""
    if not GOV_API_KEY:
        return {"reachable": False, "error": "GOV_API_KEY is not set"}
    try:
        payload = request_cpcb(0, 5)
    except Exception as e:
        return {"reachable": False, "error": str(e)[:300]}
    recs = payload.get("records") or []
    return {
        "reachable": True,
        "total_records_on_server": payload.get("total"),
        "api_updated_date": payload.get("updated_date"),
        "fields_in_a_record": sorted(recs[0].keys()) if recs else [],
        "sample_record": recs[0] if recs else None,
        "has_latitude_longitude": bool(recs and recs[0].get("latitude") and recs[0].get("longitude")),
        "average_field_found": bool(recs and first_value(recs[0], "avg_value", "pollutant_avg") is not None),
    }


@app.route("/api/diagnostics", methods=["GET"])
def diagnostics():
    """
    /api/diagnostics?token=REFRESH_TOKEN             -> database + last pipeline run
    /api/diagnostics?token=REFRESH_TOKEN&probe=1     -> also calls data.gov.in live from this server
    """
    if not REFRESH_TOKEN or request.args.get("token") != REFRESH_TOKEN:
        return jsonify({"status": "error", "message": "Unauthorized"}), 401

    custom_uids = list(CUSTOM_STATIONS)
    log_uids = {u for (u,) in db.session.query(AirQualityLog.station_uid).distinct().all() if u}
    stations = Station.query.all()
    st_uids = {st.uid for st in stations}
    missing = sorted(log_uids - st_uids)

    def newest(is_custom):
        q = db.session.query(func.max(AirQualityLog.timestamp))
        q = q.filter(AirQualityLog.station_uid.in_(custom_uids)) if is_custom \
            else q.filter(AirQualityLog.station_uid.notin_(custom_uids))
        ts = q.scalar()
        return {
            "newest_reading": ist_label(ts, "%d-%m-%Y %H:%M:%S") if ts else None,
            "minutes_ago": round((datetime.now(timezone.utc) - as_utc(ts)).total_seconds() / 60) if ts else None,
        }

    result = {
        "database": {
            "stations_in_log_table": len(log_uids),
            "rows_in_stations_table": len(stations),
            "stations_with_coordinates": sum(1 for st in stations if st.lat is not None and st.lon is not None),
            "log_uids_without_stations_row": len(missing),
            "sample_log_uids_without_stations_row": missing[:15],
            "sample_station_uids": sorted(st_uids)[:5],
            "optional_columns_in_log_table": [c for c in OPTIONAL_COLS if hasattr(AirQualityLog, c)],
        },
        "pipeline_1_custom_sensors": dict(newest(True), ingest_enabled=bool(SENSOR_API_KEY)),
        "pipeline_2_cpcb": dict(newest(False), last_run=CPCB_STATUS, interval_minutes=CPCB_INTERVAL_MIN,
                                gov_api_key_set=bool(GOV_API_KEY)),
    }
    if request.args.get("probe") == "1":
        result["pipeline_2_cpcb"]["live_api_probe"] = probe_cpcb()
    return jsonify(result)


# The firmware (cannot be changed) POSTs to /api/custom-sensor WITHOUT any API key.
# So that route accepts keyless posts from KNOWN device uids by default (rate-limited per uid).
# Set LEGACY_DEVICE_OPEN=0 once the firmware can send X-API-Key / "api_key".
SENSOR_ALLOW_NO_KEY = os.environ.get("SENSOR_ALLOW_NO_KEY", "0") == "1"      # also opens /api/sensor/ingest
LEGACY_DEVICE_OPEN = os.environ.get("LEGACY_DEVICE_OPEN", "1") == "1"         # only /api/custom-sensor
MIN_POST_GAP_S = float(os.environ.get("MIN_POST_GAP_S", "5"))                 # per-uid flood guard
UID_FIELDS = ("uid", "station_uid", "station_id", "sensor_id", "device_id", "id")
SENSOR_ALIASES = {"pm25": "pm25", "pm2.5": "pm25", "pm2_5": "pm25", "pm10": "pm10", "no2": "no2",
                  "co": "co", "so2": "so2", "o3": "o3", "ozone": "o3", "nh3": "nh3",
                  "temp": "temperature", "temperature": "temperature", "humidity": "humidity",
                  "latitude": "lat", "longitude": "lon", "lat": "lat", "lon": "lon", "lng": "lon"}
# This hardware has only a PM sensor + BME280. It hard-codes 0.0 for the gases it cannot measure;
# storing those zeros would show fake "NO2 = 0" readings, so zeros for these are treated as "not measured".
UNMEASURED_IF_ZERO = {"no2", "co", "so2", "o3", "nh3"}
_last_post = {}


def _device_name(data):
    for k in ("name", "station_name", "site_name"):
        v = data.get(k)
        if isinstance(v, str) and v.strip():
            return re.sub(r"\s+", " ", v.strip())[:60]
    return None


def read_json_body():
    """Tolerant JSON reader: the firmware prints C floats, so a failed sensor yields bare nan/inf
    (invalid JSON). Turn those into null instead of rejecting the whole reading."""
    data = request.get_json(silent=True)
    if isinstance(data, dict):
        return data
    raw = request.get_data(as_text=True) or ""
    raw = re.sub(r'(?i)(?<=[:\[,])\s*-?(nan|inf|infinity)\b', ' null', raw)
    try:
        data = json.loads(raw)
        return data if isinstance(data, dict) else {}
    except ValueError:
        logger.warning(f"unparseable device body ({len(raw)} bytes): {raw[:200]!r}")
        return {}


def _num(v):
    if isinstance(v, bool):
        return None
    try:
        f = float(v)
    except (TypeError, ValueError):
        return None
    return f if math.isfinite(f) else None


def sensor_authorized(data, legacy_route=False):
    """Valid key in X-API-Key header or an "api_key" body field; keyless only where explicitly allowed."""
    supplied = request.headers.get("X-API-Key") or str(data.get("api_key") or "")
    if SENSOR_API_KEY and supplied and hmac.compare_digest(supplied.encode(), SENSOR_API_KEY.encode()):
        return True
    return SENSOR_ALLOW_NO_KEY or (legacy_route and LEGACY_DEVICE_OPEN)


def store_sensor_reading(data):
    """
    Save ONE reading from your own sensor as a new row (timestamped by the server).
    Returns (ok, info). On failure, info["note"] says exactly why nothing was stored.
    """
    uid = next((str(data[k]) for k in UID_FIELDS if data.get(k) not in (None, "")), "")
    if not uid and len(CUSTOM_STATIONS) == 1:
        uid = next(iter(CUSTOM_STATIONS))      # one sensor: the device need not send an id
    if uid not in CUSTOM_STATIONS:
        return False, {"note": f"Unknown sensor uid '{uid}'. Known: {list(CUSTOM_STATIONS)}"}

    cols = {}
    for k, v in data.items():
        col, n = SENSOR_ALIASES.get(str(k).lower()), _num(v)
        if col and n is not None and hasattr(AirQualityLog, col):
            cols[col] = n
    pollutants = {c: v for c, v in cols.items()
                  if c in COLUMN_FOR.values() and v >= 0 and not (c in UNMEASURED_IF_ZERO and v == 0)}
    if not pollutants:
        return False, {"note": "No pollutant values (pm25, pm10, no2, co, so2, o3) in the request."}

    extras = {c: v for c, v in cols.items() if c in SENSOR_EXTRAS}
    if "lat" in extras and "lon" in extras and not (-90 <= extras["lat"] <= 90 and -180 <= extras["lon"] <= 180
                                                     and (extras["lat"] or extras["lon"])):
        extras.pop("lat"); extras.pop("lon")           # bad / empty GPS fix
    nowm = time.monotonic()
    if nowm - _last_post.get(uid, -1e9) < MIN_POST_GAP_S:
        return False, {"note": f"Too frequent (min {MIN_POST_GAP_S:g}s between readings)."}
    try:
        row = AirQualityLog(station_uid=uid, timestamp=datetime.now(timezone.utc), **pollutants, **extras)
        db.session.add(row)
        db.session.commit()
        _last_post[uid] = nowm
    except Exception as e:
        db.session.rollback()
        logger.error(f"sensor store failed: {type(e).__name__}: {str(e)[:500]}")
        return False, {"note": f"Database error while saving: {type(e).__name__}"}
    dev_name = _device_name(data)
    if dev_name:
        _device_names[uid] = dev_name            # takes effect immediately
        try:                                      # and is saved, so it survives restarts
            st = db.session.get(Station, uid)
            if st is None:
                db.session.add(Station(uid=uid, name=dev_name))
                db.session.commit()
            elif str(st.name or "") != dev_name:
                st.name = dev_name
                db.session.commit()
        except Exception as e:
            db.session.rollback()
            logger.warning(f"could not save device name: {type(e).__name__}: {str(e)[:200]}")
    logger.info(f"stored reading uid={uid} cols={sorted(list(pollutants) + list(extras))}")
    return True, {"uid": uid, "row": row,
                  "ignored_fields": [k for k in SENSOR_EXTRAS
                                     if _num(data.get(k)) is not None and k not in extras]}


@app.route("/api/sensor/ingest", methods=["POST"])
def sensor_ingest():
    """
    Save a reading from your own sensor.
    POST  header: X-API-Key: <SENSOR_API_KEY>   (or "api_key" in the JSON body)
    {"uid": "90001", "pm25": 35.2, "pm10": 80, "no2": 20, "co": 0.8, "so2": 5, "o3": 30,
     "lat": 18.62, "lon": 73.80, "temperature": 29.5, "humidity": 61}
    """
    data = read_json_body()
    if not (SENSOR_API_KEY or SENSOR_ALLOW_NO_KEY):
        return jsonify({"status": "error", "message": "SENSOR_API_KEY is not configured on the server."}), 503
    if not sensor_authorized(data):
        return jsonify({"status": "error", "message": "Unauthorized"}), 401

    ok, info = store_sensor_reading(data)
    if not ok:
        return jsonify({"status": "error", "message": info["note"]}), 400
    indices, aqi = indices_for_row(info["row"])
    return jsonify({"status": "stored", "uid": info["uid"], "aqi": aqi,
                    "overall_aqi": aqi, "category": determine_aqi_category(aqi),
                    "prominent_pollutant": max(indices, key=indices.get) if indices else None,
                    "sub_indices": indices, "ignored_fields": info["ignored_fields"]})


@app.route("/api/custom-sensor", methods=["POST"])
def calculate_custom_aqi():
    """
    Calculates the AQI for the posted values AND saves the reading, so a device that already
    posts here keeps feeding the database. The reply says whether it was saved, and why not.
    """
    data = read_json_body()
    sub_indices = {}
    for pollutant, value in data.items():
        if str(pollutant).lower() in ("uid", "station_uid", "id", "lat", "lon", "latitude", "longitude",
                                      "temperature", "humidity", "gas_raw"):
            continue
        n = _num(value)
        if n is not None and n == 0 and SENSOR_ALIASES.get(str(pollutant).lower()) in UNMEASURED_IF_ZERO:
            continue
        if n is not None:
            key = ALIASES.get(str(pollutant).upper(), str(pollutant).upper())
            si = calculate_sub_index(key, n)
            if si is not None:
                sub_indices[key] = round(si, 2)
    if not sub_indices:
        return jsonify({"error": "No valid pollutants provided.", "stored": False}), 400

    prominent = max(sub_indices, key=sub_indices.get)
    overall = round(sub_indices[prominent])

    if sensor_authorized(data, legacy_route=True):
        stored, info = store_sensor_reading(data)
        note = None if stored else info["note"]
    else:
        stored, note = False, ("Not saved: send the SENSOR_API_KEY (X-API-Key header or \"api_key\" field), "
                               "or set LEGACY_DEVICE_OPEN=1 on the server.")
    logger.info(f"custom-sensor post: fields={sorted(data)} stored={stored}" + (f" ({note})" if note else ""))

    out = {
        "overall_aqi": overall,
        "prominent_pollutant": prominent,
        "category": determine_aqi_category(overall),
        "sub_indices": sub_indices,
        "stored": stored,
    }
    if note:
        out["store_note"] = note
    return jsonify(out)


@app.route("/api/all-stations", methods=["GET"])
def get_all_stations():
    try:
        latest = db.session.query(
            AirQualityLog.station_uid.label("uid"),
            func.max(AirQualityLog.timestamp).label("ts"),
        ).filter(AirQualityLog.station_uid.isnot(None)).group_by(AirQualityLog.station_uid).subquery()

        wanted = ["station_uid", "timestamp", "pm25", "pm10", "no2", "co", "so2", "o3"] + \
                 [k for k in OPTIONAL_COLS if hasattr(AirQualityLog, k)]
        rows = db.session.query(*[getattr(AirQualityLog, k).label(k) for k in wanted]).join(
            latest, and_(AirQualityLog.station_uid == latest.c.uid,
                         AirQualityLog.timestamp == latest.c.ts)
        ).all()

        meta = {s.uid: s for s in Station.query.all()}
        logged_pos = latest_logged_positions()
        sites, seen = [], set()
        for row in rows:
            if row.station_uid in seen:
                continue
            seen.add(row.station_uid)
            indices, aqi = indices_for_row(row)
            if aqi is None:
                continue
            m = meta.get(row.station_uid)
            lat, lon = position_for(m, row, logged_pos.get(row.station_uid))
            label = display_name(row.station_uid, m)
            sites.append({
                "uid": row.station_uid,
                "site_id": label,
                "station_name": label,
                "city": str(m.city) if m and m.city is not None else None,
                # everything the search box should match: name, city, state and the raw uid
                "search": " ".join(str(x) for x in (label, m.name if m else None, m.city if m else None,
                                                    m.state if m else None, row.station_uid)
                                   if x not in (None, "")),
                "current_aqi": aqi,
                "lat": lat,
                "lon": lon,
                "last_updated": as_utc(row.timestamp).isoformat() if row.timestamp else None,
                "pollutants": indices,
            })
        sites.sort(key=lambda s: s["site_id"] or "")
        return jsonify({"status": "success", "data": {"sites": sites}})
    except Exception as e:
        logger.exception("all-stations failed")
        db.session.rollback()
        body = {"status": "error", "message": "Database error."}
        if REFRESH_TOKEN and request.args.get("token") == REFRESH_TOKEN:  # owner-only: show the real cause
            body["detail"] = f"{type(e).__name__}: {str(e)[:600]}"
        return jsonify(body), 500


@app.route("/api/station/<uid>", methods=["GET"])
def get_station_latest(uid):
    row = AirQualityLog.query.filter_by(station_uid=uid).order_by(AirQualityLog.timestamp.desc()).first()
    if not row:
        return jsonify({"status": "error", "message": "Station not found"}), 404

    indices, aqi = indices_for_row(row)
    m = db.session.get(Station, uid)
    lat, lon = position_for(m, row, latest_logged_positions(uid).get(uid))
    readings = {}
    for key in EXTRA_NUMERIC:
        v = getattr(row, key, None)
        if v is not None:
            readings[key.upper()] = round(v, 1)
    raw_values = raw_values_for_row(row)
    return jsonify({
        "status": "success",
        "data": {
            "station_uid": uid,
            "lat": lat,
            "lon": lon,
            "site_id": display_name(uid, m),
            "current_aqi": aqi if aqi is not None else 0,
            "last_update": ist_label(row.timestamp, "%d-%m-%Y %H:%M:%S"),  # format LiveClock parses
            "timestamp": as_utc(row.timestamp).isoformat() if row.timestamp else None,
            "pollutants": indices,  # iAQI sub-indices: PM2.5, PM10, NO2, CO, SO2, OZONE, NH3 (only those measured)
            "raw_values": raw_values,   # the actual measured values, same keys as "pollutants"
            "units": {k: POLLUTANT_UNITS.get(k, "") for k in raw_values},
            "readings": readings,   # raw non-pollutant values: TEMPERATURE (°C), HUMIDITY (%)
        },
    })


def _avg(vals):
    vals = [v for v in vals if v is not None]
    return sum(vals) / len(vals) if vals else None


def bucket_rows(rows, bucket_seconds):
    """Average raw readings into fixed time buckets so frequent sensors stay chart-friendly."""
    buckets = {}
    for r in rows:
        buckets.setdefault(int(as_utc(r.timestamp).timestamp() // bucket_seconds), []).append(r)
    out = []
    for k in sorted(buckets):
        grp = buckets[k]
        if len(grp) == 1:
            out.append(grp[0])
            continue
        data = {c: _avg([getattr(g, c, None) for g in grp]) for c in list(COLUMN_FOR.values()) + list(EXTRA_NUMERIC)}
        data["timestamp"] = grp[-1].timestamp
        for c in ("lat", "lon"):
            data[c] = next((getattr(g, c) for g in reversed(grp) if getattr(g, c, None) is not None), None)
        out.append(SimpleNamespace(**data))
    return out


def row_to_item(r):
    indices, aqi = indices_for_row(r)
    item = {
        "time": ist_label(r.timestamp, "%d %b %H:%M"),
        "timestamp": ist_label(r.timestamp, "%Y-%m-%d %H:%M:%S"),
        "ts": int(as_utc(r.timestamp).timestamp() * 1000),
        "AQI": aqi if aqi is not None else 0,
        "raw": raw_values_for_row(r),
        "lat": getattr(r, "lat", None),
        "lon": getattr(r, "lon", None),
    }
    for key in COLUMN_FOR:
        item[key] = indices.get(key)  # None if not measured
    for key in EXTRA_NUMERIC:
        v = getattr(r, key, None)
        item[key.upper()] = round(v, 2) if v is not None else None
    return item


@app.route("/api/station/<uid>/history", methods=["GET"])
def get_station_history(uid):
    """
    ?hours=N        -> EVERY reading from the last N hours (measured back from the station's
                       latest reading). Add &bucket=1 to average them into ~90 points instead.
    ?start=&end=    -> every raw reading between two dates (YYYY-MM-DD, IST) - used for export.
    (nothing)       -> latest 48 readings.
    """
    q = AirQualityLog.query.filter(AirQualityLog.station_uid == uid, AirQualityLog.timestamp.isnot(None))
    start, end = request.args.get("start"), request.args.get("end")
    hours = request.args.get("hours", type=float)

    try:
        if start and end:
            start_dt = datetime.strptime(start, "%Y-%m-%d").replace(tzinfo=IST)
            end_dt = datetime.strptime(end, "%Y-%m-%d").replace(tzinfo=IST) + timedelta(days=1)
            rows = q.filter(AirQualityLog.timestamp >= start_dt, AirQualityLog.timestamp < end_dt) \
                    .order_by(AirQualityLog.timestamp.asc()).limit(20000).all()
        elif hours:
            hours = max(1.0, min(hours, 168.0))
            latest = db.session.query(func.max(AirQualityLog.timestamp)) \
                .filter(AirQualityLog.station_uid == uid).scalar()
            if latest is None:
                rows = []
            else:
                cutoff = as_utc(latest) - timedelta(hours=hours)
                rows = q.filter(AirQualityLog.timestamp >= cutoff) \
                        .order_by(AirQualityLog.timestamp.desc()).limit(50000).all()[::-1]
                if request.args.get("bucket") == "1":
                    rows = bucket_rows(rows, max(60, int(hours * 3600 / 90)))  # about 90 points max
        else:
            rows = q.order_by(AirQualityLog.timestamp.desc()).limit(48).all()[::-1]
    except ValueError:
        return jsonify({"status": "error", "message": "Dates must be YYYY-MM-DD."}), 400

    return jsonify({"status": "success", "data": [row_to_item(r) for r in rows]})


@app.route("/api/station/<uid>/available-dates", methods=["GET"])
def get_station_available_dates(uid):
    local_date = func.date(func.timezone("Asia/Kolkata", AirQualityLog.timestamp))
    records = db.session.query(local_date).filter(
        AirQualityLog.station_uid == uid, AirQualityLog.timestamp.isnot(None)
    ).distinct().all()
    dates = sorted(str(r[0]) for r in records if r[0] is not None)
    # "data" for consistency, "available_dates" because that's what App.js reads.
    return jsonify({"status": "success", "data": dates, "available_dates": dates})


SYSTEM_PROMPT = (
    "You are VayuWatch, a helpful AI assistant for Air Quality Index (AQI), environmental "
    "monitoring and the health impacts of air pollution in India. Be concise and practical. "
    "If station readings are provided, base your answer on them and say so; do not invent numbers."
)


_chat_hits = defaultdict(deque)


def chat_rate_limited(limit=15, window=60):
    """Tiny in-memory limiter: `limit` messages per `window` seconds per IP."""
    ip = (request.headers.get("X-Forwarded-For", "").split(",")[0].strip()) or request.remote_addr or "unknown"
    now = time.time()
    hits = _chat_hits[ip]
    while hits and now - hits[0] > window:
        hits.popleft()
    if len(hits) >= limit:
        return True
    hits.append(now)
    return False


@app.route("/api/chat", methods=["POST"])
def chat():
    if chat_rate_limited():
        return jsonify({"status": "error", "message": "Too many messages. Please wait a minute."}), 429
    if not gemini_client:
        return jsonify({"status": "error", "message": "AI is not configured on the server."}), 500

    data = request.json or {}
    user_message = (data.get("message") or "").strip()[:1000]
    if not user_message:
        return jsonify({"status": "error", "message": "Message is required."}), 400

    context = ""
    uid = data.get("uid")
    if uid:
        row = AirQualityLog.query.filter_by(station_uid=str(uid)).order_by(AirQualityLog.timestamp.desc()).first()
        if row:
            indices, aqi = indices_for_row(row)
            context = (
                f"\n\nLatest data for station '{data.get('stationName') or uid}' "
                f"(updated {ist_label(row.timestamp, '%d %b %Y %H:%M')} IST): "
                f"NAQI {aqi} ({determine_aqi_category(aqi)}); sub-indices {indices}."
            )

    try:
        response = gemini_client.models.generate_content(
            model="gemini-2.5-flash",
            contents=user_message + context,
            config=types.GenerateContentConfig(system_instruction=SYSTEM_PROMPT),
        )
        return jsonify({"status": "success", "reply": (response.text or "").strip()})
    except Exception as e:
        logger.error(f"Gemini API Error: {e}")
        return jsonify({"status": "error", "message": "Failed to generate AI response."}), 500


# ==========================================
# 6. APP EXECUTION (local only; Render uses gunicorn)
# ==========================================
if __name__ == "__main__":
    app.run(debug=False, port=int(os.environ.get("PORT", 5000)))