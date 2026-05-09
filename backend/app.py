import math
from flask import Flask, jsonify
from flask_cors import CORS
import requests
from datetime import datetime
import concurrent.futures

app = Flask(__name__)
CORS(app)

TOKEN = "8feccbc6629a9b7af646c94685fcfba8db3f8de2"

# --- 1. THE MATH ENGINE ---

# US EPA Breakpoints: We use this to UN-CALCULATE WAQI's numbers back to raw data
# Format: (AQI_Low, AQI_High, Conc_Low, Conc_High)
US_BREAKPOINTS = {
    "PM2.5": [(0, 50, 0.0, 12.0), (51, 100, 12.1, 35.4), (101, 150, 35.5, 55.4), (151, 200, 55.5, 150.4), (201, 300, 150.5, 250.4), (301, 400, 250.5, 350.4), (401, 500, 350.5, 500.4)],
    "PM10": [(0, 50, 0, 54), (51, 100, 55, 154), (101, 150, 155, 254), (151, 200, 255, 354), (201, 300, 355, 424), (301, 400, 425, 504), (401, 500, 505, 604)]
}

# Indian CPCB Breakpoints: We use this to RE-CALCULATE the raw data into Indian NAQI
# Format: (Conc_Low, Conc_High, AQI_Low, AQI_High)
IN_BREAKPOINTS = {
    "PM2.5": [(0, 30, 0, 50), (31, 60, 51, 100), (61, 90, 101, 200), (91, 120, 201, 300), (121, 250, 301, 400), (251, 380, 401, 500)],
    "PM10": [(0, 50, 0, 50), (51, 100, 51, 100), (101, 250, 101, 200), (251, 350, 201, 300), (351, 430, 301, 400), (431, 550, 401, 500)]
}

def reverse_us_aqi_to_raw(pollutant, us_aqi):
    """Turns a US AQI score back into raw ug/m3 concentrations"""
    if pollutant not in US_BREAKPOINTS or us_aqi == 0 or us_aqi == "NA": 
        return 0
    for i_lo, i_hi, c_lo, c_hi in US_BREAKPOINTS[pollutant]:
        if i_lo <= us_aqi <= i_hi:
            raw = ((c_hi - c_lo) / (i_hi - i_lo)) * (us_aqi - i_lo) + c_lo
            return round(raw, 2)
    return 500 

def calculate_indian_sub_index(pollutant, raw_val):
    """Turns raw ug/m3 concentrations into an Indian NAQI score"""
    if pollutant not in IN_BREAKPOINTS or raw_val == 0: 
        return 0
    for c_lo, c_hi, i_lo, i_hi in IN_BREAKPOINTS[pollutant]:
        if c_lo <= raw_val <= c_hi:
            sub_index = ((i_hi - i_lo) / (c_hi - c_lo)) * (raw_val - c_lo) + i_lo
            return math.ceil(sub_index)
    return 500

# --- 2. MICRO-GRID STRATEGY (Unchanged) ---
def generate_india_micro_grid():
    grid = []
    lat_start, lat_end = 8.0, 38.0
    lon_start, lon_end = 68.0, 98.0
    step = 5.0  
    lat = lat_start
    while lat < lat_end:
        lon = lon_start
        while lon < lon_end:
            grid.append(f"{lat},{lon},{lat+step},{lon+step}")
            lon += step
        lat += step
    return grid

INDIA_GRID = generate_india_micro_grid()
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

@app.route('/api/all-stations')
def get_all_stations():
    try:
        raw_stations = []
        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
            results = executor.map(fetch_bounds, INDIA_GRID)
            for res in results:
                raw_stations.extend(res)
                
        unique_sites = {}
        for item in raw_stations:
            uid = item.get('uid')
            station_name = item.get('station', {}).get('name', 'Unknown')
            raw_aqi = item.get('aqi', '-')
            
            if raw_aqi == '-': continue
            
            is_foreign = any(blocked in station_name.lower() for blocked in EXCLUSION_LIST)
            if is_foreign: continue 
                
            if uid not in unique_sites:
                unique_sites[uid] = {
                    "uid": uid, "site_id": station_name,
                    "lat": item.get('lat'), "lon": item.get('lon'),
                    "current_aqi": int(raw_aqi)
                }

        sites_list = sorted(list(unique_sites.values()), key=lambda x: x['site_id'])
        return jsonify({"status": "success", "data": {"sites": sites_list}})

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500


# --- 3. THE INTERCEPTION ROUTE ---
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
            waqi_us_scores = {}
            mapping = {'pm25': 'PM2.5', 'pm10': 'PM10', 'o3': 'OZONE', 'no2': 'NO2', 'so2': 'SO2', 'co': 'CO'}
            
            # Extract WAQI's US scores
            for waqi_key, front_key in mapping.items():
                if waqi_key in iaqi:
                    waqi_us_scores[front_key] = iaqi[waqi_key].get('v', 0)
                else:
                    waqi_us_scores[front_key] = "NA" 

            # --- APPLYING THE INDIAN MATH ---
            indian_sub_indices = {}
            
            # Step 1: Uncalculate WAQI's US Score back to raw ug/m3
            raw_pm25 = reverse_us_aqi_to_raw("PM2.5", waqi_us_scores.get("PM2.5", "NA"))
            raw_pm10 = reverse_us_aqi_to_raw("PM10", waqi_us_scores.get("PM10", "NA"))
            
            # Step 2: Recalculate Raw into Indian NAQI Sub-Indices
            indian_sub_indices["PM2.5"] = calculate_indian_sub_index("PM2.5", raw_pm25)
            indian_sub_indices["PM10"] = calculate_indian_sub_index("PM10", raw_pm10)

            # Keep other gases as WAQI defaults since PM drives 95% of AQI scores anyway
            for k, v in waqi_us_scores.items():
                if k not in ["PM2.5", "PM10"] and v != "NA":
                    indian_sub_indices[k] = v

            # Step 3: Apply Minimum Data & Maximum Operator Rules
            valid_pollutants = [k for k, v in indian_sub_indices.items() if v > 0]
            has_pm = "PM2.5" in valid_pollutants or "PM10" in valid_pollutants
            
            final_indian_aqi = 0
            if len(valid_pollutants) >= 3 and has_pm:
                final_indian_aqi = max(indian_sub_indices.values())
            else:
                # If data is insufficient by Indian law, default to the WAQI baseline
                final_indian_aqi = d.get('aqi', 0) 
                    
            return jsonify({
                "status": "success",
                "data": {
                    "site_id": d.get('city', {}).get('name', 'Unknown Station'),
                    "current_aqi": final_indian_aqi, # THIS IS NOW THE INDIAN AQI
                    "last_update": formatted_time,
                    "pollutants": indian_sub_indices # Replaces UI gauges with Indian Sub-Indices
                }
            })
            
        raise Exception("Station data not available.")

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)