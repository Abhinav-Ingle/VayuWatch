# import os
# from datetime import datetime, timedelta
# from flask import Flask, jsonify
# from flask_cors import CORS
# from flask_sqlalchemy import SQLAlchemy
# from apscheduler.schedulers.background import BackgroundScheduler
# import requests
# import concurrent.futures

# app = Flask(__name__)
# CORS(app)

# TOKEN = "8feccbc6629a9b7af646c94685fcfba8db3f8de2"

# # --- 1. SUPABASE DATABASE CONFIGURATION ---
# DB_URL = "postgresql://postgres.nduransphdvdquudtouz:VayuWatch0810@aws-1-ap-south-1.pooler.supabase.com:5432/postgres"
# app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL', DB_URL)
# app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# db = SQLAlchemy(app)

# # --- 2. THE DATABASE MODEL (Storing IAQI Scores) ---
# class AirQualityLog(db.Model):
#     id = db.Column(db.Integer, primary_key=True)
#     station_uid = db.Column(db.Integer, nullable=False, index=True)
#     timestamp = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    
#     # Storing the API's IAQI Scores directly
#     pm25 = db.Column(db.Float, nullable=True)
#     pm10 = db.Column(db.Float, nullable=True)
#     no2 = db.Column(db.Float, nullable=True)
#     co = db.Column(db.Float, nullable=True)
#     so2 = db.Column(db.Float, nullable=True)
#     o3 = db.Column(db.Float, nullable=True)

# # Generate tables automatically when the app starts
# with app.app_context():
#     db.create_all()

# # --- 3. MAP DATA & MICRO-GRID ---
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
# EXCLUSION_LIST = ["pakistan", "bangladesh", "nepal", "sri lanka", "bhutan", "china", "myanmar", "lahore", "dhaka", "kathmandu", "karachi", "islamabad", "colombo"]

# def fetch_bounds(bounds_string):
#     try:
#         response = requests.get(f"https://api.waqi.info/map/bounds/?latlng={bounds_string}&token={TOKEN}", timeout=10)
#         if response.status_code == 200 and response.json().get('status') == 'ok':
#             return response.json().get('data', [])
#     except: pass
#     return []

# @app.route('/api/all-stations')
# def get_all_stations():
#     raw_stations = []
#     with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
#         for res in executor.map(fetch_bounds, INDIA_GRID): raw_stations.extend(res)
            
#     unique_sites = {}
#     for item in raw_stations:
#         uid = item.get('uid')
#         name = item.get('station', {}).get('name', '')
#         aqi = item.get('aqi', '-')
#         if aqi != '-' and not any(b in name.lower() for b in EXCLUSION_LIST) and uid not in unique_sites:
#             unique_sites[uid] = {"uid": uid, "site_id": name, "lat": item.get('lat'), "lon": item.get('lon'), "current_aqi": int(aqi)}

#     return jsonify({"status": "success", "data": {"sites": sorted(list(unique_sites.values()), key=lambda x: x['site_id'])}})

# # --- 4. THE BACKGROUND SCHEDULER (Saves data every hour) ---
# def fetch_and_save_hourly_data():
#     with app.app_context():
#         # Add the UIDs of the specific stations you want to track historically
#         TARGET_UIDS = [7023, 11270, 11292] 
        
#         for uid in TARGET_UIDS:
#             try:
#                 res = requests.get(f"https://api.waqi.info/feed/@{uid}/?token={TOKEN}").json()
#                 if res.get('status') == 'ok':
#                     iaqi = res['data'].get('iaqi', {})
                    
#                     # Extract IAQI scores directly
#                     score_pm25 = iaqi.get('pm25', {}).get('v')
#                     score_pm10 = iaqi.get('pm10', {}).get('v')
#                     score_co = iaqi.get('co', {}).get('v') 
#                     score_no2 = iaqi.get('no2', {}).get('v')
#                     score_so2 = iaqi.get('so2', {}).get('v')
#                     score_o3 = iaqi.get('o3', {}).get('v')
                    
#                     # Save straight to Supabase
#                     new_log = AirQualityLog(
#                         station_uid=uid, pm25=score_pm25, pm10=score_pm10, 
#                         co=score_co, no2=score_no2, so2=score_so2, o3=score_o3
#                     )
#                     db.session.add(new_log)
#                     db.session.commit()
#             except Exception as e:
#                 print(f"Error saving data for {uid}: {e}")

# # Start the background clock
# scheduler = BackgroundScheduler()
# scheduler.add_job(func=fetch_and_save_hourly_data, trigger="interval", hours=1)
# scheduler.start()

# # --- 5. THE DATA RETRIEVAL ROUTE ---
# @app.route('/api/station/<int:uid>')
# def get_station_details(uid):
#     try:
#         # 1. Grab the live data
#         live_res = requests.get(f"https://api.waqi.info/feed/@{uid}/?token={TOKEN}").json()
#         if live_res.get('status') != 'ok': raise Exception("Live data failed")
        
#         d = live_res['data']
#         site_name = d.get('city', {}).get('name', 'Unknown')
        
#         # --- THE TRUE SENSOR TIME FIX ---
#         try:
#             # Grab the physical hardware time string (e.g., "2026-05-09 18:00:00")
#             waqi_time_str = d.get('time', {}).get('s', '')
#             # Parse it into a Python datetime object
#             sensor_time = datetime.strptime(waqi_time_str, "%Y-%m-%d %H:%M:%S")
#             # Reformat it exactly to match the React frontend parser ("DD-MM-YYYY HH:MM:SS")
#             formatted_time = sensor_time.strftime("%d-%m-%Y %H:%M:%S")
#         except:
#             # Safe Fallback: If WAQI is missing the time, calculate current IST
#             ist_time = datetime.utcnow() + timedelta(hours=5, minutes=30)
#             formatted_time = ist_time.strftime("%d-%m-%Y %H:%M:%S")
#         # ----------------------------------

#         # 2. Extract current IAQI scores directly from the API
#         iaqi = d.get('iaqi', {})
#         pollutants = {}
#         mapping = {'pm25': 'PM2.5', 'pm10': 'PM10', 'o3': 'OZONE', 'no2': 'NO2', 'so2': 'SO2', 'co': 'CO'}
        
#         for waqi_key, front_key in mapping.items():
#             if waqi_key in iaqi:
#                 pollutants[front_key] = iaqi[waqi_key].get('v', 0)

#         # 3. Apply the Official Rules (Minimum 3 Pollutants, One must be PM)
#         valid_pollutants = {k: v for k, v in pollutants.items() if v > 0}
#         has_pm = "PM2.5" in valid_pollutants or "PM10" in valid_pollutants
        
#         final_aqi = 0
#         if len(valid_pollutants) >= 3 and has_pm:
#             # The Maximum Operator Rule
#             final_aqi = max(valid_pollutants.values())
#         else:
#             # Fallback if the station is missing data
#             final_aqi = d.get('aqi', 0)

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

# if __name__ == '__main__':
#     app.run(debug=True, port=5000)








import os
from datetime import datetime, timedelta
from flask import Flask, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from apscheduler.schedulers.background import BackgroundScheduler
import requests
import concurrent.futures

app = Flask(__name__)
CORS(app)

TOKEN = "8feccbc6629a9b7af646c94685fcfba8db3f8de2"

# --- 1. SUPABASE DATABASE CONFIGURATION ---
DB_URL = "postgresql://postgres.nduransphdvdquudtouz:VayuWatch0810@aws-1-ap-south-1.pooler.supabase.com:5432/postgres"
app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL', DB_URL)
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# --- 2. THE DATABASE MODEL (Storing IAQI Scores) ---
class AirQualityLog(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    station_uid = db.Column(db.Integer, nullable=False, index=True)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    
    # Storing the API's IAQI Scores directly
    pm25 = db.Column(db.Float, nullable=True)
    pm10 = db.Column(db.Float, nullable=True)
    no2 = db.Column(db.Float, nullable=True)
    co = db.Column(db.Float, nullable=True)
    so2 = db.Column(db.Float, nullable=True)
    o3 = db.Column(db.Float, nullable=True)

# Generate tables automatically when the app starts
with app.app_context():
    db.create_all()

# --- 3. MAP DATA & MICRO-GRID ---
def generate_india_micro_grid():
    grid = []
    lat = 8.0
    while lat < 38.0:
        lon = 68.0
        while lon < 98.0:
            grid.append(f"{lat},{lon},{lat+5.0},{lon+5.0}")
            lon += 5.0
        lat += 5.0
    return grid

INDIA_GRID = generate_india_micro_grid()
EXCLUSION_LIST = ["pakistan", "bangladesh", "nepal", "sri lanka", "bhutan", "china", "myanmar", "lahore", "dhaka", "kathmandu", "karachi", "islamabad", "colombo"]

def fetch_bounds(bounds_string):
    try:
        response = requests.get(f"https://api.waqi.info/map/bounds/?latlng={bounds_string}&token={TOKEN}", timeout=10)
        if response.status_code == 200 and response.json().get('status') == 'ok':
            return response.json().get('data', [])
    except: pass
    return []

@app.route('/api/all-stations')
def get_all_stations():
    raw_stations = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
        for res in executor.map(fetch_bounds, INDIA_GRID): raw_stations.extend(res)
            
    unique_sites = {}
    for item in raw_stations:
        uid = item.get('uid')
        name = item.get('station', {}).get('name', '')
        aqi = item.get('aqi', '-')
        if aqi != '-' and not any(b in name.lower() for b in EXCLUSION_LIST) and uid not in unique_sites:
            unique_sites[uid] = {"uid": uid, "site_id": name, "lat": item.get('lat'), "lon": item.get('lon'), "current_aqi": int(aqi)}

    return jsonify({"status": "success", "data": {"sites": sorted(list(unique_sites.values()), key=lambda x: x['site_id'])}})

# --- 4. THE BACKGROUND SCHEDULER (Smart Polling) ---
def fetch_and_save_smart_data():
    with app.app_context():
        TARGET_UIDS = [7023, 11270, 11292] 
        
        for uid in TARGET_UIDS:
            try:
                res = requests.get(f"https://api.waqi.info/feed/@{uid}/?token={TOKEN}").json()
                if res.get('status') == 'ok':
                    d = res['data']
                    
                    # 1. Grab the True Sensor Time
                    waqi_time_str = d.get('time', {}).get('s', '')
                    if not waqi_time_str:
                        continue # Skip if WAQI didn't provide a valid time
                        
                    sensor_time = datetime.strptime(waqi_time_str, "%Y-%m-%d %H:%M:%S")

                    # 2. Check Supabase: Do we already have this exact reading?
                    existing_log = AirQualityLog.query.filter_by(
                        station_uid=uid, 
                        timestamp=sensor_time
                    ).first()

                    if not existing_log:
                        # 3. It is completely new data! Save it.
                        iaqi = d.get('iaqi', {})
                        new_log = AirQualityLog(
                            station_uid=uid,
                            timestamp=sensor_time, # Explicitly saving the physical sensor's time
                            pm25=iaqi.get('pm25', {}).get('v'),
                            pm10=iaqi.get('pm10', {}).get('v'),
                            co=iaqi.get('co', {}).get('v'),
                            no2=iaqi.get('no2', {}).get('v'),
                            so2=iaqi.get('so2', {}).get('v'),
                            o3=iaqi.get('o3', {}).get('v')
                        )
                        db.session.add(new_log)
                        db.session.commit()
                        print(f"SUCCESS: New data saved for station {uid} at {sensor_time}")
                    else:
                        # Data already exists. Do nothing to prevent duplicates.
                        print(f"SKIPPED: Duplicate data avoided for station {uid} at {sensor_time}")
                        
            except Exception as e:
                print(f"Error saving data for {uid}: {e}")

# Start the background clock (Now runs every 15 minutes)
scheduler = BackgroundScheduler()
scheduler.add_job(func=fetch_and_save_smart_data, trigger="interval", minutes=15)
scheduler.start()

# --- 5. THE DATA RETRIEVAL ROUTE ---
@app.route('/api/station/<int:uid>')
def get_station_details(uid):
    try:
        # 1. Grab the live data
        live_res = requests.get(f"https://api.waqi.info/feed/@{uid}/?token={TOKEN}").json()
        if live_res.get('status') != 'ok': raise Exception("Live data failed")
        
        d = live_res['data']
        site_name = d.get('city', {}).get('name', 'Unknown')
        
        # --- THE TRUE SENSOR TIME FIX ---
        try:
            # Grab the physical hardware time string (e.g., "2026-05-09 18:00:00")
            waqi_time_str = d.get('time', {}).get('s', '')
            # Parse it into a Python datetime object
            sensor_time = datetime.strptime(waqi_time_str, "%Y-%m-%d %H:%M:%S")
            # Reformat it exactly to match the React frontend parser ("DD-MM-YYYY HH:MM:SS")
            formatted_time = sensor_time.strftime("%d-%m-%Y %H:%M:%S")
        except:
            # Safe Fallback: If WAQI is missing the time, calculate current IST
            ist_time = datetime.utcnow() + timedelta(hours=5, minutes=30)
            formatted_time = ist_time.strftime("%d-%m-%Y %H:%M:%S")
        # ----------------------------------

        # 2. Extract current IAQI scores directly from the API
        iaqi = d.get('iaqi', {})
        pollutants = {}
        mapping = {'pm25': 'PM2.5', 'pm10': 'PM10', 'o3': 'OZONE', 'no2': 'NO2', 'so2': 'SO2', 'co': 'CO'}
        
        for waqi_key, front_key in mapping.items():
            if waqi_key in iaqi:
                pollutants[front_key] = iaqi[waqi_key].get('v', 0)

        # 3. Apply the Official Rules (Minimum 3 Pollutants, One must be PM)
        valid_pollutants = {k: v for k, v in pollutants.items() if v > 0}
        has_pm = "PM2.5" in valid_pollutants or "PM10" in valid_pollutants
        
        final_aqi = 0
        if len(valid_pollutants) >= 3 and has_pm:
            # The Maximum Operator Rule
            final_aqi = max(valid_pollutants.values())
        else:
            # Fallback if the station is missing data
            final_aqi = d.get('aqi', 0)

        return jsonify({
            "status": "success",
            "data": {
                "site_id": site_name,
                "current_aqi": final_aqi,
                "last_update": formatted_time,
                "pollutants": pollutants if pollutants else {"PM2.5": final_aqi}
            }
        })

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)