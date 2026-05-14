// import React, { useState, useEffect, useRef } from 'react';
// import axios from 'axios';
// import Select, { components } from 'react-select';
// import { LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
// import { MapContainer, TileLayer, Marker, Popup, useMap} from 'react-leaflet';
// import 'leaflet/dist/leaflet.css';
// import { Analytics } from "@vercel/analytics/react"
// import L from 'leaflet';
// import './App.css';
// import logo from './logo.png';

// // Fix Leaflet icons
// delete L.Icon.Default.prototype._getIconUrl;
// L.Icon.Default.mergeOptions({
//   iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
//   iconUrl: require('leaflet/dist/images/marker-icon.png'),
//   shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
// });

// const DropdownIndicator = (props) => (
//   <components.DropdownIndicator {...props}>
//     <span style={{ fontSize: '16px', filter: 'grayscale(100%)' }}>🔍</span>
//   </components.DropdownIndicator>
// );

// const searchStyles = {
//   control: (base) => ({
//     ...base, backgroundColor: '#1e293b', borderColor: '#475569', color: 'white', 
//     width: '100%', boxShadow: 'none', borderRadius: '8px', '&:hover': { borderColor: '#3b82f6' }
//   }),
//   singleValue: (base) => ({ ...base, color: 'white' }),
//   input: (base) => ({ ...base, color: 'white' }),
//   menu: (base) => ({ ...base, backgroundColor: '#1e293b', border: '1px solid #475569', zIndex: 9999 }),
//   option: (base, state) => ({ ...base, backgroundColor: state.isFocused ? '#334155' : '#1e293b', color: 'white', cursor: 'pointer' }),
//   placeholder: (base) => ({ ...base, color: '#94a3b8' })
// };

// // --- HAVERSINE DISTANCE FORMULA ---
// const getDistanceFromLatLonInKm = (lat1, lon1, lat2, lon2) => {
//   const R = 6371; 
//   const dLat = (lat2 - lat1) * (Math.PI / 180);
//   const dLon = (lon2 - lon1) * (Math.PI / 180);
//   const a = 
//     Math.sin(dLat / 2) * Math.sin(dLat / 2) +
//     Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2); 
//   const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); 
//   return R * c; 
// };

// // --- USER LOCATION BEACON ICON ---
// const userLocationIcon = L.divIcon({
//   className: 'custom-user-icon',
//   html: `<div class="user-location-dot"></div>`,
//   iconSize: [16, 16],
//   iconAnchor: [8, 8],
//   popupAnchor: [0, -10]
// });

// // --- AUTO-OPENING MARKER COMPONENT ---
// const AutoPopupMarker = ({ position, icon, children }) => {
//   const markerRef = useRef(null);
  
//   useEffect(() => {
//     const timer = setTimeout(() => {
//       if (markerRef.current) markerRef.current.openPopup();
//     }, 100);
//     return () => clearTimeout(timer);
//   }, [position]);
  
//   return icon ? (
//     <Marker position={position} icon={icon} ref={markerRef}>
//       <Popup autoClose={false} closeOnClick={false}>{children}</Popup>
//     </Marker>
//   ) : (
//     <Marker position={position} ref={markerRef}>
//       <Popup autoClose={false} closeOnClick={false}>{children}</Popup>
//     </Marker>
//   );
// };

// const InformationView = () => {
//   const [activeTab, setActiveTab] = useState('naqi');

//   return (
//     <div className="panel" style={{ display: 'flex', flexDirection: 'column' }}>
//       <div className="info-tabs">
//         <button className={`info-tab-btn ${activeTab === 'naqi' ? 'active' : ''}`} onClick={() => setActiveTab('naqi')}>Understanding NAQI</button>
//         <button className={`info-tab-btn ${activeTab === 'glossary' ? 'active' : ''}`} onClick={() => setActiveTab('glossary')}>Pollutant Glossary</button>
//         <button className={`info-tab-btn ${activeTab === 'health' ? 'active' : ''}`} onClick={() => setActiveTab('health')}>Health & Safety Tips</button>
//       </div>

//       <div className="info-body">
//         {activeTab === 'naqi' && (
//           <div>
//             <h2>How is the Air Quality Index calculated?</h2>
//             <p>The Indian National Air Quality Index (NAQI) transforms complex chemical data into a single, easy-to-understand number. It operates on the <strong>"Maximum Operator" rule</strong>.</p>
//             <p>Instead of taking an average of all pollutants, the system scores each pollutant individually. The overall NAQI for a city is simply the <strong>highest</strong> score among all measured parameters. This ensures that if even one single chemical is at a dangerous level, the overall score flashes red to warn the public.</p>
            
//             <table className="naqi-table">
//               <thead><tr><th>NAQI Range</th><th>Category</th><th>Color Code</th></tr></thead>
//               <tbody>
//                 <tr><td>0 - 50</td><td>Good</td><td><span style={{color: '#00b050', fontWeight: 'bold'}}>Green</span></td></tr>
//                 <tr><td>51 - 100</td><td>Satisfactory</td><td><span style={{color: '#92d050', fontWeight: 'bold'}}>Light Green</span></td></tr>
//                 <tr><td>101 - 200</td><td>Moderate</td><td><span style={{color: '#facc15', fontWeight: 'bold'}}>Yellow</span></td></tr>
//                 <tr><td>201 - 300</td><td>Poor</td><td><span style={{color: '#fb923c', fontWeight: 'bold'}}>Orange</span></td></tr>
//                 <tr><td>301 - 400</td><td>Very Poor</td><td><span style={{color: '#ef4444', fontWeight: 'bold'}}>Red</span></td></tr>
//                 <tr><td>401 - 500</td><td>Severe</td><td><span style={{color: '#9f1239', fontWeight: 'bold'}}>Dark Red</span></td></tr>
//               </tbody>
//             </table>
//           </div>
//         )}

//         {activeTab === 'glossary' && (
//           <div>
//             <h2>Common Pollutants Defined</h2>
//             <div className="glossary-grid">
//               <div className="glossary-card">
//                 <h4>PM2.5 (Fine Particulate Matter)</h4>
//                 <p>Microscopic particles less than 2.5 microns wide. Mostly from combustion (vehicles, fires). They are small enough to bypass lung filters and enter the bloodstream directly.</p>
//               </div>
//               <div className="glossary-card">
//                 <h4>PM10 (Coarse Particulate Matter)</h4>
//                 <p>Inhalable particles like dust, pollen, and mold. While trapped in the upper respiratory tract, high levels can trigger severe asthma and throat irritation.</p>
//               </div>
//               <div className="glossary-card">
//                 <h4>Ozone (O3)</h4>
//                 <p>While protective in the upper atmosphere, ground-level ozone is created by chemical reactions between exhaust fumes and sunlight. It causes severe chest pain and coughing.</p>
//               </div>
//               <div className="glossary-card">
//                 <h4>Carbon Monoxide (CO)</h4>
//                 <p>A colorless, odorless gas produced by burning fossil fuels. It interferes with the blood's ability to carry oxygen to the brain and vital organs.</p>
//               </div>
//               <div className="glossary-card">
//                 <h4>Nitrogen Dioxide (NO2)</h4>
//                 <p>A highly reactive gas largely produced by car exhausts. It gives smog its yellowish-brown color and inflames the lining of the lungs.</p>
//               </div>
//               <div className="glossary-card">
//                 <h4>Sulphur Dioxide (SO2)</h4>
//                 <p>Generated by burning coal and oil. It smells like a struck match and can cause life-threatening spasms in the bronchial tubes.</p>
//               </div>
//             </div>
//           </div>
//         )}

//         {activeTab === 'health' && (
//           <div>
//             <h2>Actionable Safety Guidelines</h2>
//             <ul style={{ display: 'flex', flexDirection: 'column', gap: '15px', paddingLeft: '20px' }}>
//               <li><strong>On "Moderate" (Yellow) Days:</strong> The general public is perfectly safe. However, individuals with severe asthma or heart disease should consider carrying their inhalers and avoiding heavy outdoor cardio like running.</li>
//               <li><strong>On "Poor" (Orange) Days:</strong> Prolonged outdoor exposure can cause breathing discomfort in most people. Keep residential windows closed during peak traffic hours. Sensitive groups should wear N95 masks if spending hours outside.</li>
//               <li><strong>On "Very Poor" (Red) Days:</strong> Respiratory illness is likely on prolonged exposure. Avoid all outdoor strenuous exercise. Run HEPA air purifiers indoors if available. Masks are highly recommended for all commuters.</li>
//               <li><strong>On "Severe" (Dark Red) Days:</strong> This is an emergency condition. Serious health impacts will affect even healthy individuals. Remain indoors, seal windows, and avoid using gas stoves or burning candles indoors to preserve internal air quality.</li>
//             </ul>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// const LiveClock = ({ serverUpdateTime }) => {
//   const [time, setTime] = useState(new Date());
//   useEffect(() => {
//     const timerId = setInterval(() => setTime(new Date()), 1000);
//     return () => clearInterval(timerId);
//   }, []);

//   const secDeg = (time.getSeconds() / 60) * 360;
//   const minDeg = (time.getMinutes() / 60) * 360 + (time.getSeconds() / 60) * 6;
//   const hrDeg = ((time.getHours() % 12) / 12) * 360 + (time.getMinutes() / 60) * 30;

//   const formatApiTime = (apiString) => {
//     if (!apiString || apiString === "Fetching..." || apiString.includes("Test")) return apiString;
//     try {
//       const [datePart, timePart] = apiString.split(' ');
//       const [day, month, year] = datePart.split('-');
//       const [hour, min] = timePart.split(':');
//       const dateObj = new Date(year, month - 1, day, hour, min);
//       return dateObj.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
//     } catch (e) { return apiString; }
//   };

//   const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
//   return (
//     <div className="clock-wrapper">
//       <div className="clock-text">
//         <span style={{fontSize: '11px', color: '#64748b', fontWeight: 600}}>Data Updated On</span>
//         <span style={{fontSize: '13px', color: '#cbd5e1', fontWeight: 600}}>{formatApiTime(serverUpdateTime)}</span>
//       </div>
//       <div className="analog-clock-detailed">
//         {numbers.map(num => ( <div key={num} className={`clock-number num${num}`}><span>{num}</span></div> ))}
//         <div className="hand-hour-detailed" style={{ transform: `rotate(${hrDeg}deg)` }}></div>
//         <div className="hand-minute-detailed" style={{ transform: `rotate(${minDeg}deg)` }}></div>
//         <div className="hand-second-detailed" style={{ transform: `rotate(${secDeg}deg)` }}></div>
//         <div className="clock-center-detailed"></div>
//       </div>
//     </div>
//   );
// };

// const HalfGauge = ({ value, max, color }) => {
//   const safeValue = isNaN(value) ? 0 : Math.min(value, max);
//   const strokeDashoffset = (Math.PI * 30) - (safeValue / max) * (Math.PI * 30);
//   return (
//     <div className="gauge-container">
//       <svg viewBox="0 0 80 40" style={{ overflow: 'visible' }}>
//         <path d="M 10 40 A 30 30 0 0 1 70 40" fill="none" stroke="#334155" strokeWidth="8" strokeLinecap="round" />
//         <path d="M 10 40 A 30 30 0 0 1 70 40" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={Math.PI * 30} strokeDashoffset={strokeDashoffset} style={{ transition: '1s ease-in-out' }} />
//       </svg>
//     </div>
//   );
// };

// const Sparkline = ({ currentValue, color }) => {
//   const mockData = [ { val: currentValue * 0.8 }, { val: currentValue * 0.85 }, { val: currentValue * 0.95 }, { val: currentValue * 0.9 }, { val: currentValue } ];
//   return (
//     <div style={{ height: '40px', width: '100%', marginTop: '15px' }}>
//       <ResponsiveContainer>
//         <LineChart data={mockData}><Line type="monotone" dataKey="val" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart>
//       </ResponsiveContainer>
//     </div>
//   );
// };

// const MapUpdater = ({ center, bounds }) => {
//   const map = useMap();
//   useEffect(() => {
//     if (bounds) {
//       map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
//     } else if (center) {
//       map.setView(center, 16);
//     }
//   }, [center, bounds, map]);
//   return null;
// };

// // --- MAIN APP ---
// function App() {
//   const [mapStations, setMapStations] = useState([]);
//   const [selectedUid, setSelectedUid] = useState(null);
//   const [stationDetails, setStationDetails] = useState(null);
//   const [historyData, setHistoryData] = useState([]); 
  
//   const [loadingMap, setLoadingMap] = useState(true);
//   const [loadingDetails, setLoadingDetails] = useState(false);
//   const [activeChart, setActiveChart] = useState('AQI');
  
//   // NEW TIME RANGE STATE
//   const [timeRange, setTimeRange] = useState(12);
  
//   const [isLocating, setIsLocating] = useState(false);
//   const [userLocation, setUserLocation] = useState(null); 
  
//   const [mapBounds, setMapBounds] = useState(null);
//   const [activeViewTab, setActiveViewTab] = useState('overview');

//   useEffect(() => {
//     axios.get(`https://vayuwatch.onrender.com/api/all-stations?t=${new Date().getTime()}`)
//       .then(response => {
//         if(response.data.status === "success" && response.data.data.sites.length > 0) {
//             setMapStations(response.data.data.sites);
//             setSelectedUid(response.data.data.sites[0].uid);
//         }
//         setLoadingMap(false);
//       }).catch(() => setLoadingMap(false));
//   }, []);

//   useEffect(() => {
//     if (!selectedUid) return;
    
//     setLoadingDetails(true);
    
//     const fetchLive = axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}`);
//     const fetchHistory = axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}/history`);

//     Promise.all([fetchLive, fetchHistory])
//       .then(([liveRes, historyRes]) => {
//         if (liveRes.data.status === "success") {
//           setStationDetails(liveRes.data.data);
//         }
//         if (historyRes.data.status === "success") {
//           setHistoryData(historyRes.data.data);
//         } else {
//           setHistoryData([]);
//         }
//         setLoadingDetails(false);
//       })
//       .catch(() => {
//         setLoadingDetails(false);
//         setHistoryData([]);
//       });
//   }, [selectedUid]);

//   // --- GPS LOCATION FINDER ---
//   const handleLocateMe = () => {
//     if (!navigator.geolocation) {
//       alert("Geolocation is not supported by your browser.");
//       return;
//     }
    
//     setIsLocating(true);
    
//     navigator.geolocation.getCurrentPosition(
//       (position) => {
//         const userLat = position.coords.latitude;
//         const userLon = position.coords.longitude;
        
//         setUserLocation({ lat: userLat, lon: userLon });

//         if (mapStations.length === 0) {
//           setIsLocating(false);
//           return;
//         }

//         let nearestStation = null;
//         let minDistance = Infinity;

//         mapStations.forEach(station => {
//           const dist = getDistanceFromLatLonInKm(userLat, userLon, station.lat, station.lon);
//           if (dist < minDistance) {
//             minDistance = dist;
//             nearestStation = station;
//           }
//         });

//         if (nearestStation) {
//           setSelectedUid(nearestStation.uid);
//           setMapBounds([
//             [userLat, userLon],
//             [nearestStation.lat, nearestStation.lon]
//           ]);
//           setActiveChart('AQI'); 
//           setActiveViewTab('overview');
//         }
//         setIsLocating(false);
//       },
//       (error) => {
//         console.error("GPS Error:", error);
//         alert("Unable to retrieve your location. Please ensure location permissions are granted.");
//         setIsLocating(false);
//       },
//       { timeout: 10000, enableHighAccuracy: true } 
//     );
//   };

//   if (loadingMap) {
//     return (
//       <div className="loader-container">
//         <div className="radar-spinner"></div>
//         <div className="loading-text">Scanning ALL Indian Stations...</div>
//       </div>
//     );
//   }
  
//   if (mapStations.length === 0) return <div style={{ padding: '50px', color: 'white' }}>Waiting for data...</div>;

//   const selectedMapData = mapStations.find(site => site.uid === selectedUid) || mapStations[0];
//   const pollutants = stationDetails?.pollutants || {};
//   const aqi = stationDetails?.current_aqi || selectedMapData.current_aqi;
//   const stationName = stationDetails?.site_id || selectedMapData.site_id;
//   const stationTimestamp = stationDetails?.last_update || "Fetching..."; 
  
//   const colors = ['#a855f7', '#3b82f6', '#14b8a6', '#f43f5e', '#f59e0b', '#ec4899', '#84cc16'];

//   const getNaqiStatus = (value) => {
//     if (value <= 50) return { label: 'Good', bg: '#00b050', text: '#fff', advice: 'Minimal impact' }; 
//     if (value <= 100) return { label: 'Satisfactory', bg: '#92d050', text: '#121826', advice: 'Minor breathing discomfort' }; 
//     if (value <= 200) return { label: 'Moderate', bg: '#facc15', text: '#121826', advice: 'Breathing discomfort to sensitive people' }; 
//     if (value <= 300) return { label: 'Poor', bg: '#fb923c', text: '#121826', advice: 'Breathing discomfort on prolonged exposure' }; 
//     if (value <= 400) return { label: 'Very Poor', bg: '#ef4444', text: '#fff', advice: 'Respiratory illness on prolonged exposure' }; 
//     return { label: 'Severe', bg: '#9f1239', text: '#fff', advice: 'Affects healthy people seriously' }; 
//   };

//   const status = getNaqiStatus(aqi);

//   // --- DATA SLICING FOR CHARTS ---
//   let comprehensiveData = historyData.length > 0 ? historyData : [];
  
//   if (historyData.length === 0 && stationDetails) {
//       const singlePoint = { time: 'Now', AQI: aqi };
//       Object.keys(pollutants).forEach(k => {
//           singlePoint[k] = pollutants[k] === "NA" ? 0 : pollutants[k];
//       });
//       comprehensiveData = [singlePoint];
//   }

//   // Filter based on the selected time range
//   const filteredHistoryData = comprehensiveData.slice(-timeRange);

//   let specificChartTitle = activeChart;
//   let specificChartValue = aqi;
//   let isAqiChart = activeChart === 'AQI';
//   if (!isAqiChart && pollutants[activeChart]) specificChartValue = pollutants[activeChart] === "NA" ? 0 : pollutants[activeChart];

//   // Map the FILTERED data to the Bar Chart so they perfectly match
//   const specificBarHistory = filteredHistoryData.map(item => ({
//       time: item.time,
//       value: Number(item[activeChart] || 0)
//   }));

//   const activeAlerts = Object.entries(pollutants)
//     .map(([name, value]) => {
//       const isOffline = value === null || value === undefined || value === "NA" || value === 0;
//       if (isOffline) return null;

//       const standardLimit = 100;
//       const ratio = value / standardLimit; 
//       let severityLabel = "Warning"; let severityColor = "#fb923c"; 
//       if (ratio > 2.0) { severityLabel = "Critical"; severityColor = "#ef4444"; }
//       if (ratio > 3.0) { severityLabel = "Hazardous"; severityColor = "#9f1239"; }
//       return { name, value, limit: standardLimit, unit: "Index Score", isViolating: value > standardLimit, severityColor, severityLabel };
//     }).filter(p => p && p.isViolating).sort((a, b) => (b.value) - (a.value)); 

//   const createNumberedIcon = (aqiValue, bgColor, textColor) => {
//     return L.divIcon({
//       className: 'custom-div-icon',
//       html: `<div style="
//         background-color: ${bgColor}; 
//         color: ${textColor}; 
//         width: 28px; 
//         height: 28px; 
//         border-radius: 50%; 
//         display: flex; 
//         align-items: center; 
//         justify-content: center; 
//         font-size: 11px; 
//         font-weight: 700; 
//         border: 2px solid rgba(255,255,255,0.2); 
//         box-shadow: 0 2px 5px rgba(0,0,0,0.5);
//       ">${aqiValue}</div>`,
//       iconSize: [28, 28],
//       iconAnchor: [14, 14],
//       popupAnchor: [0, -14]
//     });
//   };

//   return (
//     <div className="app-container">
//       <div className="sidebar">
//         <div style={{ cursor: 'pointer', transition: 'transform 0.2s', ':hover': { transform: 'scale(1.05)' } }}>
//           <img src={logo} alt="VayuWatch Logo" style={{ width: '46px', height: '46px' }} />
//         </div>
//       </div>

//       <div className="main-content">
//         <header className="header">
//           <div className="header-left">
//             <div className="header-title">
//               <div className="header-logo-mobile">
//                 <img src={logo} alt="VayuWatch Logo" style={{ width: '40px', height: '40px' }} />
//               </div>
//               <div className="header-text-block">
//                 <span style={{ fontSize: '24px', letterSpacing: '-0.5px' }}>VayuWatch</span>
//                 <span className="header-subtitle">Indian Air Quality Monitor</span>
//               </div>
//             </div>

//             <div className="search-wrapper">
//               <div className="search-container">
//                 <Select 
//                   components={{ DropdownIndicator }}
//                   options={mapStations.map(site => ({ value: site.uid, label: site.site_id }))}
//                   value={selectedMapData ? { value: selectedMapData.uid, label: selectedMapData.site_id } : null}
//                   onChange={(opt) => {
//                     setSelectedUid(opt.value);
//                     setMapBounds(null); 
//                     setActiveChart('AQI'); 
//                     setActiveViewTab('overview'); 
//                   }}
//                   styles={searchStyles}
//                   placeholder="Search station or city..."
//                   isSearchable={true}
//                 />
//               </div>
              
//               <button 
//                 className="locate-btn" 
//                 onClick={handleLocateMe} 
//                 disabled={isLocating}
//                 title="Find nearest station"
//               >
//                 {isLocating ? "⏳" : "📍"}
//               </button>
//             </div>

//           </div>
//           <LiveClock serverUpdateTime={stationTimestamp} />
//         </header>

//         <div className="top-nav">
//           <button className={`nav-tab ${activeViewTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveViewTab('overview')}>Overview</button>
//           <button className={`nav-tab ${activeViewTab === 'maps' ? 'active' : ''}`} onClick={() => setActiveViewTab('maps')}>Maps</button>
//           <button className={`nav-tab ${activeViewTab === 'information' ? 'active' : ''}`} onClick={() => setActiveViewTab('information')}>Information</button>
//         </div>

//         <div style={{ opacity: loadingDetails ? 0.4 : 1, transition: 'opacity 0.3s ease', pointerEvents: loadingDetails ? 'none' : 'auto' }}>
          
//           {activeViewTab === 'overview' && (
//             <div className="dashboard-grid">
//               <div className="left-column">
                
//                 <div style={{ marginBottom: '5px', padding: '0 10px' }}>
//                   <h2 style={{ marginTop: 0, marginBottom: '8px', fontSize: '18px', color: '#f8fafc', fontWeight: 600 }}>
//                     Real-Time Atmospheric Monitoring
//                   </h2>
//                   <p style={{ fontSize: '14px', color: '#94a3b8', lineHeight: '1.5', margin: 0 }}>
//                     Welcome to VayuWatch. This interface actively monitors the National Air Quality Index (NAQI) and critical atmospheric pollutants using real-time telemetry from the WAQI Project. Select any parameter below to analyze localized environmental trends.
//                   </p>
//                 </div>

//                 <div className={`hero-card interactive-card ${activeChart === 'AQI' ? 'active-card' : ''}`} style={{ backgroundColor: status.bg }} onClick={() => setActiveChart('AQI')}>
//                   <div>
//                     <div className="hero-aqi-number" style={{ color: status.text }}>{aqi}</div>
//                     <div style={{ fontSize: '14px', fontWeight: 'bold', opacity: 0.8, color: status.text }}>Indian NAQI</div>
//                   </div>
//                   <div style={{ color: status.text }}>
//                     <div className="hero-aqi-label">{status.label}</div>
//                     <div className="hero-health-advice">{status.advice}</div>
//                   </div>
                  
//                   <div className="hero-station-info" style={{ color: status.text, borderLeftColor: `${status.text}40`, borderTopColor: `${status.text}40` }}>
//                     <div style={{ fontSize: '13px', fontWeight: 'bold', opacity: 0.8, textTransform: 'uppercase', marginBottom: '5px' }}>
//                       Monitoring Station
//                     </div>
//                     <div style={{ fontSize: '18px', fontWeight: '700', maxWidth: '280px', lineHeight: '1.2' }}>
//                       {stationName}
//                     </div>
//                   </div>
//                 </div>

//                 <div className="panel">
//                   {/* DYNAMIC HEADER WITH TOGGLES */}
//                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
//                     <h3 style={{ margin: 0 }}>Comprehensive Pollutant Trend</h3>
//                     <div style={{ display: 'flex', backgroundColor: '#0f172a', borderRadius: '8px', padding: '4px', border: '1px solid #334155' }}>
//                       {[6, 12, 24].map(hours => (
//                         <button
//                           key={hours}
//                           onClick={() => setTimeRange(hours)}
//                           style={{
//                             background: timeRange === hours ? '#3b82f6' : 'transparent',
//                             color: timeRange === hours ? '#fff' : '#94a3b8',
//                             border: 'none',
//                             padding: '4px 12px',
//                             borderRadius: '6px',
//                             fontSize: '12px',
//                             fontWeight: '600',
//                             cursor: 'pointer',
//                             transition: 'all 0.2s ease'
//                           }}
//                         >
//                           {hours}h
//                         </button>
//                       ))}
//                     </div>
//                   </div>

//                   <div style={{ height: '300px', width: '100%' }}>
//                     <ResponsiveContainer>
//                       <LineChart data={filteredHistoryData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
//                         <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
//                         <XAxis dataKey="time" stroke="#94a3b8" tick={{fontSize: 12}} />
//                         <YAxis stroke="#94a3b8" tick={{fontSize: 12}} />
//                         <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }} />
//                         <Legend wrapperStyle={{ paddingTop: '15px' }} />
//                         {Object.keys(pollutants).map((key, index) => (
//                           <Line key={key} type="monotone" dataKey={key} stroke={colors[index % colors.length]} strokeWidth={3} dot={{r: 4, fill: '#0f172a', strokeWidth: 2}} />
//                         ))}
//                       </LineChart>
//                     </ResponsiveContainer>
//                   </div>
//                 </div>

//                 <div className="panel">
//                   <h3>Current Pollutants Breakdown</h3>
//                   <div className="pollutant-grid">
//                     {Object.entries(pollutants).map(([name, rawValue], index) => {
//                       const color = colors[index % colors.length];
                      
//                       const isOffline = rawValue === null || rawValue === undefined || rawValue === "NA" || rawValue === 0;
//                       const displayValue = isOffline ? "NA" : rawValue;
//                       const gaugeValue = isOffline ? 0 : rawValue;

//                       return (
//                         <div className={`kpi-card interactive-card ${activeChart === name ? 'active-card' : ''}`} key={name} onClick={() => setActiveChart(name)}>
//                           <div className="kpi-header">
//                             <h4 style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 15px 0' }}>
//                               {name}
//                               {isOffline && <span style={{ color: '#ef4444', fontSize: '9px', background: '#450a0a', padding: '3px 6px', borderRadius: '4px', border: '1px solid #7f1d1d' }}>OFFLINE</span>}
//                             </h4>
//                           </div>
//                           <div className="kpi-top-row">
//                             <div className="kpi-text">
//                               <h2 style={{ color: isOffline ? '#64748b' : '#f8fafc' }}>
//                                 {displayValue} 
//                                 {!isOffline && <span className="kpi-unit">iAQI</span>}
//                               </h2>
//                             </div>
//                             <HalfGauge value={gaugeValue} max={150} color={isOffline ? '#334155' : color} />
//                           </div>
                          
//                           {!isOffline ? (
//                             <Sparkline currentValue={gaugeValue} color={color} />
//                           ) : (
//                             <div style={{ height: '40px', width: '100%', marginTop: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', fontSize: '11px', fontStyle: 'italic' }}>
//                               No historical data
//                             </div>
//                           )}
//                         </div>
//                       );
//                     })}
//                   </div>
//                 </div>
//               </div>

//               <div className="right-column">
//                 <div className="panel" style={{ padding: '10px' }}>
//                   <div style={{ height: '350px', width: '100%', borderRadius: '12px', overflow: 'hidden' }}>
//                     <MapContainer center={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]} zoom={16} style={{ height: '100%', width: '100%' }} zoomControl={false}>
//                       <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution="&copy; Esri" />
//                       <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}" />
                      
//                       <MapUpdater 
//                         center={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]} 
//                         bounds={mapBounds} 
//                       />
                      
//                       <AutoPopupMarker position={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]}>
//                         <strong>{stationName}</strong>
//                       </AutoPopupMarker>
                      
//                       {userLocation && (
//                         <AutoPopupMarker position={[userLocation.lat, userLocation.lon]} icon={userLocationIcon}>
//                           <strong>You are here!</strong>
//                         </AutoPopupMarker>
//                       )}
//                     </MapContainer>
//                   </div>
//                 </div>

//                 <div className="panel">
//                   {/* BAR CHART HEADER UPDATES BASED ON SELECTED TIME RANGE */}
//                   <h3><span>{specificChartTitle} Trend ({timeRange}h)</span><span style={{color: getNaqiStatus(specificChartValue).bg, fontSize: '14px', float: 'right'}}>{specificChartValue} {isAqiChart ? '' : 'Index'}</span></h3>
//                   <div style={{ height: '180px', width: '100%', marginTop: '15px' }}>
//                     <ResponsiveContainer>
//                       <BarChart data={specificBarHistory} margin={{ top: 5, right: 0, left: -30, bottom: 0 }}>
//                         <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
//                         <XAxis dataKey="time" stroke="#94a3b8" tick={{fontSize: 10}} minTickGap={15} />
//                         <YAxis stroke="#94a3b8" tick={{fontSize: 10}} />
//                         <Tooltip cursor={{fill: '#1e293b'}} contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff', fontSize: '12px' }} />
//                         <Bar dataKey="value" radius={[2, 2, 0, 0]}>
//                           {specificBarHistory.map((entry, index) => (<Cell key={`cell-${index}`} fill={getNaqiStatus(entry.value).bg} />))}
//                         </Bar>
//                       </BarChart>
//                     </ResponsiveContainer>
//                   </div>
//                 </div>

//                 <div className="panel">
//                   <h3>Active NAAQS Violations</h3>
//                   <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: '-10px', marginBottom: '15px' }}>Parameters exceeding Satisfactory limits.</p>
//                   {activeAlerts.length === 0 ? (
//                     <div style={{ padding: '15px', borderRadius: '8px', backgroundColor: '#064e3b', border: '1px solid #047857', color: '#34d399', textAlign: 'center' }}>
//                       <span style={{ fontSize: '20px', display: 'block', marginBottom: '5px' }}>✅</span>All parameters safe.
//                     </div>
//                   ) : (
//                     <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
//                       {activeAlerts.map(alert => (
//                         <div key={alert.name} style={{ padding: '12px 15px', borderRadius: '8px', backgroundColor: '#0f172a', borderLeft: `4px solid ${alert.severityColor}`, border: `1px solid ${alert.severityColor}40`, display: 'flex', flexDirection: 'column', gap: '8px' }}>
//                           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
//                             <div><span style={{ fontWeight: 'bold', fontSize: '15px' }}>{alert.name} </span><span style={{ color: '#94a3b8', fontSize: '13px' }}>is elevated</span></div>
//                             <div style={{ fontSize: '18px', fontWeight: 'bold', color: alert.severityColor }}>{alert.value} {alert.unit}</div>
//                           </div>
//                           <div style={{ fontSize: '12px', color: '#64748b', display: 'flex', justifyContent: 'space-between' }}>
//                             <span>Status: <strong style={{color: alert.severityColor}}>{alert.severityLabel}</strong></span>
//                           </div>
//                         </div>
//                       ))}
//                     </div>
//                   )}
//                 </div>
//               </div>
//             </div>
//           )}

//           {activeViewTab === 'maps' && (
//             <div className="full-map-container">
//               <MapContainer 
//                 center={[22.5937, 78.9629]} 
//                 zoom={5} 
//                 style={{ height: '100%', width: '100%', minHeight: '450px', position: 'absolute', top: 0, left: 0 }}
//               >
//                 <TileLayer 
//                   url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" 
//                   attribution="&copy; <a href='https://www.openstreetmap.org/copyright'>OpenStreetMap</a> contributors &copy; <a href='https://carto.com/attributions'>CARTO</a>" 
//                 />
                
//                 {mapStations.map(site => {
//                   const siteAqi = site.current_aqi || 0;
//                   const siteStatus = getNaqiStatus(siteAqi);
                  
//                   if (!site.lat || !site.lon || (site.lat === 20.59 && site.lon === 78.96)) return null;

//                   const numberedIcon = createNumberedIcon(siteAqi, siteStatus.bg, siteStatus.text);

//                   return (
//                     <Marker
//                       key={site.uid}
//                       position={[site.lat, site.lon]}
//                       icon={numberedIcon}
//                       eventHandlers={{
//                         click: () => {
//                           setSelectedUid(site.uid);
//                           setActiveViewTab('overview'); 
//                         }
//                       }}
//                     >
//                       <Popup>
//                         <div>
//                           <strong>{site.site_id}</strong><br/>
//                           Current AQI: <b>{siteAqi}</b> ({siteStatus.label})
//                         </div>
//                       </Popup>
//                     </Marker>
//                   );
//                 })}

//                 {userLocation && (
//                   <Marker position={[userLocation.lat, userLocation.lon]} icon={userLocationIcon}>
//                     <Popup><strong>You are here!</strong></Popup>
//                   </Marker>
//                 )}

//               </MapContainer>
//             </div>
//           )}

//           {activeViewTab === 'information' && <InformationView />}
//         </div>
//         <Analytics />
//       </div>
//     </div>
//   );
// }

// export default App;















import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Select, { components } from 'react-select';
import { LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { MapContainer, TileLayer, Marker, Popup, useMap} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Analytics } from "@vercel/analytics/react"
import L from 'leaflet';
import './App.css';
import logo from './logo.png';

// Fix Leaflet icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const DropdownIndicator = (props) => (
  <components.DropdownIndicator {...props}>
    <span style={{ fontSize: '16px', filter: 'grayscale(100%)' }}>🔍</span>
  </components.DropdownIndicator>
);

const searchStyles = {
  control: (base) => ({
    ...base, backgroundColor: '#1e293b', borderColor: '#475569', color: 'white', 
    width: '100%', boxShadow: 'none', borderRadius: '8px', '&:hover': { borderColor: '#3b82f6' }
  }),
  singleValue: (base) => ({ ...base, color: 'white' }),
  input: (base) => ({ ...base, color: 'white' }),
  menu: (base) => ({ ...base, backgroundColor: '#1e293b', border: '1px solid #475569', zIndex: 9999 }),
  option: (base, state) => ({ ...base, backgroundColor: state.isFocused ? '#334155' : '#1e293b', color: 'white', cursor: 'pointer' }),
  placeholder: (base) => ({ ...base, color: '#94a3b8' })
};

// --- HAVERSINE DISTANCE FORMULA ---
const getDistanceFromLatLonInKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371; 
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); 
  return R * c; 
};

// --- USER LOCATION BEACON ICON ---
const userLocationIcon = L.divIcon({
  className: 'custom-user-icon',
  html: `<div class="user-location-dot"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
  popupAnchor: [0, -10]
});

// --- AUTO-OPENING MARKER COMPONENT ---
const AutoPopupMarker = ({ position, icon, children }) => {
  const markerRef = useRef(null);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      if (markerRef.current) markerRef.current.openPopup();
    }, 100);
    return () => clearTimeout(timer);
  }, [position]);
  
  return icon ? (
    <Marker position={position} icon={icon} ref={markerRef}>
      <Popup autoClose={false} closeOnClick={false}>{children}</Popup>
    </Marker>
  ) : (
    <Marker position={position} ref={markerRef}>
      <Popup autoClose={false} closeOnClick={false}>{children}</Popup>
    </Marker>
  );
};

// ==========================================
// NEW: VAYUWATCH AI CHAT COMPONENT
// ==========================================
const VayuWatchChat = ({ stationUid }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { text: "Hi! I'm the VayuWatch AI. Ask me about the current station's air quality or general environment questions!", sender: "ai" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll to the newest message
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || !stationUid) return;

    const userMessage = input;
    setMessages(prev => [...prev, { text: userMessage, sender: "user" }]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("https://vayuwatch.onrender.com/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage,
          uid: stationUid
        })
      });

      const data = await response.json();
      
      if (data.status === "success") {
        setMessages(prev => [...prev, { text: data.reply, sender: "ai" }]);
      } else {
        setMessages(prev => [...prev, { text: "Error: Could not reach the AI.", sender: "ai" }]);
      }
    } catch (error) {
      setMessages(prev => [...prev, { text: "Network error. Server might be sleeping.", sender: "ai" }]);
    }
    setLoading(false);
  };

  return (
    <div style={{ position: 'fixed', bottom: '30px', right: '30px', zIndex: 9999, fontFamily: 'Inter, sans-serif' }}>
      {!isOpen && (
        <button 
          onClick={() => setIsOpen(true)}
          style={{
            backgroundColor: '#3b82f6', color: 'white', border: 'none', 
            borderRadius: '50%', width: '60px', height: '60px', 
            fontSize: '28px', cursor: 'pointer', boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
            display: 'flex', justifyContent: 'center', alignItems: 'center', transition: 'transform 0.2s'
          }}
          onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
          onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          ✨
        </button>
      )}

      {isOpen && (
        <div style={{
          width: '340px', height: '480px', backgroundColor: '#1e293b', 
          borderRadius: '16px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
          display: 'flex', flexDirection: 'column', overflow: 'hidden', border: '1px solid #334155'
        }}>
          {/* Header */}
          <div style={{ backgroundColor: '#3b82f6', color: 'white', padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: '700', fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              ✨ VayuWatch AI
            </span>
            <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '20px', lineHeight: 1 }}>✖</button>
          </div>

          {/* Messages Area */}
          <div style={{ flex: 1, padding: '15px', overflowY: 'auto', backgroundColor: '#0f172a', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {messages.map((msg, idx) => (
              <div key={idx} style={{ 
                alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                backgroundColor: msg.sender === 'user' ? '#3b82f6' : '#1e293b',
                color: msg.sender === 'user' ? 'white' : '#e2e8f0',
                padding: '12px 16px', borderRadius: '18px', maxWidth: '85%', fontSize: '14px', lineHeight: '1.4',
                borderBottomRightRadius: msg.sender === 'user' ? '4px' : '18px',
                borderBottomLeftRadius: msg.sender === 'ai' ? '4px' : '18px',
                border: msg.sender === 'ai' ? '1px solid #334155' : 'none'
              }}>
                {msg.text}
              </div>
            ))}
            {loading && <div style={{ alignSelf: 'flex-start', fontSize: '12px', color: '#94a3b8', fontStyle: 'italic', paddingLeft: '5px' }}>AI is analyzing data...</div>}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div style={{ display: 'flex', padding: '15px', backgroundColor: '#1e293b', borderTop: '1px solid #334155' }}>
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Ask about this station..."
              style={{ flex: 1, padding: '10px 15px', borderRadius: '20px', border: '1px solid #475569', backgroundColor: '#0f172a', color: 'white', outline: 'none' }}
            />
            <button 
              onClick={sendMessage}
              style={{ marginLeft: '10px', backgroundColor: '#3b82f6', color: 'white', border: 'none', borderRadius: '50%', width: '40px', height: '40px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
            >
              ➤
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
// ==========================================


const InformationView = () => {
  const [activeTab, setActiveTab] = useState('naqi');

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="info-tabs">
        <button className={`info-tab-btn ${activeTab === 'naqi' ? 'active' : ''}`} onClick={() => setActiveTab('naqi')}>Understanding NAQI</button>
        <button className={`info-tab-btn ${activeTab === 'glossary' ? 'active' : ''}`} onClick={() => setActiveTab('glossary')}>Pollutant Glossary</button>
        <button className={`info-tab-btn ${activeTab === 'health' ? 'active' : ''}`} onClick={() => setActiveTab('health')}>Health & Safety Tips</button>
      </div>

      <div className="info-body">
        {activeTab === 'naqi' && (
          <div>
            <h2>How is the Air Quality Index calculated?</h2>
            <p>The Indian National Air Quality Index (NAQI) transforms complex chemical data into a single, easy-to-understand number. It operates on the <strong>"Maximum Operator" rule</strong>.</p>
            <p>Instead of taking an average of all pollutants, the system scores each pollutant individually. The overall NAQI for a city is simply the <strong>highest</strong> score among all measured parameters. This ensures that if even one single chemical is at a dangerous level, the overall score flashes red to warn the public.</p>
            
            <table className="naqi-table">
              <thead><tr><th>NAQI Range</th><th>Category</th><th>Color Code</th></tr></thead>
              <tbody>
                <tr><td>0 - 50</td><td>Good</td><td><span style={{color: '#00b050', fontWeight: 'bold'}}>Green</span></td></tr>
                <tr><td>51 - 100</td><td>Satisfactory</td><td><span style={{color: '#92d050', fontWeight: 'bold'}}>Light Green</span></td></tr>
                <tr><td>101 - 200</td><td>Moderate</td><td><span style={{color: '#facc15', fontWeight: 'bold'}}>Yellow</span></td></tr>
                <tr><td>201 - 300</td><td>Poor</td><td><span style={{color: '#fb923c', fontWeight: 'bold'}}>Orange</span></td></tr>
                <tr><td>301 - 400</td><td>Very Poor</td><td><span style={{color: '#ef4444', fontWeight: 'bold'}}>Red</span></td></tr>
                <tr><td>401 - 500</td><td>Severe</td><td><span style={{color: '#9f1239', fontWeight: 'bold'}}>Dark Red</span></td></tr>
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'glossary' && (
          <div>
            <h2>Common Pollutants Defined</h2>
            <div className="glossary-grid">
              <div className="glossary-card">
                <h4>PM2.5 (Fine Particulate Matter)</h4>
                <p>Microscopic particles less than 2.5 microns wide. Mostly from combustion (vehicles, fires). They are small enough to bypass lung filters and enter the bloodstream directly.</p>
              </div>
              <div className="glossary-card">
                <h4>PM10 (Coarse Particulate Matter)</h4>
                <p>Inhalable particles like dust, pollen, and mold. While trapped in the upper respiratory tract, high levels can trigger severe asthma and throat irritation.</p>
              </div>
              <div className="glossary-card">
                <h4>Ozone (O3)</h4>
                <p>While protective in the upper atmosphere, ground-level ozone is created by chemical reactions between exhaust fumes and sunlight. It causes severe chest pain and coughing.</p>
              </div>
              <div className="glossary-card">
                <h4>Carbon Monoxide (CO)</h4>
                <p>A colorless, odorless gas produced by burning fossil fuels. It interferes with the blood's ability to carry oxygen to the brain and vital organs.</p>
              </div>
              <div className="glossary-card">
                <h4>Nitrogen Dioxide (NO2)</h4>
                <p>A highly reactive gas largely produced by car exhausts. It gives smog its yellowish-brown color and inflames the lining of the lungs.</p>
              </div>
              <div className="glossary-card">
                <h4>Sulphur Dioxide (SO2)</h4>
                <p>Generated by burning coal and oil. It smells like a struck match and can cause life-threatening spasms in the bronchial tubes.</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'health' && (
          <div>
            <h2>Actionable Safety Guidelines</h2>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: '15px', paddingLeft: '20px' }}>
              <li><strong>On "Moderate" (Yellow) Days:</strong> The general public is perfectly safe. However, individuals with severe asthma or heart disease should consider carrying their inhalers and avoiding heavy outdoor cardio like running.</li>
              <li><strong>On "Poor" (Orange) Days:</strong> Prolonged outdoor exposure can cause breathing discomfort in most people. Keep residential windows closed during peak traffic hours. Sensitive groups should wear N95 masks if spending hours outside.</li>
              <li><strong>On "Very Poor" (Red) Days:</strong> Respiratory illness is likely on prolonged exposure. Avoid all outdoor strenuous exercise. Run HEPA air purifiers indoors if available. Masks are highly recommended for all commuters.</li>
              <li><strong>On "Severe" (Dark Red) Days:</strong> This is an emergency condition. Serious health impacts will affect even healthy individuals. Remain indoors, seal windows, and avoid using gas stoves or burning candles indoors to preserve internal air quality.</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

const LiveClock = ({ serverUpdateTime }) => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timerId = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timerId);
  }, []);

  const secDeg = (time.getSeconds() / 60) * 360;
  const minDeg = (time.getMinutes() / 60) * 360 + (time.getSeconds() / 60) * 6;
  const hrDeg = ((time.getHours() % 12) / 12) * 360 + (time.getMinutes() / 60) * 30;

  const formatApiTime = (apiString) => {
    if (!apiString || apiString === "Fetching..." || apiString.includes("Test")) return apiString;
    try {
      const [datePart, timePart] = apiString.split(' ');
      const [day, month, year] = datePart.split('-');
      const [hour, min] = timePart.split(':');
      const dateObj = new Date(year, month - 1, day, hour, min);
      return dateObj.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
    } catch (e) { return apiString; }
  };

  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  return (
    <div className="clock-wrapper">
      <div className="clock-text">
        <span style={{fontSize: '11px', color: '#64748b', fontWeight: 600}}>Data Updated On</span>
        <span style={{fontSize: '13px', color: '#cbd5e1', fontWeight: 600}}>{formatApiTime(serverUpdateTime)}</span>
      </div>
      <div className="analog-clock-detailed">
        {numbers.map(num => ( <div key={num} className={`clock-number num${num}`}><span>{num}</span></div> ))}
        <div className="hand-hour-detailed" style={{ transform: `rotate(${hrDeg}deg)` }}></div>
        <div className="hand-minute-detailed" style={{ transform: `rotate(${minDeg}deg)` }}></div>
        <div className="hand-second-detailed" style={{ transform: `rotate(${secDeg}deg)` }}></div>
        <div className="clock-center-detailed"></div>
      </div>
    </div>
  );
};

const HalfGauge = ({ value, max, color }) => {
  const safeValue = isNaN(value) ? 0 : Math.min(value, max);
  const strokeDashoffset = (Math.PI * 30) - (safeValue / max) * (Math.PI * 30);
  return (
    <div className="gauge-container">
      <svg viewBox="0 0 80 40" style={{ overflow: 'visible' }}>
        <path d="M 10 40 A 30 30 0 0 1 70 40" fill="none" stroke="#334155" strokeWidth="8" strokeLinecap="round" />
        <path d="M 10 40 A 30 30 0 0 1 70 40" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={Math.PI * 30} strokeDashoffset={strokeDashoffset} style={{ transition: '1s ease-in-out' }} />
      </svg>
    </div>
  );
};

const Sparkline = ({ currentValue, color }) => {
  const mockData = [ { val: currentValue * 0.8 }, { val: currentValue * 0.85 }, { val: currentValue * 0.95 }, { val: currentValue * 0.9 }, { val: currentValue } ];
  return (
    <div style={{ height: '40px', width: '100%', marginTop: '15px' }}>
      <ResponsiveContainer>
        <LineChart data={mockData}><Line type="monotone" dataKey="val" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart>
      </ResponsiveContainer>
    </div>
  );
};

const MapUpdater = ({ center, bounds }) => {
  const map = useMap();
  useEffect(() => {
    if (bounds) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    } else if (center) {
      map.setView(center, 16);
    }
  }, [center, bounds, map]);
  return null;
};

// --- MAIN APP ---
function App() {
  const [mapStations, setMapStations] = useState([]);
  const [selectedUid, setSelectedUid] = useState(null);
  const [stationDetails, setStationDetails] = useState(null);
  const [historyData, setHistoryData] = useState([]); 
  
  const [loadingMap, setLoadingMap] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [activeChart, setActiveChart] = useState('AQI');
  
  // NEW TIME RANGE STATE
  const [timeRange, setTimeRange] = useState(12);
  
  const [isLocating, setIsLocating] = useState(false);
  const [userLocation, setUserLocation] = useState(null); 
  
  const [mapBounds, setMapBounds] = useState(null);
  const [activeViewTab, setActiveViewTab] = useState('overview');

  useEffect(() => {
    axios.get(`https://vayuwatch.onrender.com/api/all-stations?t=${new Date().getTime()}`)
      .then(response => {
        if(response.data.status === "success" && response.data.data.sites.length > 0) {
            setMapStations(response.data.data.sites);
            setSelectedUid(response.data.data.sites[0].uid);
        }
        setLoadingMap(false);
      }).catch(() => setLoadingMap(false));
  }, []);

  useEffect(() => {
    if (!selectedUid) return;
    
    setLoadingDetails(true);
    
    const fetchLive = axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}`);
    const fetchHistory = axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}/history`);

    Promise.all([fetchLive, fetchHistory])
      .then(([liveRes, historyRes]) => {
        if (liveRes.data.status === "success") {
          setStationDetails(liveRes.data.data);
        }
        if (historyRes.data.status === "success") {
          setHistoryData(historyRes.data.data);
        } else {
          setHistoryData([]);
        }
        setLoadingDetails(false);
      })
      .catch(() => {
        setLoadingDetails(false);
        setHistoryData([]);
      });
  }, [selectedUid]);

  // --- GPS LOCATION FINDER ---
  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    
    setIsLocating(true);
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLat = position.coords.latitude;
        const userLon = position.coords.longitude;
        
        setUserLocation({ lat: userLat, lon: userLon });

        if (mapStations.length === 0) {
          setIsLocating(false);
          return;
        }

        let nearestStation = null;
        let minDistance = Infinity;

        mapStations.forEach(station => {
          const dist = getDistanceFromLatLonInKm(userLat, userLon, station.lat, station.lon);
          if (dist < minDistance) {
            minDistance = dist;
            nearestStation = station;
          }
        });

        if (nearestStation) {
          setSelectedUid(nearestStation.uid);
          setMapBounds([
            [userLat, userLon],
            [nearestStation.lat, nearestStation.lon]
          ]);
          setActiveChart('AQI'); 
          setActiveViewTab('overview');
        }
        setIsLocating(false);
      },
      (error) => {
        console.error("GPS Error:", error);
        alert("Unable to retrieve your location. Please ensure location permissions are granted.");
        setIsLocating(false);
      },
      { timeout: 10000, enableHighAccuracy: true } 
    );
  };

  if (loadingMap) {
    return (
      <div className="loader-container">
        <div className="radar-spinner"></div>
        <div className="loading-text">Scanning ALL Indian Stations...</div>
      </div>
    );
  }
  
  if (mapStations.length === 0) return <div style={{ padding: '50px', color: 'white' }}>Waiting for data...</div>;

  const selectedMapData = mapStations.find(site => site.uid === selectedUid) || mapStations[0];
  const pollutants = stationDetails?.pollutants || {};
  const aqi = stationDetails?.current_aqi || selectedMapData.current_aqi;
  const stationName = stationDetails?.site_id || selectedMapData.site_id;
  const stationTimestamp = stationDetails?.last_update || "Fetching..."; 
  
  const colors = ['#a855f7', '#3b82f6', '#14b8a6', '#f43f5e', '#f59e0b', '#ec4899', '#84cc16'];

  const getNaqiStatus = (value) => {
    if (value <= 50) return { label: 'Good', bg: '#00b050', text: '#fff', advice: 'Minimal impact' }; 
    if (value <= 100) return { label: 'Satisfactory', bg: '#92d050', text: '#121826', advice: 'Minor breathing discomfort' }; 
    if (value <= 200) return { label: 'Moderate', bg: '#facc15', text: '#121826', advice: 'Breathing discomfort to sensitive people' }; 
    if (value <= 300) return { label: 'Poor', bg: '#fb923c', text: '#121826', advice: 'Breathing discomfort on prolonged exposure' }; 
    if (value <= 400) return { label: 'Very Poor', bg: '#ef4444', text: '#fff', advice: 'Respiratory illness on prolonged exposure' }; 
    return { label: 'Severe', bg: '#9f1239', text: '#fff', advice: 'Affects healthy people seriously' }; 
  };

  const status = getNaqiStatus(aqi);

  // --- DATA SLICING FOR CHARTS ---
  let comprehensiveData = historyData.length > 0 ? historyData : [];
  
  if (historyData.length === 0 && stationDetails) {
      const singlePoint = { time: 'Now', AQI: aqi };
      Object.keys(pollutants).forEach(k => {
          singlePoint[k] = pollutants[k] === "NA" ? 0 : pollutants[k];
      });
      comprehensiveData = [singlePoint];
  }

  // Filter based on the selected time range
  const filteredHistoryData = comprehensiveData.slice(-timeRange);

  let specificChartTitle = activeChart;
  let specificChartValue = aqi;
  let isAqiChart = activeChart === 'AQI';
  if (!isAqiChart && pollutants[activeChart]) specificChartValue = pollutants[activeChart] === "NA" ? 0 : pollutants[activeChart];

  // Map the FILTERED data to the Bar Chart so they perfectly match
  const specificBarHistory = filteredHistoryData.map(item => ({
      time: item.time,
      value: Number(item[activeChart] || 0)
  }));

  const activeAlerts = Object.entries(pollutants)
    .map(([name, value]) => {
      const isOffline = value === null || value === undefined || value === "NA" || value === 0;
      if (isOffline) return null;

      const standardLimit = 100;
      const ratio = value / standardLimit; 
      let severityLabel = "Warning"; let severityColor = "#fb923c"; 
      if (ratio > 2.0) { severityLabel = "Critical"; severityColor = "#ef4444"; }
      if (ratio > 3.0) { severityLabel = "Hazardous"; severityColor = "#9f1239"; }
      return { name, value, limit: standardLimit, unit: "Index Score", isViolating: value > standardLimit, severityColor, severityLabel };
    }).filter(p => p && p.isViolating).sort((a, b) => (b.value) - (a.value)); 

  const createNumberedIcon = (aqiValue, bgColor, textColor) => {
    return L.divIcon({
      className: 'custom-div-icon',
      html: `<div style="
        background-color: ${bgColor}; 
        color: ${textColor}; 
        width: 28px; 
        height: 28px; 
        border-radius: 50%; 
        display: flex; 
        align-items: center; 
        justify-content: center; 
        font-size: 11px; 
        font-weight: 700; 
        border: 2px solid rgba(255,255,255,0.2); 
        box-shadow: 0 2px 5px rgba(0,0,0,0.5);
      ">${aqiValue}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      popupAnchor: [0, -14]
    });
  };

  return (
    <div className="app-container">
      <div className="sidebar">
        <div style={{ cursor: 'pointer', transition: 'transform 0.2s', ':hover': { transform: 'scale(1.05)' } }}>
          <img src={logo} alt="VayuWatch Logo" style={{ width: '46px', height: '46px' }} />
        </div>
      </div>

      <div className="main-content">
        <header className="header">
          <div className="header-left">
            <div className="header-title">
              <div className="header-logo-mobile">
                <img src={logo} alt="VayuWatch Logo" style={{ width: '40px', height: '40px' }} />
              </div>
              <div className="header-text-block">
                <span style={{ fontSize: '24px', letterSpacing: '-0.5px' }}>VayuWatch</span>
                <span className="header-subtitle">Indian Air Quality Monitor</span>
              </div>
            </div>

            <div className="search-wrapper">
              <div className="search-container">
                <Select 
                  components={{ DropdownIndicator }}
                  options={mapStations.map(site => ({ value: site.uid, label: site.site_id }))}
                  value={selectedMapData ? { value: selectedMapData.uid, label: selectedMapData.site_id } : null}
                  onChange={(opt) => {
                    setSelectedUid(opt.value);
                    setMapBounds(null); 
                    setActiveChart('AQI'); 
                    setActiveViewTab('overview'); 
                  }}
                  styles={searchStyles}
                  placeholder="Search station or city..."
                  isSearchable={true}
                />
              </div>
              
              <button 
                className="locate-btn" 
                onClick={handleLocateMe} 
                disabled={isLocating}
                title="Find nearest station"
              >
                {isLocating ? "⏳" : "📍"}
              </button>
            </div>

          </div>
          <LiveClock serverUpdateTime={stationTimestamp} />
        </header>

        <div className="top-nav">
          <button className={`nav-tab ${activeViewTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveViewTab('overview')}>Overview</button>
          <button className={`nav-tab ${activeViewTab === 'maps' ? 'active' : ''}`} onClick={() => setActiveViewTab('maps')}>Maps</button>
          <button className={`nav-tab ${activeViewTab === 'information' ? 'active' : ''}`} onClick={() => setActiveViewTab('information')}>Information</button>
        </div>

        <div style={{ opacity: loadingDetails ? 0.4 : 1, transition: 'opacity 0.3s ease', pointerEvents: loadingDetails ? 'none' : 'auto' }}>
          
          {activeViewTab === 'overview' && (
            <div className="dashboard-grid">
              <div className="left-column">
                
                <div style={{ marginBottom: '5px', padding: '0 10px' }}>
                  <h2 style={{ marginTop: 0, marginBottom: '8px', fontSize: '18px', color: '#f8fafc', fontWeight: 600 }}>
                    Real-Time Atmospheric Monitoring
                  </h2>
                  <p style={{ fontSize: '14px', color: '#94a3b8', lineHeight: '1.5', margin: 0 }}>
                    Welcome to VayuWatch. This interface actively monitors the National Air Quality Index (NAQI) and critical atmospheric pollutants using real-time telemetry from the WAQI Project. Select any parameter below to analyze localized environmental trends.
                  </p>
                </div>

                <div className={`hero-card interactive-card ${activeChart === 'AQI' ? 'active-card' : ''}`} style={{ backgroundColor: status.bg }} onClick={() => setActiveChart('AQI')}>
                  <div>
                    <div className="hero-aqi-number" style={{ color: status.text }}>{aqi}</div>
                    <div style={{ fontSize: '14px', fontWeight: 'bold', opacity: 0.8, color: status.text }}>Indian NAQI</div>
                  </div>
                  <div style={{ color: status.text }}>
                    <div className="hero-aqi-label">{status.label}</div>
                    <div className="hero-health-advice">{status.advice}</div>
                  </div>
                  
                  <div className="hero-station-info" style={{ color: status.text, borderLeftColor: `${status.text}40`, borderTopColor: `${status.text}40` }}>
                    <div style={{ fontSize: '13px', fontWeight: 'bold', opacity: 0.8, textTransform: 'uppercase', marginBottom: '5px' }}>
                      Monitoring Station
                    </div>
                    <div style={{ fontSize: '18px', fontWeight: '700', maxWidth: '280px', lineHeight: '1.2' }}>
                      {stationName}
                    </div>
                  </div>
                </div>

                <div className="panel">
                  {/* DYNAMIC HEADER WITH TOGGLES */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                    <h3 style={{ margin: 0 }}>Comprehensive Pollutant Trend</h3>
                    <div style={{ display: 'flex', backgroundColor: '#0f172a', borderRadius: '8px', padding: '4px', border: '1px solid #334155' }}>
                      {[6, 12, 24].map(hours => (
                        <button
                          key={hours}
                          onClick={() => setTimeRange(hours)}
                          style={{
                            background: timeRange === hours ? '#3b82f6' : 'transparent',
                            color: timeRange === hours ? '#fff' : '#94a3b8',
                            border: 'none',
                            padding: '4px 12px',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease'
                          }}
                        >
                          {hours}h
                        </button>
                      ))}
                    </div>
                  </div>

                  <div style={{ height: '300px', width: '100%' }}>
                    <ResponsiveContainer>
                      <LineChart data={filteredHistoryData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                        <XAxis dataKey="time" stroke="#94a3b8" tick={{fontSize: 12}} />
                        <YAxis stroke="#94a3b8" tick={{fontSize: 12}} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }} />
                        <Legend wrapperStyle={{ paddingTop: '15px' }} />
                        {Object.keys(pollutants).map((key, index) => (
                          <Line key={key} type="monotone" dataKey={key} stroke={colors[index % colors.length]} strokeWidth={3} dot={{r: 4, fill: '#0f172a', strokeWidth: 2}} />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="panel">
                  <h3>Current Pollutants Breakdown</h3>
                  <div className="pollutant-grid">
                    {Object.entries(pollutants).map(([name, rawValue], index) => {
                      const color = colors[index % colors.length];
                      
                      const isOffline = rawValue === null || rawValue === undefined || rawValue === "NA" || rawValue === 0;
                      const displayValue = isOffline ? "NA" : rawValue;
                      const gaugeValue = isOffline ? 0 : rawValue;

                      return (
                        <div className={`kpi-card interactive-card ${activeChart === name ? 'active-card' : ''}`} key={name} onClick={() => setActiveChart(name)}>
                          <div className="kpi-header">
                            <h4 style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 15px 0' }}>
                              {name}
                              {isOffline && <span style={{ color: '#ef4444', fontSize: '9px', background: '#450a0a', padding: '3px 6px', borderRadius: '4px', border: '1px solid #7f1d1d' }}>OFFLINE</span>}
                            </h4>
                          </div>
                          <div className="kpi-top-row">
                            <div className="kpi-text">
                              <h2 style={{ color: isOffline ? '#64748b' : '#f8fafc' }}>
                                {displayValue} 
                                {!isOffline && <span className="kpi-unit">iAQI</span>}
                              </h2>
                            </div>
                            <HalfGauge value={gaugeValue} max={150} color={isOffline ? '#334155' : color} />
                          </div>
                          
                          {!isOffline ? (
                            <Sparkline currentValue={gaugeValue} color={color} />
                          ) : (
                            <div style={{ height: '40px', width: '100%', marginTop: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', fontSize: '11px', fontStyle: 'italic' }}>
                              No historical data
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="right-column">
                <div className="panel" style={{ padding: '10px' }}>
                  <div style={{ height: '350px', width: '100%', borderRadius: '12px', overflow: 'hidden' }}>
                    <MapContainer center={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]} zoom={16} style={{ height: '100%', width: '100%' }} zoomControl={false}>
                      <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution="&copy; Esri" />
                      <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}" />
                      
                      <MapUpdater 
                        center={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]} 
                        bounds={mapBounds} 
                      />
                      
                      <AutoPopupMarker position={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]}>
                        <strong>{stationName}</strong>
                      </AutoPopupMarker>
                      
                      {userLocation && (
                        <AutoPopupMarker position={[userLocation.lat, userLocation.lon]} icon={userLocationIcon}>
                          <strong>You are here!</strong>
                        </AutoPopupMarker>
                      )}
                    </MapContainer>
                  </div>
                </div>

                <div className="panel">
                  {/* BAR CHART HEADER UPDATES BASED ON SELECTED TIME RANGE */}
                  <h3><span>{specificChartTitle} Trend ({timeRange}h)</span><span style={{color: getNaqiStatus(specificChartValue).bg, fontSize: '14px', float: 'right'}}>{specificChartValue} {isAqiChart ? '' : 'Index'}</span></h3>
                  <div style={{ height: '180px', width: '100%', marginTop: '15px' }}>
                    <ResponsiveContainer>
                      <BarChart data={specificBarHistory} margin={{ top: 5, right: 0, left: -30, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                        <XAxis dataKey="time" stroke="#94a3b8" tick={{fontSize: 10}} minTickGap={15} />
                        <YAxis stroke="#94a3b8" tick={{fontSize: 10}} />
                        <Tooltip cursor={{fill: '#1e293b'}} contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff', fontSize: '12px' }} />
                        <Bar dataKey="value" radius={[2, 2, 0, 0]}>
                          {specificBarHistory.map((entry, index) => (<Cell key={`cell-${index}`} fill={getNaqiStatus(entry.value).bg} />))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="panel">
                  <h3>Active NAAQS Violations</h3>
                  <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: '-10px', marginBottom: '15px' }}>Parameters exceeding Satisfactory limits.</p>
                  {activeAlerts.length === 0 ? (
                    <div style={{ padding: '15px', borderRadius: '8px', backgroundColor: '#064e3b', border: '1px solid #047857', color: '#34d399', textAlign: 'center' }}>
                      <span style={{ fontSize: '20px', display: 'block', marginBottom: '5px' }}>✅</span>All parameters safe.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {activeAlerts.map(alert => (
                        <div key={alert.name} style={{ padding: '12px 15px', borderRadius: '8px', backgroundColor: '#0f172a', borderLeft: `4px solid ${alert.severityColor}`, border: `1px solid ${alert.severityColor}40`, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div><span style={{ fontWeight: 'bold', fontSize: '15px' }}>{alert.name} </span><span style={{ color: '#94a3b8', fontSize: '13px' }}>is elevated</span></div>
                            <div style={{ fontSize: '18px', fontWeight: 'bold', color: alert.severityColor }}>{alert.value} {alert.unit}</div>
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748b', display: 'flex', justifyContent: 'space-between' }}>
                            <span>Status: <strong style={{color: alert.severityColor}}>{alert.severityLabel}</strong></span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeViewTab === 'maps' && (
            <div className="full-map-container">
              <MapContainer 
                center={[22.5937, 78.9629]} 
                zoom={5} 
                style={{ height: '100%', width: '100%', minHeight: '450px', position: 'absolute', top: 0, left: 0 }}
              >
                <TileLayer 
                  url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" 
                  attribution="&copy; <a href='https://www.openstreetmap.org/copyright'>OpenStreetMap</a> contributors &copy; <a href='https://carto.com/attributions'>CARTO</a>" 
                />
                
                {mapStations.map(site => {
                  const siteAqi = site.current_aqi || 0;
                  const siteStatus = getNaqiStatus(siteAqi);
                  
                  if (!site.lat || !site.lon || (site.lat === 20.59 && site.lon === 78.96)) return null;

                  const numberedIcon = createNumberedIcon(siteAqi, siteStatus.bg, siteStatus.text);

                  return (
                    <Marker
                      key={site.uid}
                      position={[site.lat, site.lon]}
                      icon={numberedIcon}
                      eventHandlers={{
                        click: () => {
                          setSelectedUid(site.uid);
                          setActiveViewTab('overview'); 
                        }
                      }}
                    >
                      <Popup>
                        <div>
                          <strong>{site.site_id}</strong><br/>
                          Current AQI: <b>{siteAqi}</b> ({siteStatus.label})
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}

                {userLocation && (
                  <Marker position={[userLocation.lat, userLocation.lon]} icon={userLocationIcon}>
                    <Popup><strong>You are here!</strong></Popup>
                  </Marker>
                )}

              </MapContainer>
            </div>
          )}

          {activeViewTab === 'information' && <InformationView />}
        </div>
        
        {/* ADDED THE VAYUWATCH AI CHAT HERE */}
        <VayuWatchChat stationUid={selectedUid} />

        <Analytics />
      </div>
    </div>
  );
}

export default App;