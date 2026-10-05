# import os
# import logging
# from datetime import datetime, timedelta, timezone

# from flask import Flask, request, jsonify
# from flask_cors import CORS
# from flask_sqlalchemy import SQLAlchemy
# from sqlalchemy import func, and_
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
# CORS(app)

# IST = timezone(timedelta(hours=5, minutes=30))

# # Secrets come from environment variables (set them in Render -> Environment).
# GOV_API_KEY = os.environ.get("GOV_API_KEY", "")
# RESOURCE_ID = os.environ.get("CPCB_RESOURCE_ID", "3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69")
# GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
# REFRESH_TOKEN = os.environ.get("REFRESH_TOKEN", "")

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


# with app.app_context():
#     try:
#         db.create_all()  # only creates tables that don't exist yet
#     except Exception as e:
#         logger.error(f"create_all failed: {e}")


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
# }
# COLUMN_FOR = {"PM2.5": "pm25", "PM10": "pm10", "NO2": "no2", "CO": "co", "SO2": "so2", "OZONE": "o3"}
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
#         si = calculate_sub_index(key, getattr(row, col))
#         if si is not None:
#             indices[key] = round(si)
#     aqi = max(indices.values()) if indices else None
#     return indices, aqi


# def ist_label(ts, fmt):
#     return ts.astimezone(IST).strftime(fmt) if ts else None


# # ==========================================
# # 4. BACKGROUND TASK (CPCB DATA FETCH)
# # ==========================================
# POLLUTANT_FIELD = {"PM2.5": "pm25", "PM10": "pm10", "NO2": "no2", "CO": "co",
#                    "SO2": "so2", "OZONE": "o3", "O3": "o3"}


# def fetch_and_save_all_india_data():
#     logger.info("Starting CPCB data fetch...")
#     if not GOV_API_KEY:
#         logger.error("GOV_API_KEY not set; skipping fetch.")
#         return

#     records, offset, page = [], 0, 1000
#     try:
#         for _ in range(20):  # safety cap: 20k records
#             resp = requests.get(
#                 f"https://api.data.gov.in/resource/{RESOURCE_ID}",
#                 params={"api-key": GOV_API_KEY, "format": "json", "limit": page, "offset": offset},
#                 timeout=30,
#             )
#             resp.raise_for_status()
#             batch = resp.json().get("records", [])
#             records.extend(batch)
#             if len(batch) < page:
#                 break
#             offset += page
#     except Exception as e:
#         logger.error(f"Error fetching CPCB data: {e}")
#         if not records:
#             return

#     groups, stations = {}, {}
#     for rec in records:
#         state, city, name = rec.get("state"), rec.get("city"), rec.get("station")
#         uid = f"{state}-{city}-{name}".replace("/", "-")
#         try:
#             ts = datetime.strptime(rec.get("last_update"), "%d-%m-%Y %H:%M:%S").replace(tzinfo=IST)
#         except Exception:
#             continue  # skip rows without a valid timestamp instead of inventing one

#         try:
#             lat, lon = float(rec.get("latitude")), float(rec.get("longitude"))
#         except (TypeError, ValueError):
#             lat = lon = None
#         stations[uid] = dict(name=name, city=city, state=state, lat=lat, lon=lon)

#         field = POLLUTANT_FIELD.get(rec.get("pollutant_id"))
#         raw = rec.get("avg_value")
#         if field and raw not in (None, "", "NA"):
#             try:
#                 groups.setdefault((uid, ts), {})[field] = float(raw)
#             except ValueError:
#                 pass

#     try:
#         with app.app_context():
#             for uid, s in stations.items():
#                 obj = db.session.get(Station, uid)
#                 if obj is None:
#                     db.session.add(Station(uid=uid, **s))
#                 else:
#                     obj.name, obj.city, obj.state = s["name"], s["city"], s["state"]
#                     if s["lat"] is not None:
#                         obj.lat, obj.lon = s["lat"], s["lon"]

#             added = 0
#             for (uid, ts), vals in groups.items():
#                 exists = AirQualityLog.query.filter_by(station_uid=uid, timestamp=ts).first()
#                 if not exists and vals:
#                     db.session.add(AirQualityLog(station_uid=uid, timestamp=ts, **vals))
#                     added += 1
#             db.session.commit()
#             logger.info(f"Saved {added} new readings for {len(stations)} stations.")
#     except Exception as e:
#         logger.error(f"DB write failed: {e}")
#         with app.app_context():
#             db.session.rollback()


# def start_scheduler():
#     if os.environ.get("ENABLE_SCHEDULER", "1") != "1":
#         return
#     scheduler = BackgroundScheduler(timezone="UTC")
#     scheduler.add_job(
#         func=fetch_and_save_all_india_data, trigger="interval", minutes=60,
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
#     return jsonify({"status": "ok"})


# @app.route("/api/refresh", methods=["POST", "GET"])
# def refresh():
#     """Hit this from an external cron (Render free tier sleeps, so the scheduler stops)."""
#     if not REFRESH_TOKEN or request.args.get("token") != REFRESH_TOKEN:
#         return jsonify({"status": "error", "message": "Unauthorized"}), 401
#     fetch_and_save_all_india_data()
#     return jsonify({"status": "success"})


# @app.route("/api/custom-sensor", methods=["POST"])
# def calculate_custom_aqi():
#     data = request.json or {}
#     sub_indices = {}
#     for pollutant, value in data.items():
#         if isinstance(value, (int, float)):
#             key = ALIASES.get(pollutant.upper(), pollutant.upper())
#             si = calculate_sub_index(key, value)
#             if si is not None:
#                 sub_indices[key] = round(si, 2)
#     if not sub_indices:
#         return jsonify({"error": "No valid pollutants provided."}), 400

#     prominent = max(sub_indices, key=sub_indices.get)
#     overall = round(sub_indices[prominent])
#     return jsonify({
#         "overall_aqi": overall,
#         "prominent_pollutant": prominent,
#         "category": determine_aqi_category(overall),
#         "sub_indices": sub_indices,
#     })


# @app.route("/api/all-stations", methods=["GET"])
# def get_all_stations():
#     try:
#         latest = db.session.query(
#             AirQualityLog.station_uid.label("uid"),
#             func.max(AirQualityLog.timestamp).label("ts"),
#         ).filter(AirQualityLog.station_uid.isnot(None)).group_by(AirQualityLog.station_uid).subquery()

#         rows = db.session.query(AirQualityLog).join(
#             latest, and_(AirQualityLog.station_uid == latest.c.uid,
#                          AirQualityLog.timestamp == latest.c.ts)
#         ).all()

#         meta = {s.uid: s for s in Station.query.all()}
#         sites, seen = [], set()
#         for row in rows:
#             if row.station_uid in seen:
#                 continue
#             seen.add(row.station_uid)
#             indices, aqi = indices_for_row(row)
#             if aqi is None:
#                 continue
#             m = meta.get(row.station_uid)
#             sites.append({
#                 "uid": row.station_uid,
#                 "site_id": (m.name if m and m.name else row.station_uid),
#                 "station_name": (m.name if m and m.name else row.station_uid),
#                 "city": m.city if m else None,
#                 "current_aqi": aqi,
#                 "lat": m.lat if m else None,
#                 "lon": m.lon if m else None,
#                 "last_updated": row.timestamp.isoformat() if row.timestamp else None,
#                 "pollutants": indices,
#             })
#         sites.sort(key=lambda s: s["site_id"] or "")
#         return jsonify({"status": "success", "data": {"sites": sites}})
#     except Exception as e:
#         logger.error(f"all-stations failed: {e}")
#         db.session.rollback()
#         return jsonify({"status": "error", "message": "Database error."}), 500


# @app.route("/api/station/<uid>", methods=["GET"])
# def get_station_latest(uid):
#     row = AirQualityLog.query.filter_by(station_uid=uid).order_by(AirQualityLog.timestamp.desc()).first()
#     if not row:
#         return jsonify({"status": "error", "message": "Station not found"}), 404

#     indices, aqi = indices_for_row(row)
#     m = db.session.get(Station, uid)
#     return jsonify({
#         "status": "success",
#         "data": {
#             "station_uid": uid,
#             "site_id": (m.name if m and m.name else uid),
#             "current_aqi": aqi if aqi is not None else 0,
#             "last_update": ist_label(row.timestamp, "%d-%m-%Y %H:%M:%S"),  # format LiveClock parses
#             "timestamp": row.timestamp.isoformat() if row.timestamp else None,
#             "pollutants": indices,  # iAQI sub-indices, keys: PM2.5, PM10, NO2, CO, SO2, OZONE
#         },
#     })


# @app.route("/api/station/<uid>/history", methods=["GET"])
# def get_station_history(uid):
#     q = AirQualityLog.query.filter(AirQualityLog.station_uid == uid, AirQualityLog.timestamp.isnot(None))
#     start, end = request.args.get("start"), request.args.get("end")

#     try:
#         if start and end:
#             start_dt = datetime.strptime(start, "%Y-%m-%d").replace(tzinfo=IST)
#             end_dt = datetime.strptime(end, "%Y-%m-%d").replace(tzinfo=IST) + timedelta(days=1)
#             rows = q.filter(AirQualityLog.timestamp >= start_dt, AirQualityLog.timestamp < end_dt) \
#                     .order_by(AirQualityLog.timestamp.asc()).limit(5000).all()
#         else:
#             # Default for the charts: most recent 48 readings, oldest first.
#             rows = q.order_by(AirQualityLog.timestamp.desc()).limit(48).all()[::-1]
#     except ValueError:
#         return jsonify({"status": "error", "message": "Dates must be YYYY-MM-DD."}), 400

#     out = []
#     for r in rows:
#         indices, aqi = indices_for_row(r)
#         item = {
#             "time": ist_label(r.timestamp, "%d %b %H:%M"),
#             "timestamp": ist_label(r.timestamp, "%Y-%m-%d %H:%M:%S"),
#             "AQI": aqi if aqi is not None else 0,
#         }
#         for key in COLUMN_FOR:
#             item[key] = indices.get(key)  # None if not measured
#         out.append(item)

#     return jsonify({"status": "success", "data": out})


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


# @app.route("/api/chat", methods=["POST"])
# def chat():
#     if not gemini_client:
#         return jsonify({"status": "error", "message": "AI is not configured on the server."}), 500

#     data = request.json or {}
#     user_message = (data.get("message") or "").strip()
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
import logging
from datetime import datetime, timedelta, timezone

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import func, and_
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
CORS(app)

IST = timezone(timedelta(hours=5, minutes=30))

# Secrets come from environment variables (set them in Render -> Environment).
GOV_API_KEY = os.environ.get("GOV_API_KEY", "")
RESOURCE_ID = os.environ.get("CPCB_RESOURCE_ID", "3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69")
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
REFRESH_TOKEN = os.environ.get("REFRESH_TOKEN", "")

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
# FILL IN the real name and coordinates; they are written to the stations table on startup.
CUSTOM_STATIONS = {
    "90001": {"name": "VayuWatch Sensor 1", "city": "", "state": "", "lat": None, "lon": None},
}

with app.app_context():
    try:
        db.create_all()  # only creates tables that don't exist yet
        for _uid, _s in CUSTOM_STATIONS.items():
            _obj = db.session.get(Station, _uid)
            if _obj is None:
                _obj = Station(uid=_uid)
                db.session.add(_obj)
            for _k in ("name", "city", "state", "lat", "lon"):
                if _s.get(_k) not in (None, ""):
                    setattr(_obj, _k, _s[_k])
        db.session.commit()
    except Exception as e:
        logger.error(f"startup table setup failed: {e}")
        db.session.rollback()


def display_name(uid, m=None):
    """Human-friendly label: 'Station name, City'. Falls back to parsing 'State-City-Station' uids."""
    name = m.name if m and m.name else None
    city = m.city if m and m.city else None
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
}
COLUMN_FOR = {"PM2.5": "pm25", "PM10": "pm10", "NO2": "no2", "CO": "co", "SO2": "so2", "OZONE": "o3"}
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
        si = calculate_sub_index(key, getattr(row, col))
        if si is not None:
            indices[key] = round(si)
    aqi = max(indices.values()) if indices else None
    return indices, aqi


def ist_label(ts, fmt):
    return ts.astimezone(IST).strftime(fmt) if ts else None


# ==========================================
# 4. BACKGROUND TASK (CPCB DATA FETCH)
# ==========================================
POLLUTANT_FIELD = {"PM2.5": "pm25", "PM10": "pm10", "NO2": "no2", "CO": "co",
                   "SO2": "so2", "OZONE": "o3", "O3": "o3"}


def fetch_and_save_all_india_data():
    logger.info("Starting CPCB data fetch...")
    if not GOV_API_KEY:
        logger.error("GOV_API_KEY not set; skipping fetch.")
        return

    records, offset, page = [], 0, 1000
    try:
        for _ in range(20):  # safety cap: 20k records
            resp = requests.get(
                f"https://api.data.gov.in/resource/{RESOURCE_ID}",
                params={"api-key": GOV_API_KEY, "format": "json", "limit": page, "offset": offset},
                timeout=30,
            )
            resp.raise_for_status()
            batch = resp.json().get("records", [])
            records.extend(batch)
            if len(batch) < page:
                break
            offset += page
    except Exception as e:
        logger.error(f"Error fetching CPCB data: {e}")
        if not records:
            return

    groups, stations = {}, {}
    for rec in records:
        state, city, name = rec.get("state"), rec.get("city"), rec.get("station")
        uid = f"{state}-{city}-{name}".replace("/", "-")
        try:
            ts = datetime.strptime(rec.get("last_update"), "%d-%m-%Y %H:%M:%S").replace(tzinfo=IST)
        except Exception:
            continue  # skip rows without a valid timestamp instead of inventing one

        try:
            lat, lon = float(rec.get("latitude")), float(rec.get("longitude"))
        except (TypeError, ValueError):
            lat = lon = None
        stations[uid] = dict(name=name, city=city, state=state, lat=lat, lon=lon)

        field = POLLUTANT_FIELD.get(rec.get("pollutant_id"))
        raw = rec.get("avg_value")
        if field and raw not in (None, "", "NA"):
            try:
                groups.setdefault((uid, ts), {})[field] = float(raw)
            except ValueError:
                pass

    try:
        with app.app_context():
            for uid, s in stations.items():
                obj = db.session.get(Station, uid)
                if obj is None:
                    db.session.add(Station(uid=uid, **s))
                else:
                    obj.name, obj.city, obj.state = s["name"], s["city"], s["state"]
                    if s["lat"] is not None:
                        obj.lat, obj.lon = s["lat"], s["lon"]

            added = 0
            for (uid, ts), vals in groups.items():
                exists = AirQualityLog.query.filter_by(station_uid=uid, timestamp=ts).first()
                if not exists and vals:
                    db.session.add(AirQualityLog(station_uid=uid, timestamp=ts, **vals))
                    added += 1
            db.session.commit()
            logger.info(f"Saved {added} new readings for {len(stations)} stations.")
    except Exception as e:
        logger.error(f"DB write failed: {e}")
        with app.app_context():
            db.session.rollback()


def start_scheduler():
    if os.environ.get("ENABLE_SCHEDULER", "1") != "1":
        return
    scheduler = BackgroundScheduler(timezone="UTC")
    scheduler.add_job(
        func=fetch_and_save_all_india_data, trigger="interval", minutes=60,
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
    return jsonify({"status": "ok"})


@app.route("/api/refresh", methods=["POST", "GET"])
def refresh():
    """Hit this from an external cron (Render free tier sleeps, so the scheduler stops)."""
    if not REFRESH_TOKEN or request.args.get("token") != REFRESH_TOKEN:
        return jsonify({"status": "error", "message": "Unauthorized"}), 401
    fetch_and_save_all_india_data()
    return jsonify({"status": "success"})


@app.route("/api/custom-sensor", methods=["POST"])
def calculate_custom_aqi():
    data = request.json or {}
    sub_indices = {}
    for pollutant, value in data.items():
        if isinstance(value, (int, float)):
            key = ALIASES.get(pollutant.upper(), pollutant.upper())
            si = calculate_sub_index(key, value)
            if si is not None:
                sub_indices[key] = round(si, 2)
    if not sub_indices:
        return jsonify({"error": "No valid pollutants provided."}), 400

    prominent = max(sub_indices, key=sub_indices.get)
    overall = round(sub_indices[prominent])
    return jsonify({
        "overall_aqi": overall,
        "prominent_pollutant": prominent,
        "category": determine_aqi_category(overall),
        "sub_indices": sub_indices,
    })


@app.route("/api/all-stations", methods=["GET"])
def get_all_stations():
    try:
        latest = db.session.query(
            AirQualityLog.station_uid.label("uid"),
            func.max(AirQualityLog.timestamp).label("ts"),
        ).filter(AirQualityLog.station_uid.isnot(None)).group_by(AirQualityLog.station_uid).subquery()

        rows = db.session.query(AirQualityLog).join(
            latest, and_(AirQualityLog.station_uid == latest.c.uid,
                         AirQualityLog.timestamp == latest.c.ts)
        ).all()

        meta = {s.uid: s for s in Station.query.all()}
        sites, seen = [], set()
        for row in rows:
            if row.station_uid in seen:
                continue
            seen.add(row.station_uid)
            indices, aqi = indices_for_row(row)
            if aqi is None:
                continue
            m = meta.get(row.station_uid)
            sites.append({
                "uid": row.station_uid,
                "site_id": display_name(row.station_uid, m),
                "station_name": display_name(row.station_uid, m),
                "city": m.city if m else None,
                "current_aqi": aqi,
                "lat": m.lat if m else None,
                "lon": m.lon if m else None,
                "last_updated": row.timestamp.isoformat() if row.timestamp else None,
                "pollutants": indices,
            })
        sites.sort(key=lambda s: s["site_id"] or "")
        return jsonify({"status": "success", "data": {"sites": sites}})
    except Exception as e:
        logger.error(f"all-stations failed: {e}")
        db.session.rollback()
        return jsonify({"status": "error", "message": "Database error."}), 500


@app.route("/api/station/<uid>", methods=["GET"])
def get_station_latest(uid):
    row = AirQualityLog.query.filter_by(station_uid=uid).order_by(AirQualityLog.timestamp.desc()).first()
    if not row:
        return jsonify({"status": "error", "message": "Station not found"}), 404

    indices, aqi = indices_for_row(row)
    m = db.session.get(Station, uid)
    return jsonify({
        "status": "success",
        "data": {
            "station_uid": uid,
            "site_id": display_name(uid, m),
            "current_aqi": aqi if aqi is not None else 0,
            "last_update": ist_label(row.timestamp, "%d-%m-%Y %H:%M:%S"),  # format LiveClock parses
            "timestamp": row.timestamp.isoformat() if row.timestamp else None,
            "pollutants": indices,  # iAQI sub-indices, keys: PM2.5, PM10, NO2, CO, SO2, OZONE
        },
    })


@app.route("/api/station/<uid>/history", methods=["GET"])
def get_station_history(uid):
    q = AirQualityLog.query.filter(AirQualityLog.station_uid == uid, AirQualityLog.timestamp.isnot(None))
    start, end = request.args.get("start"), request.args.get("end")

    try:
        if start and end:
            start_dt = datetime.strptime(start, "%Y-%m-%d").replace(tzinfo=IST)
            end_dt = datetime.strptime(end, "%Y-%m-%d").replace(tzinfo=IST) + timedelta(days=1)
            rows = q.filter(AirQualityLog.timestamp >= start_dt, AirQualityLog.timestamp < end_dt) \
                    .order_by(AirQualityLog.timestamp.asc()).limit(5000).all()
        else:
            # Default for the charts: most recent 48 readings, oldest first.
            rows = q.order_by(AirQualityLog.timestamp.desc()).limit(48).all()[::-1]
    except ValueError:
        return jsonify({"status": "error", "message": "Dates must be YYYY-MM-DD."}), 400

    out = []
    for r in rows:
        indices, aqi = indices_for_row(r)
        item = {
            "time": ist_label(r.timestamp, "%d %b %H:%M"),
            "timestamp": ist_label(r.timestamp, "%Y-%m-%d %H:%M:%S"),
            "AQI": aqi if aqi is not None else 0,
        }
        for key in COLUMN_FOR:
            item[key] = indices.get(key)  # None if not measured
        out.append(item)

    return jsonify({"status": "success", "data": out})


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


@app.route("/api/chat", methods=["POST"])
def chat():
    if not gemini_client:
        return jsonify({"status": "error", "message": "AI is not configured on the server."}), 500

    data = request.json or {}
    user_message = (data.get("message") or "").strip()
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