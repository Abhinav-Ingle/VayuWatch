# import os
# import time
# from datetime import datetime, timedelta
# from flask import Flask, jsonify, request
# from flask_cors import CORS
# from flask_sqlalchemy import SQLAlchemy
# from sqlalchemy import func
# from apscheduler.schedulers.background import BackgroundScheduler
# import requests
# import google.generativeai as genai

# app = Flask(__name__)
# CORS(app)

# TOKEN = "8feccbc6629a9b7af646c94685fcfba8db3f8de2"

# genai.configure(api_key=os.environ.get("GEMINI_API_KEY", "AIzaSyA9wyZr_hDUAwKV217JKRjfm1_odEtHiPU"))
# ai_model = genai.GenerativeModel('gemini-2.5-flash')

# DB_URL = "postgresql://postgres.nduransphdvdquudtouz:VayuWatch0810@aws-1-ap-south-1.pooler.supabase.com:5432/postgres"
# app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL', DB_URL)
# app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# db = SQLAlchemy(app)

# def get_ist_time():
#     return datetime.utcnow() + timedelta(hours=5, minutes=30)

# class AirQualityLog(db.Model):
#     id = db.Column(db.Integer, primary_key=True)
#     station_uid = db.Column(db.Integer, nullable=False, index=True)
#     timestamp = db.Column(db.DateTime, default=get_ist_time, index=True)
#     lat = db.Column(db.Float, nullable=True)
#     lon = db.Column(db.Float, nullable=True)
#     pm25 = db.Column(db.Float, nullable=True)
#     pm10 = db.Column(db.Float, nullable=True)
#     no2 = db.Column(db.Float, nullable=True)
#     co = db.Column(db.Float, nullable=True)
#     so2 = db.Column(db.Float, nullable=True)
#     o3 = db.Column(db.Float, nullable=True)
#     temperature = db.Column(db.Float, nullable=True)
#     humidity = db.Column(db.Float, nullable=True)
#     gas_raw = db.Column(db.Float, nullable=True)

# with app.app_context():
#     db.create_all()

# ACTIVE_CUSTOM_NODES = {
#     90001: {
#         "uid": 90001,
#         "site_id": "Harsiddhi PG, Bopal",
#         "lat": 23.0358,
#         "lon": 72.4619,
#         "current_aqi": 50 
#     }
# }

# MASTER_STATION_CACHE = {}

# @app.route('/api/chat', methods=['POST'])
# def vayuwatch_chat():
#     try:
#         data = request.get_json()
#         user_message = data.get('message')
#         station_uid = data.get('uid')
#         station_name = data.get('stationName', f'Station {station_uid}')
        
#         if not user_message or not station_uid:
#             return jsonify({"status": "error", "message": "Missing message or UID"}), 400

#         twenty_four_hours_ago = get_ist_time() - timedelta(hours=24)
#         history = AirQualityLog.query.filter(
#             AirQualityLog.station_uid == station_uid,
#             AirQualityLog.timestamp >= twenty_four_hours_ago
#         ).order_by(AirQualityLog.timestamp.desc()).limit(24).all()
        
#         context_data = ""
#         for log in history:
#             log_time = log.timestamp.strftime("%I:%M %p")
            
#             if station_uid >= 90000:
#                 context_data += f"[{log_time}] Overall AQI: {log.pm25 or 50}, Temp: {log.temperature}C, Humidity: {log.humidity}%, Raw Gas: {log.gas_raw}\n"
#             else:
#                 valid_vals = [v for v in [log.pm25, log.pm10, log.no2, log.co, log.so2, log.o3] if v is not None and v > 0]
#                 has_pm = (log.pm25 is not None and log.pm25 > 0) or (log.pm10 is not None and log.pm10 > 0)
#                 calculated_aqi = max(valid_vals) if len(valid_vals) >= 3 and has_pm else (max(valid_vals) if valid_vals else 0)
                
#                 context_data += f"[{log_time}] Overall AQI: {calculated_aqi}, PM2.5: {log.pm25}, PM10: {log.pm10}, NO2: {log.no2}, CO: {log.co}\n"

#         if not context_data:
#             context_data = "No data available for the last 24 hours."

#         system_prompt = f"""
#         You are the VayuWatch AI Assistant, an expert environmental data analyst built for the VayuWatch platform.
#         The user is currently viewing the dashboard for {station_name}.
        
#         Here is the actual database history for {station_name} over the last 24 hours (Times are in IST):
#         {context_data}
        
#         INSTRUCTIONS:
#         1. Always refer to the location as {station_name}, never by its numerical UID.
#         2. If the user asks about the data, answer accurately using ONLY the data provided above.
#         3. If the user asks a general question (e.g., "What is AQI?", "How does PM2.5 affect health?"), answer it helpfully and concisely.
#         4. Keep your answers brief, friendly, and easy to read. Do not output raw markdown tables unless asked.
        
#         User Question: {user_message}
#         """

#         response = ai_model.generate_content(system_prompt)
#         return jsonify({"status": "success", "reply": response.text})

#     except Exception as e:
#         print(f"AI Error: {e}")
#         return jsonify({"status": "error", "message": f"Server Error: {str(e)}"}), 500

# @app.route('/api/custom-sensor', methods=['POST'])
# def receive_custom_sensor_data():
#     try:
#         data = request.get_json()
#         device_uid = data.get('uid')
        
#         if not device_uid:
#             return jsonify({"status": "error", "message": "Missing UID"}), 400
            
#         ACTIVE_CUSTOM_NODES[device_uid] = {
#             "uid": device_uid,
#             "site_id": data.get('name', f"Custom Node {device_uid}"),
#             "lat": data.get('lat', 20.0),
#             "lon": data.get('lon', 78.0),
#             "current_aqi": int(data.get('gas_raw', 50) / 10) 
#         }

#         new_log = AirQualityLog(
#             station_uid=device_uid,
#             timestamp=get_ist_time(),
#             lat=data.get('lat'),
#             lon=data.get('lon'),
#             temperature=data.get('temperature'),
#             humidity=data.get('humidity'),
#             gas_raw=data.get('gas_raw'),
#             pm25=data.get('pm25'),
#             pm10=data.get('pm10'),
#             no2=data.get('no2'),
#             co=data.get('co'),
#             so2=data.get('so2'),
#             o3=data.get('o3')
#         )
#         db.session.add(new_log)
#         db.session.commit()
#         return jsonify({"status": "success", "message": f"Data saved for {device_uid}!"}), 201

#     except Exception as e:
#         return jsonify({"status": "error", "message": str(e)}), 500

# def generate_india_micro_grid():
#     grid = []
#     lat = 8.0
#     while lat < 38.0:
#         lon = 68.0
#         while lon < 98.0:
#             grid.append(f"{lat},{lon},{lat+5.0},{lon+5.0}")
#             lon += 5.0
#         lat += 5.0
#     return grid

# INDIA_GRID = generate_india_micro_grid()
# EXCLUSION_LIST = ["pakistan", "bangladesh", "nepal", "sri lanka", "bhutan", "china", "myanmar", "lahore", "dhaka", "kathmandu", "karachi", "islamabad", "colombo", "thailand", "tibet", "lhasa", "nagqu", "ngari sanai"]

# def fetch_bounds(bounds_string):
#     try:
#         response = requests.get(f"https://api.waqi.info/map/bounds/?latlng={bounds_string}&token={TOKEN}", timeout=10)
#         if response.status_code == 200 and response.json().get('status') == 'ok':
#             return response.json().get('data', [])
#     except: pass
#     return []

# @app.route('/api/all-stations')
# def get_all_stations():
#     global MASTER_STATION_CACHE
    
#     if len(MASTER_STATION_CACHE) < 150:
#         raw_stations = []
#         for bounds_string in INDIA_GRID:
#             res = fetch_bounds(bounds_string)
#             if res:
#                 raw_stations.extend(res)
#             time.sleep(0.2)
                
#         for item in raw_stations:
#             uid = item.get('uid')
#             name = item.get('station', {}).get('name', '')
#             aqi = item.get('aqi', '-')
#             if uid and aqi != '-' and not any(b in name.lower() for b in EXCLUSION_LIST):
#                 MASTER_STATION_CACHE[uid] = {
#                     "uid": uid,
#                     "site_id": name,
#                     "lat": item.get('lat'),
#                     "lon": item.get('lon'),
#                     "current_aqi": int(aqi)
#                 }

#     subq = db.session.query(
#         AirQualityLog.station_uid,
#         func.max(AirQualityLog.timestamp).label('maxdate')
#     ).group_by(AirQualityLog.station_uid).subquery()
    
#     latest_logs = db.session.query(AirQualityLog).join(
#         subq,
#         (AirQualityLog.station_uid == subq.c.station_uid) & 
#         (AirQualityLog.timestamp == subq.c.maxdate)
#     ).all()
    
#     db_data = {log.station_uid: log for log in latest_logs}
#     unique_sites = {}

#     for uid, cached_static in MASTER_STATION_CACHE.items():
#         pollutants = {"PM2.5": 0, "PM10": 0, "NO2": 0, "CO": 0, "SO2": 0, "OZONE": 0}
#         display_aqi = cached_static["current_aqi"]
        
#         if uid in db_data:
#             dl = db_data[uid]
#             pollutants = {
#                 "PM2.5": dl.pm25 or 0, "PM10": dl.pm10 or 0,
#                 "NO2": dl.no2 or 0, "CO": dl.co or 0,
#                 "SO2": dl.so2 or 0, "OZONE": dl.o3 or 0
#             }
#             valid_vals = [v for v in pollutants.values() if v > 0]
#             if len(valid_vals) >= 3 and ("PM2.5" in pollutants or "PM10" in pollutants):
#                 display_aqi = int(max(valid_vals))

#         unique_sites[uid] = {
#             "uid": uid,
#             "site_id": cached_static["site_id"],
#             "lat": cached_static["lat"],
#             "lon": cached_static["lon"],
#             "current_aqi": display_aqi,
#             "pollutants": pollutants
#         }

#     for uid, dl in db_data.items():
#         if uid >= 90000 and uid not in unique_sites:
#             site_name = ACTIVE_CUSTOM_NODES.get(uid, {}).get('site_id', f"Custom Node {uid}")
#             lat = dl.lat if dl.lat else 20.0
#             lon = dl.lon if dl.lon else 78.0
#             calc_aqi = dl.pm25 if dl.pm25 else (dl.gas_raw / 10 if dl.gas_raw else 50)
            
#             unique_sites[uid] = {
#                 "uid": uid,
#                 "site_id": site_name,
#                 "lat": lat,
#                 "lon": lon,
#                 "current_aqi": int(calc_aqi),
#                 "pollutants": {
#                     "PM2.5": dl.pm25 or 0, "PM10": dl.pm10 or 0,
#                     "NO2": dl.no2 or 0, "CO": dl.co or 0,
#                     "SO2": dl.so2 or 0, "OZONE": dl.o3 or 0
#                 }
#             }

#     for node_uid, node_data in ACTIVE_CUSTOM_NODES.items():
#         if node_uid not in unique_sites:
#             unique_sites[node_uid] = {
#                 "uid": node_uid,
#                 "site_id": node_data['site_id'],
#                 "lat": node_data['lat'],
#                 "lon": node_data['lon'],
#                 "current_aqi": node_data['current_aqi'],
#                 "pollutants": {"PM2.5": 0, "PM10": 0, "NO2": 0, "CO": 0, "SO2": 0, "OZONE": 0}
#             }

#     return jsonify({"status": "success", "data": {"sites": sorted(list(unique_sites.values()), key=lambda x: x['site_id'])}})

# def fetch_and_save_all_india_data():
#     with app.app_context():
#         raw_stations = []
#         for bounds in INDIA_GRID:
#             res = fetch_bounds(bounds)
#             if res:
#                 raw_stations.extend(res)
#             time.sleep(0.2)
                
#         unique_uids = set()
#         for item in raw_stations:
#             uid = item.get('uid')
#             name = item.get('station', {}).get('name', '')
#             if uid and not any(b in name.lower() for b in EXCLUSION_LIST):
#                 unique_uids.add(uid)
                
#         for uid in unique_uids:
#             try:
#                 res = requests.get(f"https://api.waqi.info/feed/@{uid}/?token={TOKEN}", timeout=10).json()
#                 if res.get('status') == 'ok':
#                     d = res['data']
#                     waqi_time_str = d.get('time', {}).get('s', '')
#                     if waqi_time_str:
#                         sensor_time = datetime.strptime(waqi_time_str, "%Y-%m-%d %H:%M:%S")
#                         existing_log = AirQualityLog.query.filter_by(station_uid=uid, timestamp=sensor_time).first()

#                         if not existing_log:
#                             iaqi = d.get('iaqi', {})
#                             new_log = AirQualityLog(
#                                 station_uid=uid,
#                                 timestamp=sensor_time,
#                                 pm25=iaqi.get('pm25', {}).get('v'),
#                                 pm10=iaqi.get('pm10', {}).get('v'),
#                                 co=iaqi.get('co', {}).get('v'),
#                                 no2=iaqi.get('no2', {}).get('v'),
#                                 so2=iaqi.get('so2', {}).get('v'),
#                                 o3=iaqi.get('o3', {}).get('v')
#                             )
#                             db.session.add(new_log)
#                             db.session.commit()
#             except Exception as e:
#                 pass 
#             time.sleep(1.5) 

# scheduler = BackgroundScheduler()
# scheduler.add_job(func=fetch_and_save_all_india_data, trigger="interval", hours=1, next_run_time=get_ist_time())
# scheduler.start()

# @app.route('/api/station/<int:uid>/available-dates')
# def get_available_dates(uid):
#     try:
#         results = db.session.query(func.date(AirQualityLog.timestamp)).filter(
#             AirQualityLog.station_uid == uid
#         ).distinct().all()
#         date_strings = [r[0].strftime("%Y-%m-%d") for r in results if r[0] is not None]
#         return jsonify({"status": "success", "available_dates": date_strings})
#     except Exception as e:
#         return jsonify({"status": "error", "message": str(e)}), 500

# @app.route('/api/station/<int:uid>')
# def get_station_details(uid):
#     try:
#         if uid >= 90000:
#             latest_log = AirQualityLog.query.filter_by(station_uid=uid).order_by(AirQualityLog.timestamp.desc()).first()
#             if not latest_log:
#                 return jsonify({"status": "error", "message": "No hardware data found"}), 404

#             formatted_ist_time = latest_log.timestamp.strftime("%d-%m-%Y %H:%M:%S")
#             site_name = ACTIVE_CUSTOM_NODES.get(uid, {}).get('site_id', f"Custom Node {uid}")
#             current_aqi = ACTIVE_CUSTOM_NODES.get(uid, {}).get('current_aqi', int(latest_log.pm25 or 50))

#             # ONLY RETRIEVE RAW PARAMETERS
#             raw_pollutants = {
#                 "TEMPERATURE": latest_log.temperature,
#                 "HUMIDITY": latest_log.humidity,
#                 "GAS_RAW": latest_log.gas_raw,
#                 "PM2.5": latest_log.pm25,
#                 "PM10": latest_log.pm10,
#                 "NO2": latest_log.no2,
#                 "CO": latest_log.co,
#                 "SO2": latest_log.so2,
#                 "OZONE": latest_log.o3
#             }

#             # FILTER OUT ANY NA/0/NULL VALUES
#             active_pollutants = {
#                 k: round(v, 2) if isinstance(v, float) else v 
#                 for k, v in raw_pollutants.items() 
#                 if v is not None and v != 0
#             }

#             return jsonify({
#                 "status": "success",
#                 "data": {
#                     "site_id": site_name,
#                     "current_aqi": current_aqi,
#                     "last_update": formatted_ist_time,
#                     "pollutants": active_pollutants if active_pollutants else {"AQI": current_aqi}
#                 }
#             })

#         live_res = requests.get(f"https://api.waqi.info/feed/@{uid}/?token={TOKEN}").json()
#         if live_res.get('status') != 'ok': raise Exception("Live data failed")
        
#         d = live_res['data']
#         site_name = d.get('city', {}).get('name', 'Unknown')
        
#         latest_db_log = AirQualityLog.query.filter_by(station_uid=uid).order_by(AirQualityLog.timestamp.desc()).first()
#         if latest_db_log:
#             formatted_time = latest_db_log.timestamp.strftime("%d-%m-%Y %H:%M:%S")
#         else:
#             try:
#                 waqi_time_str = d.get('time', {}).get('s', '')
#                 sensor_time = datetime.strptime(waqi_time_str, "%Y-%m-%d %H:%M:%S")
#                 formatted_time = sensor_time.strftime("%d-%m-%Y %H:%M:%S")
#             except:
#                 formatted_time = get_ist_time().strftime("%d-%m-%Y %H:%M:%S")

#         iaqi = d.get('iaqi', {})
#         pollutants = {}
#         mapping = {'pm25': 'PM2.5', 'pm10': 'PM10', 'o3': 'OZONE', 'no2': 'NO2', 'so2': 'SO2', 'co': 'CO'}
        
#         # FILTER OUT OFFLINE WAQI SENSORS
#         for waqi_key, front_key in mapping.items():
#             val = iaqi.get(waqi_key, {}).get('v')
#             if val is not None and val > 0:
#                 pollutants[front_key] = val

#         valid_pollutants = {k: v for k, v in pollutants.items() if v > 0}
#         has_pm = "PM2.5" in valid_pollutants or "PM10" in valid_pollutants
#         final_aqi = max(valid_pollutants.values()) if len(valid_pollutants) >= 3 and has_pm else d.get('aqi', 0)

#         return jsonify({
#             "status": "success",
#             "data": {
#                 "site_id": site_name,
#                 "current_aqi": final_aqi,
#                 "last_update": formatted_time,
#                 "pollutants": pollutants if pollutants else {"PM2.5": final_aqi}
#             }
#         })
#     except Exception as e:
#         return jsonify({"status": "error", "message": str(e)}), 500

# @app.route('/api/station/<int:uid>/history')
# def get_station_history(uid):
#     try:
#         start_param = request.args.get('start')
#         end_param = request.args.get('end')
#         is_custom = uid >= 90000

#         if start_param and end_param:
#             start_date = datetime.strptime(start_param, "%Y-%m-%d")
#             end_date = datetime.strptime(end_param, "%Y-%m-%d") + timedelta(days=1)
            
#             history = AirQualityLog.query.filter(
#                 AirQualityLog.station_uid == uid,
#                 AirQualityLog.timestamp >= start_date,
#                 AirQualityLog.timestamp < end_date
#             ).order_by(AirQualityLog.timestamp.asc()).all()
#         else:
#             twenty_four_hours_ago = get_ist_time() - timedelta(hours=24)
#             history = AirQualityLog.query.filter(
#                 AirQualityLog.station_uid == uid,
#                 AirQualityLog.timestamp >= twenty_four_hours_ago
#             ).order_by(AirQualityLog.timestamp.asc()).all()

#         chart_data = []

#         for log in history:
#             full_timestamp = log.timestamp.strftime("%Y-%m-%d %H:%M:%S")
#             formatted_chart_time = log.timestamp.strftime("%I:%M %p")

#             if is_custom:
#                 chart_data.append({
#                     "timestamp": full_timestamp,
#                     "time": formatted_chart_time,
#                     "lat": log.lat,
#                     "lon": log.lon,
#                     "AQI": log.pm25 or 50,
#                     "TEMPERATURE": log.temperature or 0,
#                     "HUMIDITY": log.humidity or 0,
#                     "GAS_RAW": log.gas_raw or 0,
#                     "PM2.5": log.pm25 or 0,
#                     "PM10": log.pm10 or 0,
#                     "NO2": log.no2 or 0,
#                     "CO": log.co or 0,
#                     "SO2": log.so2 or 0,
#                     "OZONE": log.o3 or 0 
#                 })
#             else:
#                 valid_pollutants = {
#                     'PM2.5': log.pm25, 'PM10': log.pm10, 'NO2': log.no2, 
#                     'CO': log.co, 'SO2': log.so2, 'O3': log.o3
#                 }
#                 valid_vals = [v for v in valid_pollutants.values() if v is not None and v > 0]
#                 has_pm = (log.pm25 is not None and log.pm25 > 0) or (log.pm10 is not None and log.pm10 > 0)
#                 final_aqi = max(valid_vals) if len(valid_vals) >= 3 and has_pm else (max(valid_vals) if valid_vals else 0)

#                 chart_data.append({
#                     "timestamp": full_timestamp,
#                     "time": formatted_chart_time,
#                     "AQI": final_aqi,
#                     "PM2.5": log.pm25 or 0,
#                     "PM10": log.pm10 or 0,
#                     "NO2": log.no2 or 0,
#                     "CO": log.co or 0,
#                     "SO2": log.so2 or 0,
#                     "OZONE": log.o3 or 0 
#                 })

#         if not is_custom and not (start_param and end_param):
#             try:
#                 live_res = requests.get(f"https://api.waqi.info/feed/@{uid}/?token={TOKEN}", timeout=5).json()
#                 if live_res.get('status') == 'ok':
#                     d = live_res['data']
#                     waqi_time_str = d.get('time', {}).get('s', '')
                    
#                     if waqi_time_str:
#                         sensor_time = datetime.strptime(waqi_time_str, "%Y-%m-%d %H:%M:%S")
#                         live_full_ts = sensor_time.strftime("%Y-%m-%d %H:%M:%S")
#                         live_formatted_time = sensor_time.strftime("%I:%M %p")
                        
#                         if len(chart_data) == 0 or chart_data[-1]['time'] != live_formatted_time:
#                             iaqi = d.get('iaqi', {})
#                             pollutants = {
#                                 'PM2.5': iaqi.get('pm25', {}).get('v'),
#                                 'PM10': iaqi.get('pm10', {}).get('v'),
#                                 'NO2': iaqi.get('no2', {}).get('v'),
#                                 'CO': iaqi.get('co', {}).get('v'),
#                                 'SO2': iaqi.get('so2', {}).get('v'),
#                                 'OZONE': iaqi.get('o3', {}).get('v')
#                             }
                            
#                             valid_vals = [v for v in pollutants.values() if v is not None and v > 0]
#                             has_pm = (pollutants['PM2.5'] is not None and pollutants['PM2.5'] > 0) or (pollutants['PM10'] is not None and pollutants['PM10'] > 0)
#                             final_aqi = max(valid_vals) if len(valid_vals) >= 3 and has_pm else (max(valid_vals) if valid_vals else d.get('aqi', 0))

#                             chart_data.append({
#                                 "timestamp": live_full_ts,
#                                 "time": live_formatted_time,
#                                 "AQI": final_aqi,
#                                 "PM2.5": pollutants['PM2.5'] or 0,
#                                 "PM10": pollutants['PM10'] or 0,
#                                 "NO2": pollutants['NO2'] or 0,
#                                 "CO": pollutants['CO'] or 0,
#                                 "SO2": pollutants['SO2'] or 0,
#                                 "OZONE": pollutants['OZONE'] or 0
#                             })
#             except Exception:
#                 pass

#         return jsonify({"status": "success", "records_found": len(chart_data), "data": chart_data})
#     except Exception as e:
#         return jsonify({"status": "error", "message": str(e)}), 500

# if __name__ == '__main__':
#     app.run(debug=True, port=5000)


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
# 1. Hardcoded CPCB Data.gov API (As requested)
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
class StationInfo(db.Model):
    __tablename__ = 'station_info'
    uid = db.Column(db.String, primary_key=True)
    state = db.Column(db.String)
    city = db.Column(db.String)
    station_name = db.Column(db.String)
    last_updated = db.Column(db.DateTime(timezone=True))

class AQIRecord(db.Model):
    __tablename__ = 'aqi_records'
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    uid = db.Column(db.String, db.ForeignKey('station_info.uid'), nullable=False)
    timestamp = db.Column(db.DateTime(timezone=True), nullable=False)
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
    url = f"https://api.data.gov.in/resource/{RESOURCE_ID}?api-key={GOV_API_KEY}&format=json&limit=2000"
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
                
                station = StationInfo.query.get(uid)
                if not station:
                    station = StationInfo(
                        uid=uid, state=state, city=city, station_name=station_name, last_updated=timestamp
                    )
                    db.session.add(station)
                else:
                    if not station.last_updated or timestamp > station.last_updated.replace(tzinfo=timezone.utc):
                        station.last_updated = timestamp
                
                min_val = float(rec.get('min_value')) if rec.get('min_value') and rec.get('min_value') != 'NA' else None
                max_val = float(rec.get('max_value')) if rec.get('max_value') and rec.get('max_value') != 'NA' else None
                avg_val = float(rec.get('avg_value')) if rec.get('avg_value') and rec.get('avg_value') != 'NA' else None
                aqi_val = float(rec.get('aqi')) if rec.get('aqi') and rec.get('aqi') != 'NA' else None

                existing = AQIRecord.query.filter_by(uid=uid, timestamp=timestamp, pollutant_id=pollutant_id).first()
                if not existing:
                    new_record = AQIRecord(
                        uid=uid, timestamp=timestamp, pollutant_id=pollutant_id,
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
    stations = StationInfo.query.all()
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
    station = StationInfo.query.get(uid)
    if not station:
        return jsonify({"error": "Station not found"}), 404
        
    latest_record = AQIRecord.query.filter_by(uid=uid).order_by(AQIRecord.timestamp.desc()).first()
    if not latest_record:
        return jsonify({"error": "No AQI data found for this station"}), 404
        
    recent_records = AQIRecord.query.filter_by(uid=uid, timestamp=latest_record.timestamp).all()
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
        "uid": station.uid,
        "state": station.state,
        "city": station.city,
        "station_name": station.station_name,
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
        # Use the updated google-genai client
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