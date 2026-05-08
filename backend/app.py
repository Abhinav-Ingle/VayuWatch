from flask import Flask, jsonify
from flask_cors import CORS
import requests
from datetime import datetime
import concurrent.futures

app = Flask(__name__)
CORS(app)

# Your WAQI API Token
TOKEN = "8feccbc6629a9b7af646c94685fcfba8db3f8de2"

# --- THE MICRO-GRID STRATEGY ---
def generate_india_micro_grid():
    grid = []
    lat_start, lat_end = 8.0, 38.0
    lon_start, lon_end = 68.0, 98.0
    step = 5.0  # 5-degree geographical squares
    
    lat = lat_start
    while lat < lat_end:
        lon = lon_start
        while lon < lon_end:
            grid.append(f"{lat},{lon},{lat+step},{lon+step}")
            lon += step
        lat += step
    return grid

INDIA_GRID = generate_india_micro_grid()

# Blacklist to keep neighboring countries off the map
EXCLUSION_LIST = [
    "pakistan", "bangladesh", "nepal", "sri lanka", "bhutan", "china", "myanmar", 
    "lahore", "dhaka", "kathmandu", "karachi", "islamabad", "peshawar", "rawalpindi",
    "chittagong", "sylhet", "khulna", "rajshahi", "pokhara", "biratnagar", "lalitpur",
    "colombo", "kandy", "thimphu", "yangon", "mandalay", "lhasa", "xinjiang"
]

def fetch_bounds(bounds_string):
    url = f"https://api.waqi.info/map/bounds/?latlng={bounds_string}&token={TOKEN}"
    try:
        response = requests.get(url, timeout=10)
        if response.status_code == 200:
            data = response.json()
            if data.get('status') == 'ok':
                return data.get('data', [])
    except Exception:
        pass
    return []

# 1. THE MAP LOADER
@app.route('/api/all-stations')
def get_all_stations():
    try:
        raw_stations = []
        
        # Fire off 10 workers at once to fetch all 36 squares incredibly fast
        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
            results = executor.map(fetch_bounds, INDIA_GRID)
            for res in results:
                raw_stations.extend(res)
                
        unique_sites = {}
        
        for item in raw_stations:
            uid = item.get('uid')
            station_name = item.get('station', {}).get('name', 'Unknown')
            raw_aqi = item.get('aqi', '-')
            
            if raw_aqi == '-':
                continue
            
            station_name_lower = station_name.lower()
            is_foreign = any(blocked in station_name_lower for blocked in EXCLUSION_LIST)
            if is_foreign:
                continue 
                
            if uid not in unique_sites:
                unique_sites[uid] = {
                    "uid": uid,
                    "site_id": station_name,
                    "lat": item.get('lat'),
                    "lon": item.get('lon'),
                    "current_aqi": int(raw_aqi)
                }

        sites_list = list(unique_sites.values())
        sites_list = sorted(sites_list, key=lambda x: x['site_id'])

        if not sites_list:
            raise Exception("Failed to aggregate station data.")

        return jsonify({"status": "success", "data": {"sites": sites_list}})

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500


# 2. THE ON-DEMAND FETCHER
@app.route('/api/station/<int:uid>')
def get_station_details(uid):
    try:
        url = f"https://api.waqi.info/feed/@{uid}/?token={TOKEN}"
        response = requests.get(url, timeout=5)
        data = response.json()
        
        if data.get('status') == 'ok':
            d = data['data']
            
            waqi_time = d.get('time', {}).get('s', 'Unknown Time')
            formatted_time = waqi_time
            try:
                dt = datetime.strptime(waqi_time, "%Y-%m-%d %H:%M:%S")
                formatted_time = dt.strftime("%d-%m-%Y %H:%M:%S")
            except ValueError:
                pass
            
            iaqi = d.get('iaqi', {})
            pollutants = {}
            mapping = {'pm25': 'PM2.5', 'pm10': 'PM10', 'o3': 'OZONE', 'no2': 'NO2', 'so2': 'SO2', 'co': 'CO'}
            
            for waqi_key, front_key in mapping.items():
                if waqi_key in iaqi:
                    pollutants[front_key] = iaqi[waqi_key].get('v', 0)
                else:
                    pollutants[front_key] = "NA" 
                    
            return jsonify({
                "status": "success",
                "data": {
                    "site_id": d.get('city', {}).get('name', 'Unknown Station'),
                    "current_aqi": d.get('aqi', 0),
                    "last_update": formatted_time,
                    "pollutants": pollutants
                }
            })
            
        raise Exception("Station data not available.")

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)