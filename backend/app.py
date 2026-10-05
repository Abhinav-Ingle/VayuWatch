import os
import hashlib
import logging
from datetime import datetime, timezone

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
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
    'postgresql://postgres.nduransphdvdquudtouz:VayuWatch081```python
import os
import hashlib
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
# 1. Hardcoded CPCB Data.gov API
GOV_API_KEY = "579b464db66ec23bdd0000010839a8c6a2184ff56fd0aeb1fbaec146"
RESOURCE_ID = "3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69"

# 2. Render Environment Variables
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
gemini_client = genai.Client(api_key=GEMINI_API_KEY)


# ==========================================
# 2. DATABASE MODELS
# ==========================================
class AirQualityLog(db.Model):
    __tablename__ = 'air_quality_log'
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    uid = db.Column(db.String, index=True, nullable=False)
    state = db.Column(db.String)
    city = db.Column(db.String)
    station_name = db.Column(db.String)
    timestamp = db.Column(db.DateTime(timezone=True), index=True, nullable=False)
    pollutant_id = db.Column(db.String)
    min_val = db.Column(db.Float)
    max_val = db.Column(db.Float)
    avg_val = db.Column(db.Float)
    aqi_val = db.Column(db.Float)

with app.app_context():
    db.create_all()

# ==========================================
# 3. BACKGROUND TASK (CPCB DATA FETCH)
# ==========================================
def fetch_and_save_all_india_data():
    logger.info("Starting CPCB background data fetch...")
    url = f"[https://api.data.gov.in/resource/](https://api.data.gov.in/resource/){RESOURCE_ID}?api-key={GOV_API_KEY}&format=json&limit=2000"
    try:
        response = requests.get(url)
        response.raise_for_status()
        data = response.json()
        records = data.get('records', [])

        with app.app_context():
            for rec in records:
                state = rec.get('state')
                city = rec.get('city')
                station_name = rec.get('station')
                pollutant_id = rec.get('pollutant_id')
                last_update = rec.get('last_update')
                
                try:
                    timestamp = datetime.strptime(last_update, "%d-%m-%Y %H:%M:%S").replace(tzinfo=timezone.utc)
                except:
                    timestamp = datetime.now(timezone.utc)
                
                uid_string = f"{state}-{city}-{station_name}"
                uid = hashlib.md5(uid_string.encode('utf-8')).hexdigest()
                
                min_val = float(rec.get('min_value')) if rec.get('min_value') and rec.get('min_value') != 'NA' else None
                max_val = float(rec.get('max_value')) if rec.get('max_value') and rec.get('max_value') != 'NA' else None
                avg_val = float(rec.get('avg_value')) if rec.get('avg_value') and rec.get('avg_value') != 'NA' else None
                aqi_val = float(rec.get('aqi')) if rec.get('aqi') and rec.get('aqi') != 'NA' else None

                existing = AirQualityLog.query.filter_by(uid=uid, timestamp=timestamp, pollutant_id=pollutant_id).first()
                if not existing:
                    new_record = AirQualityLog(
                        uid=uid, state=state, city=city, station_name=station_name,
                        timestamp=timestamp, pollutant_id=pollutant_id,
                        min_val=min_val, max_val=max_val, avg_val=avg_val, aqi_val=aqi_val
                    )
                    db.session.add(new_record)
            
            db.session.commit()
            logger.info(f"Successfully processed {len(records)} CPCB records.")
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
    data = request.json
    sub_indices = {}
    
    for pollutant, value in data.items():
        if isinstance(value, (int, float)):
            sub_index = calculate_sub_index(pollutant, value)
            if sub_index is not None:
                sub_indices[pollutant] = round(sub_index, 2)
                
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
    # Fetch unique stations grouped by UID along with their maximum (latest) timestamp
    stations = db.session.query(
        AirQualityLog.uid,
        AirQualityLog.state,
        AirQualityLog.city,
        AirQualityLog.station_name,
        func.max(AirQualityLog.timestamp).label('last_updated')
    ).group_by(
        AirQualityLog.uid,
        AirQualityLog.state,
        AirQualityLog.city,
        AirQualityLog.station_name
    ).all()
    
    result = []
    for s in stations:
        result.append({
            "uid": s.uid,
            "state": s.state,
            "city": s.city,
            "station_name": s.station_name,
            "last_updated": s.last_updated.isoformat() if s.last_updated else None
        })
    return jsonify(result)

@app.route('/api/station/<uid>', methods=['GET'])
def get_station_latest(uid):
    # Fetch the most recent timestamp for this specific UID
    latest_record = AirQualityLog.query.filter_by(uid=uid).order_by(AirQualityLog.timestamp.desc()).first()
    
    if not latest_record:
        return jsonify({"error": "No AQI data found for this station"}), 404
        
    # Fetch all pollutant records that share that same latest timestamp
    recent_records = AirQualityLog.query.filter_by(uid=uid, timestamp=latest_record.timestamp).all()
    
    pollutants = []
    for r in recent_records:
        pollutants.append({
            "pollutant_id": r.pollutant_id,
            "min_val": r.min_val,
            "max_val": r.max_val,
            "avg_val": r.avg_val,
            "aqi_val": r.aqi_val
        })
        
    return jsonify({
        "uid": latest_record.uid,
        "state": latest_record.state,
        "city": latest_record.city,
        "station_name": latest_record.station_name,
        "last_updated": latest_record.timestamp.isoformat(),
        "pollutants": pollutants
    })

@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.json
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
        return jsonify({"error": "Failed to generate AI response. Please try again later."}), 500


# ==========================================
# 6. APP EXECUTION
# ==========================================
if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True, port=5000)