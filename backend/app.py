# # import os
# # import time
# # from datetime import datetime, timedelta
# # from flask import Flask, jsonify
# # from flask_cors import CORS
# # from flask_sqlalchemy import SQLAlchemy
# # from apscheduler.schedulers.background import BackgroundScheduler
# # import requests
# # import concurrent.futures

# # app = Flask(__name__)
# # CORS(app)

# # TOKEN = "8feccbc6629a9b7af646c94685fcfba8db3f8de2"

# # # --- 1. SUPABASE DATABASE CONFIGURATION ---
# # DB_URL = "postgresql://postgres.nduransphdvdquudtouz:VayuWatch0810@aws-1-ap-south-1.pooler.supabase.com:5432/postgres"
# # app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL', DB_URL)
# # app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# # db = SQLAlchemy(app)

# # # --- 2. THE DATABASE MODEL (Storing IAQI Scores) ---
# # class AirQualityLog(db.Model):
# #     id = db.Column(db.Integer, primary_key=True)
# #     station_uid = db.Column(db.Integer, nullable=False, index=True)
# #     timestamp = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    
# #     # Storing the API's IAQI Scores directly
# #     pm25 = db.Column(db.Float, nullable=True)
# #     pm10 = db.Column(db.Float, nullable=True)
# #     no2 = db.Column(db.Float, nullable=True)
# #     co = db.Column(db.Float, nullable=True)
# #     so2 = db.Column(db.Float, nullable=True)
# #     o3 = db.Column(db.Float, nullable=True)

# # # Generate tables automatically when the app starts
# # with app.app_context():
# #     db.create_all()

# # # --- 3. MAP DATA & MICRO-GRID ---
# # def generate_india_micro_grid():
# #     grid = []
# #     lat = 8.0
# #     while lat < 38.0:
# #         lon = 68.0
# #         while lon < 98.0:
# #             grid.append(f"{lat},{lon},{lat+5.0},{lon+5.0}")
# #             lon += 5.0
# #         lat += 5.0
# #     return grid

# # INDIA_GRID = generate_india_micro_grid()
# # EXCLUSION_LIST = ["pakistan", "bangladesh", "nepal", "sri lanka", "bhutan", "china", "myanmar", "lahore", "dhaka", "kathmandu", "karachi", "islamabad", "colombo", "thailand", "tibet", "lhasa", "nagqu", "ngari sanai"]

# # def fetch_bounds(bounds_string):
# #     try:
# #         response = requests.get(f"https://api.waqi.info/map/bounds/?latlng={bounds_string}&token={TOKEN}", timeout=10)
# #         if response.status_code == 200 and response.json().get('status') == 'ok':
# #             return response.json().get('data', [])
# #     except: pass
# #     return []

# # @app.route('/api/all-stations')
# # def get_all_stations():
# #     raw_stations = []
# #     with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
# #         for res in executor.map(fetch_bounds, INDIA_GRID): raw_stations.extend(res)
            
# #     unique_sites = {}
# #     for item in raw_stations:
# #         uid = item.get('uid')
# #         name = item.get('station', {}).get('name', '')
# #         aqi = item.get('aqi', '-')
# #         if aqi != '-' and not any(b in name.lower() for b in EXCLUSION_LIST) and uid not in unique_sites:
# #             unique_sites[uid] = {"uid": uid, "site_id": name, "lat": item.get('lat'), "lon": item.get('lon'), "current_aqi": int(aqi)}

# #     return jsonify({"status": "success", "data": {"sites": sorted(list(unique_sites.values()), key=lambda x: x['site_id'])}})

# # # --- 4. THE BACKGROUND SCHEDULER (The 15-Minute Slow Drip) ---
# # def fetch_and_save_all_india_data():
# #     with app.app_context():
# #         print("Starting the India data sweep...")
        
# #         raw_stations = []
# #         with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
# #             for res in executor.map(fetch_bounds, INDIA_GRID): 
# #                 raw_stations.extend(res)
                
# #         unique_uids = set()
# #         for item in raw_stations:
# #             uid = item.get('uid')
# #             name = item.get('station', {}).get('name', '')
# #             if uid and not any(b in name.lower() for b in EXCLUSION_LIST):
# #                 unique_uids.add(uid)
                
# #         print(f"Found {len(unique_uids)} stations. Starting the slow trickle into the database...")

# #         for uid in unique_uids:
# #             try:
# #                 res = requests.get(f"https://api.waqi.info/feed/@{uid}/?token={TOKEN}", timeout=10).json()
# #                 if res.get('status') == 'ok':
# #                     d = res['data']
# #                     waqi_time_str = d.get('time', {}).get('s', '')
                    
# #                     if waqi_time_str:
# #                         sensor_time = datetime.strptime(waqi_time_str, "%Y-%m-%d %H:%M:%S")
# #                         existing_log = AirQualityLog.query.filter_by(station_uid=uid, timestamp=sensor_time).first()

# #                         if not existing_log:
# #                             iaqi = d.get('iaqi', {})
# #                             new_log = AirQualityLog(
# #                                 station_uid=uid,
# #                                 timestamp=sensor_time,
# #                                 pm25=iaqi.get('pm25', {}).get('v'),
# #                                 pm10=iaqi.get('pm10', {}).get('v'),
# #                                 co=iaqi.get('co', {}).get('v'),
# #                                 no2=iaqi.get('no2', {}).get('v'),
# #                                 so2=iaqi.get('so2', {}).get('v'),
# #                                 o3=iaqi.get('o3', {}).get('v')
# #                             )
# #                             db.session.add(new_log)
# #                             db.session.commit()
                            
# #             except Exception as e:
# #                 pass 
# #             time.sleep(1.5) 
            
# #         print("Sweep complete! All new data is securely in the database.")

# # scheduler = BackgroundScheduler()
# # scheduler.add_job(
# #     func=fetch_and_save_all_india_data, 
# #     trigger="interval", 
# #     hours=1,
# #     next_run_time=datetime.utcnow() 
# # )
# # scheduler.start()

# # # --- 5. THE DATA RETRIEVAL ROUTES (For your React App) ---
# # @app.route('/api/station/<int:uid>')
# # def get_station_details(uid):
# #     try:
# #         live_res = requests.get(f"https://api.waqi.info/feed/@{uid}/?token={TOKEN}").json()
# #         if live_res.get('status') != 'ok': raise Exception("Live data failed")
        
# #         d = live_res['data']
# #         site_name = d.get('city', {}).get('name', 'Unknown')
        
# #         try:
# #             waqi_time_str = d.get('time', {}).get('s', '')
# #             sensor_time = datetime.strptime(waqi_time_str, "%Y-%m-%d %H:%M:%S")
# #             formatted_time = sensor_time.strftime("%d-%m-%Y %H:%M:%S")
# #         except:
# #             ist_time = datetime.utcnow() + timedelta(hours=5, minutes=30)
# #             formatted_time = ist_time.strftime("%d-%m-%Y %H:%M:%S")

# #         iaqi = d.get('iaqi', {})
# #         pollutants = {}
# #         mapping = {'pm25': 'PM2.5', 'pm10': 'PM10', 'o3': 'OZONE', 'no2': 'NO2', 'so2': 'SO2', 'co': 'CO'}
        
# #         for waqi_key, front_key in mapping.items():
# #             if waqi_key in iaqi:
# #                 pollutants[front_key] = iaqi[waqi_key].get('v', 0)

# #         valid_pollutants = {k: v for k, v in pollutants.items() if v > 0}
# #         has_pm = "PM2.5" in valid_pollutants or "PM10" in valid_pollutants
        
# #         final_aqi = 0
# #         if len(valid_pollutants) >= 3 and has_pm:
# #             final_aqi = max(valid_pollutants.values())
# #         else:
# #             final_aqi = d.get('aqi', 0)

# #         return jsonify({
# #             "status": "success",
# #             "data": {
# #                 "site_id": site_name,
# #                 "current_aqi": final_aqi,
# #                 "last_update": formatted_time,
# #                 "pollutants": pollutants if pollutants else {"PM2.5": final_aqi}
# #             }
# #         })

# #     except Exception as e:
# #         return jsonify({"status": "error", "message": str(e)}), 500

# # @app.route('/api/station/<int:uid>/history')
# # def get_station_history(uid):
# #     try:
# #         twenty_four_hours_ago = datetime.utcnow() - timedelta(hours=24)
        
# #         history = AirQualityLog.query.filter(
# #             AirQualityLog.station_uid == uid,
# #             AirQualityLog.timestamp >= twenty_four_hours_ago
# #         ).order_by(AirQualityLog.timestamp.asc()).all()
        
# #         chart_data = []
# #         for log in history:
# #             valid_pollutants = {
# #                 'PM2.5': log.pm25, 'PM10': log.pm10, 'NO2': log.no2, 
# #                 'CO': log.co, 'SO2': log.so2, 'O3': log.o3
# #             }
# #             valid_vals = [v for v in valid_pollutants.values() if v is not None and v > 0]
# #             has_pm = (log.pm25 is not None and log.pm25 > 0) or (log.pm10 is not None and log.pm10 > 0)
# #             final_aqi = max(valid_vals) if len(valid_vals) >= 3 and has_pm else (max(valid_vals) if valid_vals else 0)

# #             chart_data.append({
# #                 "time": log.timestamp.strftime("%H:%M"),
# #                 "AQI": final_aqi,
# #                 "PM2.5": log.pm25 or 0,
# #                 "PM10": log.pm10 or 0,
# #                 "NO2": log.no2 or 0,
# #                 "CO": log.co or 0,
# #                 "SO2": log.so2 or 0,
# #                 "OZONE": log.o3 or 0 
# #             })
            
# #         return jsonify({
# #             "status": "success", 
# #             "records_found": len(chart_data),
# #             "data": chart_data
# #         })

# #     except Exception as e:
# #         return jsonify({"status": "error", "message": str(e)}), 500

# # if __name__ == '__main__':
# #     app.run(debug=True, port=5000)





# import os
# import time
# import random  # <-- Imported for the dummy data generator
# from datetime import datetime, timedelta
# from flask import Flask, jsonify, request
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

# # --- 2. THE DATABASE MODEL ---
# class AirQualityLog(db.Model):
#     id = db.Column(db.Integer, primary_key=True)
#     station_uid = db.Column(db.Integer, nullable=False, index=True)
#     timestamp = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    
#     # Original WAQI Columns
#     pm25 = db.Column(db.Float, nullable=True)
#     pm10 = db.Column(db.Float, nullable=True)
#     no2 = db.Column(db.Float, nullable=True)
#     co = db.Column(db.Float, nullable=True)
#     so2 = db.Column(db.Float, nullable=True)
#     o3 = db.Column(db.Float, nullable=True)

#     # NEW: Dedicated Custom Hardware Columns
#     temperature = db.Column(db.Float, nullable=True)
#     humidity = db.Column(db.Float, nullable=True)
#     gas_raw = db.Column(db.Float, nullable=True)

# with app.app_context():
#     db.create_all()

# # --- 3. CUSTOM HARDWARE REGISTRY (In-Memory) ---
# ACTIVE_CUSTOM_NODES = {}

# # --- 4. CUSTOM ESP8266 INGESTION ROUTE ---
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

#         # Save REAL hardware data to the new columns, 
#         # and FAKE data to the WAQI columns for frontend testing.
#         new_log = AirQualityLog(
#             station_uid=device_uid,
#             timestamp=datetime.utcnow(),
            
#             # Real Hardware Data
#             temperature=data.get('temperature'),
#             humidity=data.get('humidity'),
#             gas_raw=data.get('gas_raw'),
            
#             # Fake Dummy Data for WAQI UI Testing
#             pm25=round(random.uniform(20.0, 80.0), 1),
#             pm10=round(random.uniform(40.0, 110.0), 1),
#             no2=round(random.uniform(10.0, 35.0), 1),
#             co=round(random.uniform(2.0, 15.0), 1),
#             so2=round(random.uniform(5.0, 25.0), 1),
#             o3=round(random.uniform(15.0, 50.0), 1)
#         )
#         db.session.add(new_log)
#         db.session.commit()
        
#         return jsonify({"status": "success", "message": f"Data saved for {device_uid}!"}), 201

#     except Exception as e:
#         return jsonify({"status": "error", "message": str(e)}), 500

# # --- 5. MAP DATA & MICRO-GRID ---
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

#     for node_uid, node_data in ACTIVE_CUSTOM_NODES.items():
#         unique_sites[node_uid] = node_data

#     return jsonify({"status": "success", "data": {"sites": sorted(list(unique_sites.values()), key=lambda x: x['site_id'])}})

# # --- 6. THE BACKGROUND SCHEDULER ---
# def fetch_and_save_all_india_data():
#     with app.app_context():
#         print("Starting the India data sweep...")
        
#         raw_stations = []
#         with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
#             for res in executor.map(fetch_bounds, INDIA_GRID): 
#                 raw_stations.extend(res)
                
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
# scheduler.add_job(
#     func=fetch_and_save_all_india_data, 
#     trigger="interval", 
#     hours=1,
#     next_run_time=datetime.utcnow() 
# )
# scheduler.start()

# # --- 7. THE DATA RETRIEVAL ROUTES ---
# @app.route('/api/station/<int:uid>')
# def get_station_details(uid):
#     try:
#         # INTERCEPT CUSTOM SENSORS (Returns Real + Fake Data)
#         if uid >= 90000 and uid in ACTIVE_CUSTOM_NODES:
#             latest_log = AirQualityLog.query.filter_by(station_uid=uid).order_by(AirQualityLog.timestamp.desc()).first()
#             return jsonify({
#                 "status": "success",
#                 "data": {
#                     "site_id": ACTIVE_CUSTOM_NODES[uid]['site_id'],
#                     "current_aqi": ACTIVE_CUSTOM_NODES[uid]['current_aqi'],
#                     "last_update": latest_log.timestamp.strftime("%d-%m-%Y %H:%M:%S") if latest_log else "Just now",
#                     "pollutants": {
#                         "TEMPERATURE": latest_log.temperature if latest_log else 0,
#                         "HUMIDITY": latest_log.humidity if latest_log else 0,
#                         "GAS_RAW": latest_log.gas_raw if latest_log else 0,
#                         "PM2.5": latest_log.pm25 if latest_log else 0,
#                         "PM10": latest_log.pm10 if latest_log else 0,
#                         "NO2": latest_log.no2 if latest_log else 0,
#                         "CO": latest_log.co if latest_log else 0,
#                         "SO2": latest_log.so2 if latest_log else 0,
#                         "OZONE": latest_log.o3 if latest_log else 0
#                     }
#                 }
#             })

#         # STANDARD WAQI FETCH
#         live_res = requests.get(f"https://api.waqi.info/feed/@{uid}/?token={TOKEN}").json()
#         if live_res.get('status') != 'ok': raise Exception("Live data failed")
        
#         d = live_res['data']
#         site_name = d.get('city', {}).get('name', 'Unknown')
        
#         try:
#             waqi_time_str = d.get('time', {}).get('s', '')
#             sensor_time = datetime.strptime(waqi_time_str, "%Y-%m-%d %H:%M:%S")
#             formatted_time = sensor_time.strftime("%d-%m-%Y %H:%M:%S")
#         except:
#             ist_time = datetime.utcnow() + timedelta(hours=5, minutes=30)
#             formatted_time = ist_time.strftime("%d-%m-%Y %H:%M:%S")

#         iaqi = d.get('iaqi', {})
#         pollutants = {}
#         mapping = {'pm25': 'PM2.5', 'pm10': 'PM10', 'o3': 'OZONE', 'no2': 'NO2', 'so2': 'SO2', 'co': 'CO'}
        
#         for waqi_key, front_key in mapping.items():
#             if waqi_key in iaqi:
#                 pollutants[front_key] = iaqi[waqi_key].get('v', 0)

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
#         twenty_four_hours_ago = datetime.utcnow() - timedelta(hours=24)
        
#         history = AirQualityLog.query.filter(
#             AirQualityLog.station_uid == uid,
#             AirQualityLog.timestamp >= twenty_four_hours_ago
#         ).order_by(AirQualityLog.timestamp.asc()).all()
        
#         chart_data = []
#         is_custom = uid >= 90000

#         for log in history:
#             if is_custom:
#                 chart_data.append({
#                     "time": log.timestamp.strftime("%H:%M"),
#                     "AQI": log.pm25 or 50, # Fake AQI driver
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
#                     "time": log.timestamp.strftime("%H:%M"),
#                     "AQI": final_aqi,
#                     "PM2.5": log.pm25 or 0,
#                     "PM10": log.pm10 or 0,
#                     "NO2": log.no2 or 0,
#                     "CO": log.co or 0,
#                     "SO2": log.so2 or 0,
#                     "OZONE": log.o3 or 0 
#                 })
            
#         return jsonify({
#             "status": "success", 
#             "records_found": len(chart_data),
#             "data": chart_data
#         })

#     except Exception as e:
#         return jsonify({"status": "error", "message": str(e)}), 500

# if __name__ == '__main__':
#     app.run(debug=True, port=5000)













import os
import time
from datetime import datetime, timedelta
from flask import Flask, jsonify, request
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

# --- 2. THE DATABASE MODEL ---
class AirQualityLog(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    station_uid = db.Column(db.Integer, nullable=False, index=True)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    
    # Original WAQI Columns
    pm25 = db.Column(db.Float, nullable=True)
    pm10 = db.Column(db.Float, nullable=True)
    no2 = db.Column(db.Float, nullable=True)
    co = db.Column(db.Float, nullable=True)
    so2 = db.Column(db.Float, nullable=True)
    o3 = db.Column(db.Float, nullable=True)

    # NEW: Dedicated Custom Hardware Columns
    temperature = db.Column(db.Float, nullable=True)
    humidity = db.Column(db.Float, nullable=True)
    gas_raw = db.Column(db.Float, nullable=True)

with app.app_context():
    db.create_all()

# --- 3. CUSTOM HARDWARE REGISTRY (In-Memory) ---
ACTIVE_CUSTOM_NODES = {}

# --- 4. CUSTOM ESP8266 INGESTION ROUTE ---
@app.route('/api/custom-sensor', methods=['POST'])
def receive_custom_sensor_data():
    try:
        data = request.get_json()
        device_uid = data.get('uid')
        
        if not device_uid:
            return jsonify({"status": "error", "message": "Missing UID"}), 400
            
        ACTIVE_CUSTOM_NODES[device_uid] = {
            "uid": device_uid,
            "site_id": data.get('name', f"Custom Node {device_uid}"),
            "lat": data.get('lat', 20.0),
            "lon": data.get('lon', 78.0),
            "current_aqi": int(data.get('gas_raw', 50) / 10) 
        }

        # Save everything EXACTLY as the ESP8266 sent it
        new_log = AirQualityLog(
            station_uid=device_uid,
            timestamp=datetime.utcnow(),
            
            # Real Hardware Data
            temperature=data.get('temperature'),
            humidity=data.get('humidity'),
            gas_raw=data.get('gas_raw'),
            
            # Fake Dummy Data (Now coming directly from the hardware payload)
            pm25=data.get('pm25'),
            pm10=data.get('pm10'),
            no2=data.get('no2'),
            co=data.get('co'),
            so2=data.get('so2'),
            o3=data.get('o3')
        )
        db.session.add(new_log)
        db.session.commit()
        
        return jsonify({"status": "success", "message": f"Data saved for {device_uid}!"}), 201

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

# --- 5. MAP DATA & MICRO-GRID ---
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
EXCLUSION_LIST = ["pakistan", "bangladesh", "nepal", "sri lanka", "bhutan", "china", "myanmar", "lahore", "dhaka", "kathmandu", "karachi", "islamabad", "colombo", "thailand", "tibet", "lhasa", "nagqu", "ngari sanai"]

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

    for node_uid, node_data in ACTIVE_CUSTOM_NODES.items():
        unique_sites[node_uid] = node_data

    return jsonify({"status": "success", "data": {"sites": sorted(list(unique_sites.values()), key=lambda x: x['site_id'])}})

# --- 6. THE BACKGROUND SCHEDULER ---
def fetch_and_save_all_india_data():
    with app.app_context():
        print("Starting the India data sweep...")
        
        raw_stations = []
        with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
            for res in executor.map(fetch_bounds, INDIA_GRID): 
                raw_stations.extend(res)
                
        unique_uids = set()
        for item in raw_stations:
            uid = item.get('uid')
            name = item.get('station', {}).get('name', '')
            if uid and not any(b in name.lower() for b in EXCLUSION_LIST):
                unique_uids.add(uid)
                
        for uid in unique_uids:
            try:
                res = requests.get(f"https://api.waqi.info/feed/@{uid}/?token={TOKEN}", timeout=10).json()
                if res.get('status') == 'ok':
                    d = res['data']
                    waqi_time_str = d.get('time', {}).get('s', '')
                    
                    if waqi_time_str:
                        sensor_time = datetime.strptime(waqi_time_str, "%Y-%m-%d %H:%M:%S")
                        existing_log = AirQualityLog.query.filter_by(station_uid=uid, timestamp=sensor_time).first()

                        if not existing_log:
                            iaqi = d.get('iaqi', {})
                            new_log = AirQualityLog(
                                station_uid=uid,
                                timestamp=sensor_time,
                                pm25=iaqi.get('pm25', {}).get('v'),
                                pm10=iaqi.get('pm10', {}).get('v'),
                                co=iaqi.get('co', {}).get('v'),
                                no2=iaqi.get('no2', {}).get('v'),
                                so2=iaqi.get('so2', {}).get('v'),
                                o3=iaqi.get('o3', {}).get('v')
                            )
                            db.session.add(new_log)
                            db.session.commit()
                            
            except Exception as e:
                pass 
            time.sleep(1.5) 

scheduler = BackgroundScheduler()
scheduler.add_job(
    func=fetch_and_save_all_india_data, 
    trigger="interval", 
    hours=1,
    next_run_time=datetime.utcnow() 
)
scheduler.start()

# --- 7. THE DATA RETRIEVAL ROUTES ---
@app.route('/api/station/<int:uid>')
def get_station_details(uid):
    try:
        # INTERCEPT CUSTOM SENSORS (Returns Real + Fake Data)
        if uid >= 90000 and uid in ACTIVE_CUSTOM_NODES:
            latest_log = AirQualityLog.query.filter_by(station_uid=uid).order_by(AirQualityLog.timestamp.desc()).first()
            
            # Convert UTC database time to IST (+5:30)
            formatted_ist_time = "Just now"
            if latest_log:
                ist_time = latest_log.timestamp + timedelta(hours=5, minutes=30)
                formatted_ist_time = ist_time.strftime("%d-%m-%Y %H:%M:%S")

            return jsonify({
                "status": "success",
                "data": {
                    "site_id": ACTIVE_CUSTOM_NODES[uid]['site_id'],
                    "current_aqi": ACTIVE_CUSTOM_NODES[uid]['current_aqi'],
                    "last_update": formatted_ist_time,
                    "pollutants": {
                        "TEMPERATURE": latest_log.temperature if latest_log else 0,
                        "HUMIDITY": latest_log.humidity if latest_log else 0,
                        "GAS_RAW": latest_log.gas_raw if latest_log else 0,
                        "PM2.5": latest_log.pm25 if latest_log else 0,
                        "PM10": latest_log.pm10 if latest_log else 0,
                        "NO2": latest_log.no2 if latest_log else 0,
                        "CO": latest_log.co if latest_log else 0,
                        "SO2": latest_log.so2 if latest_log else 0,
                        "OZONE": latest_log.o3 if latest_log else 0
                    }
                }
            })

        # STANDARD WAQI FETCH
        live_res = requests.get(f"https://api.waqi.info/feed/@{uid}/?token={TOKEN}").json()
        if live_res.get('status') != 'ok': raise Exception("Live data failed")
        
        d = live_res['data']
        site_name = d.get('city', {}).get('name', 'Unknown')
        
        try:
            waqi_time_str = d.get('time', {}).get('s', '')
            sensor_time = datetime.strptime(waqi_time_str, "%Y-%m-%d %H:%M:%S")
            formatted_time = sensor_time.strftime("%d-%m-%Y %H:%M:%S")
        except:
            ist_time = datetime.utcnow() + timedelta(hours=5, minutes=30)
            formatted_time = ist_time.strftime("%d-%m-%Y %H:%M:%S")

        iaqi = d.get('iaqi', {})
        pollutants = {}
        mapping = {'pm25': 'PM2.5', 'pm10': 'PM10', 'o3': 'OZONE', 'no2': 'NO2', 'so2': 'SO2', 'co': 'CO'}
        
        for waqi_key, front_key in mapping.items():
            if waqi_key in iaqi:
                pollutants[front_key] = iaqi[waqi_key].get('v', 0)

        valid_pollutants = {k: v for k, v in pollutants.items() if v > 0}
        has_pm = "PM2.5" in valid_pollutants or "PM10" in valid_pollutants
        final_aqi = max(valid_pollutants.values()) if len(valid_pollutants) >= 3 and has_pm else d.get('aqi', 0)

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

@app.route('/api/station/<int:uid>/history')
def get_station_history(uid):
    try:
        twenty_four_hours_ago = datetime.utcnow() - timedelta(hours=24)
        
        history = AirQualityLog.query.filter(
            AirQualityLog.station_uid == uid,
            AirQualityLog.timestamp >= twenty_four_hours_ago
        ).order_by(AirQualityLog.timestamp.asc()).all()
        
        chart_data = []
        is_custom = uid >= 90000

        for log in history:
            # Convert UTC database time to IST (+5:30) for the charts
            ist_log_time = log.timestamp + timedelta(hours=5, minutes=30)
            formatted_chart_time = ist_log_time.strftime("%H:%M")

            if is_custom:
                chart_data.append({
                    "time": formatted_chart_time,
                    "AQI": log.pm25 or 50, # Fake AQI driver
                    "TEMPERATURE": log.temperature or 0,
                    "HUMIDITY": log.humidity or 0,
                    "GAS_RAW": log.gas_raw or 0,
                    "PM2.5": log.pm25 or 0,
                    "PM10": log.pm10 or 0,
                    "NO2": log.no2 or 0,
                    "CO": log.co or 0,
                    "SO2": log.so2 or 0,
                    "OZONE": log.o3 or 0 
                })
            else:
                valid_pollutants = {
                    'PM2.5': log.pm25, 'PM10': log.pm10, 'NO2': log.no2, 
                    'CO': log.co, 'SO2': log.so2, 'O3': log.o3
                }
                valid_vals = [v for v in valid_pollutants.values() if v is not None and v > 0]
                has_pm = (log.pm25 is not None and log.pm25 > 0) or (log.pm10 is not None and log.pm10 > 0)
                final_aqi = max(valid_vals) if len(valid_vals) >= 3 and has_pm else (max(valid_vals) if valid_vals else 0)

                chart_data.append({
                    "time": formatted_chart_time,
                    "AQI": final_aqi,
                    "PM2.5": log.pm25 or 0,
                    "PM10": log.pm10 or 0,
                    "NO2": log.no2 or 0,
                    "CO": log.co or 0,
                    "SO2": log.so2 or 0,
                    "OZONE": log.o3 or 0 
                })
            
        return jsonify({
            "status": "success", 
            "records_found": len(chart_data),
            "data": chart_data
        })

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)