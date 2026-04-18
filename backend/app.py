# from flask import Flask, jsonify
# from flask_cors import CORS
# import requests

# app = Flask(__name__)
# CORS(app)

# API_KEY = "579b464db66ec23bdd00000179dd0ecf043547fb6bc4913e452d104a"
# API_URL = "https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69"

# @app.route('/api/current-air-data')
# def get_air_data():
#     try:
#         params = {
#             'api-key': API_KEY,
#             'format': 'json',
#             'limit': 2000
#         }
        
#         response = requests.get(API_URL, params=params)
#         response.raise_for_status() 
#         api_data = response.json()
#         records = api_data.get('records', [])
        
#         # --- SAFETY NET: IF API IS EMPTY ---
#         if len(records) == 0:
#             return jsonify({
#                 "status": "success",
#                 "data": { 
#                     "sites": [
#                         {
#                             "site_id": "Ahmedabad - SAC ISRO (Test Data)",
#                             "lat": 23.0225, "lon": 72.5714,
#                             "current_aqi": 142,
#                             "last_update": "15-04-2026 17:30:00",
#                             "pollutants": { "PM2.5": 55, "PM10": 110, "OZONE": 45, "NO2": 30, "CO": 1.2 }
#                         },
#                         {
#                             "site_id": "Delhi - RK Puram (Test Data)",
#                             "lat": 28.5660, "lon": 77.1767,
#                             "current_aqi": 310,
#                             "last_update": "15-04-2026 18:15:00",
#                             "pollutants": { "PM2.5": 210, "PM10": 380, "OZONE": 60, "NO2": 85, "SO2": 90 }
#                         }
#                     ] 
#                 }
#             })

#         sites_dict = {}
#         for record in records:
#             station = record.get('station', 'Unknown Station')
#             pollutant = record.get('pollutant_id', 'Unknown')
#             # Extract the unique timestamp for THIS specific station
#             station_time = record.get('last_update', 'Unknown Time') 
            
#             try:
#                 avg_value = float(record.get('avg_value', 0))
#             except (ValueError, TypeError):
#                 avg_value = 0 

#             try:
#                 lat, lon = float(record.get('latitude', 20.59)), float(record.get('longitude', 78.96))
#             except (ValueError, TypeError):
#                 lat, lon = 20.59, 78.96

#             if station not in sites_dict:
#                 sites_dict[station] = {
#                     "site_id": station, "lat": lat, "lon": lon,
#                     "current_aqi": 0, "pollutants": {},
#                     "last_update": station_time 
#                 }
            
#             # Standardize names for the frontend
#             if pollutant and pollutant not in ["NA", "Unknown"]:
#                 clean_pollutant = pollutant.upper()
#                 sites_dict[station]["pollutants"][clean_pollutant] = avg_value
                
#             if avg_value > sites_dict[station]["current_aqi"]:
#                 sites_dict[station]["current_aqi"] = int(avg_value)
                
#         return jsonify({ 
#             "status": "success", 
#             "data": { "sites": list(sites_dict.values()) } 
#         })

#     except Exception as e:
#         return jsonify({"status": "error", "message": str(e)}), 500

# if __name__ == '__main__':
#     app.run(debug=True, port=5000)
    
    
    
    
    
    
    
from flask import Flask, jsonify
from flask_cors import CORS
import requests

app = Flask(__name__)
CORS(app)

API_KEY = "579b464db66ec23bdd00000179dd0ecf043547fb6bc4913e452d104a"
API_URL = "https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69"

@app.route('/api/current-air-data')
def get_air_data():
    try:
        params = {
            'api-key': API_KEY,
            'format': 'json',
            'limit': 2000
        }
        
        response = requests.get(API_URL, params=params)
        response.raise_for_status() 
        api_data = response.json()
        records = api_data.get('records', [])
        
        # --- SAFETY NET: IF API IS EMPTY ---
        if len(records) == 0:
            return jsonify({
                "status": "success",
                "data": { 
                    "sites": [
                        {
                            "site_id": "Ahmedabad - SAC ISRO (Test Data)",
                            "lat": 23.0225, "lon": 72.5714,
                            "current_aqi": 142,
                            "last_update": "15-04-2026 17:30:00",
                            "pollutants": { "PM2.5": 55, "PM10": 110, "OZONE": 45, "NO2": 30, "CO": 1.2 }
                        },
                        {
                            "site_id": "Delhi - RK Puram (Test Data)",
                            "lat": 28.5660, "lon": 77.1767,
                            "current_aqi": 310,
                            "last_update": "15-04-2026 18:15:00",
                            "pollutants": { "PM2.5": 210, "PM10": 380, "OZONE": 60, "NO2": 85, "SO2": 90 }
                        }
                    ] 
                }
            })

        sites_dict = {}
        for record in records:
            station = record.get('station', 'Unknown Station')
            pollutant = record.get('pollutant_id', 'Unknown')
            # Extract the unique timestamp for THIS specific station
            station_time = record.get('last_update', 'Unknown Time') 
            
            try:
                avg_value = float(record.get('avg_value', 0))
            except (ValueError, TypeError):
                avg_value = 0 

            try:
                lat, lon = float(record.get('latitude', 20.59)), float(record.get('longitude', 78.96))
            except (ValueError, TypeError):
                lat, lon = 20.59, 78.96

            if station not in sites_dict:
                sites_dict[station] = {
                    "site_id": station, "lat": lat, "lon": lon,
                    "current_aqi": 0, "pollutants": {},
                    "last_update": station_time 
                }
            
            # Standardize names for the frontend
            if pollutant and pollutant not in ["NA", "Unknown"]:
                clean_pollutant = pollutant.upper()
                sites_dict[station]["pollutants"][clean_pollutant] = avg_value
                
            if avg_value > sites_dict[station]["current_aqi"]:
                sites_dict[station]["current_aqi"] = int(avg_value)
                
        return jsonify({ 
            "status": "success", 
            "data": { "sites": list(sites_dict.values()) } 
        })

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)