import os
import logging
from datetime import datetime, timezone

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import func
from apscheduler.schedulers.background import BackgroundScheduler
import requests

# Import the new Google GenAI SDK
from google import genai

# ==========================================
# 1. SETUP & CONFIGURATION
# ==========================================
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

# ----------------- CREDENTIALS -----------------
GOV_API_KEY = "579b464db66ec23bdd0000010839a8c6a2184ff56fd0aeb1fbaec146"
RESOURCE_ID = "3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69"

DATABASE_URL = os.environ.get(
    'DATABASE_URL', 
    'postgresql://postgres.nduransphdvdquudtouz:VayuWatch0810@aws-1-ap-south-1.pooler.supabase.com:5432/postgres'
)
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")

# Force SQLAlchemy to use psycopg2 driver
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+psycopg2://", 1)
elif DATABASE_URL.startswith("postgresql://") and not DATABASE_URL.startswith("postgresql+"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg2://", 1)

app.config['SQLALCHEMY_DATABASE_URI'] = DATABASE_URL
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Init Database
db = SQLAlchemy(app)

# Init New Google GenAI Client
if GEMINI_API_KEY:
    gemini_client = genai.Client(api_key=GEMINI_API_KEY)
else:
    gemini_client = None


# ==========================================
# 2. DATABASE MODELS (Matching Supabase Schema)
# ==========================================
class AirQualityLog(db.Model):
    __tablename__ = 'air_quality_log'
    
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    station_uid = db.Column(db.String, index=True, nullable=True)
    timestamp = db.Column(db.DateTime(timezone=True), index=True, nullable=True)
    pm25 = db.Column(db.Float, nullable=True)
    pm10 = db.Column(db.Float, nullable=True)
    no2 = db.Column(db.Float, nullable=True)
    co = db.Column(db.Float, nullable=True)
    so2 = db.Column(db.Float, nullable=True)
    o3 = db.Column(db.Float, nullable=True)


# ==========================================
# 3. BACKGROUND TASK (CPCB DATA FETCH)
# ==========================================
def fetch_and_save_all_india_data():
    logger.info("Starting CPCB background data fetch...")
    url = f"https://api.data.gov.in/resource/{RESOURCE_ID}?api-key={GOV_API_KEY}&format=json&limit=2000"
    try:
        response = requests.get(url)
        response.raise_for_status()
        data = response.json()
        records = data.get('records', [])

        # Group incoming flat records by station & timestamp to match table schema
        station_groups = {}
        for rec in records:
            station_name = rec.get('station')
            city = rec.get('city')
            state = rec.get('state')
            last_update = rec.get('last_update')
            
            try:
                timestamp = datetime.strptime(last_update, "%d-%m-%Y %H:%M:%S").replace(tzinfo=timezone.utc)
            except:
                timestamp = datetime.now(timezone.utc)
            
            station_uid = f"{state}-{city}-{station_name}"
            key = (station_uid, timestamp)
            
            if key not in station_groups:
                station_groups[key] = {}
                
            pollutant_id = rec.get('pollutant_id')
            val = rec.get('avg_value') or rec.get('max_value') or rec.get('min_value')
            if val and val != 'NA':
                try:
                    val_float = float(val)
                    if pollutant_id == 'PM2.5':
                        station_groups[key]['pm25'] = val_float
                    elif pollutant_id == 'PM10':
                        station_groups[key]['pm10'] = val_float
                    elif pollutant_id == 'NO2':
                        station_groups[key]['no2'] = val_float
                    elif pollutant_id == 'CO':
                        station_groups[key]['co'] = val_float
                    elif pollutant_id == 'SO2':
                        station_groups[key]['so2'] = val_float
                    elif pollutant_id == 'O3':
                        station_groups[key]['o3'] = val_float
                except ValueError:
                    pass

        with app.app_context():
            for (station_uid, timestamp), vals in station_groups.items():
                existing = AirQualityLog.query.filter_by(station_uid=station_uid, timestamp=timestamp).first()
                if not existing:
                    new_record = AirQualityLog(
                        station_uid=station_uid,
                        timestamp=timestamp,
                        pm25=vals.get('pm25'),
                        pm10=vals.get('pm10'),
                        no2=vals.get('no2'),
                        co=vals.get('co'),
                        so2=vals.get('so2'),
                        o3=vals.get('o3')
                    )
                    db.session.add(new_record)
            
            db.session.commit()
            logger.info(f"Successfully saved grouped CPCB records.")
    except Exception as e:
        logger.error(f"Error fetching CPCB data: {e}")

# Scheduler setup
scheduler = BackgroundScheduler()
scheduler.add_job(func=fetch_and_save_all_india_data, trigger="interval", minutes=60)
scheduler.start()


# ==========================================
# 4. CUSTOM SENSOR AQI LOGIC
# ==========================================
def calculate_sub_index(pollutant, concentration):
    if concentration is None:
        return None
        
    breakpoints = {
        'PM2.5': [(0, 30, 0, 50), (31, 60, 51, 100), (61, 90, 101, 200), (91, 120, 201, 300), (121, 250, 301, 400), (250.1, 9999, 401, 500)],
        'PM10': [(0, 50, 0, 50), (51, 100, 51, 100), (101, 250, 101, 200), (251, 350, 201, 300), (351, 430, 301, 400), (430.1, 9999, 401, 500)],
        'NO2': [(0, 40, 0, 50), (41, 80, 51, 100), (81, 180, 101, 200), (181, 280, 201, 300), (281, 400, 301, 400), (400.1, 9999, 401, 500)],
        'SO2': [(0, 40, 0, 50), (41, 80, 51, 100), (81, 380, 101, 200), (381, 800, 201, 300), (801, 1600, 301, 400), (1600.1, 9999, 401, 500)],
        'CO': [(0, 1.0, 0, 50), (1.1, 2.0, 51, 100), (2.1, 10, 101, 200), (10.1, 17, 201, 300), (17.1, 34, 301, 400), (34.1, 9999, 401, 500)],
        'O3': [(0, 50, 0, 50), (51, 100, 51, 100), (101, 168, 101, 200), (169, 208, 201, 300), (209, 748, 301, 400), (748.1, 9999, 401, 500)],
    }

    if pollutant not in breakpoints:
        return None

    for (c_low, c_high, i_low, i_high) in breakpoints[pollutant]:
        if c_low <= concentration <= c_high:
            return ((i_high - i_low) / (c_high - c_low)) * (concentration - c_low) + i_low
    return None

def determine_aqi_category(aqi):
    if aqi is None: return "Unknown"
    if aqi <= 50: return "Good"
    if aqi <= 100: return "Satisfactory"
    if aqi <= 200: return "Moderate"
    if aqi <= 300: return "Poor"
    if aqi <= 400: return "Very Poor"
    return "Severe"


# ==========================================
# 5. API ROUTES
# ==========================================
@app.route('/api/custom-sensor', methods=['POST'])
def calculate_custom_aqi():
    data = request.json or {}
    sub_indices = {}
    
    for pollutant, value in data.items():
        if isinstance(value, (int, float)):
            sub_index = calculate_sub_index(pollutant.upper(), value)
            if sub_index is not None:
                sub_indices[pollutant.upper()] = round(sub_index, 2)
                
    if not sub_indices:
        return jsonify({"error": "No valid pollutants provided."}), 400
        
    prominent_pollutant = max(sub_indices, key=sub_indices.get)
    overall_aqi = round(sub_indices[prominent_pollutant])
    category = determine_aqi_category(overall_aqi)
    
    return jsonify({
        "overall_aqi": overall_aqi,
        "prominent_pollutant": prominent_pollutant,
        "category": category,
        "sub_indices": sub_indices
    })

@app.route('/api/all-stations', methods=['GET'])
def get_all_stations():
    stations = db.session.query(
        AirQualityLog.station_uid,
        func.max(AirQualityLog.timestamp).label('last_updated')
    ).group_by(
        AirQualityLog.station_uid
    ).all()
    
    result = []
    for s in stations:
        if s.station_uid:
            uid_str = str(s.station_uid)
            result.append({
                "uid": uid_str,
                "site_id": uid_str,
                # Replace with a lookup or actual station name column if available
                "station_name": f"Station {uid_str}", 
                "current_aqi": 100,
                "lat": 20.5937,
                "lon": 78.9629,
                "last_updated": s.last_updated.isoformat() if s.last_updated else None,
                "pollutants": {
                    "pm25": {"value": 45.2},
                    "pm10": {"value": 85.0},
                    "no2": {"value": 15.4},
                    "co": {"value": 0.8}
                }
            })
    
    return jsonify({
        "status": "success",
        "data": {
            "sites": result
        }
    })
# 1. Base Station Endpoint (Enforce <int:uid>)
@app.route('/api/station/<int:uid>', methods=['GET'])
def get_station_latest(uid):
    latest_record = AirQualityLog.query.filter_by(station_uid=uid).order_by(AirQualityLog.timestamp.desc()).first()
    if not latest_record:
        return jsonify({"status": "error", "message": "Station not found"}), 404
        
    return jsonify({
        "status": "success",
        "data": {
            "station_uid": latest_record.station_uid,
            "timestamp": latest_record.timestamp.isoformat() if latest_record.timestamp else None,
            "pm25": latest_record.pm25,
            "pm10": latest_record.pm10,
            "no2": latest_record.no2,
            "co": latest_record.co,
            "so2": latest_record.so2,
            "o3": latest_record.o3
        }
    })
# 2. History Endpoint
@app.route('/api/station/<int:uid>/history', methods=['GET'])
def get_station_history(uid):
    # Fetch historical logs for the requested station
    logs = AirQualityLog.query.filter_by(station_uid=uid).order_by(AirQualityLog.timestamp.asc()).all()
    
    history_data = [
        {
            "timestamp": log.timestamp.isoformat() if log.timestamp else None,
            "pm25": log.pm25,
            "pm10": log.pm10,
            "no2": log.no2,
            "co": log.co,
            "so2": log.so2,
            "o3": log.o3
        }
        for log in logs
    ]
    
    return jsonify({
        "status": "success",
        "data": history_data
    })


# 3. Available Dates Endpoint
@app.route('/api/station/<int:uid>/available-dates', methods=['GET'])
def get_station_available_dates(uid):
    # Fetch distinct dates with recorded data
    records = db.session.query(
        func.date(AirQualityLog.timestamp)
    ).filter(
        AirQualityLog.station_uid == uid
    ).distinct().all()
    
    dates = [str(r[0]) for r in records if r[0] is not None]
    
    return jsonify({
        "status": "success",
        "data": dates
    })
    
@app.route('/api/chat', methods=['POST'])
def chat():
    if not gemini_client:
        return jsonify({"error": "Gemini API key is missing."}), 500

    data = request.json or {}
    user_message = data.get('message', '')

    if not user_message:
        return jsonify({"error": "Message is required"}), 400

    system_prompt = f"""
    You are VayuWatch, a helpful and knowledgeable AI assistant specializing in Air Quality Index (AQI), 
    environmental monitoring, and health impacts of pollution.
    
    User message: {user_message}
    """

    try:
        response = gemini_client.models.generate_content(
            model='gemini-2.5-flash',
            contents=system_prompt
        )
        return jsonify({"response": response.text.strip()})
    except Exception as e:
        logger.error(f"Gemini API Error: {e}")
        return jsonify({"error": "Failed to generate AI response."}), 500


# ==========================================
# 6. APP EXECUTION
# ==========================================
if __name__ == '__main__':
    app.run(debug=True, port=5000)