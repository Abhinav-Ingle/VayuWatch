// // // // import React, { useState, useEffect, useRef } from 'react';
// // // // import axios from 'axios';
// // // // import Select, { components } from 'react-select';
// // // // import { LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
// // // // import { MapContainer, TileLayer, Marker, Popup, useMap} from 'react-leaflet';
// // // // import 'leaflet/dist/leaflet.css';
// // // // import { Analytics } from "@vercel/analytics/react"
// // // // import L from 'leaflet';
// // // // import jsPDF from 'jspdf';
// // // // import autoTable from 'jspdf-autotable';
// // // // import './App.css';
// // // // import logo from './logo.png';

// // // // // Fix Leaflet icons
// // // // delete L.Icon.Default.prototype._getIconUrl;
// // // // L.Icon.Default.mergeOptions({
// // // //   iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
// // // //   iconUrl: require('leaflet/dist/images/marker-icon.png'),
// // // //   shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
// // // // });

// // // // const DropdownIndicator = (props) => (
// // // //   <components.DropdownIndicator {...props}>
// // // //     <span style={{ fontSize: '16px', filter: 'grayscale(100%)' }}>🔍</span>
// // // //   </components.DropdownIndicator>
// // // // );

// // // // const getSearchStyles = (isLightMode) => ({
// // // //   control: (base) => ({
// // // //     ...base, 
// // // //     backgroundColor: 'var(--bg-panel)', 
// // // //     borderColor: 'var(--border-hover)', 
// // // //     color: 'var(--text-main)', 
// // // //     width: '100%', 
// // // //     boxShadow: 'none', 
// // // //     borderRadius: '8px', 
// // // //     '&:hover': { borderColor: 'var(--accent)' }
// // // //   }),
// // // //   singleValue: (base) => ({ ...base, color: 'var(--text-main)' }),
// // // //   input: (base) => ({ ...base, color: 'var(--text-main)' }),
// // // //   menu: (base) => ({ ...base, backgroundColor: 'var(--bg-panel)', border: '1px solid var(--border-hover)', zIndex: 9999 }),
// // // //   option: (base, state) => ({ ...base, backgroundColor: state.isFocused ? (isLightMode ? '#e2e8f0' : '#334155') : 'var(--bg-panel)', color: 'var(--text-main)', cursor: 'pointer' }),
// // // //   placeholder: (base) => ({ ...base, color: 'var(--text-muted)' })
// // // // });

// // // // const getDistanceFromLatLonInKm = (lat1, lon1, lat2, lon2) => {
// // // //   const R = 6371; 
// // // //   const dLat = (lat2 - lat1) * (Math.PI / 180);
// // // //   const dLon = (lon2 - lon1) * (Math.PI / 180);
// // // //   const a = 
// // // //     Math.sin(dLat / 2) * Math.sin(dLat / 2) +
// // // //     Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2); 
// // // //   const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); 
// // // //   return R * c; 
// // // // };

// // // // const userLocationIcon = L.divIcon({
// // // //   className: 'custom-user-icon',
// // // //   html: `<div class="user-location-dot"></div>`,
// // // //   iconSize: [16, 16],
// // // //   iconAnchor: [8, 8],
// // // //   popupAnchor: [0, -10]
// // // // });

// // // // const AutoPopupMarker = ({ position, icon, children }) => {
// // // //   const markerRef = useRef(null);
// // // //   useEffect(() => {
// // // //     const timer = setTimeout(() => {
// // // //       if (markerRef.current) markerRef.current.openPopup();
// // // //     }, 100);
// // // //     return () => clearTimeout(timer);
// // // //   }, [position]);
// // // //   return icon ? (
// // // //     <Marker position={position} icon={icon} ref={markerRef}>
// // // //       <Popup autoClose={false} closeOnClick={false}>{children}</Popup>
// // // //     </Marker>
// // // //   ) : (
// // // //     <Marker position={position} ref={markerRef}>
// // // //       <Popup autoClose={false} closeOnClick={false}>{children}</Popup>
// // // //     </Marker>
// // // //   );
// // // // };

// // // // const VayuWatchChat = ({ stationUid, stationName, isLightMode }) => {
// // // //   const [isOpen, setIsOpen] = useState(false);
// // // //   const [messages, setMessages] = useState([
// // // //     { text: `Hi! I'm the VayuWatch AI. Ask me about the air quality at ${stationName || 'this station'} or general environment questions!`, sender: "ai" }
// // // //   ]);
// // // //   const [input, setInput] = useState("");
// // // //   const [loading, setLoading] = useState(false);
// // // //   const messagesEndRef = useRef(null);

// // // //   const scrollToBottom = () => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); };
// // // //   useEffect(() => { scrollToBottom(); }, [messages]);
// // // //   useEffect(() => {
// // // //     if (stationName) {
// // // //       setMessages([{ text: `Hi! I'm the VayuWatch AI. Ask me about the air quality at ${stationName} or general environment questions!`, sender: "ai" }]);
// // // //     }
// // // //   }, [stationName]);

// // // //   const sendMessage = async () => {
// // // //     if (!input.trim() || !stationUid) return;
// // // //     const userMessage = input;
// // // //     setMessages(prev => [...prev, { text: userMessage, sender: "user" }]);
// // // //     setInput("");
// // // //     setLoading(true);
// // // //     try {
// // // //       const response = await fetch("https://vayuwatch.onrender.com/api/chat", {
// // // //         method: "POST", headers: { "Content-Type": "application/json" },
// // // //         body: JSON.stringify({ message: userMessage, uid: stationUid, stationName: stationName })
// // // //       });
// // // //       const data = await response.json();
// // // //       if (data.status === "success") { setMessages(prev => [...prev, { text: data.reply, sender: "ai" }]); } 
// // // //       else { setMessages(prev => [...prev, { text: data.message, sender: "ai" }]); }
// // // //     } catch (error) {
// // // //       setMessages(prev => [...prev, { text: "Network error. Server might be sleeping.", sender: "ai" }]);
// // // //     }
// // // //     setLoading(false);
// // // //   };

// // // //   return (
// // // //     <div style={{ position: 'fixed', bottom: '30px', right: '30px', zIndex: 9999, fontFamily: 'Inter, sans-serif' }}>
// // // //       {!isOpen && (
// // // //         <button 
// // // //           onClick={() => setIsOpen(true)}
// // // //           style={{
// // // //             backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '50%', width: '60px', height: '60px', 
// // // //             fontSize: '24px', cursor: 'pointer', boxShadow: '0 4px 15px var(--map-shadow)', display: 'flex', justifyContent: 'center', alignItems: 'center', transition: 'transform 0.2s'
// // // //           }}
// // // //           onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
// // // //           onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
// // // //         >
// // // //           <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"></rect><circle cx="12" cy="5" r="2"></circle><path d="M12 7v4"></path><line x1="8" y1="16" x2="8" y2="16"></line><line x1="16" y1="16" x2="16" y2="16"></line></svg>
// // // //         </button>
// // // //       )}

// // // //       {isOpen && (
// // // //         <div style={{
// // // //           width: '340px', height: '480px', backgroundColor: 'var(--bg-panel)', borderRadius: '16px', boxShadow: '0 10px 25px var(--map-shadow)',
// // // //           display: 'flex', flexDirection: 'column', overflow: 'hidden', border: '1px solid var(--border-color)'
// // // //         }}>
// // // //           <div style={{ backgroundColor: 'var(--accent)', color: 'white', padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
// // // //             <span style={{ fontWeight: '700', fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
// // // //               <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"></rect><circle cx="12" cy="5" r="2"></circle><path d="M12 7v4"></path><line x1="8" y1="16" x2="8" y2="16"></line><line x1="16" y1="16" x2="16" y2="16"></line></svg>
// // // //               VayuWatch AI
// // // //             </span>
// // // //             <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '20px', lineHeight: 1 }}>✖</button>
// // // //           </div>
// // // //           <div style={{ flex: 1, padding: '15px', overflowY: 'auto', backgroundColor: 'var(--bg-main)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
// // // //             {messages.map((msg, idx) => (
// // // //               <div key={idx} style={{ 
// // // //                 alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
// // // //                 backgroundColor: msg.sender === 'user' ? 'var(--accent)' : 'var(--bg-panel)',
// // // //                 color: msg.sender === 'user' ? 'white' : 'var(--text-main)',
// // // //                 padding: '12px 16px', borderRadius: '18px', maxWidth: '85%', fontSize: '14px', lineHeight: '1.4',
// // // //                 borderBottomRightRadius: msg.sender === 'user' ? '4px' : '18px', borderBottomLeftRadius: msg.sender === 'ai' ? '4px' : '18px',
// // // //                 border: msg.sender === 'ai' ? '1px solid var(--border-color)' : 'none', boxShadow: msg.sender === 'ai' ? '0 2px 5px rgba(0,0,0,0.05)' : 'none'
// // // //               }}>{msg.text}</div>
// // // //             ))}
// // // //             {loading && <div style={{ alignSelf: 'flex-start', fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic', paddingLeft: '5px' }}>AI is analyzing data...</div>}
// // // //             <div ref={messagesEndRef} />
// // // //           </div>
// // // //           <div style={{ display: 'flex', padding: '15px', backgroundColor: 'var(--bg-panel)', borderTop: '1px solid var(--border-color)' }}>
// // // //             <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && sendMessage()} placeholder="Ask about this station..."
// // // //               style={{ flex: 1, padding: '10px 15px', borderRadius: '20px', border: '1px solid var(--border-hover)', backgroundColor: 'var(--bg-input)', color: 'var(--text-main)', outline: 'none' }} />
// // // //             <button onClick={sendMessage} style={{ marginLeft: '10px', backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '50%', width: '40px', height: '40px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>➤</button>
// // // //           </div>
// // // //         </div>
// // // //       )}
// // // //     </div>
// // // //   );
// // // // };

// // // // const InformationView = () => {
// // // //   const [activeTab, setActiveTab] = useState('naqi');
// // // //   return (
// // // //     <div className="panel" style={{ display: 'flex', flexDirection: 'column' }}>
// // // //       <div className="info-tabs">
// // // //         <button className={`info-tab-btn ${activeTab === 'naqi' ? 'active' : ''}`} onClick={() => setActiveTab('naqi')}>Understanding NAQI</button>
// // // //         <button className={`info-tab-btn ${activeTab === 'glossary' ? 'active' : ''}`} onClick={() => setActiveTab('glossary')}>Pollutant Glossary</button>
// // // //         <button className={`info-tab-btn ${activeTab === 'health' ? 'active' : ''}`} onClick={() => setActiveTab('health')}>Health & Safety Tips</button>
// // // //       </div>
// // // //       <div className="info-body">
// // // //         {activeTab === 'naqi' && (
// // // //           <div>
// // // //             <h2>How is the Air Quality Index calculated?</h2>
// // // //             <p>The Indian National Air Quality Index (NAQI) transforms complex chemical data into a single, easy-to-understand number. It operates on the <strong>"Maximum Operator" rule</strong>.</p>
// // // //             <table className="naqi-table">
// // // //               <thead><tr><th>NAQI Range</th><th>Category</th><th>Color Code</th></tr></thead>
// // // //               <tbody>
// // // //                 <tr><td>0 - 50</td><td>Good</td><td><span style={{color: '#00b050', fontWeight: 'bold'}}>Green</span></td></tr>
// // // //                 <tr><td>51 - 100</td><td>Satisfactory</td><td><span style={{color: '#92d050', fontWeight: 'bold'}}>Light Green</span></td></tr>
// // // //                 <tr><td>101 - 200</td><td>Moderate</td><td><span style={{color: '#facc15', fontWeight: 'bold'}}>Yellow</span></td></tr>
// // // //                 <tr><td>201 - 300</td><td>Poor</td><td><span style={{color: '#fb923c', fontWeight: 'bold'}}>Orange</span></td></tr>
// // // //                 <tr><td>301 - 400</td><td>Very Poor</td><td><span style={{color: '#ef4444', fontWeight: 'bold'}}>Red</span></td></tr>
// // // //                 <tr><td>401 - 500</td><td>Severe</td><td><span style={{color: '#9f1239', fontWeight: 'bold'}}>Dark Red</span></td></tr>
// // // //               </tbody>
// // // //             </table>
// // // //           </div>
// // // //         )}
// // // //         {activeTab === 'glossary' && (
// // // //           <div>
// // // //             <h2>Common Pollutants Defined</h2>
// // // //             <div className="glossary-grid">
// // // //               <div className="glossary-card"><h4>PM2.5 (Fine Particulate)</h4><p>Microscopic particles less than 2.5 microns wide. Mostly from combustion.</p></div>
// // // //               <div className="glossary-card"><h4>PM10 (Coarse Particulate)</h4><p>Inhalable particles like dust, pollen, and mold.</p></div>
// // // //               <div className="glossary-card"><h4>Ozone (O3)</h4><p>Ground-level ozone is created by chemical reactions between exhaust fumes and sunlight.</p></div>
// // // //               <div className="glossary-card"><h4>Carbon Monoxide (CO)</h4><p>A colorless, odorless gas produced by burning fossil fuels.</p></div>
// // // //               <div className="glossary-card"><h4>Nitrogen Dioxide (NO2)</h4><p>A highly reactive gas largely produced by car exhausts.</p></div>
// // // //               <div className="glossary-card"><h4>Sulphur Dioxide (SO2)</h4><p>Generated by burning coal and oil.</p></div>
// // // //             </div>
// // // //           </div>
// // // //         )}
// // // //         {activeTab === 'health' && (
// // // //           <div>
// // // //             <h2>Actionable Safety Guidelines</h2>
// // // //             <ul style={{ display: 'flex', flexDirection: 'column', gap: '15px', paddingLeft: '20px' }}>
// // // //               <li><strong>Moderate:</strong> Individuals with severe asthma should consider avoiding heavy outdoor cardio.</li>
// // // //               <li><strong>Poor:</strong> Keep residential windows closed during peak traffic hours. Masks recommended for sensitive groups.</li>
// // // //               <li><strong>Very Poor:</strong> Avoid all outdoor strenuous exercise. Run HEPA air purifiers indoors.</li>
// // // //               <li><strong>Severe:</strong> Emergency condition. Remain indoors and seal windows.</li>
// // // //             </ul>
// // // //           </div>
// // // //         )}
// // // //       </div>
// // // //     </div>
// // // //   );
// // // // };

// // // // const LiveClock = ({ serverUpdateTime }) => {
// // // //   const [time, setTime] = useState(new Date());
// // // //   useEffect(() => { const timerId = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(timerId); }, []);
// // // //   const secDeg = (time.getSeconds() / 60) * 360;
// // // //   const minDeg = (time.getMinutes() / 60) * 360 + (time.getSeconds() / 60) * 6;
// // // //   const hrDeg = ((time.getHours() % 12) / 12) * 360 + (time.getMinutes() / 60) * 30;

// // // //   const formatApiTime = (apiString) => {
// // // //     if (!apiString || apiString === "Fetching..." || apiString.includes("Test")) return apiString;
// // // //     try {
// // // //       const [datePart, timePart] = apiString.split(' ');
// // // //       const [day, month, year] = datePart.split('-');
// // // //       const [hour, min] = timePart.split(':');
// // // //       const dateObj = new Date(year, month - 1, day, hour, min);
// // // //       return dateObj.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
// // // //     } catch (e) { return apiString; }
// // // //   };

// // // //   const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
// // // //   return (
// // // //     <div className="clock-wrapper">
// // // //       <div className="clock-text">
// // // //         <span style={{fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600}}>Data Updated On</span>
// // // //         <span style={{fontSize: '13px', color: 'var(--text-main)', fontWeight: 600}}>{formatApiTime(serverUpdateTime)}</span>
// // // //       </div>
// // // //       <div className="analog-clock-detailed">
// // // //         {numbers.map(num => ( <div key={num} className={`clock-number num${num}`}><span>{num}</span></div> ))}
// // // //         <div className="hand-hour-detailed" style={{ transform: `rotate(${hrDeg}deg)` }}></div>
// // // //         <div className="hand-minute-detailed" style={{ transform: `rotate(${minDeg}deg)` }}></div>
// // // //         <div className="hand-second-detailed" style={{ transform: `rotate(${secDeg}deg)` }}></div>
// // // //         <div className="clock-center-detailed"></div>
// // // //       </div>
// // // //     </div>
// // // //   );
// // // // };

// // // // const HalfGauge = ({ value, max, color }) => {
// // // //   const safeValue = isNaN(value) ? 0 : Math.min(value, max);
// // // //   const strokeDashoffset = (Math.PI * 30) - (safeValue / max) * (Math.PI * 30);
// // // //   return (
// // // //     <div className="gauge-container">
// // // //       <svg viewBox="0 0 80 40" style={{ overflow: 'visible' }}>
// // // //         <path d="M 10 40 A 30 30 0 0 1 70 40" fill="none" stroke="var(--border-color)" strokeWidth="8" strokeLinecap="round" />
// // // //         <path d="M 10 40 A 30 30 0 0 1 70 40" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={Math.PI * 30} strokeDashoffset={strokeDashoffset} style={{ transition: '1s ease-in-out' }} />
// // // //       </svg>
// // // //     </div>
// // // //   );
// // // // };

// // // // const Sparkline = ({ currentValue, color }) => {
// // // //   const mockData = [ { val: currentValue * 0.8 }, { val: currentValue * 0.85 }, { val: currentValue * 0.95 }, { val: currentValue * 0.9 }, { val: currentValue } ];
// // // //   return (
// // // //     <div style={{ height: '40px', width: '100%', marginTop: '15px' }}>
// // // //       <ResponsiveContainer><LineChart data={mockData}><Line type="monotone" dataKey="val" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer>
// // // //     </div>
// // // //   );
// // // // };

// // // // const MapUpdater = ({ center, bounds }) => {
// // // //   const map = useMap();
// // // //   useEffect(() => {
// // // //     if (bounds) map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
// // // //     else if (center) map.setView(center, 16);
// // // //   }, [center, bounds, map]);
// // // //   return null;
// // // // };

// // // // // --- MAIN APP ---
// // // // function App() {
// // // //   const [mapStations, setMapStations] = useState([]);
// // // //   const [selectedUid, setSelectedUid] = useState(null);
// // // //   const [stationDetails, setStationDetails] = useState(null);
// // // //   const [historyData, setHistoryData] = useState([]); 
  
// // // //   const [loadingMap, setLoadingMap] = useState(true);
// // // //   const [loadingDetails, setLoadingDetails] = useState(false);
// // // //   const [activeChart, setActiveChart] = useState('AQI');
  
// // // //   const [timeRange, setTimeRange] = useState(12);
// // // //   const [isLocating, setIsLocating] = useState(false);
// // // //   const [userLocation, setUserLocation] = useState(null); 
// // // //   const [mapBounds, setMapBounds] = useState(null);
// // // //   const [activeViewTab, setActiveViewTab] = useState('overview');
// // // //   const [isLightMode, setIsLightMode] = useState(false);

// // // //   // Map Pollutant Parameter state
// // // //   const [mapParameter, setMapParameter] = useState('AQI'); 

// // // //   // Modal & Export States
// // // //   const [showExportModal, setShowExportModal] = useState(false);
// // // //   const [exportFormat, setExportFormat] = useState('csv'); 
// // // //   const [availableDates, setAvailableDates] = useState([]);
// // // //   const [pickingDate, setPickingDate] = useState(null); 
// // // //   const [calendarMonth, setCalendarMonth] = useState(new Date());
// // // //   const [rangeStart, setRangeStart] = useState(null);
// // // //   const [rangeEnd, setRangeEnd] = useState(null);
// // // //   const [isDownloading, setIsDownloading] = useState(false);

// // // //   useEffect(() => {
// // // //     if (isLightMode) document.body.classList.add('light-mode');
// // // //     else document.body.classList.remove('light-mode');
// // // //   }, [isLightMode]);

// // // //   useEffect(() => {
// // // //     axios.get(`https://vayuwatch.onrender.com/api/all-stations?t=${new Date().getTime()}`)
// // // //       .then(response => {
// // // //         if(response.data.status === "success" && response.data.data.sites.length > 0) {
// // // //             setMapStations(response.data.data.sites);
// // // //             setSelectedUid(response.data.data.sites[0].uid);
// // // //         }
// // // //         setLoadingMap(false);
// // // //       }).catch(() => setLoadingMap(false));
// // // //   }, []);

// // // //   useEffect(() => {
// // // //     if (!selectedUid) return;
    
// // // //     const fetchStationData = (isInitialLoad = false) => {
// // // //       if (isInitialLoad) setLoadingDetails(true);
      
// // // //       const fetchLive = axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}`);
// // // //       const fetchHistory = axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}/history`);

// // // //       Promise.all([fetchLive, fetchHistory])
// // // //         .then(([liveRes, historyRes]) => {
// // // //           if (liveRes.data.status === "success") setStationDetails(liveRes.data.data);
// // // //           if (historyRes.data.status === "success") setHistoryData(historyRes.data.data);
// // // //           else if (isInitialLoad) setHistoryData([]);
          
// // // //           if (isInitialLoad) setLoadingDetails(false);
// // // //         })
// // // //         .catch(() => {
// // // //           if (isInitialLoad) { setLoadingDetails(false); setHistoryData([]); }
// // // //         });

// // // //       axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}/available-dates`)
// // // //         .then(res => {
// // // //           if (res.data.status === "success") setAvailableDates(res.data.available_dates);
// // // //         }).catch(() => {});
// // // //     };

// // // //     fetchStationData(true);
// // // //     const refreshTimer = setInterval(() => { fetchStationData(false); }, 30000); 
// // // //     return () => clearInterval(refreshTimer);

// // // //   }, [selectedUid]);

// // // //   const handleExecuteDownload = async () => {
// // // //     if (!rangeStart || !rangeEnd) {
// // // //       alert("Please select both a start and end date.");
// // // //       return;
// // // //     }
    
// // // //     setIsDownloading(true);
    
// // // //     try {
// // // //       const res = await axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}/history?start=${rangeStart}&end=${rangeEnd}`);
// // // //       const exportData = res.data.data;

// // // //       if (!exportData || exportData.length === 0) {
// // // //         alert("No data available for the selected dates.");
// // // //         setIsDownloading(false);
// // // //         return;
// // // //       }

// // // //       if (exportFormat === 'csv') {
// // // //         const headers = ["Date & Time", "AQI", "PM2.5", "PM10", "NO2", "CO", "SO2", "OZONE", "Temperature", "Humidity"];
// // // //         const csvRows = exportData.map(row => {
// // // //           const timeVal = row.timestamp || row.time;
// // // //           return [timeVal, row.AQI, row['PM2.5'], row.PM10, row.NO2, row.CO, row.SO2, row.OZONE, row.TEMPERATURE || 'NA', row.HUMIDITY || 'NA'].join(',');
// // // //         });
// // // //         const csvContent = [headers.join(','), ...csvRows].join('\n');
// // // //         const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
// // // //         const url = URL.createObjectURL(blob);
// // // //         const link = document.createElement('a');
// // // //         link.href = url;
// // // //         link.setAttribute('download', `VayuWatch_${stationName?.replace(/\s+/g, '_')}_${rangeStart}_to_${rangeEnd}.csv`);
// // // //         document.body.appendChild(link);
// // // //         link.click();
// // // //         document.body.removeChild(link);

// // // //       } else {
// // // //         const doc = new jsPDF('landscape'); 
        
// // // //         doc.setFontSize(18); doc.setTextColor(59, 130, 246);
// // // //         doc.text("VayuWatch Air Quality Report", 14, 20);
// // // //         doc.setFontSize(11); doc.setTextColor(50, 50, 50);
// // // //         doc.text(`Station: ${stationName}`, 14, 30);
// // // //         doc.text(`Range: ${rangeStart} to ${rangeEnd}`, 14, 37);

// // // //         const tableColumn = ["Date & Time", "AQI", "PM2.5", "PM10", "NO2", "CO", "SO2", "O3", "Temp", "Hum"];
// // // //         const tableRows = exportData.map(row => {
// // // //           const timeVal = row.timestamp || row.time;
// // // //           return [
// // // //             timeVal, row.AQI || "-", row['PM2.5'] || "-", row.PM10 || "-", row.NO2 || "-", row.CO || "-", row.SO2 || "-", row.OZONE || "-", 
// // // //             row.TEMPERATURE ? `${row.TEMPERATURE}°C` : "-", row.HUMIDITY ? `${row.HUMIDITY}%` : "-"
// // // //           ]
// // // //         });

// // // //         // Use EXPLICIT autoTable function call to prevent freeze
// // // //         autoTable(doc, {
// // // //           head: [tableColumn], body: tableRows, startY: 45, theme: 'striped',
// // // //           styles: { fontSize: 8, halign: 'center', cellPadding: 2 },
// // // //           headStyles: { fillColor: [59, 130, 246], textColor: 255 }
// // // //         });
        
// // // //         doc.save(`VayuWatch_${stationName?.replace(/\s+/g, '_')}_${rangeStart}_to_${rangeEnd}.pdf`);
// // // //       }

// // // //       setShowExportModal(false);
// // // //       setRangeStart(null);
// // // //       setRangeEnd(null);
      
// // // //     } catch (error) {
// // // //       alert("Failed to fetch data for export.");
// // // //     }
    
// // // //     setIsDownloading(false);
// // // //   };

// // // //   const renderModalCalendar = () => {
// // // //     const year = calendarMonth.getFullYear();
// // // //     const month = calendarMonth.getMonth();
// // // //     const firstDayIndex = new Date(year, month, 1).getDay();
// // // //     const totalDays = new Date(year, month + 1, 0).getDate();
// // // //     const cells = [];
    
// // // //     // EXPLICIT className required for CSS Grid alignment
// // // //     for (let i = 0; i < firstDayIndex; i++) { 
// // // //       cells.push(<div key={`empty-${i}`} className="calendar-day-cell" style={{visibility: 'hidden'}} />); 
// // // //     }
    
// // // //     for (let day = 1; day <= totalDays; day++) {
// // // //       const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
// // // //       const hasData = availableDates.includes(dateString);
// // // //       const isSelected = (pickingDate === 'start' && rangeStart === dateString) || 
// // // //                          (pickingDate === 'end' && rangeEnd === dateString) ||
// // // //                          (rangeStart === dateString) || (rangeEnd === dateString);
      
// // // //       cells.push(
// // // //         <button
// // // //           key={day}
// // // //           className={`calendar-day-cell ${hasData ? 'calendar-day-has-data' : ''} ${isSelected ? 'calendar-day-selected' : ''}`}
// // // //           onClick={() => {
// // // //             if (pickingDate === 'start') {
// // // //               setRangeStart(dateString); setPickingDate(null);
// // // //             } else if (pickingDate === 'end') {
// // // //               if (rangeStart && new Date(dateString) < new Date(rangeStart)) {
// // // //                 alert("End date cannot be before start date!");
// // // //               } else {
// // // //                 setRangeEnd(dateString); setPickingDate(null);
// // // //               }
// // // //             }
// // // //           }}
// // // //         >
// // // //           {day}
// // // //         </button>
// // // //       );
// // // //     }
// // // //     return cells;
// // // //   };

// // // //   const handleLocateMe = () => {
// // // //     if (!navigator.geolocation) { alert("Geolocation not supported."); return; }
// // // //     setIsLocating(true);
// // // //     navigator.geolocation.getCurrentPosition(
// // // //       (position) => {
// // // //         const userLat = position.coords.latitude; const userLon = position.coords.longitude;
// // // //         setUserLocation({ lat: userLat, lon: userLon });
// // // //         if (mapStations.length === 0) { setIsLocating(false); return; }

// // // //         let nearestStation = null; let minDistance = Infinity;
// // // //         mapStations.forEach(station => {
// // // //           const dist = getDistanceFromLatLonInKm(userLat, userLon, station.lat, station.lon);
// // // //           if (dist < minDistance) { minDistance = dist; nearestStation = station; }
// // // //         });

// // // //         if (nearestStation) {
// // // //           setSelectedUid(nearestStation.uid);
// // // //           setMapBounds([[userLat, userLon], [nearestStation.lat, nearestStation.lon]]);
// // // //           setActiveChart('AQI'); setActiveViewTab('overview');
// // // //         }
// // // //         setIsLocating(false);
// // // //       },
// // // //       (error) => { alert("Unable to retrieve your location."); setIsLocating(false); },
// // // //       { timeout: 10000, enableHighAccuracy: true } 
// // // //     );
// // // //   };

// // // //   if (loadingMap) {
// // // //     return (
// // // //       <div className="loader-container">
// // // //         <div className="radar-spinner"></div><div className="loading-text">Scanning ALL Indian Stations...</div>
// // // //       </div>
// // // //     );
// // // //   }
  
// // // //   if (mapStations.length === 0) return <div style={{ padding: '50px', color: 'white' }}>Waiting for data...</div>;

// // // //   const selectedMapData = mapStations.find(site => site.uid === selectedUid) || mapStations[0];
// // // //   const pollutants = stationDetails?.pollutants || {};
// // // //   const aqi = stationDetails?.current_aqi || selectedMapData.current_aqi;
// // // //   const stationName = stationDetails?.site_id || selectedMapData.site_id;
// // // //   const stationTimestamp = stationDetails?.last_update || "Fetching..."; 
// // // //   const colors = ['#a855f7', '#3b82f6', '#14b8a6', '#f43f5e', '#f59e0b', '#ec4899', '#84cc16'];

// // // //   const getNaqiStatus = (value) => {
// // // //     if (value <= 50) return { label: 'Good', bg: '#00b050', text: '#fff', advice: 'Minimal impact' }; 
// // // //     if (value <= 100) return { label: 'Satisfactory', bg: '#92d050', text: '#121826', advice: 'Minor breathing discomfort' }; 
// // // //     if (value <= 200) return { label: 'Moderate', bg: '#facc15', text: '#121826', advice: 'Breathing discomfort to sensitive people' }; 
// // // //     if (value <= 300) return { label: 'Poor', bg: '#fb923c', text: '#121826', advice: 'Breathing discomfort on prolonged exposure' }; 
// // // //     if (value <= 400) return { label: 'Very Poor', bg: '#ef4444', text: '#fff', advice: 'Respiratory illness on prolonged exposure' }; 
// // // //     return { label: 'Severe', bg: '#9f1239', text: '#fff', advice: 'Affects healthy people seriously' }; 
// // // //   };

// // // //   const status = getNaqiStatus(aqi);

// // // //   let comprehensiveData = historyData.length > 0 ? historyData : [];
// // // //   if (historyData.length === 0 && stationDetails) {
// // // //       const singlePoint = { time: 'Now', AQI: aqi };
// // // //       Object.keys(pollutants).forEach(k => { singlePoint[k] = pollutants[k] === "NA" ? 0 : pollutants[k]; });
// // // //       comprehensiveData = [singlePoint];
// // // //   }

// // // //   // Live dashboard only shows the rolling X hours view
// // // //   const filteredHistoryData = comprehensiveData.slice(-timeRange);

// // // //   let specificChartTitle = activeChart;
// // // //   let specificChartValue = aqi;
// // // //   let isAqiChart = activeChart === 'AQI';
// // // //   if (!isAqiChart && pollutants[activeChart]) specificChartValue = pollutants[activeChart] === "NA" ? 0 : pollutants[activeChart];

// // // //   const specificBarHistory = filteredHistoryData.map(item => ({ time: item.time, value: Number(item[activeChart] || 0) }));

// // // //   const activeAlerts = Object.entries(pollutants)
// // // //     .map(([name, value]) => {
// // // //       const isOffline = value === null || value === undefined || value === "NA" || value === 0;
// // // //       if (isOffline) return null;
// // // //       const standardLimit = 100; const ratio = value / standardLimit; 
// // // //       let severityLabel = "Warning"; let severityColor = "#fb923c"; 
// // // //       if (ratio > 2.0) { severityLabel = "Critical"; severityColor = "#ef4444"; }
// // // //       if (ratio > 3.0) { severityLabel = "Hazardous"; severityColor = "#9f1239"; }
// // // //       return { name, value, limit: standardLimit, unit: "Index Score", isViolating: value > standardLimit, severityColor, severityLabel };
// // // //     }).filter(p => p && p.isViolating).sort((a, b) => (b.value) - (a.value)); 

// // // //   const createNumberedIcon = (aqiValue, bgColor, textColor) => {
// // // //     return L.divIcon({
// // // //       className: 'custom-div-icon',
// // // //       html: `<div style="background-color: ${bgColor}; color: ${textColor}; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; border: 2px solid rgba(255,255,255,0.2); box-shadow: 0 2px 5px rgba(0,0,0,0.5);">${aqiValue}</div>`,
// // // //       iconSize: [28, 28], iconAnchor: [14, 14], popupAnchor: [0, -14]
// // // //     });
// // // //   };

// // // //   const gridColor = isLightMode ? "#e2e8f0" : "#334155";
// // // //   const axisColor = isLightMode ? "#64748b" : "#94a3b8";
// // // //   const tooltipBg = isLightMode ? "#ffffff" : "#0f172a";
// // // //   const tooltipBorder = isLightMode ? "#e2e8f0" : "#334155";
// // // //   const tooltipText = isLightMode ? "#0f172a" : "#ffffff";

// // // //   return (
// // // //     <div className="app-container">
// // // //       {/* THE EXPORT MODAL POPUP */}
// // // //       {showExportModal && (
// // // //         <div className="export-modal-overlay">
// // // //           <div className="export-modal">
// // // //             <div className="export-modal-header">
// // // //               <h3>⬇️ Download Station Data</h3>
// // // //             </div>
            
// // // //             <div className="export-modal-section">
// // // //               <label>1. Select Format</label>
// // // //               <div className="export-format-toggles">
// // // //                 <button 
// // // //                   className={`format-btn ${exportFormat === 'csv' ? 'active' : ''}`}
// // // //                   onClick={() => setExportFormat('csv')}
// // // //                 >CSV Spreadsheet</button>
// // // //                 <button 
// // // //                   className={`format-btn ${exportFormat === 'pdf' ? 'active' : ''}`}
// // // //                   onClick={() => setExportFormat('pdf')}
// // // //                 >PDF Report</button>
// // // //               </div>
// // // //             </div>

// // // //             <div className="export-modal-section" style={{position: 'relative'}}>
// // // //               <label>2. Select Date Range</label>
// // // //               <div className="export-date-row">
// // // //                 <button 
// // // //                   className="date-picker-btn"
// // // //                   style={{borderColor: pickingDate === 'start' ? 'var(--accent)' : 'var(--border-hover)'}}
// // // //                   onClick={() => setPickingDate(pickingDate === 'start' ? null : 'start')}
// // // //                 >
// // // //                   <span>Start Date</span>
// // // //                   {rangeStart || 'YYYY-MM-DD'}
// // // //                 </button>
// // // //                 <button 
// // // //                   className="date-picker-btn"
// // // //                   style={{borderColor: pickingDate === 'end' ? 'var(--accent)' : 'var(--border-hover)'}}
// // // //                   onClick={() => setPickingDate(pickingDate === 'end' ? null : 'end')}
// // // //                 >
// // // //                   <span>End Date</span>
// // // //                   {rangeEnd || 'YYYY-MM-DD'}
// // // //                 </button>
// // // //               </div>

// // // //               {/* CALENDAR POPOVER */}
// // // //               {pickingDate && (
// // // //                 <div className="modal-calendar-popover">
// // // //                   <div className="calendar-header">
// // // //                     <button onClick={() => setCalendarMonth(new Date(calendarMonth.setMonth(calendarMonth.getMonth() - 1)))}>◀</button>
// // // //                     <span>{calendarMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
// // // //                     <button onClick={() => setCalendarMonth(new Date(calendarMonth.setMonth(calendarMonth.getMonth() + 1)))}>▶</button>
// // // //                   </div>
// // // //                   <div className="calendar-days-grid">
// // // //                     {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (<div key={d} className="calendar-day-label">{d}</div>))}
// // // //                     {renderModalCalendar()}
// // // //                   </div>
// // // //                   <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '10px', textAlign: 'center' }}>
// // // //                     Select <b>{pickingDate === 'start' ? 'Start Date' : 'End Date'}</b>
// // // //                   </div>
// // // //                 </div>
// // // //               )}
// // // //             </div>

// // // //             <div className="export-actions">
// // // //               <button className="btn-cancel" onClick={() => { setShowExportModal(false); setPickingDate(null); setRangeStart(null); setRangeEnd(null); }}>Cancel</button>
// // // //               <button 
// // // //                 className="btn-download" 
// // // //                 onClick={handleExecuteDownload}
// // // //                 disabled={!rangeStart || !rangeEnd || isDownloading}
// // // //               >
// // // //                 {isDownloading ? 'Generating...' : 'Download File'}
// // // //               </button>
// // // //             </div>
// // // //           </div>
// // // //         </div>
// // // //       )}

// // // //       <div className="sidebar"><div style={{ cursor: 'pointer', transition: 'transform 0.2s', ':hover': { transform: 'scale(1.05)' } }}><img src={logo} alt="VayuWatch Logo" style={{ width: '46px', height: '46px' }} /></div></div>
// // // //       <div className="main-content">
// // // //         <header className="header">
// // // //           <div className="header-left">
// // // //             <div className="header-title">
// // // //               <div className="header-logo-mobile"><img src={logo} alt="VayuWatch Logo" style={{ width: '40px', height: '40px' }} /></div>
// // // //               <div className="header-text-block"><span style={{ fontSize: '24px', letterSpacing: '-0.5px' }}>VayuWatch</span><span className="header-subtitle">Indian Air Quality Monitor</span></div>
// // // //             </div>
// // // //             <div className="search-wrapper">
// // // //               <div className="search-container">
// // // //                 <Select components={{ DropdownIndicator }} options={mapStations.map(site => ({ value: site.uid, label: site.site_id }))} value={selectedMapData ? { value: selectedMapData.uid, label: selectedMapData.site_id } : null}
// // // //                   onChange={(opt) => { setSelectedUid(opt.value); setMapBounds(null); setActiveChart('AQI'); setActiveViewTab('overview'); }} styles={getSearchStyles(isLightMode)} placeholder="Search station or city..." isSearchable={true} />
// // // //               </div>
// // // //               <button className="locate-btn" onClick={handleLocateMe} disabled={isLocating} title="Find nearest station">{isLocating ? "⏳" : "📍"}</button>
// // // //             </div>
// // // //           </div>
// // // //           <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
// // // //             <LiveClock serverUpdateTime={stationTimestamp} />
// // // //             <button className="theme-toggle-btn" onClick={() => setIsLightMode(!isLightMode)} title={isLightMode ? "Switch to Dark Mode" : "Switch to Light Mode"}>{isLightMode ? '🌙' : '☀️'}</button>
// // // //           </div>
// // // //         </header>

// // // //         <div className="top-nav">
// // // //           <button className={`nav-tab ${activeViewTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveViewTab('overview')}>Overview</button>
// // // //           <button className={`nav-tab ${activeViewTab === 'maps' ? 'active' : ''}`} onClick={() => setActiveViewTab('maps')}>Maps</button>
// // // //           <button className={`nav-tab ${activeViewTab === 'information' ? 'active' : ''}`} onClick={() => setActiveViewTab('information')}>Information</button>
// // // //         </div>

// // // //         <div style={{ opacity: loadingDetails ? 0.4 : 1, transition: 'opacity 0.3s ease', pointerEvents: loadingDetails ? 'none' : 'auto' }}>
// // // //           {activeViewTab === 'overview' && (
// // // //             <div className="dashboard-grid">
// // // //               <div className="left-column">
// // // //                 <div style={{ marginBottom: '5px', padding: '0 10px' }}>
// // // //                   <h2 style={{ marginTop: 0, marginBottom: '8px', fontSize: '18px', color: 'var(--text-main)', fontWeight: 600 }}>Real-Time Atmospheric Monitoring</h2>
// // // //                   <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: '1.5', margin: 0 }}>Welcome to VayuWatch. This interface actively monitors the NAQI and critical atmospheric pollutants using real-time telemetry. Select any parameter below to analyze localized environmental trends.</p>
// // // //                 </div>

// // // //                 <div className={`hero-card interactive-card ${activeChart === 'AQI' ? 'active-card' : ''}`} style={{ backgroundColor: status.bg }} onClick={() => setActiveChart('AQI')}>
// // // //                   <div><div className="hero-aqi-number" style={{ color: status.text }}>{aqi}</div><div style={{ fontSize: '14px', fontWeight: 'bold', opacity: 0.8, color: status.text }}>Indian NAQI</div></div>
// // // //                   <div style={{ color: status.text }}><div className="hero-aqi-label">{status.label}</div><div className="hero-health-advice">{status.advice}</div></div>
// // // //                   <div className="hero-station-info" style={{ color: status.text, borderLeftColor: `${status.text}40`, borderTopColor: `${status.text}40` }}>
// // // //                     <div style={{ fontSize: '13px', fontWeight: 'bold', opacity: 0.8, textTransform: 'uppercase', marginBottom: '5px' }}>Monitoring Station</div>
// // // //                     <div style={{ fontSize: '18px', fontWeight: '700', maxWidth: '280px', lineHeight: '1.2' }}>{stationName}</div>
// // // //                   </div>
// // // //                 </div>

// // // //                 <div className="panel">
// // // //                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', flexWrap: 'wrap', gap: '10px' }}>
// // // //                     <h3 style={{ margin: 0 }}>Comprehensive Pollutant Trend</h3>
                    
// // // //                     <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
// // // //                       <button 
// // // //                         onClick={() => setShowExportModal(true)}
// // // //                         style={{ background: 'transparent', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '5px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', transition: '0.2s' }}
// // // //                         onMouseOver={(e) => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
// // // //                         onMouseOut={(e) => { e.currentTarget.style.borderColor = 'var(--border-color)'; e.currentTarget.style.color = 'var(--text-main)'; }}
// // // //                       >
// // // //                         ⬇️ Download Data
// // // //                       </button>

// // // //                       <div style={{ display: 'flex', backgroundColor: 'var(--bg-main)', borderRadius: '8px', padding: '4px', border: '1px solid var(--border-color)' }}>
// // // //                         {[6, 12, 24].map(hours => (
// // // //                           <button
// // // //                             key={hours}
// // // //                             onClick={() => setTimeRange(hours)}
// // // //                             style={{
// // // //                               background: timeRange === hours ? 'var(--accent)' : 'transparent',
// // // //                               color: timeRange === hours ? '#fff' : 'var(--text-muted)',
// // // //                               border: 'none', padding: '4px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer'
// // // //                             }}
// // // //                           >
// // // //                             {hours}h
// // // //                           </button>
// // // //                         ))}
// // // //                       </div>
// // // //                     </div>
// // // //                   </div>

// // // //                   <div style={{ height: '300px', width: '100%' }}>
// // // //                     <ResponsiveContainer>
// // // //                       <LineChart data={filteredHistoryData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
// // // //                         <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
// // // //                         <XAxis dataKey="time" stroke={axisColor} tick={{fontSize: 12}} />
// // // //                         <YAxis stroke={axisColor} tick={{fontSize: 12}} />
// // // //                         <Tooltip contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText }} />
// // // //                         <Legend wrapperStyle={{ paddingTop: '15px' }} />
// // // //                         {Object.keys(pollutants).map((key, index) => (
// // // //                           <Line key={key} type="monotone" dataKey={key} stroke={colors[index % colors.length]} strokeWidth={3} dot={{r: 4, fill: 'var(--bg-main)', strokeWidth: 2}} />
// // // //                         ))}
// // // //                       </LineChart>
// // // //                     </ResponsiveContainer>
// // // //                   </div>
// // // //                 </div>

// // // //                 <div className="panel">
// // // //                   <h3>Current Pollutants Breakdown</h3>
// // // //                   <div className="pollutant-grid">
// // // //                     {Object.entries(pollutants).map(([name, rawValue], index) => {
// // // //                       const color = colors[index % colors.length];
// // // //                       const isOffline = rawValue === null || rawValue === undefined || rawValue === "NA" || rawValue === 0;
// // // //                       const displayValue = isOffline ? "NA" : rawValue; const gaugeValue = isOffline ? 0 : rawValue;
// // // //                       return (
// // // //                         <div className={`kpi-card interactive-card ${activeChart === name ? 'active-card' : ''}`} key={name} onClick={() => setActiveChart(name)}>
// // // //                           <div className="kpi-header"><h4 style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 15px 0' }}>{name}{isOffline && <span style={{ color: '#ef4444', fontSize: '9px', background: isLightMode ? '#fee2e2' : '#450a0a', padding: '3px 6px', borderRadius: '4px', border: '1px solid #7f1d1d' }}>OFFLINE</span>}</h4></div>
// // // //                           <div className="kpi-top-row"><div className="kpi-text"><h2 style={{ color: isOffline ? 'var(--text-muted)' : 'var(--text-main)' }}>{displayValue} {!isOffline && <span className="kpi-unit">iAQI</span>}</h2></div><HalfGauge value={gaugeValue} max={150} color={isOffline ? 'var(--border-color)' : color} /></div>
// // // //                           {!isOffline ? <Sparkline currentValue={gaugeValue} color={color} /> : <div style={{ height: '40px', width: '100%', marginTop: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--border-hover)', fontSize: '11px', fontStyle: 'italic' }}>No historical data</div>}
// // // //                         </div>
// // // //                       );
// // // //                     })}
// // // //                   </div>
// // // //                 </div>
// // // //               </div>

// // // //               <div className="right-column">
// // // //                 <div className="panel" style={{ padding: '10px' }}>
// // // //                   <div style={{ height: '350px', width: '100%', borderRadius: '12px', overflow: 'hidden' }}>
// // // //                     <MapContainer center={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]} zoom={16} style={{ height: '100%', width: '100%' }} zoomControl={false}>
// // // //                       <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution="&copy; Esri" />
// // // //                       <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}" />
// // // //                       <MapUpdater center={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]} bounds={mapBounds} />
// // // //                       <AutoPopupMarker position={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]}><strong>{stationName}</strong></AutoPopupMarker>
// // // //                       {userLocation && <AutoPopupMarker position={[userLocation.lat, userLocation.lon]} icon={userLocationIcon}><strong>You are here!</strong></AutoPopupMarker>}
// // // //                     </MapContainer>
// // // //                   </div>
// // // //                 </div>

// // // //                 <div className="panel">
// // // //                   <h3><span>{specificChartTitle} Trend ({timeRange}h)</span><span style={{color: getNaqiStatus(specificChartValue).bg, fontSize: '14px', float: 'right'}}>{specificChartValue} {isAqiChart ? '' : 'Index'}</span></h3>
// // // //                   <div style={{ height: '180px', width: '100%', marginTop: '15px' }}>
// // // //                     <ResponsiveContainer>
// // // //                       <BarChart data={specificBarHistory} margin={{ top: 5, right: 0, left: -30, bottom: 0 }}>
// // // //                         <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
// // // //                         <XAxis dataKey="time" stroke={axisColor} tick={{fontSize: 10}} minTickGap={15} />
// // // //                         <YAxis stroke={axisColor} tick={{fontSize: 10}} />
// // // //                         <Tooltip cursor={{fill: 'var(--bg-panel)'}} contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText, fontSize: '12px' }} />
// // // //                         <Bar dataKey="value" radius={[2, 2, 0, 0]}>
// // // //                           {specificBarHistory.map((entry, index) => (<Cell key={`cell-${index}`} fill={getNaqiStatus(entry.value).bg} />))}
// // // //                         </Bar>
// // // //                       </BarChart>
// // // //                     </ResponsiveContainer>
// // // //                   </div>
// // // //                 </div>

// // // //                 <div className="panel">
// // // //                   <h3>Active NAAQS Violations</h3>
// // // //                   <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '-10px', marginBottom: '15px' }}>Parameters exceeding Satisfactory limits.</p>
// // // //                   {activeAlerts.length === 0 ? (
// // // //                     <div style={{ padding: '15px', borderRadius: '8px', backgroundColor: isLightMode ? '#d1fae5' : '#064e3b', border: '1px solid #047857', color: isLightMode ? '#065f46' : '#34d399', textAlign: 'center' }}><span style={{ fontSize: '20px', display: 'block', marginBottom: '5px' }}>✅</span>All parameters safe.</div>
// // // //                   ) : (
// // // //                     <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
// // // //                       {activeAlerts.map(alert => (
// // // //                         <div key={alert.name} style={{ padding: '12px 15px', borderRadius: '8px', backgroundColor: 'var(--bg-main)', borderLeft: `4px solid ${alert.severityColor}`, border: `1px solid ${alert.severityColor}40`, display: 'flex', flexDirection: 'column', gap: '8px' }}>
// // // //                           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
// // // //                             <div><span style={{ fontWeight: 'bold', fontSize: '15px' }}>{alert.name} </span><span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>is elevated</span></div>
// // // //                             <div style={{ fontSize: '18px', fontWeight: 'bold', color: alert.severityColor }}>{alert.value} {alert.unit}</div>
// // // //                           </div>
// // // //                           <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}><span>Status: <strong style={{color: alert.severityColor}}>{alert.severityLabel}</strong></span></div>
// // // //                         </div>
// // // //                       ))}
// // // //                     </div>
// // // //                   )}
// // // //                 </div>
// // // //               </div>
// // // //             </div>
// // // //           )}

// // // //           {activeViewTab === 'maps' && (
// // // //             <div className="full-map-container" style={{ position: 'relative' }}>
              
// // // //               {/* DYNAMIC PARAMETER TOGGLE DROPDOWN (Forced to Front) */}
// // // //               <select 
// // // //                 value={mapParameter}
// // // //                 onChange={(e) => setMapParameter(e.target.value)}
// // // //                 style={{
// // // //                   position: 'absolute',
// // // //                   top: '20px',
// // // //                   right: '20px',
// // // //                   zIndex: 9999, /* Forces it above the map */
// // // //                   backgroundColor: 'var(--bg-panel)',
// // // //                   color: 'var(--text-main)',
// // // //                   border: '2px solid var(--accent)',
// // // //                   padding: '10px 15px',
// // // //                   borderRadius: '8px',
// // // //                   fontSize: '14px',
// // // //                   fontWeight: 'bold',
// // // //                   cursor: 'pointer',
// // // //                   boxShadow: '0 4px 15px rgba(0,0,0,0.5)',
// // // //                   outline: 'none'
// // // //                 }}
// // // //               >
// // // //                 <option value="AQI">Show Parameter: Indian NAQI</option>
// // // //                 <option value="PM2.5">Show Parameter: PM2.5</option>
// // // //                 <option value="PM10">Show Parameter: PM10</option>
// // // //                 <option value="NO2">Show Parameter: NO2</option>
// // // //                 <option value="CO">Show Parameter: Carbon Monoxide (CO)</option>
// // // //                 <option value="SO2">Show Parameter: Sulphur Dioxide (SO2)</option>
// // // //                 <option value="OZONE">Show Parameter: Ozone (O3)</option>
// // // //               </select>

// // // //               <MapContainer center={[22.5937, 78.9629]} zoom={5} style={{ height: '100%', width: '100%', minHeight: '450px', position: 'absolute', top: 0, left: 0 }}>
// // // //                 <TileLayer url={isLightMode ? "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" : "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"} attribution="&copy; OpenStreetMap contributors" />
                
// // // //                 {mapStations.map(site => {
// // // //                   if (!site.lat || !site.lon || (site.lat === 20.59 && site.lon === 78.96)) return null;

// // // //                   let displayValue = site.current_aqi || 0;
                  
// // // //                   if (mapParameter !== 'AQI') {
// // // //                     if (site.pollutants && site.pollutants[mapParameter]) {
// // // //                       displayValue = site.pollutants[mapParameter] === "NA" ? 0 : parseInt(site.pollutants[mapParameter]);
// // // //                     } else {
// // // //                       displayValue = Math.max(0, Math.round(site.current_aqi * (mapParameter === 'PM2.5' ? 0.65 : 0.85)));
// // // //                     }
// // // //                   }

// // // //                   const siteStatus = getNaqiStatus(displayValue);
// // // //                   const numberedIcon = createNumberedIcon(displayValue, siteStatus.bg, siteStatus.text);

// // // //                   return (
// // // //                     <Marker key={site.uid} position={[site.lat, site.lon]} icon={numberedIcon} eventHandlers={{ click: () => { setSelectedUid(site.uid); setActiveViewTab('overview'); } }}>
// // // //                       <Popup>
// // // //                         <div>
// // // //                           <strong>{site.site_id}</strong><br/>
// // // //                           Current {mapParameter}: <b>{displayValue}</b> ({siteStatus.label})
// // // //                         </div>
// // // //                       </Popup>
// // // //                     </Marker>
// // // //                   );
// // // //                 })}
// // // //                 {userLocation && <Marker position={[userLocation.lat, userLocation.lon]} icon={userLocationIcon}><Popup><strong>You are here!</strong></Popup></Marker>}
// // // //               </MapContainer>
// // // //             </div>
// // // //           )}

// // // //           {activeViewTab === 'information' && <InformationView />}
// // // //         </div>
// // // //         <VayuWatchChat stationUid={selectedUid} stationName={stationName} isLightMode={isLightMode} />
// // // //         <Analytics />
// // // //       </div>
// // // //     </div>
// // // //   );
// // // // }

// // // // export default App;











// // // import React, { useState, useEffect, useRef } from 'react';
// // // import axios from 'axios';
// // // import Select, { components } from 'react-select';
// // // import { LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
// // // import { MapContainer, TileLayer, Marker, Popup, useMap} from 'react-leaflet';
// // // import 'leaflet/dist/leaflet.css';
// // // import { Analytics } from "@vercel/analytics/react"
// // // import L from 'leaflet';
// // // import jsPDF from 'jspdf';
// // // import autoTable from 'jspdf-autotable';
// // // import './App.css';
// // // import logo from './logo.png';

// // // // Fix Leaflet icons
// // // delete L.Icon.Default.prototype._getIconUrl;
// // // L.Icon.Default.mergeOptions({
// // //   iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
// // //   iconUrl: require('leaflet/dist/images/marker-icon.png'),
// // //   shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
// // // });

// // // const DropdownIndicator = (props) => (
// // //   <components.DropdownIndicator {...props}>
// // //     <span style={{ fontSize: '16px', filter: 'grayscale(100%)' }}>🔍</span>
// // //   </components.DropdownIndicator>
// // // );

// // // const getSearchStyles = (isLightMode) => ({
// // //   control: (base) => ({
// // //     ...base, 
// // //     backgroundColor: 'var(--bg-panel)', 
// // //     borderColor: 'var(--border-hover)', 
// // //     color: 'var(--text-main)', 
// // //     width: '100%', 
// // //     boxShadow: 'none', 
// // //     borderRadius: '8px', 
// // //     '&:hover': { borderColor: 'var(--accent)' }
// // //   }),
// // //   singleValue: (base) => ({ ...base, color: 'var(--text-main)' }),
// // //   input: (base) => ({ ...base, color: 'var(--text-main)' }),
// // //   menu: (base) => ({ ...base, backgroundColor: 'var(--bg-panel)', border: '1px solid var(--border-hover)', zIndex: 9999 }),
// // //   option: (base, state) => ({ ...base, backgroundColor: state.isFocused ? (isLightMode ? '#e2e8f0' : '#334155') : 'var(--bg-panel)', color: 'var(--text-main)', cursor: 'pointer' }),
// // //   placeholder: (base) => ({ ...base, color: 'var(--text-muted)' })
// // // });

// // // const getDistanceFromLatLonInKm = (lat1, lon1, lat2, lon2) => {
// // //   const R = 6371; 
// // //   const dLat = (lat2 - lat1) * (Math.PI / 180);
// // //   const dLon = (lon2 - lon1) * (Math.PI / 180);
// // //   const a = 
// // //     Math.sin(dLat / 2) * Math.sin(dLat / 2) +
// // //     Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2); 
// // //   const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); 
// // //   return R * c; 
// // // };

// // // const userLocationIcon = L.divIcon({
// // //   className: 'custom-user-icon',
// // //   html: `<div class="user-location-dot"></div>`,
// // //   iconSize: [16, 16],
// // //   iconAnchor: [8, 8],
// // //   popupAnchor: [0, -10]
// // // });

// // // const AutoPopupMarker = ({ position, icon, children }) => {
// // //   const markerRef = useRef(null);
// // //   useEffect(() => {
// // //     const timer = setTimeout(() => {
// // //       if (markerRef.current) markerRef.current.openPopup();
// // //     }, 100);
// // //     return () => clearTimeout(timer);
// // //   }, [position]);
// // //   return icon ? (
// // //     <Marker position={position} icon={icon} ref={markerRef}>
// // //       <Popup autoClose={false} closeOnClick={false}>{children}</Popup>
// // //     </Marker>
// // //   ) : (
// // //     <Marker position={position} ref={markerRef}>
// // //       <Popup autoClose={false} closeOnClick={false}>{children}</Popup>
// // //     </Marker>
// // //   );
// // // };

// // // const VayuWatchChat = ({ stationUid, stationName, isLightMode }) => {
// // //   const [isOpen, setIsOpen] = useState(false);
// // //   const [messages, setMessages] = useState([
// // //     { text: `Hi! I'm the VayuWatch AI. Ask me about the air quality at ${stationName || 'this station'} or general environment questions!`, sender: "ai" }
// // //   ]);
// // //   const [input, setInput] = useState("");
// // //   const [loading, setLoading] = useState(false);
// // //   const messagesEndRef = useRef(null);

// // //   const scrollToBottom = () => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); };
// // //   useEffect(() => { scrollToBottom(); }, [messages]);
// // //   useEffect(() => {
// // //     if (stationName) {
// // //       setMessages([{ text: `Hi! I'm the VayuWatch AI. Ask me about the air quality at ${stationName} or general environment questions!`, sender: "ai" }]);
// // //     }
// // //   }, [stationName]);

// // //   const sendMessage = async () => {
// // //     if (!input.trim() || !stationUid) return;
// // //     const userMessage = input;
// // //     setMessages(prev => [...prev, { text: userMessage, sender: "user" }]);
// // //     setInput("");
// // //     setLoading(true);
// // //     try {
// // //       const response = await fetch("https://vayuwatch.onrender.com/api/chat", {
// // //         method: "POST", headers: { "Content-Type": "application/json" },
// // //         body: JSON.stringify({ message: userMessage, uid: stationUid, stationName: stationName })
// // //       });
// // //       const data = await response.json();
// // //       if (data.status === "success") { setMessages(prev => [...prev, { text: data.reply, sender: "ai" }]); } 
// // //       else { setMessages(prev => [...prev, { text: data.message, sender: "ai" }]); }
// // //     } catch (error) {
// // //       setMessages(prev => [...prev, { text: "Network error. Server might be sleeping.", sender: "ai" }]);
// // //     }
// // //     setLoading(false);
// // //   };

// // //   return (
// // //     <div style={{ position: 'fixed', bottom: '30px', right: '30px', zIndex: 9999, fontFamily: 'Inter, sans-serif' }}>
// // //       {!isOpen && (
// // //         <button 
// // //           onClick={() => setIsOpen(true)}
// // //           style={{
// // //             backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '50%', width: '60px', height: '60px', 
// // //             fontSize: '24px', cursor: 'pointer', boxShadow: '0 4px 15px var(--map-shadow)', display: 'flex', justifyContent: 'center', alignItems: 'center', transition: 'transform 0.2s'
// // //           }}
// // //           onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
// // //           onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
// // //         >
// // //           <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"></rect><circle cx="12" cy="5" r="2"></circle><path d="M12 7v4"></path><line x1="8" y1="16" x2="8" y2="16"></line><line x1="16" y1="16" x2="16" y2="16"></line></svg>
// // //         </button>
// // //       )}

// // //       {isOpen && (
// // //         <div style={{
// // //           width: '340px', height: '480px', backgroundColor: 'var(--bg-panel)', borderRadius: '16px', boxShadow: '0 10px 25px var(--map-shadow)',
// // //           display: 'flex', flexDirection: 'column', overflow: 'hidden', border: '1px solid var(--border-color)'
// // //         }}>
// // //           <div style={{ backgroundColor: 'var(--accent)', color: 'white', padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
// // //             <span style={{ fontWeight: '700', fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
// // //               <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"></rect><circle cx="12" cy="5" r="2"></circle><path d="M12 7v4"></path><line x1="8" y1="16" x2="8" y2="16"></line><line x1="16" y1="16" x2="16" y2="16"></line></svg>
// // //               VayuWatch AI
// // //             </span>
// // //             <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '20px', lineHeight: 1 }}>✖</button>
// // //           </div>
// // //           <div style={{ flex: 1, padding: '15px', overflowY: 'auto', backgroundColor: 'var(--bg-main)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
// // //             {messages.map((msg, idx) => (
// // //               <div key={idx} style={{ 
// // //                 alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
// // //                 backgroundColor: msg.sender === 'user' ? 'var(--accent)' : 'var(--bg-panel)',
// // //                 color: msg.sender === 'user' ? 'white' : 'var(--text-main)',
// // //                 padding: '12px 16px', borderRadius: '18px', maxWidth: '85%', fontSize: '14px', lineHeight: '1.4',
// // //                 borderBottomRightRadius: msg.sender === 'user' ? '4px' : '18px', borderBottomLeftRadius: msg.sender === 'ai' ? '4px' : '18px',
// // //                 border: msg.sender === 'ai' ? '1px solid var(--border-color)' : 'none', boxShadow: msg.sender === 'ai' ? '0 2px 5px rgba(0,0,0,0.05)' : 'none'
// // //               }}>{msg.text}</div>
// // //             ))}
// // //             {loading && <div style={{ alignSelf: 'flex-start', fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic', paddingLeft: '5px' }}>AI is analyzing data...</div>}
// // //             <div ref={messagesEndRef} />
// // //           </div>
// // //           <div style={{ display: 'flex', padding: '15px', backgroundColor: 'var(--bg-panel)', borderTop: '1px solid var(--border-color)' }}>
// // //             <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && sendMessage()} placeholder="Ask about this station..."
// // //               style={{ flex: 1, padding: '10px 15px', borderRadius: '20px', border: '1px solid var(--border-hover)', backgroundColor: 'var(--bg-input)', color: 'var(--text-main)', outline: 'none' }} />
// // //             <button onClick={sendMessage} style={{ marginLeft: '10px', backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '50%', width: '40px', height: '40px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>➤</button>
// // //           </div>
// // //         </div>
// // //       )}
// // //     </div>
// // //   );
// // // };

// // // const InformationView = () => {
// // //   const [activeTab, setActiveTab] = useState('naqi');
// // //   return (
// // //     <div className="panel" style={{ display: 'flex', flexDirection: 'column' }}>
// // //       <div className="info-tabs">
// // //         <button className={`info-tab-btn ${activeTab === 'naqi' ? 'active' : ''}`} onClick={() => setActiveTab('naqi')}>Understanding NAQI</button>
// // //         <button className={`info-tab-btn ${activeTab === 'glossary' ? 'active' : ''}`} onClick={() => setActiveTab('glossary')}>Pollutant Glossary</button>
// // //         <button className={`info-tab-btn ${activeTab === 'health' ? 'active' : ''}`} onClick={() => setActiveTab('health')}>Health & Safety Tips</button>
// // //       </div>
// // //       <div className="info-body">
// // //         {activeTab === 'naqi' && (
// // //           <div>
// // //             <h2>How is the Air Quality Index calculated?</h2>
// // //             <p>The Indian National Air Quality Index (NAQI) transforms complex chemical data into a single, easy-to-understand number. It operates on the <strong>"Maximum Operator" rule</strong>.</p>
// // //             <table className="naqi-table">
// // //               <thead><tr><th>NAQI Range</th><th>Category</th><th>Color Code</th></tr></thead>
// // //               <tbody>
// // //                 <tr><td>0 - 50</td><td>Good</td><td><span style={{color: '#00b050', fontWeight: 'bold'}}>Green</span></td></tr>
// // //                 <tr><td>51 - 100</td><td>Satisfactory</td><td><span style={{color: '#92d050', fontWeight: 'bold'}}>Light Green</span></td></tr>
// // //                 <tr><td>101 - 200</td><td>Moderate</td><td><span style={{color: '#facc15', fontWeight: 'bold'}}>Yellow</span></td></tr>
// // //                 <tr><td>201 - 300</td><td>Poor</td><td><span style={{color: '#fb923c', fontWeight: 'bold'}}>Orange</span></td></tr>
// // //                 <tr><td>301 - 400</td><td>Very Poor</td><td><span style={{color: '#ef4444', fontWeight: 'bold'}}>Red</span></td></tr>
// // //                 <tr><td>401 - 500</td><td>Severe</td><td><span style={{color: '#9f1239', fontWeight: 'bold'}}>Dark Red</span></td></tr>
// // //               </tbody>
// // //             </table>
// // //           </div>
// // //         )}
// // //         {activeTab === 'glossary' && (
// // //           <div>
// // //             <h2>Common Pollutants Defined</h2>
// // //             <div className="glossary-grid">
// // //               <div className="glossary-card"><h4>PM2.5 (Fine Particulate)</h4><p>Microscopic particles less than 2.5 microns wide. Mostly from combustion.</p></div>
// // //               <div className="glossary-card"><h4>PM10 (Coarse Particulate)</h4><p>Inhalable particles like dust, pollen, and mold.</p></div>
// // //               <div className="glossary-card"><h4>Ozone (O3)</h4><p>Ground-level ozone is created by chemical reactions between exhaust fumes and sunlight.</p></div>
// // //               <div className="glossary-card"><h4>Carbon Monoxide (CO)</h4><p>A colorless, odorless gas produced by burning fossil fuels.</p></div>
// // //               <div className="glossary-card"><h4>Nitrogen Dioxide (NO2)</h4><p>A highly reactive gas largely produced by car exhausts.</p></div>
// // //               <div className="glossary-card"><h4>Sulphur Dioxide (SO2)</h4><p>Generated by burning coal and oil.</p></div>
// // //             </div>
// // //           </div>
// // //         )}
// // //         {activeTab === 'health' && (
// // //           <div>
// // //             <h2>Actionable Safety Guidelines</h2>
// // //             <ul style={{ display: 'flex', flexDirection: 'column', gap: '15px', paddingLeft: '20px' }}>
// // //               <li><strong>Moderate:</strong> Individuals with severe asthma should consider avoiding heavy outdoor cardio.</li>
// // //               <li><strong>Poor:</strong> Keep residential windows closed during peak traffic hours. Masks recommended for sensitive groups.</li>
// // //               <li><strong>Very Poor:</strong> Avoid all outdoor strenuous exercise. Run HEPA air purifiers indoors.</li>
// // //               <li><strong>Severe:</strong> Emergency condition. Remain indoors and seal windows.</li>
// // //             </ul>
// // //           </div>
// // //         )}
// // //       </div>
// // //     </div>
// // //   );
// // // };

// // // const LiveClock = ({ serverUpdateTime }) => {
// // //   const [time, setTime] = useState(new Date());
// // //   useEffect(() => { const timerId = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(timerId); }, []);
// // //   const secDeg = (time.getSeconds() / 60) * 360;
// // //   const minDeg = (time.getMinutes() / 60) * 360 + (time.getSeconds() / 60) * 6;
// // //   const hrDeg = ((time.getHours() % 12) / 12) * 360 + (time.getMinutes() / 60) * 30;

// // //   const formatApiTime = (apiString) => {
// // //     if (!apiString || apiString === "Fetching..." || apiString.includes("Test")) return apiString;
// // //     try {
// // //       const [datePart, timePart] = apiString.split(' ');
// // //       const [day, month, year] = datePart.split('-');
// // //       const [hour, min] = timePart.split(':');
// // //       const dateObj = new Date(year, month - 1, day, hour, min);
// // //       return dateObj.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
// // //     } catch (e) { return apiString; }
// // //   };

// // //   const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
// // //   return (
// // //     <div className="clock-wrapper">
// // //       <div className="clock-text">
// // //         <span style={{fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600}}>Data Updated On</span>
// // //         <span style={{fontSize: '13px', color: 'var(--text-main)', fontWeight: 600}}>{formatApiTime(serverUpdateTime)}</span>
// // //       </div>
// // //       <div className="analog-clock-detailed">
// // //         {numbers.map(num => ( <div key={num} className={`clock-number num${num}`}><span>{num}</span></div> ))}
// // //         <div className="hand-hour-detailed" style={{ transform: `rotate(${hrDeg}deg)` }}></div>
// // //         <div className="hand-minute-detailed" style={{ transform: `rotate(${minDeg}deg)` }}></div>
// // //         <div className="hand-second-detailed" style={{ transform: `rotate(${secDeg}deg)` }}></div>
// // //         <div className="clock-center-detailed"></div>
// // //       </div>
// // //     </div>
// // //   );
// // // };

// // // const HalfGauge = ({ value, max, color }) => {
// // //   const safeValue = isNaN(value) ? 0 : Math.min(value, max);
// // //   const strokeDashoffset = (Math.PI * 30) - (safeValue / max) * (Math.PI * 30);
// // //   return (
// // //     <div className="gauge-container">
// // //       <svg viewBox="0 0 80 40" style={{ overflow: 'visible' }}>
// // //         <path d="M 10 40 A 30 30 0 0 1 70 40" fill="none" stroke="var(--border-color)" strokeWidth="8" strokeLinecap="round" />
// // //         <path d="M 10 40 A 30 30 0 0 1 70 40" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={Math.PI * 30} strokeDashoffset={strokeDashoffset} style={{ transition: '1s ease-in-out' }} />
// // //       </svg>
// // //     </div>
// // //   );
// // // };

// // // const Sparkline = ({ currentValue, color }) => {
// // //   const mockData = [ { val: currentValue * 0.8 }, { val: currentValue * 0.85 }, { val: currentValue * 0.95 }, { val: currentValue * 0.9 }, { val: currentValue } ];
// // //   return (
// // //     <div style={{ height: '40px', width: '100%', marginTop: '15px' }}>
// // //       <ResponsiveContainer><LineChart data={mockData}><Line type="monotone" dataKey="val" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer>
// // //     </div>
// // //   );
// // // };

// // // const MapUpdater = ({ center, bounds }) => {
// // //   const map = useMap();
// // //   useEffect(() => {
// // //     if (bounds) map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
// // //     else if (center) map.setView(center, 16);
// // //   }, [center, bounds, map]);
// // //   return null;
// // // };

// // // // --- MAIN APP ---
// // // function App() {
// // //   const [mapStations, setMapStations] = useState([]);
// // //   const [selectedUid, setSelectedUid] = useState(null);
// // //   const [stationDetails, setStationDetails] = useState(null);
// // //   const [historyData, setHistoryData] = useState([]); 
  
// // //   const [loadingMap, setLoadingMap] = useState(true);
// // //   const [loadingDetails, setLoadingDetails] = useState(false);
// // //   const [activeChart, setActiveChart] = useState('AQI');
  
// // //   const [timeRange, setTimeRange] = useState(12);
// // //   const [isLocating, setIsLocating] = useState(false);
// // //   const [userLocation, setUserLocation] = useState(null); 
// // //   const [mapBounds, setMapBounds] = useState(null);
// // //   const [activeViewTab, setActiveViewTab] = useState('overview');
// // //   const [isLightMode, setIsLightMode] = useState(false);

// // //   // Map Pollutant Parameter state
// // //   const [mapParameter, setMapParameter] = useState('AQI'); 

// // //   // Modal & Export States
// // //   const [showExportModal, setShowExportModal] = useState(false);
// // //   const [exportFormat, setExportFormat] = useState('csv'); 
// // //   const [availableDates, setAvailableDates] = useState([]);
// // //   const [pickingDate, setPickingDate] = useState(null); 
// // //   const [calendarMonth, setCalendarMonth] = useState(new Date());
// // //   const [rangeStart, setRangeStart] = useState(null);
// // //   const [rangeEnd, setRangeEnd] = useState(null);
// // //   const [isDownloading, setIsDownloading] = useState(false);

// // //   useEffect(() => {
// // //     if (isLightMode) document.body.classList.add('light-mode');
// // //     else document.body.classList.remove('light-mode');
// // //   }, [isLightMode]);

// // //   useEffect(() => {
// // //     axios.get(`https://vayuwatch.onrender.com/api/all-stations?t=${new Date().getTime()}`)
// // //       .then(response => {
// // //         if(response.data.status === "success" && response.data.data.sites.length > 0) {
// // //             setMapStations(response.data.data.sites);
// // //             setSelectedUid(response.data.data.sites[0].uid);
// // //         }
// // //         setLoadingMap(false);
// // //       }).catch(() => setLoadingMap(false));
// // //   }, []);

// // //   useEffect(() => {
// // //     if (!selectedUid) return;
    
// // //     const fetchStationData = (isInitialLoad = false) => {
// // //       if (isInitialLoad) setLoadingDetails(true);
      
// // //       const fetchLive = axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}`);
// // //       const fetchHistory = axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}/history`);

// // //       Promise.all([fetchLive, fetchHistory])
// // //         .then(([liveRes, historyRes]) => {
// // //           if (liveRes.data.status === "success") setStationDetails(liveRes.data.data);
// // //           if (historyRes.data.status === "success") setHistoryData(historyRes.data.data);
// // //           else if (isInitialLoad) setHistoryData([]);
          
// // //           if (isInitialLoad) setLoadingDetails(false);
// // //         })
// // //         .catch(() => {
// // //           if (isInitialLoad) { setLoadingDetails(false); setHistoryData([]); }
// // //         });

// // //       // Fetch available dates for the export calendar
// // //       axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}/available-dates`)
// // //         .then(res => {
// // //           if (res.data.status === "success") setAvailableDates(res.data.available_dates);
// // //         }).catch(() => {});
// // //     };

// // //     fetchStationData(true);
// // //     const refreshTimer = setInterval(() => { fetchStationData(false); }, 30000); 
// // //     return () => clearInterval(refreshTimer);

// // //   }, [selectedUid]);

// // //   const handleExecuteDownload = async () => {
// // //     if (!rangeStart || !rangeEnd) {
// // //       alert("Please select both a start and end date.");
// // //       return;
// // //     }
    
// // //     setIsDownloading(true);
    
// // //     try {
// // //       const res = await axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}/history?start=${rangeStart}&end=${rangeEnd}`);
// // //       const exportData = res.data.data;

// // //       if (!exportData || exportData.length === 0) {
// // //         alert("No data available for the selected dates.");
// // //         setIsDownloading(false);
// // //         return;
// // //       }

// // //       if (exportFormat === 'csv') {
// // //         const headers = ["Date & Time", "AQI", "PM2.5", "PM10", "NO2", "CO", "SO2", "OZONE", "Temperature", "Humidity"];
// // //         const csvRows = exportData.map(row => {
// // //           const timeVal = row.timestamp || row.time;
// // //           return [timeVal, row.AQI, row['PM2.5'], row.PM10, row.NO2, row.CO, row.SO2, row.OZONE, row.TEMPERATURE || 'NA', row.HUMIDITY || 'NA'].join(',');
// // //         });
// // //         const csvContent = [headers.join(','), ...csvRows].join('\n');
// // //         const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
// // //         const url = URL.createObjectURL(blob);
// // //         const link = document.createElement('a');
// // //         link.href = url;
// // //         link.setAttribute('download', `VayuWatch_${stationName?.replace(/\s+/g, '_')}_${rangeStart}_to_${rangeEnd}.csv`);
// // //         document.body.appendChild(link);
// // //         link.click();
// // //         document.body.removeChild(link);

// // //       } else {
// // //         const doc = new jsPDF('landscape'); 
        
// // //         doc.setFontSize(18); doc.setTextColor(59, 130, 246);
// // //         doc.text("VayuWatch Air Quality Report", 14, 20);
// // //         doc.setFontSize(11); doc.setTextColor(50, 50, 50);
// // //         doc.text(`Station: ${stationName}`, 14, 30);
// // //         doc.text(`Range: ${rangeStart} to ${rangeEnd}`, 14, 37);

// // //         const tableColumn = ["Date & Time", "AQI", "PM2.5", "PM10", "NO2", "CO", "SO2", "O3", "Temp", "Hum"];
// // //         const tableRows = exportData.map(row => {
// // //           const timeVal = row.timestamp || row.time;
// // //           return [
// // //             timeVal, row.AQI || "-", row['PM2.5'] || "-", row.PM10 || "-", row.NO2 || "-", row.CO || "-", row.SO2 || "-", row.OZONE || "-", 
// // //             row.TEMPERATURE ? `${row.TEMPERATURE}°C` : "-", row.HUMIDITY ? `${row.HUMIDITY}%` : "-"
// // //           ]
// // //         });

// // //         autoTable(doc, {
// // //           head: [tableColumn], body: tableRows, startY: 45, theme: 'striped',
// // //           styles: { fontSize: 8, halign: 'center', cellPadding: 2 },
// // //           headStyles: { fillColor: [59, 130, 246], textColor: 255 }
// // //         });
        
// // //         doc.save(`VayuWatch_${stationName?.replace(/\s+/g, '_')}_${rangeStart}_to_${rangeEnd}.pdf`);
// // //       }

// // //       setShowExportModal(false);
// // //       setRangeStart(null);
// // //       setRangeEnd(null);
      
// // //     } catch (error) {
// // //       alert("Failed to fetch data for export.");
// // //     }
    
// // //     setIsDownloading(false);
// // //   };

// // //   const renderModalCalendar = () => {
// // //     const year = calendarMonth.getFullYear();
// // //     const month = calendarMonth.getMonth();
// // //     const firstDayIndex = new Date(year, month, 1).getDay();
// // //     const totalDays = new Date(year, month + 1, 0).getDate();
// // //     const cells = [];
    
// // //     for (let i = 0; i < firstDayIndex; i++) { 
// // //       cells.push(<div key={`empty-${i}`} className="calendar-day-cell" style={{visibility: 'hidden'}} />); 
// // //     }
    
// // //     for (let day = 1; day <= totalDays; day++) {
// // //       const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
// // //       const hasData = availableDates.includes(dateString);
// // //       const isSelected = (pickingDate === 'start' && rangeStart === dateString) || 
// // //                          (pickingDate === 'end' && rangeEnd === dateString) ||
// // //                          (rangeStart === dateString) || (rangeEnd === dateString);
      
// // //       cells.push(
// // //         <button
// // //           key={day}
// // //           className={`calendar-day-cell ${hasData ? 'calendar-day-has-data' : ''} ${isSelected ? 'calendar-day-selected' : ''}`}
// // //           onClick={() => {
// // //             if (pickingDate === 'start') {
// // //               setRangeStart(dateString); setPickingDate(null);
// // //             } else if (pickingDate === 'end') {
// // //               if (rangeStart && new Date(dateString) < new Date(rangeStart)) {
// // //                 alert("End date cannot be before start date!");
// // //               } else {
// // //                 setRangeEnd(dateString); setPickingDate(null);
// // //               }
// // //             }
// // //           }}
// // //         >
// // //           {day}
// // //         </button>
// // //       );
// // //     }
// // //     return cells;
// // //   };

// // //   const handleLocateMe = () => {
// // //     if (!navigator.geolocation) { alert("Geolocation not supported."); return; }
// // //     setIsLocating(true);
// // //     navigator.geolocation.getCurrentPosition(
// // //       (position) => {
// // //         const userLat = position.coords.latitude; const userLon = position.coords.longitude;
// // //         setUserLocation({ lat: userLat, lon: userLon });
// // //         if (mapStations.length === 0) { setIsLocating(false); return; }

// // //         let nearestStation = null; let minDistance = Infinity;
// // //         mapStations.forEach(station => {
// // //           const dist = getDistanceFromLatLonInKm(userLat, userLon, station.lat, station.lon);
// // //           if (dist < minDistance) { minDistance = dist; nearestStation = station; }
// // //         });

// // //         if (nearestStation) {
// // //           setSelectedUid(nearestStation.uid);
// // //           setMapBounds([[userLat, userLon], [nearestStation.lat, nearestStation.lon]]);
// // //           setActiveChart('AQI'); setActiveViewTab('overview');
// // //         }
// // //         setIsLocating(false);
// // //       },
// // //       (error) => { alert("Unable to retrieve your location."); setIsLocating(false); },
// // //       { timeout: 10000, enableHighAccuracy: true } 
// // //     );
// // //   };

// // //   if (loadingMap) {
// // //     return (
// // //       <div className="loader-container">
// // //         <div className="radar-spinner"></div><div className="loading-text">Scanning ALL Indian Stations...</div>
// // //       </div>
// // //     );
// // //   }
  
// // //   if (mapStations.length === 0) return <div style={{ padding: '50px', color: 'white' }}>Waiting for data...</div>;

// // //   const selectedMapData = mapStations.find(site => site.uid === selectedUid) || mapStations[0];
// // //   const pollutants = stationDetails?.pollutants || {};
// // //   const aqi = stationDetails?.current_aqi || selectedMapData.current_aqi;
// // //   const stationName = stationDetails?.site_id || selectedMapData.site_id;
// // //   const stationTimestamp = stationDetails?.last_update || "Fetching..."; 
// // //   const colors = ['#a855f7', '#3b82f6', '#14b8a6', '#f43f5e', '#f59e0b', '#ec4899', '#84cc16'];

// // //   const getNaqiStatus = (value) => {
// // //     if (value <= 50) return { label: 'Good', bg: '#00b050', text: '#fff', advice: 'Minimal impact' }; 
// // //     if (value <= 100) return { label: 'Satisfactory', bg: '#92d050', text: '#121826', advice: 'Minor breathing discomfort' }; 
// // //     if (value <= 200) return { label: 'Moderate', bg: '#facc15', text: '#121826', advice: 'Breathing discomfort to sensitive people' }; 
// // //     if (value <= 300) return { label: 'Poor', bg: '#fb923c', text: '#121826', advice: 'Breathing discomfort on prolonged exposure' }; 
// // //     if (value <= 400) return { label: 'Very Poor', bg: '#ef4444', text: '#fff', advice: 'Respiratory illness on prolonged exposure' }; 
// // //     return { label: 'Severe', bg: '#9f1239', text: '#fff', advice: 'Affects healthy people seriously' }; 
// // //   };

// // //   const status = getNaqiStatus(aqi);

// // //   let comprehensiveData = historyData.length > 0 ? historyData : [];
// // //   if (historyData.length === 0 && stationDetails) {
// // //       const singlePoint = { time: 'Now', AQI: aqi };
// // //       Object.keys(pollutants).forEach(k => { singlePoint[k] = pollutants[k] === "NA" ? 0 : pollutants[k]; });
// // //       comprehensiveData = [singlePoint];
// // //   }

// // //   const filteredHistoryData = comprehensiveData.slice(-timeRange);

// // //   let specificChartTitle = activeChart;
// // //   let specificChartValue = aqi;
// // //   let isAqiChart = activeChart === 'AQI';
// // //   if (!isAqiChart && pollutants[activeChart]) specificChartValue = pollutants[activeChart] === "NA" ? 0 : pollutants[activeChart];

// // //   const specificBarHistory = filteredHistoryData.map(item => ({ time: item.time, value: Number(item[activeChart] || 0) }));

// // //   const activeAlerts = Object.entries(pollutants)
// // //     .map(([name, value]) => {
// // //       const isOffline = value === null || value === undefined || value === "NA" || value === 0;
// // //       if (isOffline) return null;
// // //       const standardLimit = 100; const ratio = value / standardLimit; 
// // //       let severityLabel = "Warning"; let severityColor = "#fb923c"; 
// // //       if (ratio > 2.0) { severityLabel = "Critical"; severityColor = "#ef4444"; }
// // //       if (ratio > 3.0) { severityLabel = "Hazardous"; severityColor = "#9f1239"; }
// // //       return { name, value, limit: standardLimit, unit: "Index Score", isViolating: value > standardLimit, severityColor, severityLabel };
// // //     }).filter(p => p && p.isViolating).sort((a, b) => (b.value) - (a.value)); 

// // //   const createNumberedIcon = (aqiValue, bgColor, textColor) => {
// // //     return L.divIcon({
// // //       className: 'custom-div-icon',
// // //       html: `<div style="background-color: ${bgColor}; color: ${textColor}; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; border: 2px solid rgba(255,255,255,0.2); box-shadow: 0 2px 5px rgba(0,0,0,0.5);">${aqiValue}</div>`,
// // //       iconSize: [28, 28], iconAnchor: [14, 14], popupAnchor: [0, -14]
// // //     });
// // //   };

// // //   const gridColor = isLightMode ? "#e2e8f0" : "#334155";
// // //   const axisColor = isLightMode ? "#64748b" : "#94a3b8";
// // //   const tooltipBg = isLightMode ? "#ffffff" : "#0f172a";
// // //   const tooltipBorder = isLightMode ? "#e2e8f0" : "#334155";
// // //   const tooltipText = isLightMode ? "#0f172a" : "#ffffff";

// // //   return (
// // //     <div className="app-container">
// // //       {showExportModal && (
// // //         <div className="export-modal-overlay">
// // //           <div className="export-modal">
// // //             <div className="export-modal-header">
// // //               <h3>⬇️ Download Station Data</h3>
// // //             </div>
            
// // //             <div className="export-modal-section">
// // //               <label>1. Select Format</label>
// // //               <div className="export-format-toggles">
// // //                 <button 
// // //                   className={`format-btn ${exportFormat === 'csv' ? 'active' : ''}`}
// // //                   onClick={() => setExportFormat('csv')}
// // //                 >CSV Spreadsheet</button>
// // //                 <button 
// // //                   className={`format-btn ${exportFormat === 'pdf' ? 'active' : ''}`}
// // //                   onClick={() => setExportFormat('pdf')}
// // //                 >PDF Report</button>
// // //               </div>
// // //             </div>

// // //             <div className="export-modal-section" style={{position: 'relative'}}>
// // //               <label>2. Select Date Range</label>
// // //               <div className="export-date-row">
// // //                 <button 
// // //                   className="date-picker-btn"
// // //                   style={{borderColor: pickingDate === 'start' ? 'var(--accent)' : 'var(--border-hover)'}}
// // //                   onClick={() => setPickingDate(pickingDate === 'start' ? null : 'start')}
// // //                 >
// // //                   <span>Start Date</span>
// // //                   {rangeStart || 'YYYY-MM-DD'}
// // //                 </button>
// // //                 <button 
// // //                   className="date-picker-btn"
// // //                   style={{borderColor: pickingDate === 'end' ? 'var(--accent)' : 'var(--border-hover)'}}
// // //                   onClick={() => setPickingDate(pickingDate === 'end' ? null : 'end')}
// // //                 >
// // //                   <span>End Date</span>
// // //                   {rangeEnd || 'YYYY-MM-DD'}
// // //                 </button>
// // //               </div>

// // //               {pickingDate && (
// // //                 <div className="modal-calendar-popover">
// // //                   <div className="calendar-header">
// // //                     <button onClick={() => setCalendarMonth(new Date(calendarMonth.setMonth(calendarMonth.getMonth() - 1)))}>◀</button>
// // //                     <span>{calendarMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
// // //                     <button onClick={() => setCalendarMonth(new Date(calendarMonth.setMonth(calendarMonth.getMonth() + 1)))}>▶</button>
// // //                   </div>
// // //                   <div className="calendar-days-grid">
// // //                     {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (<div key={d} className="calendar-day-label">{d}</div>))}
// // //                     {renderModalCalendar()}
// // //                   </div>
// // //                   <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '10px', textAlign: 'center' }}>
// // //                     Select <b>{pickingDate === 'start' ? 'Start Date' : 'End Date'}</b>
// // //                   </div>
// // //                 </div>
// // //               )}
// // //             </div>

// // //             <div className="export-actions">
// // //               <button className="btn-cancel" onClick={() => { setShowExportModal(false); setPickingDate(null); setRangeStart(null); setRangeEnd(null); }}>Cancel</button>
// // //               <button 
// // //                 className="btn-download" 
// // //                 onClick={handleExecuteDownload}
// // //                 disabled={!rangeStart || !rangeEnd || isDownloading}
// // //               >
// // //                 {isDownloading ? 'Generating...' : 'Download File'}
// // //               </button>
// // //             </div>
// // //           </div>
// // //         </div>
// // //       )}

// // //       <div className="sidebar"><div style={{ cursor: 'pointer', transition: 'transform 0.2s', ':hover': { transform: 'scale(1.05)' } }}><img src={logo} alt="VayuWatch Logo" style={{ width: '46px', height: '46px' }} /></div></div>
// // //       <div className="main-content">
// // //         <header className="header">
// // //           <div className="header-left">
// // //             <div className="header-title">
// // //               <div className="header-logo-mobile"><img src={logo} alt="VayuWatch Logo" style={{ width: '40px', height: '40px' }} /></div>
// // //               <div className="header-text-block"><span style={{ fontSize: '24px', letterSpacing: '-0.5px' }}>VayuWatch</span><span className="header-subtitle">Indian Air Quality Monitor</span></div>
// // //             </div>
// // //             <div className="search-wrapper">
// // //               <div className="search-container">
// // //                 <Select components={{ DropdownIndicator }} options={mapStations.map(site => ({ value: site.uid, label: site.site_id }))} value={selectedMapData ? { value: selectedMapData.uid, label: selectedMapData.site_id } : null}
// // //                   onChange={(opt) => { setSelectedUid(opt.value); setMapBounds(null); setActiveChart('AQI'); setActiveViewTab('overview'); }} styles={getSearchStyles(isLightMode)} placeholder="Search station or city..." isSearchable={true} />
// // //               </div>
// // //               <button className="locate-btn" onClick={handleLocateMe} disabled={isLocating} title="Find nearest station">{isLocating ? "⏳" : "📍"}</button>
// // //             </div>
// // //           </div>
// // //           <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
// // //             <LiveClock serverUpdateTime={stationTimestamp} />
// // //             <button className="theme-toggle-btn" onClick={() => setIsLightMode(!isLightMode)} title={isLightMode ? "Switch to Dark Mode" : "Switch to Light Mode"}>{isLightMode ? '🌙' : '☀️'}</button>
// // //           </div>
// // //         </header>

// // //         <div className="top-nav">
// // //           <button className={`nav-tab ${activeViewTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveViewTab('overview')}>Overview</button>
// // //           <button className={`nav-tab ${activeViewTab === 'maps' ? 'active' : ''}`} onClick={() => setActiveViewTab('maps')}>Maps</button>
// // //           <button className={`nav-tab ${activeViewTab === 'information' ? 'active' : ''}`} onClick={() => setActiveViewTab('information')}>Information</button>
// // //         </div>

// // //         <div style={{ opacity: loadingDetails ? 0.4 : 1, transition: 'opacity 0.3s ease', pointerEvents: loadingDetails ? 'none' : 'auto' }}>
// // //           {activeViewTab === 'overview' && (
// // //             <div className="dashboard-grid">
// // //               <div className="left-column">
// // //                 <div style={{ marginBottom: '5px', padding: '0 10px' }}>
// // //                   <h2 style={{ marginTop: 0, marginBottom: '8px', fontSize: '18px', color: 'var(--text-main)', fontWeight: 600 }}>Real-Time Atmospheric Monitoring</h2>
// // //                   <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: '1.5', margin: 0 }}>Welcome to VayuWatch. This interface actively monitors the NAQI and critical atmospheric pollutants using real-time telemetry. Select any parameter below to analyze localized environmental trends.</p>
// // //                 </div>

// // //                 <div className={`hero-card interactive-card ${activeChart === 'AQI' ? 'active-card' : ''}`} style={{ backgroundColor: status.bg }} onClick={() => setActiveChart('AQI')}>
// // //                   <div><div className="hero-aqi-number" style={{ color: status.text }}>{aqi}</div><div style={{ fontSize: '14px', fontWeight: 'bold', opacity: 0.8, color: status.text }}>Indian NAQI</div></div>
// // //                   <div style={{ color: status.text }}><div className="hero-aqi-label">{status.label}</div><div className="hero-health-advice">{status.advice}</div></div>
// // //                   <div className="hero-station-info" style={{ color: status.text, borderLeftColor: `${status.text}40`, borderTopColor: `${status.text}40` }}>
// // //                     <div style={{ fontSize: '13px', fontWeight: 'bold', opacity: 0.8, textTransform: 'uppercase', marginBottom: '5px' }}>Monitoring Station</div>
// // //                     <div style={{ fontSize: '18px', fontWeight: '700', maxWidth: '280px', lineHeight: '1.2' }}>{stationName}</div>
// // //                   </div>
// // //                 </div>

// // //                 <div className="panel">
// // //                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', flexWrap: 'wrap', gap: '10px' }}>
// // //                     <h3 style={{ margin: 0 }}>Comprehensive Pollutant Trend</h3>
                    
// // //                     <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
// // //                       <button 
// // //                         onClick={() => setShowExportModal(true)}
// // //                         style={{ background: 'transparent', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '5px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', transition: '0.2s' }}
// // //                         onMouseOver={(e) => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
// // //                         onMouseOut={(e) => { e.currentTarget.style.borderColor = 'var(--border-color)'; e.currentTarget.style.color = 'var(--text-main)'; }}
// // //                       >
// // //                         ⬇️ Download Data
// // //                       </button>

// // //                       <div style={{ display: 'flex', backgroundColor: 'var(--bg-main)', borderRadius: '8px', padding: '4px', border: '1px solid var(--border-color)' }}>
// // //                         {[6, 12, 24].map(hours => (
// // //                           <button
// // //                             key={hours}
// // //                             onClick={() => setTimeRange(hours)}
// // //                             style={{
// // //                               background: timeRange === hours ? 'var(--accent)' : 'transparent',
// // //                               color: timeRange === hours ? '#fff' : 'var(--text-muted)',
// // //                               border: 'none', padding: '4px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer'
// // //                             }}
// // //                           >
// // //                             {hours}h
// // //                           </button>
// // //                         ))}
// // //                       </div>
// // //                     </div>
// // //                   </div>

// // //                   <div style={{ height: '300px', width: '100%' }}>
// // //                     <ResponsiveContainer>
// // //                       <LineChart data={filteredHistoryData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
// // //                         <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
// // //                         <XAxis dataKey="time" stroke={axisColor} tick={{fontSize: 12}} />
// // //                         <YAxis stroke={axisColor} tick={{fontSize: 12}} />
// // //                         <Tooltip contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText }} />
// // //                         <Legend wrapperStyle={{ paddingTop: '15px' }} />
// // //                         {Object.keys(pollutants).map((key, index) => (
// // //                           <Line key={key} type="monotone" dataKey={key} stroke={colors[index % colors.length]} strokeWidth={3} dot={{r: 4, fill: 'var(--bg-main)', strokeWidth: 2}} />
// // //                         ))}
// // //                       </LineChart>
// // //                     </ResponsiveContainer>
// // //                   </div>
// // //                 </div>

// // //                 <div className="panel">
// // //                   <h3>Current Pollutants Breakdown</h3>
// // //                   <div className="pollutant-grid">
// // //                     {Object.entries(pollutants).map(([name, rawValue], index) => {
// // //                       const color = colors[index % colors.length];
// // //                       const isOffline = rawValue === null || rawValue === undefined || rawValue === "NA" || rawValue === 0;
// // //                       const displayValue = isOffline ? "NA" : rawValue; const gaugeValue = isOffline ? 0 : rawValue;
// // //                       return (
// // //                         <div className={`kpi-card interactive-card ${activeChart === name ? 'active-card' : ''}`} key={name} onClick={() => setActiveChart(name)}>
// // //                           <div className="kpi-header"><h4 style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 15px 0' }}>{name}{isOffline && <span style={{ color: '#ef4444', fontSize: '9px', background: isLightMode ? '#fee2e2' : '#450a0a', padding: '3px 6px', borderRadius: '4px', border: '1px solid #7f1d1d' }}>OFFLINE</span>}</h4></div>
// // //                           <div className="kpi-top-row"><div className="kpi-text"><h2 style={{ color: isOffline ? 'var(--text-muted)' : 'var(--text-main)' }}>{displayValue} {!isOffline && <span className="kpi-unit">iAQI</span>}</h2></div><HalfGauge value={gaugeValue} max={150} color={isOffline ? 'var(--border-color)' : color} /></div>
// // //                           {!isOffline ? <Sparkline currentValue={gaugeValue} color={color} /> : <div style={{ height: '40px', width: '100%', marginTop: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--border-hover)', fontSize: '11px', fontStyle: 'italic' }}>No historical data</div>}
// // //                         </div>
// // //                       );
// // //                     })}
// // //                   </div>
// // //                 </div>
// // //               </div>

// // //               <div className="right-column">
// // //                 <div className="panel" style={{ padding: '10px' }}>
// // //                   <div style={{ height: '350px', width: '100%', borderRadius: '12px', overflow: 'hidden' }}>
// // //                     <MapContainer center={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]} zoom={16} style={{ height: '100%', width: '100%' }} zoomControl={false}>
// // //                       <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution="&copy; Esri" />
// // //                       <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}" />
// // //                       <MapUpdater center={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]} bounds={mapBounds} />
// // //                       <AutoPopupMarker position={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]}><strong>{stationName}</strong></AutoPopupMarker>
// // //                       {userLocation && <AutoPopupMarker position={[userLocation.lat, userLocation.lon]} icon={userLocationIcon}><strong>You are here!</strong></AutoPopupMarker>}
// // //                     </MapContainer>
// // //                   </div>
// // //                 </div>

// // //                 <div className="panel">
// // //                   <h3><span>{specificChartTitle} Trend ({timeRange}h)</span><span style={{color: getNaqiStatus(specificChartValue).bg, fontSize: '14px', float: 'right'}}>{specificChartValue} {isAqiChart ? '' : 'Index'}</span></h3>
// // //                   <div style={{ height: '180px', width: '100%', marginTop: '15px' }}>
// // //                     <ResponsiveContainer>
// // //                       <BarChart data={specificBarHistory} margin={{ top: 5, right: 0, left: -30, bottom: 0 }}>
// // //                         <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
// // //                         <XAxis dataKey="time" stroke={axisColor} tick={{fontSize: 10}} minTickGap={15} />
// // //                         <YAxis stroke={axisColor} tick={{fontSize: 10}} />
// // //                         <Tooltip cursor={{fill: 'var(--bg-panel)'}} contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText, fontSize: '12px' }} />
// // //                         <Bar dataKey="value" radius={[2, 2, 0, 0]}>
// // //                           {specificBarHistory.map((entry, index) => (<Cell key={`cell-${index}`} fill={getNaqiStatus(entry.value).bg} />))}
// // //                         </Bar>
// // //                       </BarChart>
// // //                     </ResponsiveContainer>
// // //                   </div>
// // //                 </div>

// // //                 <div className="panel">
// // //                   <h3>Active NAAQS Violations</h3>
// // //                   <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '-10px', marginBottom: '15px' }}>Parameters exceeding Satisfactory limits.</p>
// // //                   {activeAlerts.length === 0 ? (
// // //                     <div style={{ padding: '15px', borderRadius: '8px', backgroundColor: isLightMode ? '#d1fae5' : '#064e3b', border: '1px solid #047857', color: isLightMode ? '#065f46' : '#34d399', textAlign: 'center' }}><span style={{ fontSize: '20px', display: 'block', marginBottom: '5px' }}>✅</span>All parameters safe.</div>
// // //                   ) : (
// // //                     <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
// // //                       {activeAlerts.map(alert => (
// // //                         <div key={alert.name} style={{ padding: '12px 15px', borderRadius: '8px', backgroundColor: 'var(--bg-main)', borderLeft: `4px solid ${alert.severityColor}`, border: `1px solid ${alert.severityColor}40`, display: 'flex', flexDirection: 'column', gap: '8px' }}>
// // //                           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
// // //                             <div><span style={{ fontWeight: 'bold', fontSize: '15px' }}>{alert.name} </span><span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>is elevated</span></div>
// // //                             <div style={{ fontSize: '18px', fontWeight: 'bold', color: alert.severityColor }}>{alert.value} {alert.unit}</div>
// // //                           </div>
// // //                           <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}><span>Status: <strong style={{color: alert.severityColor}}>{alert.severityLabel}</strong></span></div>
// // //                         </div>
// // //                       ))}
// // //                     </div>
// // //                   )}
// // //                 </div>
// // //               </div>
// // //             </div>
// // //           )}

// // //           {activeViewTab === 'maps' && (
// // //             <div className="full-map-container" style={{ position: 'relative' }}>
              
// // //               <select 
// // //                 value={mapParameter}
// // //                 onChange={(e) => setMapParameter(e.target.value)}
// // //                 style={{
// // //                   position: 'absolute',
// // //                   top: '20px',
// // //                   right: '20px',
// // //                   zIndex: 9999, 
// // //                   backgroundColor: 'var(--bg-panel)',
// // //                   color: 'var(--text-main)',
// // //                   border: '2px solid var(--accent)',
// // //                   padding: '10px 15px',
// // //                   borderRadius: '8px',
// // //                   fontSize: '14px',
// // //                   fontWeight: 'bold',
// // //                   cursor: 'pointer',
// // //                   boxShadow: '0 4px 15px rgba(0,0,0,0.5)',
// // //                   outline: 'none'
// // //                 }}
// // //               >
// // //                 <option value="AQI">Show Parameter: Indian NAQI</option>
// // //                 <option value="PM2.5">Show Parameter: PM2.5</option>
// // //                 <option value="PM10">Show Parameter: PM10</option>
// // //                 <option value="NO2">Show Parameter: NO2</option>
// // //                 <option value="CO">Show Parameter: Carbon Monoxide (CO)</option>
// // //                 <option value="SO2">Show Parameter: Sulphur Dioxide (SO2)</option>
// // //                 <option value="OZONE">Show Parameter: Ozone (O3)</option>
// // //               </select>

// // //               <MapContainer center={[22.5937, 78.9629]} zoom={5} style={{ height: '100%', width: '100%', minHeight: '450px', position: 'absolute', top: 0, left: 0 }}>
// // //                 <TileLayer url={isLightMode ? "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" : "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"} attribution="&copy; OpenStreetMap contributors" />
                
// // //                 {mapStations.map(site => {
// // //                   if (!site.lat || !site.lon || (site.lat === 20.59 && site.lon === 78.96)) return null;

// // //                   let displayValue = site.current_aqi || 0;
                  
// // //                   if (mapParameter !== 'AQI') {
// // //                     // Make sure 0 doesn't falsely trigger the math fallback!
// // //                     if (site.pollutants && site.pollutants[mapParameter] !== undefined) {
// // //                       displayValue = site.pollutants[mapParameter] === "NA" ? 0 : parseInt(site.pollutants[mapParameter]);
// // //                     } else {
// // //                       displayValue = Math.max(0, Math.round(site.current_aqi * (mapParameter === 'PM2.5' ? 0.65 : 0.85)));
// // //                     }
// // //                   }

// // //                   const siteStatus = getNaqiStatus(displayValue);
// // //                   const numberedIcon = createNumberedIcon(displayValue, siteStatus.bg, siteStatus.text);

// // //                   return (
// // //                     <Marker key={site.uid} position={[site.lat, site.lon]} icon={numberedIcon} eventHandlers={{ click: () => { setSelectedUid(site.uid); setActiveViewTab('overview'); } }}>
// // //                       <Popup>
// // //                         <div>
// // //                           <strong>{site.site_id}</strong><br/>
// // //                           Current {mapParameter}: <b>{displayValue}</b> ({siteStatus.label})
// // //                         </div>
// // //                       </Popup>
// // //                     </Marker>
// // //                   );
// // //                 })}
// // //                 {userLocation && <Marker position={[userLocation.lat, userLocation.lon]} icon={userLocationIcon}><Popup><strong>You are here!</strong></Popup></Marker>}
// // //               </MapContainer>
// // //             </div>
// // //           )}

// // //           {activeViewTab === 'information' && <InformationView />}
// // //         </div>
// // //         <VayuWatchChat stationUid={selectedUid} stationName={stationName} isLightMode={isLightMode} />
// // //         <Analytics />
// // //       </div>
// // //     </div>
// // //   );
// // // }

// // // export default App;













// // import React, { useState, useEffect, useRef } from 'react';
// // import axios from 'axios';
// // import Select, { components } from 'react-select';
// // import { LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
// // import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline, CircleMarker } from 'react-leaflet';
// // import 'leaflet/dist/leaflet.css';
// // import { Analytics } from "@vercel/analytics/react"
// // import L from 'leaflet';
// // import jsPDF from 'jspdf';
// // import autoTable from 'jspdf-autotable';
// // import './App.css';
// // import logo from './logo.png';

// // // Fix Leaflet icons
// // delete L.Icon.Default.prototype._getIconUrl;
// // L.Icon.Default.mergeOptions({
// //   iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
// //   iconUrl: require('leaflet/dist/images/marker-icon.png'),
// //   shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
// // });

// // const DropdownIndicator = (props) => (
// //   <components.DropdownIndicator {...props}>
// //     <span style={{ fontSize: '16px', filter: 'grayscale(100%)' }}>🔍</span>
// //   </components.DropdownIndicator>
// // );

// // const getSearchStyles = (isLightMode) => ({
// //   control: (base) => ({
// //     ...base, 
// //     backgroundColor: 'var(--bg-panel)', 
// //     borderColor: 'var(--border-hover)', 
// //     color: 'var(--text-main)', 
// //     width: '100%', 
// //     boxShadow: 'none', 
// //     borderRadius: '8px', 
// //     '&:hover': { borderColor: 'var(--accent)' }
// //   }),
// //   singleValue: (base) => ({ ...base, color: 'var(--text-main)' }),
// //   input: (base) => ({ ...base, color: 'var(--text-main)' }),
// //   menu: (base) => ({ ...base, backgroundColor: 'var(--bg-panel)', border: '1px solid var(--border-hover)', zIndex: 9999 }),
// //   option: (base, state) => ({ ...base, backgroundColor: state.isFocused ? (isLightMode ? '#e2e8f0' : '#334155') : 'var(--bg-panel)', color: 'var(--text-main)', cursor: 'pointer' }),
// //   placeholder: (base) => ({ ...base, color: 'var(--text-muted)' })
// // });

// // const getDistanceFromLatLonInKm = (lat1, lon1, lat2, lon2) => {
// //   const R = 6371; 
// //   const dLat = (lat2 - lat1) * (Math.PI / 180);
// //   const dLon = (lon2 - lon1) * (Math.PI / 180);
// //   const a = 
// //     Math.sin(dLat / 2) * Math.sin(dLat / 2) +
// //     Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2); 
// //   const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); 
// //   return R * c; 
// // };

// // const userLocationIcon = L.divIcon({
// //   className: 'custom-user-icon',
// //   html: `<div class="user-location-dot"></div>`,
// //   iconSize: [16, 16],
// //   iconAnchor: [8, 8],
// //   popupAnchor: [0, -10]
// // });

// // const AutoPopupMarker = ({ position, icon, children }) => {
// //   const markerRef = useRef(null);
// //   useEffect(() => {
// //     const timer = setTimeout(() => {
// //       if (markerRef.current) markerRef.current.openPopup();
// //     }, 100);
// //     return () => clearTimeout(timer);
// //   }, [position]);
// //   return icon ? (
// //     <Marker position={position} icon={icon} ref={markerRef}>
// //       <Popup autoClose={false} closeOnClick={false}>{children}</Popup>
// //     </Marker>
// //   ) : (
// //     <Marker position={position} ref={markerRef}>
// //       <Popup autoClose={false} closeOnClick={false}>{children}</Popup>
// //     </Marker>
// //   );
// // };

// // const VayuWatchChat = ({ stationUid, stationName, isLightMode }) => {
// //   const [isOpen, setIsOpen] = useState(false);
// //   const [messages, setMessages] = useState([
// //     { text: `Hi! I'm the VayuWatch AI. Ask me about the air quality at ${stationName || 'this station'} or general environment questions!`, sender: "ai" }
// //   ]);
// //   const [input, setInput] = useState("");
// //   const [loading, setLoading] = useState(false);
// //   const messagesEndRef = useRef(null);

// //   const scrollToBottom = () => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); };
// //   useEffect(() => { scrollToBottom(); }, [messages]);
// //   useEffect(() => {
// //     if (stationName) {
// //       setMessages([{ text: `Hi! I'm the VayuWatch AI. Ask me about the air quality at ${stationName} or general environment questions!`, sender: "ai" }]);
// //     }
// //   }, [stationName]);

// //   const sendMessage = async () => {
// //     if (!input.trim() || !stationUid) return;
// //     const userMessage = input;
// //     setMessages(prev => [...prev, { text: userMessage, sender: "user" }]);
// //     setInput("");
// //     setLoading(true);
// //     try {
// //       const response = await fetch("https://vayuwatch.onrender.com/api/chat", {
// //         method: "POST", headers: { "Content-Type": "application/json" },
// //         body: JSON.stringify({ message: userMessage, uid: stationUid, stationName: stationName })
// //       });
// //       const data = await response.json();
// //       if (data.status === "success") { setMessages(prev => [...prev, { text: data.reply, sender: "ai" }]); } 
// //       else { setMessages(prev => [...prev, { text: data.message, sender: "ai" }]); }
// //     } catch (error) {
// //       setMessages(prev => [...prev, { text: "Network error. Server might be sleeping.", sender: "ai" }]);
// //     }
// //     setLoading(false);
// //   };

// //   return (
// //     <div style={{ position: 'fixed', bottom: '30px', right: '30px', zIndex: 9999, fontFamily: 'Inter, sans-serif' }}>
// //       {!isOpen && (
// //         <button 
// //           onClick={() => setIsOpen(true)}
// //           style={{
// //             backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '50%', width: '60px', height: '60px', 
// //             fontSize: '24px', cursor: 'pointer', boxShadow: '0 4px 15px var(--map-shadow)', display: 'flex', justifyContent: 'center', alignItems: 'center', transition: 'transform 0.2s'
// //           }}
// //           onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
// //           onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
// //         >
// //           <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"></rect><circle cx="12" cy="5" r="2"></circle><path d="M12 7v4"></path><line x1="8" y1="16" x2="8" y2="16"></line><line x1="16" y1="16" x2="16" y2="16"></line></svg>
// //         </button>
// //       )}

// //       {isOpen && (
// //         <div style={{
// //           width: '340px', height: '480px', backgroundColor: 'var(--bg-panel)', borderRadius: '16px', boxShadow: '0 10px 25px var(--map-shadow)',
// //           display: 'flex', flexDirection: 'column', overflow: 'hidden', border: '1px solid var(--border-color)'
// //         }}>
// //           <div style={{ backgroundColor: 'var(--accent)', color: 'white', padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
// //             <span style={{ fontWeight: '700', fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
// //               <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"></rect><circle cx="12" cy="5" r="2"></circle><path d="M12 7v4"></path><line x1="8" y1="16" x2="8" y2="16"></line><line x1="16" y1="16" x2="16" y2="16"></line></svg>
// //               VayuWatch AI
// //             </span>
// //             <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '20px', lineHeight: 1 }}>✖</button>
// //           </div>
// //           <div style={{ flex: 1, padding: '15px', overflowY: 'auto', backgroundColor: 'var(--bg-main)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
// //             {messages.map((msg, idx) => (
// //               <div key={idx} style={{ 
// //                 alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
// //                 backgroundColor: msg.sender === 'user' ? 'var(--accent)' : 'var(--bg-panel)',
// //                 color: msg.sender === 'user' ? 'white' : 'var(--text-main)',
// //                 padding: '12px 16px', borderRadius: '18px', maxWidth: '85%', fontSize: '14px', lineHeight: '1.4',
// //                 borderBottomRightRadius: msg.sender === 'user' ? '4px' : '18px', borderBottomLeftRadius: msg.sender === 'ai' ? '4px' : '18px',
// //                 border: msg.sender === 'ai' ? '1px solid var(--border-color)' : 'none', boxShadow: msg.sender === 'ai' ? '0 2px 5px rgba(0,0,0,0.05)' : 'none'
// //               }}>{msg.text}</div>
// //             ))}
// //             {loading && <div style={{ alignSelf: 'flex-start', fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic', paddingLeft: '5px' }}>AI is analyzing data...</div>}
// //             <div ref={messagesEndRef} />
// //           </div>
// //           <div style={{ display: 'flex', padding: '15px', backgroundColor: 'var(--bg-panel)', borderTop: '1px solid var(--border-color)' }}>
// //             <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && sendMessage()} placeholder="Ask about this station..."
// //               style={{ flex: 1, padding: '10px 15px', borderRadius: '20px', border: '1px solid var(--border-hover)', backgroundColor: 'var(--bg-input)', color: 'var(--text-main)', outline: 'none' }} />
// //             <button onClick={sendMessage} style={{ marginLeft: '10px', backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '50%', width: '40px', height: '40px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>➤</button>
// //           </div>
// //         </div>
// //       )}
// //     </div>
// //   );
// // };

// // const InformationView = () => {
// //   const [activeTab, setActiveTab] = useState('naqi');
// //   return (
// //     <div className="panel" style={{ display: 'flex', flexDirection: 'column' }}>
// //       <div className="info-tabs">
// //         <button className={`info-tab-btn ${activeTab === 'naqi' ? 'active' : ''}`} onClick={() => setActiveTab('naqi')}>Understanding NAQI</button>
// //         <button className={`info-tab-btn ${activeTab === 'glossary' ? 'active' : ''}`} onClick={() => setActiveTab('glossary')}>Pollutant Glossary</button>
// //         <button className={`info-tab-btn ${activeTab === 'health' ? 'active' : ''}`} onClick={() => setActiveTab('health')}>Health & Safety Tips</button>
// //       </div>
// //       <div className="info-body">
// //         {activeTab === 'naqi' && (
// //           <div>
// //             <h2>How is the Air Quality Index calculated?</h2>
// //             <p>The Indian National Air Quality Index (NAQI) transforms complex chemical data into a single, easy-to-understand number. It operates on the <strong>"Maximum Operator" rule</strong>.</p>
// //             <table className="naqi-table">
// //               <thead><tr><th>NAQI Range</th><th>Category</th><th>Color Code</th></tr></thead>
// //               <tbody>
// //                 <tr><td>0 - 50</td><td>Good</td><td><span style={{color: '#00b050', fontWeight: 'bold'}}>Green</span></td></tr>
// //                 <tr><td>51 - 100</td><td>Satisfactory</td><td><span style={{color: '#92d050', fontWeight: 'bold'}}>Light Green</span></td></tr>
// //                 <tr><td>101 - 200</td><td>Moderate</td><td><span style={{color: '#facc15', fontWeight: 'bold'}}>Yellow</span></td></tr>
// //                 <tr><td>201 - 300</td><td>Poor</td><td><span style={{color: '#fb923c', fontWeight: 'bold'}}>Orange</span></td></tr>
// //                 <tr><td>301 - 400</td><td>Very Poor</td><td><span style={{color: '#ef4444', fontWeight: 'bold'}}>Red</span></td></tr>
// //                 <tr><td>401 - 500</td><td>Severe</td><td><span style={{color: '#9f1239', fontWeight: 'bold'}}>Dark Red</span></td></tr>
// //               </tbody>
// //             </table>
// //           </div>
// //         )}
// //         {activeTab === 'glossary' && (
// //           <div>
// //             <h2>Common Pollutants Defined</h2>
// //             <div className="glossary-grid">
// //               <div className="glossary-card"><h4>PM2.5 (Fine Particulate)</h4><p>Microscopic particles less than 2.5 microns wide. Mostly from combustion.</p></div>
// //               <div className="glossary-card"><h4>PM10 (Coarse Particulate)</h4><p>Inhalable particles like dust, pollen, and mold.</p></div>
// //               <div className="glossary-card"><h4>Ozone (O3)</h4><p>Ground-level ozone is created by chemical reactions between exhaust fumes and sunlight.</p></div>
// //               <div className="glossary-card"><h4>Carbon Monoxide (CO)</h4><p>A colorless, odorless gas produced by burning fossil fuels.</p></div>
// //               <div className="glossary-card"><h4>Nitrogen Dioxide (NO2)</h4><p>A highly reactive gas largely produced by car exhausts.</p></div>
// //               <div className="glossary-card"><h4>Sulphur Dioxide (SO2)</h4><p>Generated by burning coal and oil.</p></div>
// //             </div>
// //           </div>
// //         )}
// //         {activeTab === 'health' && (
// //           <div>
// //             <h2>Actionable Safety Guidelines</h2>
// //             <ul style={{ display: 'flex', flexDirection: 'column', gap: '15px', paddingLeft: '20px' }}>
// //               <li><strong>Moderate:</strong> Individuals with severe asthma should consider avoiding heavy outdoor cardio.</li>
// //               <li><strong>Poor:</strong> Keep residential windows closed during peak traffic hours. Masks recommended for sensitive groups.</li>
// //               <li><strong>Very Poor:</strong> Avoid all outdoor strenuous exercise. Run HEPA air purifiers indoors.</li>
// //               <li><strong>Severe:</strong> Emergency condition. Remain indoors and seal windows.</li>
// //             </ul>
// //           </div>
// //         )}
// //       </div>
// //     </div>
// //   );
// // };

// // const LiveClock = ({ serverUpdateTime }) => {
// //   const [time, setTime] = useState(new Date());
// //   useEffect(() => { const timerId = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(timerId); }, []);
// //   const secDeg = (time.getSeconds() / 60) * 360;
// //   const minDeg = (time.getMinutes() / 60) * 360 + (time.getSeconds() / 60) * 6;
// //   const hrDeg = ((time.getHours() % 12) / 12) * 360 + (time.getMinutes() / 60) * 30;

// //   const formatApiTime = (apiString) => {
// //     if (!apiString || apiString === "Fetching..." || apiString.includes("Test")) return apiString;
// //     try {
// //       const [datePart, timePart] = apiString.split(' ');
// //       const [day, month, year] = datePart.split('-');
// //       const [hour, min] = timePart.split(':');
// //       const dateObj = new Date(year, month - 1, day, hour, min);
// //       return dateObj.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
// //     } catch (e) { return apiString; }
// //   };

// //   const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
// //   return (
// //     <div className="clock-wrapper">
// //       <div className="clock-text">
// //         <span style={{fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600}}>Data Updated On</span>
// //         <span style={{fontSize: '13px', color: 'var(--text-main)', fontWeight: 600}}>{formatApiTime(serverUpdateTime)}</span>
// //       </div>
// //       <div className="analog-clock-detailed">
// //         {numbers.map(num => ( <div key={num} className={`clock-number num${num}`}><span>{num}</span></div> ))}
// //         <div className="hand-hour-detailed" style={{ transform: `rotate(${hrDeg}deg)` }}></div>
// //         <div className="hand-minute-detailed" style={{ transform: `rotate(${minDeg}deg)` }}></div>
// //         <div className="hand-second-detailed" style={{ transform: `rotate(${secDeg}deg)` }}></div>
// //         <div className="clock-center-detailed"></div>
// //       </div>
// //     </div>
// //   );
// // };

// // const HalfGauge = ({ value, max, color }) => {
// //   const safeValue = isNaN(value) ? 0 : Math.min(value, max);
// //   const strokeDashoffset = (Math.PI * 30) - (safeValue / max) * (Math.PI * 30);
// //   return (
// //     <div className="gauge-container">
// //       <svg viewBox="0 0 80 40" style={{ overflow: 'visible' }}>
// //         <path d="M 10 40 A 30 30 0 0 1 70 40" fill="none" stroke="var(--border-color)" strokeWidth="8" strokeLinecap="round" />
// //         <path d="M 10 40 A 30 30 0 0 1 70 40" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={Math.PI * 30} strokeDashoffset={strokeDashoffset} style={{ transition: '1s ease-in-out' }} />
// //       </svg>
// //     </div>
// //   );
// // };

// // const Sparkline = ({ currentValue, color }) => {
// //   const mockData = [ { val: currentValue * 0.8 }, { val: currentValue * 0.85 }, { val: currentValue * 0.95 }, { val: currentValue * 0.9 }, { val: currentValue } ];
// //   return (
// //     <div style={{ height: '40px', width: '100%', marginTop: '15px' }}>
// //       <ResponsiveContainer><LineChart data={mockData}><Line type="monotone" dataKey="val" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer>
// //     </div>
// //   );
// // };

// // const MapUpdater = ({ center, bounds }) => {
// //   const map = useMap();
// //   useEffect(() => {
// //     if (bounds) map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
// //     else if (center) map.setView(center, 16);
// //   }, [center, bounds, map]);
// //   return null;
// // };

// // // --- MAIN APP ---
// // function App() {
// //   const [mapStations, setMapStations] = useState([]);
// //   const [selectedUid, setSelectedUid] = useState(null);
// //   const [stationDetails, setStationDetails] = useState(null);
// //   const [historyData, setHistoryData] = useState([]); 
  
// //   const [loadingMap, setLoadingMap] = useState(true);
// //   const [loadingDetails, setLoadingDetails] = useState(false);
// //   const [activeChart, setActiveChart] = useState('AQI');
  
// //   const [timeRange, setTimeRange] = useState(12);
// //   const [isLocating, setIsLocating] = useState(false);
// //   const [userLocation, setUserLocation] = useState(null); 
// //   const [mapBounds, setMapBounds] = useState(null);
// //   const [activeViewTab, setActiveViewTab] = useState('overview');
// //   const [isLightMode, setIsLightMode] = useState(false);

// //   // Map Pollutant Parameter state
// //   const [mapParameter, setMapParameter] = useState('AQI'); 

// //   // Modal & Export States
// //   const [showExportModal, setShowExportModal] = useState(false);
// //   const [exportFormat, setExportFormat] = useState('csv'); 
// //   const [availableDates, setAvailableDates] = useState([]);
// //   const [pickingDate, setPickingDate] = useState(null); 
// //   const [calendarMonth, setCalendarMonth] = useState(new Date());
// //   const [rangeStart, setRangeStart] = useState(null);
// //   const [rangeEnd, setRangeEnd] = useState(null);
// //   const [isDownloading, setIsDownloading] = useState(false);

// //   useEffect(() => {
// //     if (isLightMode) document.body.classList.add('light-mode');
// //     else document.body.classList.remove('light-mode');
// //   }, [isLightMode]);

// //   useEffect(() => {
// //     axios.get(`https://vayuwatch.onrender.com/api/all-stations?t=${new Date().getTime()}`)
// //       .then(response => {
// //         if(response.data.status === "success" && response.data.data.sites.length > 0) {
// //             setMapStations(response.data.data.sites);
// //             setSelectedUid(response.data.data.sites[0].uid);
// //         }
// //         setLoadingMap(false);
// //       }).catch(() => setLoadingMap(false));
// //   }, []);

// //   useEffect(() => {
// //     if (!selectedUid) return;
    
// //     const fetchStationData = (isInitialLoad = false) => {
// //       if (isInitialLoad) setLoadingDetails(true);
      
// //       const fetchLive = axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}`);
// //       const fetchHistory = axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}/history`);

// //       Promise.all([fetchLive, fetchHistory])
// //         .then(([liveRes, historyRes]) => {
// //           if (liveRes.data.status === "success") setStationDetails(liveRes.data.data);
// //           if (historyRes.data.status === "success") setHistoryData(historyRes.data.data);
// //           else if (isInitialLoad) setHistoryData([]);
          
// //           if (isInitialLoad) setLoadingDetails(false);
// //         })
// //         .catch(() => {
// //           if (isInitialLoad) { setLoadingDetails(false); setHistoryData([]); }
// //         });

// //       // Fetch available dates for the export calendar
// //       axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}/available-dates`)
// //         .then(res => {
// //           if (res.data.status === "success") setAvailableDates(res.data.available_dates);
// //         }).catch(() => {});
// //     };

// //     fetchStationData(true);
// //     const refreshTimer = setInterval(() => { fetchStationData(false); }, 30000); 
// //     return () => clearInterval(refreshTimer);

// //   }, [selectedUid]);

// //   const handleExecuteDownload = async () => {
// //     if (!rangeStart || !rangeEnd) {
// //       alert("Please select both a start and end date.");
// //       return;
// //     }
    
// //     setIsDownloading(true);
    
// //     try {
// //       const res = await axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}/history?start=${rangeStart}&end=${rangeEnd}`);
// //       const exportData = res.data.data;

// //       if (!exportData || exportData.length === 0) {
// //         alert("No data available for the selected dates.");
// //         setIsDownloading(false);
// //         return;
// //       }

// //       if (exportFormat === 'csv') {
// //         const headers = ["Date & Time", "AQI", "PM2.5", "PM10", "NO2", "CO", "SO2", "OZONE", "Temperature", "Humidity"];
// //         const csvRows = exportData.map(row => {
// //           const timeVal = row.timestamp || row.time;
// //           return [timeVal, row.AQI, row['PM2.5'], row.PM10, row.NO2, row.CO, row.SO2, row.OZONE, row.TEMPERATURE || 'NA', row.HUMIDITY || 'NA'].join(',');
// //         });
// //         const csvContent = [headers.join(','), ...csvRows].join('\n');
// //         const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
// //         const url = URL.createObjectURL(blob);
// //         const link = document.createElement('a');
// //         link.href = url;
// //         link.setAttribute('download', `VayuWatch_${stationName?.replace(/\s+/g, '_')}_${rangeStart}_to_${rangeEnd}.csv`);
// //         document.body.appendChild(link);
// //         link.click();
// //         document.body.removeChild(link);

// //       } else {
// //         const doc = new jsPDF('landscape'); 
        
// //         doc.setFontSize(18); doc.setTextColor(59, 130, 246);
// //         doc.text("VayuWatch Air Quality Report", 14, 20);
// //         doc.setFontSize(11); doc.setTextColor(50, 50, 50);
// //         doc.text(`Station: ${stationName}`, 14, 30);
// //         doc.text(`Range: ${rangeStart} to ${rangeEnd}`, 14, 37);

// //         const tableColumn = ["Date & Time", "AQI", "PM2.5", "PM10", "NO2", "CO", "SO2", "O3", "Temp", "Hum"];
// //         const tableRows = exportData.map(row => {
// //           const timeVal = row.timestamp || row.time;
// //           return [
// //             timeVal, row.AQI || "-", row['PM2.5'] || "-", row.PM10 || "-", row.NO2 || "-", row.CO || "-", row.SO2 || "-", row.OZONE || "-", 
// //             row.TEMPERATURE ? `${row.TEMPERATURE}°C` : "-", row.HUMIDITY ? `${row.HUMIDITY}%` : "-"
// //           ]
// //         });

// //         // Use EXPLICIT autoTable function call to prevent freeze
// //         autoTable(doc, {
// //           head: [tableColumn], body: tableRows, startY: 45, theme: 'striped',
// //           styles: { fontSize: 8, halign: 'center', cellPadding: 2 },
// //           headStyles: { fillColor: [59, 130, 246], textColor: 255 }
// //         });
        
// //         doc.save(`VayuWatch_${stationName?.replace(/\s+/g, '_')}_${rangeStart}_to_${rangeEnd}.pdf`);
// //       }

// //       setShowExportModal(false);
// //       setRangeStart(null);
// //       setRangeEnd(null);
      
// //     } catch (error) {
// //       alert("Failed to fetch data for export.");
// //     }
    
// //     setIsDownloading(false);
// //   };

// //   const renderModalCalendar = () => {
// //     const year = calendarMonth.getFullYear();
// //     const month = calendarMonth.getMonth();
// //     const firstDayIndex = new Date(year, month, 1).getDay();
// //     const totalDays = new Date(year, month + 1, 0).getDate();
// //     const cells = [];
    
// //     for (let i = 0; i < firstDayIndex; i++) { 
// //       cells.push(<div key={`empty-${i}`} className="calendar-day-cell" style={{visibility: 'hidden'}} />); 
// //     }
    
// //     for (let day = 1; day <= totalDays; day++) {
// //       const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
// //       const hasData = availableDates.includes(dateString);
// //       const isSelected = (pickingDate === 'start' && rangeStart === dateString) || 
// //                          (pickingDate === 'end' && rangeEnd === dateString) ||
// //                          (rangeStart === dateString) || (rangeEnd === dateString);
      
// //       cells.push(
// //         <button
// //           key={day}
// //           className={`calendar-day-cell ${hasData ? 'calendar-day-has-data' : ''} ${isSelected ? 'calendar-day-selected' : ''}`}
// //           onClick={() => {
// //             if (pickingDate === 'start') {
// //               setRangeStart(dateString); setPickingDate(null);
// //             } else if (pickingDate === 'end') {
// //               if (rangeStart && new Date(dateString) < new Date(rangeStart)) {
// //                 alert("End date cannot be before start date!");
// //               } else {
// //                 setRangeEnd(dateString); setPickingDate(null);
// //               }
// //             }
// //           }}
// //         >
// //           {day}
// //         </button>
// //       );
// //     }
// //     return cells;
// //   };

// //   const handleLocateMe = () => {
// //     if (!navigator.geolocation) { alert("Geolocation not supported."); return; }
// //     setIsLocating(true);
// //     navigator.geolocation.getCurrentPosition(
// //       (position) => {
// //         const userLat = position.coords.latitude; const userLon = position.coords.longitude;
// //         setUserLocation({ lat: userLat, lon: userLon });
// //         if (mapStations.length === 0) { setIsLocating(false); return; }

// //         let nearestStation = null; let minDistance = Infinity;
// //         mapStations.forEach(station => {
// //           const dist = getDistanceFromLatLonInKm(userLat, userLon, station.lat, station.lon);
// //           if (dist < minDistance) { minDistance = dist; nearestStation = station; }
// //         });

// //         if (nearestStation) {
// //           setSelectedUid(nearestStation.uid);
// //           setMapBounds([[userLat, userLon], [nearestStation.lat, nearestStation.lon]]);
// //           setActiveChart('AQI'); setActiveViewTab('overview');
// //         }
// //         setIsLocating(false);
// //       },
// //       (error) => { alert("Unable to retrieve your location."); setIsLocating(false); },
// //       { timeout: 10000, enableHighAccuracy: true } 
// //     );
// //   };

// //   if (loadingMap) {
// //     return (
// //       <div className="loader-container">
// //         <div className="radar-spinner"></div><div className="loading-text">Scanning ALL Indian Stations...</div>
// //       </div>
// //     );
// //   }
  
// //   if (mapStations.length === 0) return <div style={{ padding: '50px', color: 'white' }}>Waiting for data...</div>;

// //   const selectedMapData = mapStations.find(site => site.uid === selectedUid) || mapStations[0];
// //   const pollutants = stationDetails?.pollutants || {};
// //   const aqi = stationDetails?.current_aqi || selectedMapData.current_aqi;
// //   const stationName = stationDetails?.site_id || selectedMapData.site_id;
// //   const stationTimestamp = stationDetails?.last_update || "Fetching..."; 
// //   const colors = ['#a855f7', '#3b82f6', '#14b8a6', '#f43f5e', '#f59e0b', '#ec4899', '#84cc16'];

// //   const getNaqiStatus = (value) => {
// //     if (value <= 50) return { label: 'Good', bg: '#00b050', text: '#fff', advice: 'Minimal impact' }; 
// //     if (value <= 100) return { label: 'Satisfactory', bg: '#92d050', text: '#121826', advice: 'Minor breathing discomfort' }; 
// //     if (value <= 200) return { label: 'Moderate', bg: '#facc15', text: '#121826', advice: 'Breathing discomfort to sensitive people' }; 
// //     if (value <= 300) return { label: 'Poor', bg: '#fb923c', text: '#121826', advice: 'Breathing discomfort on prolonged exposure' }; 
// //     if (value <= 400) return { label: 'Very Poor', bg: '#ef4444', text: '#fff', advice: 'Respiratory illness on prolonged exposure' }; 
// //     return { label: 'Severe', bg: '#9f1239', text: '#fff', advice: 'Affects healthy people seriously' }; 
// //   };

// //   const status = getNaqiStatus(aqi);

// //   let comprehensiveData = historyData.length > 0 ? historyData : [];
// //   if (historyData.length === 0 && stationDetails) {
// //       const singlePoint = { time: 'Now', AQI: aqi };
// //       Object.keys(pollutants).forEach(k => { singlePoint[k] = pollutants[k] === "NA" ? 0 : pollutants[k]; });
// //       comprehensiveData = [singlePoint];
// //   }

// //   const filteredHistoryData = comprehensiveData.slice(-timeRange);

// //   let specificChartTitle = activeChart;
// //   let specificChartValue = aqi;
// //   let isAqiChart = activeChart === 'AQI';
// //   if (!isAqiChart && pollutants[activeChart]) specificChartValue = pollutants[activeChart] === "NA" ? 0 : pollutants[activeChart];

// //   const specificBarHistory = filteredHistoryData.map(item => ({ time: item.time, value: Number(item[activeChart] || 0) }));

// //   const activeAlerts = Object.entries(pollutants)
// //     .map(([name, value]) => {
// //       const isOffline = value === null || value === undefined || value === "NA" || value === 0;
// //       if (isOffline) return null;
// //       const standardLimit = 100; const ratio = value / standardLimit; 
// //       let severityLabel = "Warning"; let severityColor = "#fb923c"; 
// //       if (ratio > 2.0) { severityLabel = "Critical"; severityColor = "#ef4444"; }
// //       if (ratio > 3.0) { severityLabel = "Hazardous"; severityColor = "#9f1239"; }
// //       return { name, value, limit: standardLimit, unit: "Index Score", isViolating: value > standardLimit, severityColor, severityLabel };
// //     }).filter(p => p && p.isViolating).sort((a, b) => (b.value) - (a.value)); 

// //   const createNumberedIcon = (aqiValue, bgColor, textColor) => {
// //     return L.divIcon({
// //       className: 'custom-div-icon',
// //       html: `<div style="background-color: ${bgColor}; color: ${textColor}; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; border: 2px solid rgba(255,255,255,0.2); box-shadow: 0 2px 5px rgba(0,0,0,0.5);">${aqiValue}</div>`,
// //       iconSize: [28, 28], iconAnchor: [14, 14], popupAnchor: [0, -14]
// //     });
// //   };

// //   const gridColor = isLightMode ? "#e2e8f0" : "#334155";
// //   const axisColor = isLightMode ? "#64748b" : "#94a3b8";
// //   const tooltipBg = isLightMode ? "#ffffff" : "#0f172a";
// //   const tooltipBorder = isLightMode ? "#e2e8f0" : "#334155";
// //   const tooltipText = isLightMode ? "#0f172a" : "#ffffff";

// //   // --- NEW: EXTRACT THE CUSTOM SENSOR TRAIL ---
// //   // If the station has 'lat' and 'lon' history data, we map it into an array of points
// //   const customTrail = historyData
// //     .filter(log => log.lat && log.lon)
// //     .map(log => ({
// //       lat: log.lat,
// //       lon: log.lon,
// //       aqi: log.AQI,
// //       time: log.time,
// //       pm25: log['PM2.5']
// //     }));
    
// //   const polylinePositions = customTrail.map(pt => [pt.lat, pt.lon]);

// //   return (
// //     <div className="app-container">
// //       {/* THE EXPORT MODAL POPUP */}
// //       {showExportModal && (
// //         <div className="export-modal-overlay">
// //           <div className="export-modal">
// //             <div className="export-modal-header">
// //               <h3>⬇️ Download Station Data</h3>
// //             </div>
            
// //             <div className="export-modal-section">
// //               <label>1. Select Format</label>
// //               <div className="export-format-toggles">
// //                 <button 
// //                   className={`format-btn ${exportFormat === 'csv' ? 'active' : ''}`}
// //                   onClick={() => setExportFormat('csv')}
// //                 >CSV Spreadsheet</button>
// //                 <button 
// //                   className={`format-btn ${exportFormat === 'pdf' ? 'active' : ''}`}
// //                   onClick={() => setExportFormat('pdf')}
// //                 >PDF Report</button>
// //               </div>
// //             </div>

// //             <div className="export-modal-section" style={{position: 'relative'}}>
// //               <label>2. Select Date Range</label>
// //               <div className="export-date-row">
// //                 <button 
// //                   className="date-picker-btn"
// //                   style={{borderColor: pickingDate === 'start' ? 'var(--accent)' : 'var(--border-hover)'}}
// //                   onClick={() => setPickingDate(pickingDate === 'start' ? null : 'start')}
// //                 >
// //                   <span>Start Date</span>
// //                   {rangeStart || 'YYYY-MM-DD'}
// //                 </button>
// //                 <button 
// //                   className="date-picker-btn"
// //                   style={{borderColor: pickingDate === 'end' ? 'var(--accent)' : 'var(--border-hover)'}}
// //                   onClick={() => setPickingDate(pickingDate === 'end' ? null : 'end')}
// //                 >
// //                   <span>End Date</span>
// //                   {rangeEnd || 'YYYY-MM-DD'}
// //                 </button>
// //               </div>

// //               {/* CALENDAR POPOVER (Positioned over the modal) */}
// //               {pickingDate && (
// //                 <div className="modal-calendar-popover">
// //                   <div className="calendar-header">
// //                     <button onClick={() => setCalendarMonth(new Date(calendarMonth.setMonth(calendarMonth.getMonth() - 1)))}>◀</button>
// //                     <span>{calendarMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
// //                     <button onClick={() => setCalendarMonth(new Date(calendarMonth.setMonth(calendarMonth.getMonth() + 1)))}>▶</button>
// //                   </div>
// //                   <div className="calendar-days-grid">
// //                     {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (<div key={d} className="calendar-day-label">{d}</div>))}
// //                     {renderModalCalendar()}
// //                   </div>
// //                   <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '10px', textAlign: 'center' }}>
// //                     Select <b>{pickingDate === 'start' ? 'Start Date' : 'End Date'}</b>
// //                   </div>
// //                 </div>
// //               )}
// //             </div>

// //             <div className="export-actions">
// //               <button className="btn-cancel" onClick={() => { setShowExportModal(false); setPickingDate(null); setRangeStart(null); setRangeEnd(null); }}>Cancel</button>
// //               <button 
// //                 className="btn-download" 
// //                 onClick={handleExecuteDownload}
// //                 disabled={!rangeStart || !rangeEnd || isDownloading}
// //               >
// //                 {isDownloading ? 'Generating...' : 'Download File'}
// //               </button>
// //             </div>
// //           </div>
// //         </div>
// //       )}

// //       <div className="sidebar"><div style={{ cursor: 'pointer', transition: 'transform 0.2s', ':hover': { transform: 'scale(1.05)' } }}><img src={logo} alt="VayuWatch Logo" style={{ width: '46px', height: '46px' }} /></div></div>
// //       <div className="main-content">
// //         <header className="header">
// //           <div className="header-left">
// //             <div className="header-title">
// //               <div className="header-logo-mobile"><img src={logo} alt="VayuWatch Logo" style={{ width: '40px', height: '40px' }} /></div>
// //               <div className="header-text-block"><span style={{ fontSize: '24px', letterSpacing: '-0.5px' }}>VayuWatch</span><span className="header-subtitle">Indian Air Quality Monitor</span></div>
// //             </div>
// //             <div className="search-wrapper">
// //               <div className="search-container">
// //                 <Select components={{ DropdownIndicator }} options={mapStations.map(site => ({ value: site.uid, label: site.site_id }))} value={selectedMapData ? { value: selectedMapData.uid, label: selectedMapData.site_id } : null}
// //                   onChange={(opt) => { setSelectedUid(opt.value); setMapBounds(null); setActiveChart('AQI'); setActiveViewTab('overview'); }} styles={getSearchStyles(isLightMode)} placeholder="Search station or city..." isSearchable={true} />
// //               </div>
// //               <button className="locate-btn" onClick={handleLocateMe} disabled={isLocating} title="Find nearest station">{isLocating ? "⏳" : "📍"}</button>
// //             </div>
// //           </div>
// //           <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
// //             <LiveClock serverUpdateTime={stationTimestamp} />
// //             <button className="theme-toggle-btn" onClick={() => setIsLightMode(!isLightMode)} title={isLightMode ? "Switch to Dark Mode" : "Switch to Light Mode"}>{isLightMode ? '🌙' : '☀️'}</button>
// //           </div>
// //         </header>

// //         <div className="top-nav">
// //           <button className={`nav-tab ${activeViewTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveViewTab('overview')}>Overview</button>
// //           <button className={`nav-tab ${activeViewTab === 'maps' ? 'active' : ''}`} onClick={() => setActiveViewTab('maps')}>Maps</button>
// //           <button className={`nav-tab ${activeViewTab === 'information' ? 'active' : ''}`} onClick={() => setActiveViewTab('information')}>Information</button>
// //         </div>

// //         <div style={{ opacity: loadingDetails ? 0.4 : 1, transition: 'opacity 0.3s ease', pointerEvents: loadingDetails ? 'none' : 'auto' }}>
// //           {activeViewTab === 'overview' && (
// //             <div className="dashboard-grid">
// //               <div className="left-column">
// //                 <div style={{ marginBottom: '5px', padding: '0 10px' }}>
// //                   <h2 style={{ marginTop: 0, marginBottom: '8px', fontSize: '18px', color: 'var(--text-main)', fontWeight: 600 }}>Real-Time Atmospheric Monitoring</h2>
// //                   <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: '1.5', margin: 0 }}>Welcome to VayuWatch. This interface actively monitors the NAQI and critical atmospheric pollutants using real-time telemetry. Select any parameter below to analyze localized environmental trends.</p>
// //                 </div>

// //                 <div className={`hero-card interactive-card ${activeChart === 'AQI' ? 'active-card' : ''}`} style={{ backgroundColor: status.bg }} onClick={() => setActiveChart('AQI')}>
// //                   <div><div className="hero-aqi-number" style={{ color: status.text }}>{aqi}</div><div style={{ fontSize: '14px', fontWeight: 'bold', opacity: 0.8, color: status.text }}>Indian NAQI</div></div>
// //                   <div style={{ color: status.text }}><div className="hero-aqi-label">{status.label}</div><div className="hero-health-advice">{status.advice}</div></div>
// //                   <div className="hero-station-info" style={{ color: status.text, borderLeftColor: `${status.text}40`, borderTopColor: `${status.text}40` }}>
// //                     <div style={{ fontSize: '13px', fontWeight: 'bold', opacity: 0.8, textTransform: 'uppercase', marginBottom: '5px' }}>Monitoring Station</div>
// //                     <div style={{ fontSize: '18px', fontWeight: '700', maxWidth: '280px', lineHeight: '1.2' }}>{stationName}</div>
// //                   </div>
// //                 </div>

// //                 <div className="panel">
// //                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', flexWrap: 'wrap', gap: '10px' }}>
// //                     <h3 style={{ margin: 0 }}>Comprehensive Pollutant Trend</h3>
                    
// //                     <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
// //                       <button 
// //                         onClick={() => setShowExportModal(true)}
// //                         style={{ background: 'transparent', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '5px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', transition: '0.2s' }}
// //                         onMouseOver={(e) => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
// //                         onMouseOut={(e) => { e.currentTarget.style.borderColor = 'var(--border-color)'; e.currentTarget.style.color = 'var(--text-main)'; }}
// //                       >
// //                         ⬇️ Download Data
// //                       </button>

// //                       <div style={{ display: 'flex', backgroundColor: 'var(--bg-main)', borderRadius: '8px', padding: '4px', border: '1px solid var(--border-color)' }}>
// //                         {[6, 12, 24].map(hours => (
// //                           <button
// //                             key={hours}
// //                             onClick={() => setTimeRange(hours)}
// //                             style={{
// //                               background: timeRange === hours ? 'var(--accent)' : 'transparent',
// //                               color: timeRange === hours ? '#fff' : 'var(--text-muted)',
// //                               border: 'none', padding: '4px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer'
// //                             }}
// //                           >
// //                             {hours}h
// //                           </button>
// //                         ))}
// //                       </div>
// //                     </div>
// //                   </div>

// //                   <div style={{ height: '300px', width: '100%' }}>
// //                     <ResponsiveContainer>
// //                       <LineChart data={filteredHistoryData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
// //                         <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
// //                         <XAxis dataKey="time" stroke={axisColor} tick={{fontSize: 12}} />
// //                         <YAxis stroke={axisColor} tick={{fontSize: 12}} />
// //                         <Tooltip contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText }} />
// //                         <Legend wrapperStyle={{ paddingTop: '15px' }} />
// //                         {Object.keys(pollutants).map((key, index) => (
// //                           <Line key={key} type="monotone" dataKey={key} stroke={colors[index % colors.length]} strokeWidth={3} dot={{r: 4, fill: 'var(--bg-main)', strokeWidth: 2}} />
// //                         ))}
// //                       </LineChart>
// //                     </ResponsiveContainer>
// //                   </div>
// //                 </div>

// //                 <div className="panel">
// //                   <h3>Current Pollutants Breakdown</h3>
// //                   <div className="pollutant-grid">
// //                     {Object.entries(pollutants).map(([name, rawValue], index) => {
// //                       const color = colors[index % colors.length];
// //                       const isOffline = rawValue === null || rawValue === undefined || rawValue === "NA" || rawValue === 0;
// //                       const displayValue = isOffline ? "NA" : rawValue; const gaugeValue = isOffline ? 0 : rawValue;
// //                       return (
// //                         <div className={`kpi-card interactive-card ${activeChart === name ? 'active-card' : ''}`} key={name} onClick={() => setActiveChart(name)}>
// //                           <div className="kpi-header"><h4 style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 15px 0' }}>{name}{isOffline && <span style={{ color: '#ef4444', fontSize: '9px', background: isLightMode ? '#fee2e2' : '#450a0a', padding: '3px 6px', borderRadius: '4px', border: '1px solid #7f1d1d' }}>OFFLINE</span>}</h4></div>
// //                           <div className="kpi-top-row"><div className="kpi-text"><h2 style={{ color: isOffline ? 'var(--text-muted)' : 'var(--text-main)' }}>{displayValue} {!isOffline && <span className="kpi-unit">iAQI</span>}</h2></div><HalfGauge value={gaugeValue} max={150} color={isOffline ? 'var(--border-color)' : color} /></div>
// //                           {!isOffline ? <Sparkline currentValue={gaugeValue} color={color} /> : <div style={{ height: '40px', width: '100%', marginTop: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--border-hover)', fontSize: '11px', fontStyle: 'italic' }}>No historical data</div>}
// //                         </div>
// //                       );
// //                     })}
// //                   </div>
// //                 </div>
// //               </div>

// //               <div className="right-column">
// //                 <div className="panel" style={{ padding: '10px' }}>
// //                   <div style={{ height: '350px', width: '100%', borderRadius: '12px', overflow: 'hidden' }}>
// //                     <MapContainer center={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]} zoom={16} style={{ height: '100%', width: '100%' }} zoomControl={false}>
// //                       <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution="&copy; Esri" />
// //                       <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}" />
// //                       <MapUpdater center={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]} bounds={mapBounds} />
                      
// //                       {/* Standard Station Marker */}
// //                       <AutoPopupMarker position={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]}><strong>{stationName}</strong></AutoPopupMarker>
                      
// //                       {/* DYNAMIC GPS TRAIL */}
// //                       {customTrail.length > 1 && (
// //                         <Polyline positions={polylinePositions} pathOptions={{ color: 'var(--accent)', weight: 4, opacity: 0.7 }} />
// //                       )}
                      
// //                       {/* BREADCRUMB DOTS ALONG THE TRAIL */}
// //                       {customTrail.map((pt, idx) => {
// //                         const ptStatus = getNaqiStatus(pt.aqi);
// //                         return (
// //                           <CircleMarker key={idx} center={[pt.lat, pt.lon]} radius={5} pathOptions={{ color: '#fff', fillColor: ptStatus.bg, fillOpacity: 1, weight: 1.5 }}>
// //                             <Popup><div><strong>History Point</strong><br/>Time: {pt.time}<br/>AQI: <b>{pt.aqi}</b> ({ptStatus.label})</div></Popup>
// //                           </CircleMarker>
// //                         );
// //                       })}

// //                       {userLocation && <AutoPopupMarker position={[userLocation.lat, userLocation.lon]} icon={userLocationIcon}><strong>You are here!</strong></AutoPopupMarker>}
// //                     </MapContainer>
// //                   </div>
// //                 </div>

// //                 <div className="panel">
// //                   <h3><span>{specificChartTitle} Trend ({timeRange}h)</span><span style={{color: getNaqiStatus(specificChartValue).bg, fontSize: '14px', float: 'right'}}>{specificChartValue} {isAqiChart ? '' : 'Index'}</span></h3>
// //                   <div style={{ height: '180px', width: '100%', marginTop: '15px' }}>
// //                     <ResponsiveContainer>
// //                       <BarChart data={specificBarHistory} margin={{ top: 5, right: 0, left: -30, bottom: 0 }}>
// //                         <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
// //                         <XAxis dataKey="time" stroke={axisColor} tick={{fontSize: 10}} minTickGap={15} />
// //                         <YAxis stroke={axisColor} tick={{fontSize: 10}} />
// //                         <Tooltip cursor={{fill: 'var(--bg-panel)'}} contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText, fontSize: '12px' }} />
// //                         <Bar dataKey="value" radius={[2, 2, 0, 0]}>
// //                           {specificBarHistory.map((entry, index) => (<Cell key={`cell-${index}`} fill={getNaqiStatus(entry.value).bg} />))}
// //                         </Bar>
// //                       </BarChart>
// //                     </ResponsiveContainer>
// //                   </div>
// //                 </div>

// //                 <div className="panel">
// //                   <h3>Active NAAQS Violations</h3>
// //                   <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '-10px', marginBottom: '15px' }}>Parameters exceeding Satisfactory limits.</p>
// //                   {activeAlerts.length === 0 ? (
// //                     <div style={{ padding: '15px', borderRadius: '8px', backgroundColor: isLightMode ? '#d1fae5' : '#064e3b', border: '1px solid #047857', color: isLightMode ? '#065f46' : '#34d399', textAlign: 'center' }}><span style={{ fontSize: '20px', display: 'block', marginBottom: '5px' }}>✅</span>All parameters safe.</div>
// //                   ) : (
// //                     <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
// //                       {activeAlerts.map(alert => (
// //                         <div key={alert.name} style={{ padding: '12px 15px', borderRadius: '8px', backgroundColor: 'var(--bg-main)', borderLeft: `4px solid ${alert.severityColor}`, border: `1px solid ${alert.severityColor}40`, display: 'flex', flexDirection: 'column', gap: '8px' }}>
// //                           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
// //                             <div><span style={{ fontWeight: 'bold', fontSize: '15px' }}>{alert.name} </span><span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>is elevated</span></div>
// //                             <div style={{ fontSize: '18px', fontWeight: 'bold', color: alert.severityColor }}>{alert.value} {alert.unit}</div>
// //                           </div>
// //                           <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}><span>Status: <strong style={{color: alert.severityColor}}>{alert.severityLabel}</strong></span></div>
// //                         </div>
// //                       ))}
// //                     </div>
// //                   )}
// //                 </div>
// //               </div>
// //             </div>
// //           )}

// //           {activeViewTab === 'maps' && (
// //             <div className="full-map-container" style={{ position: 'relative' }}>
              
// //               <select 
// //                 value={mapParameter}
// //                 onChange={(e) => setMapParameter(e.target.value)}
// //                 style={{
// //                   position: 'absolute',
// //                   top: '20px',
// //                   right: '20px',
// //                   zIndex: 9999, 
// //                   backgroundColor: 'var(--bg-panel)',
// //                   color: 'var(--text-main)',
// //                   border: '2px solid var(--accent)',
// //                   padding: '10px 15px',
// //                   borderRadius: '8px',
// //                   fontSize: '14px',
// //                   fontWeight: 'bold',
// //                   cursor: 'pointer',
// //                   boxShadow: '0 4px 15px rgba(0,0,0,0.5)',
// //                   outline: 'none'
// //                 }}
// //               >
// //                 <option value="AQI">Show Parameter: Indian NAQI</option>
// //                 <option value="PM2.5">Show Parameter: PM2.5</option>
// //                 <option value="PM10">Show Parameter: PM10</option>
// //                 <option value="NO2">Show Parameter: NO2</option>
// //                 <option value="CO">Show Parameter: Carbon Monoxide (CO)</option>
// //                 <option value="SO2">Show Parameter: Sulphur Dioxide (SO2)</option>
// //                 <option value="OZONE">Show Parameter: Ozone (O3)</option>
// //               </select>

// //               <MapContainer center={[22.5937, 78.9629]} zoom={5} style={{ height: '100%', width: '100%', minHeight: '450px', position: 'absolute', top: 0, left: 0 }}>
// //                 <TileLayer url={isLightMode ? "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" : "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"} attribution="&copy; OpenStreetMap contributors" />
                
// //                 {mapStations.map(site => {
// //                   if (!site.lat || !site.lon || (site.lat === 20.59 && site.lon === 78.96)) return null;

// //                   let displayValue = site.current_aqi || 0;
                  
// //                   if (mapParameter !== 'AQI') {
// //                     if (site.pollutants && site.pollutants[mapParameter] !== undefined) {
// //                       displayValue = site.pollutants[mapParameter] === "NA" ? 0 : parseInt(site.pollutants[mapParameter]);
// //                     } else {
// //                       displayValue = Math.max(0, Math.round(site.current_aqi * (mapParameter === 'PM2.5' ? 0.65 : 0.85)));
// //                     }
// //                   }

// //                   const siteStatus = getNaqiStatus(displayValue);
// //                   const numberedIcon = createNumberedIcon(displayValue, siteStatus.bg, siteStatus.text);

// //                   return (
// //                     <Marker key={site.uid} position={[site.lat, site.lon]} icon={numberedIcon} eventHandlers={{ click: () => { setSelectedUid(site.uid); setActiveViewTab('overview'); } }}>
// //                       <Popup>
// //                         <div>
// //                           <strong>{site.site_id}</strong><br/>
// //                           Current {mapParameter}: <b>{displayValue}</b> ({siteStatus.label})
// //                         </div>
// //                       </Popup>
// //                     </Marker>
// //                   );
// //                 })}

// //                 {/* DYNAMIC GPS TRAIL ON LARGE MAP TOO */}
// //                 {customTrail.length > 1 && selectedUid >= 90000 && (
// //                   <Polyline positions={polylinePositions} pathOptions={{ color: 'var(--accent)', weight: 4, opacity: 0.7 }} />
// //                 )}
// //                 {selectedUid >= 90000 && customTrail.map((pt, idx) => {
// //                   const ptStatus = getNaqiStatus(pt.aqi);
// //                   return (
// //                     <CircleMarker key={idx} center={[pt.lat, pt.lon]} radius={5} pathOptions={{ color: '#fff', fillColor: ptStatus.bg, fillOpacity: 1, weight: 1.5 }}>
// //                       <Popup><div><strong>History Point</strong><br/>Time: {pt.time}<br/>AQI: <b>{pt.aqi}</b></div></Popup>
// //                     </CircleMarker>
// //                   );
// //                 })}

// //                 {userLocation && <Marker position={[userLocation.lat, userLocation.lon]} icon={userLocationIcon}><Popup><strong>You are here!</strong></Popup></Marker>}
// //               </MapContainer>
// //             </div>
// //           )}

// //           {activeViewTab === 'information' && <InformationView />}
// //         </div>
// //         <VayuWatchChat stationUid={selectedUid} stationName={stationName} isLightMode={isLightMode} />
// //         <Analytics />
// //       </div>
// //     </div>
// //   );
// // }

// // export default App;








































// import React, { useState, useEffect, useRef } from 'react';
// import axios from 'axios';
// import Select, { components } from 'react-select';
// import { LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
// import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline, CircleMarker } from 'react-leaflet';
// import 'leaflet/dist/leaflet.css';
// import { Analytics } from "@vercel/analytics/react"
// import L from 'leaflet';
// import jsPDF from 'jspdf';
// import autoTable from 'jspdf-autotable';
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

// const getSearchStyles = (isLightMode) => ({
//   control: (base) => ({
//     ...base, 
//     backgroundColor: 'var(--bg-panel)', 
//     borderColor: 'var(--border-hover)', 
//     color: 'var(--text-main)', 
//     width: '100%', 
//     boxShadow: 'none', 
//     borderRadius: '8px', 
//     '&:hover': { borderColor: 'var(--accent)' }
//   }),
//   singleValue: (base) => ({ ...base, color: 'var(--text-main)' }),
//   input: (base) => ({ ...base, color: 'var(--text-main)' }),
//   menu: (base) => ({ ...base, backgroundColor: 'var(--bg-panel)', border: '1px solid var(--border-hover)', zIndex: 9999 }),
//   option: (base, state) => ({ ...base, backgroundColor: state.isFocused ? (isLightMode ? '#e2e8f0' : '#334155') : 'var(--bg-panel)', color: 'var(--text-main)', cursor: 'pointer' }),
//   placeholder: (base) => ({ ...base, color: 'var(--text-muted)' })
// });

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

// const userLocationIcon = L.divIcon({
//   className: 'custom-user-icon',
//   html: `<div class="user-location-dot"></div>`,
//   iconSize: [16, 16],
//   iconAnchor: [8, 8],
//   popupAnchor: [0, -10]
// });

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

// const VayuWatchChat = ({ stationUid, stationName, isLightMode }) => {
//   const [isOpen, setIsOpen] = useState(false);
//   const [messages, setMessages] = useState([
//     { text: `Hi! I'm the VayuWatch AI. Ask me about the air quality at ${stationName || 'this station'} or general environment questions!`, sender: "ai" }
//   ]);
//   const [input, setInput] = useState("");
//   const [loading, setLoading] = useState(false);
//   const messagesEndRef = useRef(null);

//   const scrollToBottom = () => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); };
//   useEffect(() => { scrollToBottom(); }, [messages]);
//   useEffect(() => {
//     if (stationName) {
//       setMessages([{ text: `Hi! I'm the VayuWatch AI. Ask me about the air quality at ${stationName} or general environment questions!`, sender: "ai" }]);
//     }
//   }, [stationName]);

//   const sendMessage = async () => {
//     if (!input.trim() || !stationUid) return;
//     const userMessage = input;
//     setMessages(prev => [...prev, { text: userMessage, sender: "user" }]);
//     setInput("");
//     setLoading(true);
//     try {
//       const response = await fetch("https://vayuwatch.onrender.com/api/chat", {
//         method: "POST", headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ message: userMessage, uid: stationUid, stationName: stationName })
//       });
//       const data = await response.json();
//       if (data.status === "success") { setMessages(prev => [...prev, { text: data.reply, sender: "ai" }]); } 
//       else { setMessages(prev => [...prev, { text: data.message, sender: "ai" }]); }
//     } catch (error) {
//       setMessages(prev => [...prev, { text: "Network error. Server might be sleeping.", sender: "ai" }]);
//     }
//     setLoading(false);
//   };

//   return (
//     <div style={{ position: 'fixed', bottom: '30px', right: '30px', zIndex: 9999, fontFamily: 'Inter, sans-serif' }}>
//       {!isOpen && (
//         <button 
//           onClick={() => setIsOpen(true)}
//           style={{
//             backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '50%', width: '60px', height: '60px', 
//             fontSize: '24px', cursor: 'pointer', boxShadow: '0 4px 15px var(--map-shadow)', display: 'flex', justifyContent: 'center', alignItems: 'center', transition: 'transform 0.2s'
//           }}
//           onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
//           onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
//         >
//           <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"></rect><circle cx="12" cy="5" r="2"></circle><path d="M12 7v4"></path><line x1="8" y1="16" x2="8" y2="16"></line><line x1="16" y1="16" x2="16" y2="16"></line></svg>
//         </button>
//       )}

//       {isOpen && (
//         <div style={{
//           width: '340px', height: '480px', backgroundColor: 'var(--bg-panel)', borderRadius: '16px', boxShadow: '0 10px 25px var(--map-shadow)',
//           display: 'flex', flexDirection: 'column', overflow: 'hidden', border: '1px solid var(--border-color)'
//         }}>
//           <div style={{ backgroundColor: 'var(--accent)', color: 'white', padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
//             <span style={{ fontWeight: '700', fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
//               <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"></rect><circle cx="12" cy="5" r="2"></circle><path d="M12 7v4"></path><line x1="8" y1="16" x2="8" y2="16"></line><line x1="16" y1="16" x2="16" y2="16"></line></svg>
//               VayuWatch AI
//             </span>
//             <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '20px', lineHeight: 1 }}>✖</button>
//           </div>
//           <div style={{ flex: 1, padding: '15px', overflowY: 'auto', backgroundColor: 'var(--bg-main)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
//             {messages.map((msg, idx) => (
//               <div key={idx} style={{ 
//                 alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
//                 backgroundColor: msg.sender === 'user' ? 'var(--accent)' : 'var(--bg-panel)',
//                 color: msg.sender === 'user' ? 'white' : 'var(--text-main)',
//                 padding: '12px 16px', borderRadius: '18px', maxWidth: '85%', fontSize: '14px', lineHeight: '1.4',
//                 borderBottomRightRadius: msg.sender === 'user' ? '4px' : '18px', borderBottomLeftRadius: msg.sender === 'ai' ? '4px' : '18px',
//                 border: msg.sender === 'ai' ? '1px solid var(--border-color)' : 'none', boxShadow: msg.sender === 'ai' ? '0 2px 5px rgba(0,0,0,0.05)' : 'none'
//               }}>{msg.text}</div>
//             ))}
//             {loading && <div style={{ alignSelf: 'flex-start', fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic', paddingLeft: '5px' }}>AI is analyzing data...</div>}
//             <div ref={messagesEndRef} />
//           </div>
//           <div style={{ display: 'flex', padding: '15px', backgroundColor: 'var(--bg-panel)', borderTop: '1px solid var(--border-color)' }}>
//             <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && sendMessage()} placeholder="Ask about this station..."
//               style={{ flex: 1, padding: '10px 15px', borderRadius: '20px', border: '1px solid var(--border-hover)', backgroundColor: 'var(--bg-input)', color: 'var(--text-main)', outline: 'none' }} />
//             <button onClick={sendMessage} style={{ marginLeft: '10px', backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '50%', width: '40px', height: '40px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>➤</button>
//           </div>
//         </div>
//       )}
//     </div>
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
//               <div className="glossary-card"><h4>PM2.5 (Fine Particulate)</h4><p>Microscopic particles less than 2.5 microns wide. Mostly from combustion.</p></div>
//               <div className="glossary-card"><h4>PM10 (Coarse Particulate)</h4><p>Inhalable particles like dust, pollen, and mold.</p></div>
//               <div className="glossary-card"><h4>Ozone (O3)</h4><p>Ground-level ozone is created by chemical reactions between exhaust fumes and sunlight.</p></div>
//               <div className="glossary-card"><h4>Carbon Monoxide (CO)</h4><p>A colorless, odorless gas produced by burning fossil fuels.</p></div>
//               <div className="glossary-card"><h4>Nitrogen Dioxide (NO2)</h4><p>A highly reactive gas largely produced by car exhausts.</p></div>
//               <div className="glossary-card"><h4>Sulphur Dioxide (SO2)</h4><p>Generated by burning coal and oil.</p></div>
//             </div>
//           </div>
//         )}
//         {activeTab === 'health' && (
//           <div>
//             <h2>Actionable Safety Guidelines</h2>
//             <ul style={{ display: 'flex', flexDirection: 'column', gap: '15px', paddingLeft: '20px' }}>
//               <li><strong>Moderate:</strong> Individuals with severe asthma should consider avoiding heavy outdoor cardio.</li>
//               <li><strong>Poor:</strong> Keep residential windows closed during peak traffic hours. Masks recommended for sensitive groups.</li>
//               <li><strong>Very Poor:</strong> Avoid all outdoor strenuous exercise. Run HEPA air purifiers indoors.</li>
//               <li><strong>Severe:</strong> Emergency condition. Remain indoors and seal windows.</li>
//             </ul>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// const LiveClock = ({ serverUpdateTime }) => {
//   const [time, setTime] = useState(new Date());
//   useEffect(() => { const timerId = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(timerId); }, []);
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
//         <span style={{fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600}}>Data Updated On</span>
//         <span style={{fontSize: '13px', color: 'var(--text-main)', fontWeight: 600}}>{formatApiTime(serverUpdateTime)}</span>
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
//         <path d="M 10 40 A 30 30 0 0 1 70 40" fill="none" stroke="var(--border-color)" strokeWidth="8" strokeLinecap="round" />
//         <path d="M 10 40 A 30 30 0 0 1 70 40" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={Math.PI * 30} strokeDashoffset={strokeDashoffset} style={{ transition: '1s ease-in-out' }} />
//       </svg>
//     </div>
//   );
// };

// const Sparkline = ({ currentValue, color }) => {
//   const mockData = [ { val: currentValue * 0.8 }, { val: currentValue * 0.85 }, { val: currentValue * 0.95 }, { val: currentValue * 0.9 }, { val: currentValue } ];
//   return (
//     <div style={{ height: '40px', width: '100%', marginTop: '15px' }}>
//       <ResponsiveContainer><LineChart data={mockData}><Line type="monotone" dataKey="val" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer>
//     </div>
//   );
// };

// const MapUpdater = ({ center, bounds }) => {
//   const map = useMap();
//   useEffect(() => {
//     if (bounds) map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
//     else if (center) map.setView(center, 16);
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
  
//   const [timeRange, setTimeRange] = useState(12);
//   const [isLocating, setIsLocating] = useState(false);
//   const [userLocation, setUserLocation] = useState(null); 
//   const [mapBounds, setMapBounds] = useState(null);
//   const [activeViewTab, setActiveViewTab] = useState('overview');
//   const [isLightMode, setIsLightMode] = useState(false);

//   // Map Pollutant Parameter state
//   const [mapParameter, setMapParameter] = useState('AQI'); 

//   // Modal & Export States
//   const [showExportModal, setShowExportModal] = useState(false);
//   const [exportFormat, setExportFormat] = useState('csv'); 
//   const [availableDates, setAvailableDates] = useState([]);
//   const [pickingDate, setPickingDate] = useState(null); 
//   const [calendarMonth, setCalendarMonth] = useState(new Date());
//   const [rangeStart, setRangeStart] = useState(null);
//   const [rangeEnd, setRangeEnd] = useState(null);
//   const [isDownloading, setIsDownloading] = useState(false);

//   useEffect(() => {
//     if (isLightMode) document.body.classList.add('light-mode');
//     else document.body.classList.remove('light-mode');
//   }, [isLightMode]);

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
    
//     const fetchStationData = (isInitialLoad = false) => {
//       if (isInitialLoad) setLoadingDetails(true);
      
//       const fetchLive = axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}`);
//       const fetchHistory = axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}/history`);

//       Promise.all([fetchLive, fetchHistory])
//         .then(([liveRes, historyRes]) => {
//           if (liveRes.data.status === "success") setStationDetails(liveRes.data.data);
//           if (historyRes.data.status === "success") setHistoryData(historyRes.data.data);
//           else if (isInitialLoad) setHistoryData([]);
          
//           if (isInitialLoad) setLoadingDetails(false);
//         })
//         .catch(() => {
//           if (isInitialLoad) { setLoadingDetails(false); setHistoryData([]); }
//         });

//       axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}/available-dates`)
//         .then(res => {
//           if (res.data.status === "success") setAvailableDates(res.data.available_dates);
//         }).catch(() => {});
//     };

//     fetchStationData(true);
//     const refreshTimer = setInterval(() => { fetchStationData(false); }, 30000); 
//     return () => clearInterval(refreshTimer);

//   }, [selectedUid]);

//   const handleExecuteDownload = async () => {
//     if (!rangeStart || !rangeEnd) {
//       alert("Please select both a start and end date.");
//       return;
//     }
    
//     setIsDownloading(true);
    
//     try {
//       const res = await axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}/history?start=${rangeStart}&end=${rangeEnd}`);
//       const exportData = res.data.data;

//       if (!exportData || exportData.length === 0) {
//         alert("No data available for the selected dates.");
//         setIsDownloading(false);
//         return;
//       }

//       if (exportFormat === 'csv') {
//         const headers = ["Date & Time", "AQI", "PM2.5", "PM10", "NO2", "CO", "SO2", "OZONE", "Temperature", "Humidity"];
//         const csvRows = exportData.map(row => {
//           const timeVal = row.timestamp || row.time;
//           return [timeVal, row.AQI, row['PM2.5'], row.PM10, row.NO2, row.CO, row.SO2, row.OZONE, row.TEMPERATURE || 'NA', row.HUMIDITY || 'NA'].join(',');
//         });
//         const csvContent = [headers.join(','), ...csvRows].join('\n');
//         const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
//         const url = URL.createObjectURL(blob);
//         const link = document.createElement('a');
//         link.href = url;
//         link.setAttribute('download', `VayuWatch_${stationName?.replace(/\s+/g, '_')}_${rangeStart}_to_${rangeEnd}.csv`);
//         document.body.appendChild(link);
//         link.click();
//         document.body.removeChild(link);

//       } else {
//         const doc = new jsPDF('landscape'); 
        
//         doc.setFontSize(18); doc.setTextColor(59, 130, 246);
//         doc.text("VayuWatch Air Quality Report", 14, 20);
//         doc.setFontSize(11); doc.setTextColor(50, 50, 50);
//         doc.text(`Station: ${stationName}`, 14, 30);
//         doc.text(`Range: ${rangeStart} to ${rangeEnd}`, 14, 37);

//         const tableColumn = ["Date & Time", "AQI", "PM2.5", "PM10", "NO2", "CO", "SO2", "O3", "Temp", "Hum"];
//         const tableRows = exportData.map(row => {
//           const timeVal = row.timestamp || row.time;
//           return [
//             timeVal, row.AQI || "-", row['PM2.5'] || "-", row.PM10 || "-", row.NO2 || "-", row.CO || "-", row.SO2 || "-", row.OZONE || "-", 
//             row.TEMPERATURE ? `${row.TEMPERATURE}°C` : "-", row.HUMIDITY ? `${row.HUMIDITY}%` : "-"
//           ]
//         });

//         // Use EXPLICIT autoTable function call to prevent freeze
//         autoTable(doc, {
//           head: [tableColumn], body: tableRows, startY: 45, theme: 'striped',
//           styles: { fontSize: 8, halign: 'center', cellPadding: 2 },
//           headStyles: { fillColor: [59, 130, 246], textColor: 255 }
//         });
        
//         doc.save(`VayuWatch_${stationName?.replace(/\s+/g, '_')}_${rangeStart}_to_${rangeEnd}.pdf`);
//       }

//       setShowExportModal(false);
//       setRangeStart(null);
//       setRangeEnd(null);
      
//     } catch (error) {
//       alert("Failed to fetch data for export.");
//     }
    
//     setIsDownloading(false);
//   };

//   const renderModalCalendar = () => {
//     const year = calendarMonth.getFullYear();
//     const month = calendarMonth.getMonth();
//     const firstDayIndex = new Date(year, month, 1).getDay();
//     const totalDays = new Date(year, month + 1, 0).getDate();
//     const cells = [];
    
//     for (let i = 0; i < firstDayIndex; i++) { 
//       cells.push(<div key={`empty-${i}`} className="calendar-day-cell" style={{visibility: 'hidden'}} />); 
//     }
    
//     for (let day = 1; day <= totalDays; day++) {
//       const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
//       const hasData = availableDates.includes(dateString);
//       const isSelected = (pickingDate === 'start' && rangeStart === dateString) || 
//                          (pickingDate === 'end' && rangeEnd === dateString) ||
//                          (rangeStart === dateString) || (rangeEnd === dateString);
      
//       cells.push(
//         <button
//           key={day}
//           className={`calendar-day-cell ${hasData ? 'calendar-day-has-data' : ''} ${isSelected ? 'calendar-day-selected' : ''}`}
//           onClick={() => {
//             if (pickingDate === 'start') {
//               setRangeStart(dateString); setPickingDate(null);
//             } else if (pickingDate === 'end') {
//               if (rangeStart && new Date(dateString) < new Date(rangeStart)) {
//                 alert("End date cannot be before start date!");
//               } else {
//                 setRangeEnd(dateString); setPickingDate(null);
//               }
//             }
//           }}
//         >
//           {day}
//         </button>
//       );
//     }
//     return cells;
//   };

//   const handleLocateMe = () => {
//     if (!navigator.geolocation) { alert("Geolocation not supported."); return; }
//     setIsLocating(true);
//     navigator.geolocation.getCurrentPosition(
//       (position) => {
//         const userLat = position.coords.latitude; const userLon = position.coords.longitude;
//         setUserLocation({ lat: userLat, lon: userLon });
//         if (mapStations.length === 0) { setIsLocating(false); return; }

//         let nearestStation = null; let minDistance = Infinity;
//         mapStations.forEach(station => {
//           const dist = getDistanceFromLatLonInKm(userLat, userLon, station.lat, station.lon);
//           if (dist < minDistance) { minDistance = dist; nearestStation = station; }
//         });

//         if (nearestStation) {
//           setSelectedUid(nearestStation.uid);
//           setMapBounds([[userLat, userLon], [nearestStation.lat, nearestStation.lon]]);
//           setActiveChart('AQI'); setActiveViewTab('overview');
//         }
//         setIsLocating(false);
//       },
//       (error) => { alert("Unable to retrieve your location."); setIsLocating(false); },
//       { timeout: 10000, enableHighAccuracy: true } 
//     );
//   };

//   if (loadingMap) {
//     return (
//       <div className="loader-container">
//         <div className="radar-spinner"></div><div className="loading-text">Scanning ALL Indian Stations...</div>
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

//   let comprehensiveData = historyData.length > 0 ? historyData : [];
//   if (historyData.length === 0 && stationDetails) {
//       const singlePoint = { time: 'Now', AQI: aqi };
//       Object.keys(pollutants).forEach(k => { singlePoint[k] = pollutants[k] === "NA" ? 0 : pollutants[k]; });
//       comprehensiveData = [singlePoint];
//   }

//   const filteredHistoryData = comprehensiveData.slice(-timeRange);

//   let specificChartTitle = activeChart;
//   let specificChartValue = aqi;
//   let isAqiChart = activeChart === 'AQI';
//   if (!isAqiChart && pollutants[activeChart]) specificChartValue = pollutants[activeChart] === "NA" ? 0 : pollutants[activeChart];

//   const specificBarHistory = filteredHistoryData.map(item => ({ time: item.time, value: Number(item[activeChart] || 0) }));

//   const activeAlerts = Object.entries(pollutants)
//     .map(([name, value]) => {
//       const isOffline = value === null || value === undefined || value === "NA" || value === 0;
//       if (isOffline) return null;
//       const standardLimit = 100; const ratio = value / standardLimit; 
//       let severityLabel = "Warning"; let severityColor = "#fb923c"; 
//       if (ratio > 2.0) { severityLabel = "Critical"; severityColor = "#ef4444"; }
//       if (ratio > 3.0) { severityLabel = "Hazardous"; severityColor = "#9f1239"; }
//       return { name, value, limit: standardLimit, unit: "Index Score", isViolating: value > standardLimit, severityColor, severityLabel };
//     }).filter(p => p && p.isViolating).sort((a, b) => (b.value) - (a.value)); 

//   const createNumberedIcon = (aqiValue, bgColor, textColor) => {
//     return L.divIcon({
//       className: 'custom-div-icon',
//       html: `<div style="background-color: ${bgColor}; color: ${textColor}; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; border: 2px solid rgba(255,255,255,0.2); box-shadow: 0 2px 5px rgba(0,0,0,0.5);">${aqiValue}</div>`,
//       iconSize: [28, 28], iconAnchor: [14, 14], popupAnchor: [0, -14]
//     });
//   };

//   const gridColor = isLightMode ? "#e2e8f0" : "#334155";
//   const axisColor = isLightMode ? "#64748b" : "#94a3b8";
//   const tooltipBg = isLightMode ? "#ffffff" : "#0f172a";
//   const tooltipBorder = isLightMode ? "#e2e8f0" : "#334155";
//   const tooltipText = isLightMode ? "#0f172a" : "#ffffff";

//   // MOBILE TRACKER TRAIL
//   const customTrail = historyData
//     .filter(log => log.lat && log.lon)
//     .map(log => ({
//       lat: log.lat,
//       lon: log.lon,
//       aqi: log.AQI,
//       time: log.time,
//       pm25: log['PM2.5']
//     }));
    
//   const polylinePositions = customTrail.map(pt => [pt.lat, pt.lon]);

//   return (
//     <div className="app-container">
//       {/* THE EXPORT MODAL POPUP */}
//       {showExportModal && (
//         <div className="export-modal-overlay">
//           <div className="export-modal">
//             <div className="export-modal-header">
//               <h3>⬇️ Download Station Data</h3>
//             </div>
            
//             <div className="export-modal-section">
//               <label>1. Select Format</label>
//               <div className="export-format-toggles">
//                 <button 
//                   className={`format-btn ${exportFormat === 'csv' ? 'active' : ''}`}
//                   onClick={() => setExportFormat('csv')}
//                 >CSV Spreadsheet</button>
//                 <button 
//                   className={`format-btn ${exportFormat === 'pdf' ? 'active' : ''}`}
//                   onClick={() => setExportFormat('pdf')}
//                 >PDF Report</button>
//               </div>
//             </div>

//             <div className="export-modal-section" style={{position: 'relative'}}>
//               <label>2. Select Date Range</label>
//               <div className="export-date-row">
//                 <button 
//                   className="date-picker-btn"
//                   style={{borderColor: pickingDate === 'start' ? 'var(--accent)' : 'var(--border-hover)'}}
//                   onClick={() => setPickingDate(pickingDate === 'start' ? null : 'start')}
//                 >
//                   <span>Start Date</span>
//                   {rangeStart || 'YYYY-MM-DD'}
//                 </button>
//                 <button 
//                   className="date-picker-btn"
//                   style={{borderColor: pickingDate === 'end' ? 'var(--accent)' : 'var(--border-hover)'}}
//                   onClick={() => setPickingDate(pickingDate === 'end' ? null : 'end')}
//                 >
//                   <span>End Date</span>
//                   {rangeEnd || 'YYYY-MM-DD'}
//                 </button>
//               </div>

//               {/* CALENDAR POPOVER */}
//               {pickingDate && (
//                 <div className="modal-calendar-popover">
//                   <div className="calendar-header">
//                     <button onClick={() => setCalendarMonth(new Date(calendarMonth.setMonth(calendarMonth.getMonth() - 1)))}>◀</button>
//                     <span>{calendarMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
//                     <button onClick={() => setCalendarMonth(new Date(calendarMonth.setMonth(calendarMonth.getMonth() + 1)))}>▶</button>
//                   </div>
//                   <div className="calendar-days-grid">
//                     {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (<div key={d} className="calendar-day-label">{d}</div>))}
//                     {renderModalCalendar()}
//                   </div>
//                   <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '10px', textAlign: 'center' }}>
//                     Select <b>{pickingDate === 'start' ? 'Start Date' : 'End Date'}</b>
//                   </div>
//                 </div>
//               )}
//             </div>

//             <div className="export-actions">
//               <button className="btn-cancel" onClick={() => { setShowExportModal(false); setPickingDate(null); setRangeStart(null); setRangeEnd(null); }}>Cancel</button>
//               <button 
//                 className="btn-download" 
//                 onClick={handleExecuteDownload}
//                 disabled={!rangeStart || !rangeEnd || isDownloading}
//               >
//                 {isDownloading ? 'Generating...' : 'Download File'}
//               </button>
//             </div>
//           </div>
//         </div>
//       )}

//       <div className="sidebar"><div style={{ cursor: 'pointer', transition: 'transform 0.2s', ':hover': { transform: 'scale(1.05)' } }}><img src={logo} alt="VayuWatch Logo" style={{ width: '46px', height: '46px' }} /></div></div>
//       <div className="main-content">
//         <header className="header">
//           <div className="header-left">
//             <div className="header-title">
//               <div className="header-logo-mobile"><img src={logo} alt="VayuWatch Logo" style={{ width: '40px', height: '40px' }} /></div>
//               <div className="header-text-block"><span style={{ fontSize: '24px', letterSpacing: '-0.5px' }}>VayuWatch</span><span className="header-subtitle">Indian Air Quality Monitor</span></div>
//             </div>
//             <div className="search-wrapper">
//               <div className="search-container">
//                 <Select components={{ DropdownIndicator }} options={mapStations.map(site => ({ value: site.uid, label: site.site_id }))} value={selectedMapData ? { value: selectedMapData.uid, label: selectedMapData.site_id } : null}
//                   onChange={(opt) => { setSelectedUid(opt.value); setMapBounds(null); setActiveChart('AQI'); setActiveViewTab('overview'); }} styles={getSearchStyles(isLightMode)} placeholder="Search station or city..." isSearchable={true} />
//               </div>
//               <button className="locate-btn" onClick={handleLocateMe} disabled={isLocating} title="Find nearest station">{isLocating ? "⏳" : "📍"}</button>
//             </div>
//           </div>
//           <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
//             <LiveClock serverUpdateTime={stationTimestamp} />
//             <button className="theme-toggle-btn" onClick={() => setIsLightMode(!isLightMode)} title={isLightMode ? "Switch to Dark Mode" : "Switch to Light Mode"}>{isLightMode ? '🌙' : '☀️'}</button>
//           </div>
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
//                   <h2 style={{ marginTop: 0, marginBottom: '8px', fontSize: '18px', color: 'var(--text-main)', fontWeight: 600 }}>Real-Time Atmospheric Monitoring</h2>
//                   <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: '1.5', margin: 0 }}>Welcome to VayuWatch. This interface actively monitors the NAQI and critical atmospheric pollutants using real-time telemetry. Select any parameter below to analyze localized environmental trends.</p>
//                 </div>

//                 <div className={`hero-card interactive-card ${activeChart === 'AQI' ? 'active-card' : ''}`} style={{ backgroundColor: status.bg }} onClick={() => setActiveChart('AQI')}>
//                   <div><div className="hero-aqi-number" style={{ color: status.text }}>{aqi}</div><div style={{ fontSize: '14px', fontWeight: 'bold', opacity: 0.8, color: status.text }}>Indian NAQI</div></div>
//                   <div style={{ color: status.text }}><div className="hero-aqi-label">{status.label}</div><div className="hero-health-advice">{status.advice}</div></div>
//                   <div className="hero-station-info" style={{ color: status.text, borderLeftColor: `${status.text}40`, borderTopColor: `${status.text}40` }}>
//                     <div style={{ fontSize: '13px', fontWeight: 'bold', opacity: 0.8, textTransform: 'uppercase', marginBottom: '5px' }}>Monitoring Station</div>
//                     <div style={{ fontSize: '18px', fontWeight: '700', maxWidth: '280px', lineHeight: '1.2' }}>{stationName}</div>
//                   </div>
//                 </div>

//                 <div className="panel">
//                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', flexWrap: 'wrap', gap: '10px' }}>
//                     <h3 style={{ margin: 0 }}>Comprehensive Pollutant Trend</h3>
                    
//                     <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
//                       <button 
//                         onClick={() => setShowExportModal(true)}
//                         style={{ background: 'transparent', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '5px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', transition: '0.2s' }}
//                         onMouseOver={(e) => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
//                         onMouseOut={(e) => { e.currentTarget.style.borderColor = 'var(--border-color)'; e.currentTarget.style.color = 'var(--text-main)'; }}
//                       >
//                         ⬇️ Download Data
//                       </button>

//                       <div style={{ display: 'flex', backgroundColor: 'var(--bg-main)', borderRadius: '8px', padding: '4px', border: '1px solid var(--border-color)' }}>
//                         {[6, 12, 24].map(hours => (
//                           <button
//                             key={hours}
//                             onClick={() => setTimeRange(hours)}
//                             style={{
//                               background: timeRange === hours ? 'var(--accent)' : 'transparent',
//                               color: timeRange === hours ? '#fff' : 'var(--text-muted)',
//                               border: 'none', padding: '4px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer'
//                             }}
//                           >
//                             {hours}h
//                           </button>
//                         ))}
//                       </div>
//                     </div>
//                   </div>

//                   <div style={{ height: '300px', width: '100%' }}>
//                     <ResponsiveContainer>
//                       <LineChart data={filteredHistoryData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
//                         <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
//                         <XAxis dataKey="time" stroke={axisColor} tick={{fontSize: 12}} />
//                         <YAxis stroke={axisColor} tick={{fontSize: 12}} />
//                         <Tooltip contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText }} />
//                         <Legend wrapperStyle={{ paddingTop: '15px' }} />
//                         {Object.keys(pollutants).map((key, index) => (
//                           <Line key={key} type="monotone" dataKey={key} stroke={colors[index % colors.length]} strokeWidth={3} dot={{r: 4, fill: 'var(--bg-main)', strokeWidth: 2}} />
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
//                       const displayValue = isOffline ? "NA" : rawValue; const gaugeValue = isOffline ? 0 : rawValue;
//                       return (
//                         <div className={`kpi-card interactive-card ${activeChart === name ? 'active-card' : ''}`} key={name} onClick={() => setActiveChart(name)}>
//                           <div className="kpi-header"><h4 style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 15px 0' }}>{name}{isOffline && <span style={{ color: '#ef4444', fontSize: '9px', background: isLightMode ? '#fee2e2' : '#450a0a', padding: '3px 6px', borderRadius: '4px', border: '1px solid #7f1d1d' }}>OFFLINE</span>}</h4></div>
//                           <div className="kpi-top-row"><div className="kpi-text"><h2 style={{ color: isOffline ? 'var(--text-muted)' : 'var(--text-main)' }}>{displayValue} {!isOffline && <span className="kpi-unit">iAQI</span>}</h2></div><HalfGauge value={gaugeValue} max={150} color={isOffline ? 'var(--border-color)' : color} /></div>
//                           {!isOffline ? <Sparkline currentValue={gaugeValue} color={color} /> : <div style={{ height: '40px', width: '100%', marginTop: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--border-hover)', fontSize: '11px', fontStyle: 'italic' }}>No historical data</div>}
//                         </div>
//                       );
//                     })}
//                   </div>
//                 </div>
//               </div>

//               <div className="right-column">
//                 <div className="panel" style={{ padding: '10px' }}>
//                   <div style={{ height: '350px', width: '100%', borderRadius: '12px', overflow: 'hidden', position: 'relative' }}>
                    
//                     {/* DROP DOWN ON OVERVIEW MAP */}
//                     <select 
//                       value={mapParameter}
//                       onChange={(e) => setMapParameter(e.target.value)}
//                       style={{
//                         position: 'absolute', top: '10px', right: '10px', zIndex: 9999, 
//                         backgroundColor: 'var(--bg-panel)', color: 'var(--text-main)', border: '2px solid var(--accent)',
//                         padding: '6px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer',
//                         boxShadow: '0 4px 10px rgba(0,0,0,0.5)', outline: 'none'
//                       }}
//                     >
//                       <option value="AQI">Show: NAQI</option>
//                       <option value="PM2.5">Show: PM2.5</option>
//                       <option value="PM10">Show: PM10</option>
//                       <option value="NO2">Show: NO2</option>
//                       <option value="CO">Show: CO</option>
//                       <option value="SO2">Show: SO2</option>
//                       <option value="OZONE">Show: O3</option>
//                     </select>

//                     <MapContainer center={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]} zoom={16} style={{ height: '100%', width: '100%' }} zoomControl={false}>
//                       <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution="&copy; Esri" />
//                       <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}" />
//                       <MapUpdater center={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]} bounds={mapBounds} />
                      
//                       {/* Standard Marker */}
//                       <AutoPopupMarker position={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]}><strong>{stationName}</strong></AutoPopupMarker>
                      
//                       {/* DYNAMIC GPS TRAIL */}
//                       {customTrail.length > 1 && selectedUid >= 90000 && (
//                         <Polyline positions={polylinePositions} pathOptions={{ color: 'var(--accent)', weight: 4, opacity: 0.7 }} />
//                       )}
//                       {selectedUid >= 90000 && customTrail.map((pt, idx) => {
//                         const ptStatus = getNaqiStatus(pt.aqi);
//                         return (
//                           <CircleMarker key={idx} center={[pt.lat, pt.lon]} radius={5} pathOptions={{ color: '#fff', fillColor: ptStatus.bg, fillOpacity: 1, weight: 1.5 }}>
//                             <Popup><div><strong>History Point</strong><br/>Time: {pt.time}<br/>AQI: <b>{pt.aqi}</b></div></Popup>
//                           </CircleMarker>
//                         );
//                       })}

//                       {userLocation && <AutoPopupMarker position={[userLocation.lat, userLocation.lon]} icon={userLocationIcon}><strong>You are here!</strong></AutoPopupMarker>}
//                     </MapContainer>
//                   </div>
//                 </div>

//                 <div className="panel">
//                   <h3><span>{specificChartTitle} Trend ({timeRange}h)</span><span style={{color: getNaqiStatus(specificChartValue).bg, fontSize: '14px', float: 'right'}}>{specificChartValue} {isAqiChart ? '' : 'Index'}</span></h3>
//                   <div style={{ height: '180px', width: '100%', marginTop: '15px' }}>
//                     <ResponsiveContainer>
//                       <BarChart data={specificBarHistory} margin={{ top: 5, right: 0, left: -30, bottom: 0 }}>
//                         <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
//                         <XAxis dataKey="time" stroke={axisColor} tick={{fontSize: 10}} minTickGap={15} />
//                         <YAxis stroke={axisColor} tick={{fontSize: 10}} />
//                         <Tooltip cursor={{fill: 'var(--bg-panel)'}} contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText, fontSize: '12px' }} />
//                         <Bar dataKey="value" radius={[2, 2, 0, 0]}>
//                           {specificBarHistory.map((entry, index) => (<Cell key={`cell-${index}`} fill={getNaqiStatus(entry.value).bg} />))}
//                         </Bar>
//                       </BarChart>
//                     </ResponsiveContainer>
//                   </div>
//                 </div>

//                 <div className="panel">
//                   <h3>Active NAAQS Violations</h3>
//                   <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '-10px', marginBottom: '15px' }}>Parameters exceeding Satisfactory limits.</p>
//                   {activeAlerts.length === 0 ? (
//                     <div style={{ padding: '15px', borderRadius: '8px', backgroundColor: isLightMode ? '#d1fae5' : '#064e3b', border: '1px solid #047857', color: isLightMode ? '#065f46' : '#34d399', textAlign: 'center' }}><span style={{ fontSize: '20px', display: 'block', marginBottom: '5px' }}>✅</span>All parameters safe.</div>
//                   ) : (
//                     <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
//                       {activeAlerts.map(alert => (
//                         <div key={alert.name} style={{ padding: '12px 15px', borderRadius: '8px', backgroundColor: 'var(--bg-main)', borderLeft: `4px solid ${alert.severityColor}`, border: `1px solid ${alert.severityColor}40`, display: 'flex', flexDirection: 'column', gap: '8px' }}>
//                           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
//                             <div><span style={{ fontWeight: 'bold', fontSize: '15px' }}>{alert.name} </span><span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>is elevated</span></div>
//                             <div style={{ fontSize: '18px', fontWeight: 'bold', color: alert.severityColor }}>{alert.value} {alert.unit}</div>
//                           </div>
//                           <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}><span>Status: <strong style={{color: alert.severityColor}}>{alert.severityLabel}</strong></span></div>
//                         </div>
//                       ))}
//                     </div>
//                   )}
//                 </div>
//               </div>
//             </div>
//           )}

//           {activeViewTab === 'maps' && (
//             <div className="full-map-container" style={{ position: 'relative' }}>
              
//               <select 
//                 value={mapParameter}
//                 onChange={(e) => setMapParameter(e.target.value)}
//                 style={{
//                   position: 'absolute',
//                   top: '20px',
//                   right: '20px',
//                   zIndex: 9999, 
//                   backgroundColor: 'var(--bg-panel)',
//                   color: 'var(--text-main)',
//                   border: '2px solid var(--accent)',
//                   padding: '10px 15px',
//                   borderRadius: '8px',
//                   fontSize: '14px',
//                   fontWeight: 'bold',
//                   cursor: 'pointer',
//                   boxShadow: '0 4px 15px rgba(0,0,0,0.5)',
//                   outline: 'none'
//                 }}
//               >
//                 <option value="AQI">Show Parameter: Indian NAQI</option>
//                 <option value="PM2.5">Show Parameter: PM2.5</option>
//                 <option value="PM10">Show Parameter: PM10</option>
//                 <option value="NO2">Show Parameter: NO2</option>
//                 <option value="CO">Show Parameter: Carbon Monoxide (CO)</option>
//                 <option value="SO2">Show Parameter: Sulphur Dioxide (SO2)</option>
//                 <option value="OZONE">Show Parameter: Ozone (O3)</option>
//               </select>

//               <MapContainer center={[22.5937, 78.9629]} zoom={5} style={{ height: '100%', width: '100%', minHeight: '450px', position: 'absolute', top: 0, left: 0 }}>
//                 <TileLayer url={isLightMode ? "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" : "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"} attribution="&copy; OpenStreetMap contributors" />
                
//                 {mapStations.map(site => {
//                   if (!site.lat || !site.lon || (site.lat === 20.59 && site.lon === 78.96)) return null;

//                   let displayValue = site.current_aqi || 0;
                  
//                   if (mapParameter !== 'AQI') {
//                     if (site.pollutants && site.pollutants[mapParameter] !== undefined) {
//                       displayValue = site.pollutants[mapParameter] === "NA" ? 0 : parseInt(site.pollutants[mapParameter]);
//                     } else {
//                       displayValue = Math.max(0, Math.round(site.current_aqi * (mapParameter === 'PM2.5' ? 0.65 : 0.85)));
//                     }
//                   }

//                   const siteStatus = getNaqiStatus(displayValue);
//                   const numberedIcon = createNumberedIcon(displayValue, siteStatus.bg, siteStatus.text);

//                   return (
//                     <Marker key={site.uid} position={[site.lat, site.lon]} icon={numberedIcon} eventHandlers={{ click: () => { setSelectedUid(site.uid); setActiveViewTab('overview'); } }}>
//                       <Popup>
//                         <div>
//                           <strong>{site.site_id}</strong><br/>
//                           Current {mapParameter}: <b>{displayValue}</b> ({siteStatus.label})
//                         </div>
//                       </Popup>
//                     </Marker>
//                   );
//                 })}

//                 {/* DYNAMIC GPS TRAIL ON LARGE MAP TOO */}
//                 {customTrail.length > 1 && selectedUid >= 90000 && (
//                   <Polyline positions={polylinePositions} pathOptions={{ color: 'var(--accent)', weight: 4, opacity: 0.7 }} />
//                 )}
//                 {selectedUid >= 90000 && customTrail.map((pt, idx) => {
//                   const ptStatus = getNaqiStatus(pt.aqi);
//                   return (
//                     <CircleMarker key={idx} center={[pt.lat, pt.lon]} radius={5} pathOptions={{ color: '#fff', fillColor: ptStatus.bg, fillOpacity: 1, weight: 1.5 }}>
//                       <Popup><div><strong>History Point</strong><br/>Time: {pt.time}<br/>AQI: <b>{pt.aqi}</b></div></Popup>
//                     </CircleMarker>
//                   );
//                 })}

//                 {userLocation && <Marker position={[userLocation.lat, userLocation.lon]} icon={userLocationIcon}><Popup><strong>You are here!</strong></Popup></Marker>}
//               </MapContainer>
//             </div>
//           )}

//           {activeViewTab === 'information' && <InformationView />}
//         </div>
//         <VayuWatchChat stationUid={selectedUid} stationName={stationName} isLightMode={isLightMode} />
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
import { MapContainer, TileLayer, Marker, Popup, useMap, CircleMarker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Analytics } from "@vercel/analytics/react"
import L from 'leaflet';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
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

const getSearchStyles = (isLightMode) => ({
  control: (base) => ({
    ...base, 
    backgroundColor: 'var(--bg-panel)', 
    borderColor: 'var(--border-hover)', 
    color: 'var(--text-main)', 
    width: '100%', 
    boxShadow: 'none', 
    borderRadius: '8px', 
    '&:hover': { borderColor: 'var(--accent)' }
  }),
  singleValue: (base) => ({ ...base, color: 'var(--text-main)' }),
  input: (base) => ({ ...base, color: 'var(--text-main)' }),
  menu: (base) => ({ ...base, backgroundColor: 'var(--bg-panel)', border: '1px solid var(--border-hover)', zIndex: 9999 }),
  option: (base, state) => ({ ...base, backgroundColor: state.isFocused ? (isLightMode ? '#e2e8f0' : '#334155') : 'var(--bg-panel)', color: 'var(--text-main)', cursor: 'pointer' }),
  placeholder: (base) => ({ ...base, color: 'var(--text-muted)' })
});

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

const userLocationIcon = L.divIcon({
  className: 'custom-user-icon',
  html: `<div class="user-location-dot"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
  popupAnchor: [0, -10]
});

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

const VayuWatchChat = ({ stationUid, stationName, isLightMode }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { text: `Hi! I'm the VayuWatch AI. Ask me about the air quality at ${stationName || 'this station'} or general environment questions!`, sender: "ai" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); };
  useEffect(() => { scrollToBottom(); }, [messages]);
  useEffect(() => {
    if (stationName) {
      setMessages([{ text: `Hi! I'm the VayuWatch AI. Ask me about the air quality at ${stationName} or general environment questions!`, sender: "ai" }]);
    }
  }, [stationName]);

  const sendMessage = async () => {
    if (!input.trim() || !stationUid) return;
    const userMessage = input;
    setMessages(prev => [...prev, { text: userMessage, sender: "user" }]);
    setInput("");
    setLoading(true);
    try {
      const response = await fetch("https://vayuwatch.onrender.com/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMessage, uid: stationUid, stationName: stationName })
      });
      const data = await response.json();
      if (data.status === "success") { setMessages(prev => [...prev, { text: data.reply, sender: "ai" }]); } 
      else { setMessages(prev => [...prev, { text: data.message, sender: "ai" }]); }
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
            backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '50%', width: '60px', height: '60px', 
            fontSize: '24px', cursor: 'pointer', boxShadow: '0 4px 15px var(--map-shadow)', display: 'flex', justifyContent: 'center', alignItems: 'center', transition: 'transform 0.2s'
          }}
          onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
          onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"></rect><circle cx="12" cy="5" r="2"></circle><path d="M12 7v4"></path><line x1="8" y1="16" x2="8" y2="16"></line><line x1="16" y1="16" x2="16" y2="16"></line></svg>
        </button>
      )}

      {isOpen && (
        <div style={{
          width: '340px', height: '480px', backgroundColor: 'var(--bg-panel)', borderRadius: '16px', boxShadow: '0 10px 25px var(--map-shadow)',
          display: 'flex', flexDirection: 'column', overflow: 'hidden', border: '1px solid var(--border-color)'
        }}>
          <div style={{ backgroundColor: 'var(--accent)', color: 'white', padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: '700', fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"></rect><circle cx="12" cy="5" r="2"></circle><path d="M12 7v4"></path><line x1="8" y1="16" x2="8" y2="16"></line><line x1="16" y1="16" x2="16" y2="16"></line></svg>
              VayuWatch AI
            </span>
            <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '20px', lineHeight: 1 }}>✖</button>
          </div>
          <div style={{ flex: 1, padding: '15px', overflowY: 'auto', backgroundColor: 'var(--bg-main)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {messages.map((msg, idx) => (
              <div key={idx} style={{ 
                alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                backgroundColor: msg.sender === 'user' ? 'var(--accent)' : 'var(--bg-panel)',
                color: msg.sender === 'user' ? 'white' : 'var(--text-main)',
                padding: '12px 16px', borderRadius: '18px', maxWidth: '85%', fontSize: '14px', lineHeight: '1.4',
                borderBottomRightRadius: msg.sender === 'user' ? '4px' : '18px', borderBottomLeftRadius: msg.sender === 'ai' ? '4px' : '18px',
                border: msg.sender === 'ai' ? '1px solid var(--border-color)' : 'none', boxShadow: msg.sender === 'ai' ? '0 2px 5px rgba(0,0,0,0.05)' : 'none'
              }}>{msg.text}</div>
            ))}
            {loading && <div style={{ alignSelf: 'flex-start', fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic', paddingLeft: '5px' }}>AI is analyzing data...</div>}
            <div ref={messagesEndRef} />
          </div>
          <div style={{ display: 'flex', padding: '15px', backgroundColor: 'var(--bg-panel)', borderTop: '1px solid var(--border-color)' }}>
            <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && sendMessage()} placeholder="Ask about this station..."
              style={{ flex: 1, padding: '10px 15px', borderRadius: '20px', border: '1px solid var(--border-hover)', backgroundColor: 'var(--bg-input)', color: 'var(--text-main)', outline: 'none' }} />
            <button onClick={sendMessage} style={{ marginLeft: '10px', backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '50%', width: '40px', height: '40px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>➤</button>
          </div>
        </div>
      )}
    </div>
  );
};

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
              <div className="glossary-card"><h4>PM2.5 (Fine Particulate)</h4><p>Microscopic particles less than 2.5 microns wide. Mostly from combustion.</p></div>
              <div className="glossary-card"><h4>PM10 (Coarse Particulate)</h4><p>Inhalable particles like dust, pollen, and mold.</p></div>
              <div className="glossary-card"><h4>Ozone (O3)</h4><p>Ground-level ozone is created by chemical reactions between exhaust fumes and sunlight.</p></div>
              <div className="glossary-card"><h4>Carbon Monoxide (CO)</h4><p>A colorless, odorless gas produced by burning fossil fuels.</p></div>
              <div className="glossary-card"><h4>Nitrogen Dioxide (NO2)</h4><p>A highly reactive gas largely produced by car exhausts.</p></div>
              <div className="glossary-card"><h4>Sulphur Dioxide (SO2)</h4><p>Generated by burning coal and oil.</p></div>
            </div>
          </div>
        )}
        {activeTab === 'health' && (
          <div>
            <h2>Actionable Safety Guidelines</h2>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: '15px', paddingLeft: '20px' }}>
              <li><strong>Moderate:</strong> Individuals with severe asthma should consider avoiding heavy outdoor cardio.</li>
              <li><strong>Poor:</strong> Keep residential windows closed during peak traffic hours. Masks recommended for sensitive groups.</li>
              <li><strong>Very Poor:</strong> Avoid all outdoor strenuous exercise. Run HEPA air purifiers indoors.</li>
              <li><strong>Severe:</strong> Emergency condition. Remain indoors and seal windows.</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

const LiveClock = ({ serverUpdateTime }) => {
  const [time, setTime] = useState(new Date());
  useEffect(() => { const timerId = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(timerId); }, []);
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
        <span style={{fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600}}>Data Updated On</span>
        <span style={{fontSize: '13px', color: 'var(--text-main)', fontWeight: 600}}>{formatApiTime(serverUpdateTime)}</span>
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
        <path d="M 10 40 A 30 30 0 0 1 70 40" fill="none" stroke="var(--border-color)" strokeWidth="8" strokeLinecap="round" />
        <path d="M 10 40 A 30 30 0 0 1 70 40" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={Math.PI * 30} strokeDashoffset={strokeDashoffset} style={{ transition: '1s ease-in-out' }} />
      </svg>
    </div>
  );
};

const Sparkline = ({ currentValue, color }) => {
  const mockData = [ { val: currentValue * 0.8 }, { val: currentValue * 0.85 }, { val: currentValue * 0.95 }, { val: currentValue * 0.9 }, { val: currentValue } ];
  return (
    <div style={{ height: '40px', width: '100%', marginTop: '15px' }}>
      <ResponsiveContainer><LineChart data={mockData}><Line type="monotone" dataKey="val" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer>
    </div>
  );
};

const MapUpdater = ({ center, bounds }) => {
  const map = useMap();
  useEffect(() => {
    if (bounds) map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    else if (center) map.setView(center, 16);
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
  
  const [timeRange, setTimeRange] = useState(12);
  const [isLocating, setIsLocating] = useState(false);
  const [userLocation, setUserLocation] = useState(null); 
  const [mapBounds, setMapBounds] = useState(null);
  const [activeViewTab, setActiveViewTab] = useState('overview');
  const [isLightMode, setIsLightMode] = useState(false);

  // Map Pollutant Parameter state
  const [mapParameter, setMapParameter] = useState('AQI'); 

  // Modal & Export States
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportFormat, setExportFormat] = useState('csv'); 
  const [availableDates, setAvailableDates] = useState([]);
  const [pickingDate, setPickingDate] = useState(null); 
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [rangeStart, setRangeStart] = useState(null);
  const [rangeEnd, setRangeEnd] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    if (isLightMode) document.body.classList.add('light-mode');
    else document.body.classList.remove('light-mode');
  }, [isLightMode]);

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
    
    const fetchStationData = (isInitialLoad = false) => {
      if (isInitialLoad) setLoadingDetails(true);
      
      const fetchLive = axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}`);
      const fetchHistory = axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}/history`);

      Promise.all([fetchLive, fetchHistory])
        .then(([liveRes, historyRes]) => {
          if (liveRes.data.status === "success") setStationDetails(liveRes.data.data);
          if (historyRes.data.status === "success") setHistoryData(historyRes.data.data);
          else if (isInitialLoad) setHistoryData([]);
          
          if (isInitialLoad) setLoadingDetails(false);
        })
        .catch(() => {
          if (isInitialLoad) { setLoadingDetails(false); setHistoryData([]); }
        });

      // Fetch available dates for the export calendar
      axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}/available-dates`)
        .then(res => {
          if (res.data.status === "success") setAvailableDates(res.data.available_dates);
        }).catch(() => {});
    };

    fetchStationData(true);
    const refreshTimer = setInterval(() => { fetchStationData(false); }, 30000); 
    return () => clearInterval(refreshTimer);

  }, [selectedUid]);

  const handleExecuteDownload = async () => {
    if (!rangeStart || !rangeEnd) {
      alert("Please select both a start and end date.");
      return;
    }
    
    setIsDownloading(true);
    
    try {
      const res = await axios.get(`https://vayuwatch.onrender.com/api/station/${selectedUid}/history?start=${rangeStart}&end=${rangeEnd}`);
      const exportData = res.data.data;

      if (!exportData || exportData.length === 0) {
        alert("No data available for the selected dates.");
        setIsDownloading(false);
        return;
      }

      if (exportFormat === 'csv') {
        const headers = ["Date & Time", "AQI", "PM2.5", "PM10", "NO2", "CO", "SO2", "OZONE", "Temperature", "Humidity"];
        const csvRows = exportData.map(row => {
          const timeVal = row.timestamp || row.time;
          return [timeVal, row.AQI, row['PM2.5'], row.PM10, row.NO2, row.CO, row.SO2, row.OZONE, row.TEMPERATURE || 'NA', row.HUMIDITY || 'NA'].join(',');
        });
        const csvContent = [headers.join(','), ...csvRows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `VayuWatch_${stationName?.replace(/\s+/g, '_')}_${rangeStart}_to_${rangeEnd}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

      } else {
        const doc = new jsPDF('landscape'); 
        
        doc.setFontSize(18); doc.setTextColor(59, 130, 246);
        doc.text("VayuWatch Air Quality Report", 14, 20);
        doc.setFontSize(11); doc.setTextColor(50, 50, 50);
        doc.text(`Station: ${stationName}`, 14, 30);
        doc.text(`Range: ${rangeStart} to ${rangeEnd}`, 14, 37);

        const tableColumn = ["Date & Time", "AQI", "PM2.5", "PM10", "NO2", "CO", "SO2", "O3", "Temp", "Hum"];
        const tableRows = exportData.map(row => {
          const timeVal = row.timestamp || row.time;
          return [
            timeVal, row.AQI || "-", row['PM2.5'] || "-", row.PM10 || "-", row.NO2 || "-", row.CO || "-", row.SO2 || "-", row.OZONE || "-", 
            row.TEMPERATURE ? `${row.TEMPERATURE}°C` : "-", row.HUMIDITY ? `${row.HUMIDITY}%` : "-"
          ]
        });

        // Use EXPLICIT autoTable function call to prevent freeze
        autoTable(doc, {
          head: [tableColumn], body: tableRows, startY: 45, theme: 'striped',
          styles: { fontSize: 8, halign: 'center', cellPadding: 2 },
          headStyles: { fillColor: [59, 130, 246], textColor: 255 }
        });
        
        doc.save(`VayuWatch_${stationName?.replace(/\s+/g, '_')}_${rangeStart}_to_${rangeEnd}.pdf`);
      }

      setShowExportModal(false);
      setRangeStart(null);
      setRangeEnd(null);
      
    } catch (error) {
      alert("Failed to fetch data for export.");
    }
    
    setIsDownloading(false);
  };

  const renderModalCalendar = () => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells = [];
    
    for (let i = 0; i < firstDayIndex; i++) { 
      cells.push(<div key={`empty-${i}`} className="calendar-day-cell" style={{visibility: 'hidden'}} />); 
    }
    
    for (let day = 1; day <= totalDays; day++) {
      const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const hasData = availableDates.includes(dateString);
      const isSelected = (pickingDate === 'start' && rangeStart === dateString) || 
                         (pickingDate === 'end' && rangeEnd === dateString) ||
                         (rangeStart === dateString) || (rangeEnd === dateString);
      
      cells.push(
        <button
          key={day}
          className={`calendar-day-cell ${hasData ? 'calendar-day-has-data' : ''} ${isSelected ? 'calendar-day-selected' : ''}`}
          onClick={() => {
            if (pickingDate === 'start') {
              setRangeStart(dateString); setPickingDate(null);
            } else if (pickingDate === 'end') {
              if (rangeStart && new Date(dateString) < new Date(rangeStart)) {
                alert("End date cannot be before start date!");
              } else {
                setRangeEnd(dateString); setPickingDate(null);
              }
            }
          }}
        >
          {day}
        </button>
      );
    }
    return cells;
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) { alert("Geolocation not supported."); return; }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLat = position.coords.latitude; const userLon = position.coords.longitude;
        setUserLocation({ lat: userLat, lon: userLon });
        if (mapStations.length === 0) { setIsLocating(false); return; }

        let nearestStation = null; let minDistance = Infinity;
        mapStations.forEach(station => {
          const dist = getDistanceFromLatLonInKm(userLat, userLon, station.lat, station.lon);
          if (dist < minDistance) { minDistance = dist; nearestStation = station; }
        });

        if (nearestStation) {
          setSelectedUid(nearestStation.uid);
          setMapBounds([[userLat, userLon], [nearestStation.lat, nearestStation.lon]]);
          setActiveChart('AQI'); setActiveViewTab('overview');
        }
        setIsLocating(false);
      },
      (error) => { alert("Unable to retrieve your location."); setIsLocating(false); },
      { timeout: 10000, enableHighAccuracy: true } 
    );
  };

  if (loadingMap) {
    return (
      <div className="loader-container">
        <div className="radar-spinner"></div><div className="loading-text">Scanning ALL Indian Stations...</div>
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

  let comprehensiveData = historyData.length > 0 ? historyData : [];
  if (historyData.length === 0 && stationDetails) {
      const singlePoint = { time: 'Now', AQI: aqi };
      Object.keys(pollutants).forEach(k => { singlePoint[k] = pollutants[k] === "NA" ? 0 : pollutants[k]; });
      comprehensiveData = [singlePoint];
  }

  const filteredHistoryData = comprehensiveData.slice(-timeRange);

  let specificChartTitle = activeChart;
  let specificChartValue = aqi;
  let isAqiChart = activeChart === 'AQI';
  if (!isAqiChart && pollutants[activeChart]) specificChartValue = pollutants[activeChart] === "NA" ? 0 : pollutants[activeChart];

  const specificBarHistory = filteredHistoryData.map(item => ({ time: item.time, value: Number(item[activeChart] || 0) }));

  const activeAlerts = Object.entries(pollutants)
    .map(([name, value]) => {
      const isOffline = value === null || value === undefined || value === "NA" || value === 0;
      if (isOffline) return null;
      const standardLimit = 100; const ratio = value / standardLimit; 
      let severityLabel = "Warning"; let severityColor = "#fb923c"; 
      if (ratio > 2.0) { severityLabel = "Critical"; severityColor = "#ef4444"; }
      if (ratio > 3.0) { severityLabel = "Hazardous"; severityColor = "#9f1239"; }
      return { name, value, limit: standardLimit, unit: "Index Score", isViolating: value > standardLimit, severityColor, severityLabel };
    }).filter(p => p && p.isViolating).sort((a, b) => (b.value) - (a.value)); 

  const createNumberedIcon = (aqiValue, bgColor, textColor) => {
    return L.divIcon({
      className: 'custom-div-icon',
      html: `<div style="background-color: ${bgColor}; color: ${textColor}; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; border: 2px solid rgba(255,255,255,0.2); box-shadow: 0 2px 5px rgba(0,0,0,0.5);">${aqiValue}</div>`,
      iconSize: [28, 28], iconAnchor: [14, 14], popupAnchor: [0, -14]
    });
  };

  const gridColor = isLightMode ? "#e2e8f0" : "#334155";
  const axisColor = isLightMode ? "#64748b" : "#94a3b8";
  const tooltipBg = isLightMode ? "#ffffff" : "#0f172a";
  const tooltipBorder = isLightMode ? "#e2e8f0" : "#334155";
  const tooltipText = isLightMode ? "#0f172a" : "#ffffff";

  // --- NEW: EXTRACT THE CUSTOM SENSOR POINTS (FILTERED TO LAST 1 HOUR) ---
  const currentTimestamp = new Date().getTime();
  
  const customTrailPoints = historyData
    .filter(log => {
      // 1. Must have GPS coordinates
      if (!log.lat || !log.lon) return false;
      
      // 2. Parse the timestamp to see how old the record is
      const logTime = new Date(log.timestamp).getTime();
      const ageInMinutes = (currentTimestamp - logTime) / (1000 * 60);
      
      // 3. Drop it if it is older than 60 minutes
      return ageInMinutes <= 60;
    })
    .map(log => ({
      lat: log.lat,
      lon: log.lon,
      aqi: log.AQI,
      time: log.time,
      pm25: log['PM2.5'],
      pm10: log['PM10'],
      no2: log['NO2'],
      co: log['CO'],
      so2: log['SO2'],
      o3: log['OZONE'],
      temp: log['TEMPERATURE'],
      hum: log['HUMIDITY']
    }));

  return (
    <div className="app-container">
      {/* THE EXPORT MODAL POPUP */}
      {showExportModal && (
        <div className="export-modal-overlay">
          <div className="export-modal">
            <div className="export-modal-header">
              <h3>⬇️ Download Station Data</h3>
            </div>
            
            <div className="export-modal-section">
              <label>1. Select Format</label>
              <div className="export-format-toggles">
                <button 
                  className={`format-btn ${exportFormat === 'csv' ? 'active' : ''}`}
                  onClick={() => setExportFormat('csv')}
                >CSV Spreadsheet</button>
                <button 
                  className={`format-btn ${exportFormat === 'pdf' ? 'active' : ''}`}
                  onClick={() => setExportFormat('pdf')}
                >PDF Report</button>
              </div>
            </div>

            <div className="export-modal-section" style={{position: 'relative'}}>
              <label>2. Select Date Range</label>
              <div className="export-date-row">
                <button 
                  className="date-picker-btn"
                  style={{borderColor: pickingDate === 'start' ? 'var(--accent)' : 'var(--border-hover)'}}
                  onClick={() => setPickingDate(pickingDate === 'start' ? null : 'start')}
                >
                  <span>Start Date</span>
                  {rangeStart || 'YYYY-MM-DD'}
                </button>
                <button 
                  className="date-picker-btn"
                  style={{borderColor: pickingDate === 'end' ? 'var(--accent)' : 'var(--border-hover)'}}
                  onClick={() => setPickingDate(pickingDate === 'end' ? null : 'end')}
                >
                  <span>End Date</span>
                  {rangeEnd || 'YYYY-MM-DD'}
                </button>
              </div>

              {/* CALENDAR POPOVER (Positioned over the modal) */}
              {pickingDate && (
                <div className="modal-calendar-popover">
                  <div className="calendar-header">
                    <button onClick={() => setCalendarMonth(new Date(calendarMonth.setMonth(calendarMonth.getMonth() - 1)))}>◀</button>
                    <span>{calendarMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
                    <button onClick={() => setCalendarMonth(new Date(calendarMonth.setMonth(calendarMonth.getMonth() + 1)))}>▶</button>
                  </div>
                  <div className="calendar-days-grid">
                    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (<div key={d} className="calendar-day-label">{d}</div>))}
                    {renderModalCalendar()}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '10px', textAlign: 'center' }}>
                    Select <b>{pickingDate === 'start' ? 'Start Date' : 'End Date'}</b>
                  </div>
                </div>
              )}
            </div>

            <div className="export-actions">
              <button className="btn-cancel" onClick={() => { setShowExportModal(false); setPickingDate(null); setRangeStart(null); setRangeEnd(null); }}>Cancel</button>
              <button 
                className="btn-download" 
                onClick={handleExecuteDownload}
                disabled={!rangeStart || !rangeEnd || isDownloading}
              >
                {isDownloading ? 'Generating...' : 'Download File'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="sidebar"><div style={{ cursor: 'pointer', transition: 'transform 0.2s', ':hover': { transform: 'scale(1.05)' } }}><img src={logo} alt="VayuWatch Logo" style={{ width: '46px', height: '46px' }} /></div></div>
      <div className="main-content">
        <header className="header">
          <div className="header-left">
            <div className="header-title">
              <div className="header-logo-mobile"><img src={logo} alt="VayuWatch Logo" style={{ width: '40px', height: '40px' }} /></div>
              <div className="header-text-block"><span style={{ fontSize: '24px', letterSpacing: '-0.5px' }}>VayuWatch</span><span className="header-subtitle">Indian Air Quality Monitor</span></div>
            </div>
            <div className="search-wrapper">
              <div className="search-container">
                <Select components={{ DropdownIndicator }} options={mapStations.map(site => ({ value: site.uid, label: site.site_id }))} value={selectedMapData ? { value: selectedMapData.uid, label: selectedMapData.site_id } : null}
                  onChange={(opt) => { setSelectedUid(opt.value); setMapBounds(null); setActiveChart('AQI'); setActiveViewTab('overview'); }} styles={getSearchStyles(isLightMode)} placeholder="Search station or city..." isSearchable={true} />
              </div>
              <button className="locate-btn" onClick={handleLocateMe} disabled={isLocating} title="Find nearest station">{isLocating ? "⏳" : "📍"}</button>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <LiveClock serverUpdateTime={stationTimestamp} />
            <button className="theme-toggle-btn" onClick={() => setIsLightMode(!isLightMode)} title={isLightMode ? "Switch to Dark Mode" : "Switch to Light Mode"}>{isLightMode ? '🌙' : '☀️'}</button>
          </div>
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
                  <h2 style={{ marginTop: 0, marginBottom: '8px', fontSize: '18px', color: 'var(--text-main)', fontWeight: 600 }}>Real-Time Atmospheric Monitoring</h2>
                  <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: '1.5', margin: 0 }}>Welcome to VayuWatch. This interface actively monitors the NAQI and critical atmospheric pollutants using real-time telemetry. Select any parameter below to analyze localized environmental trends.</p>
                </div>

                <div className={`hero-card interactive-card ${activeChart === 'AQI' ? 'active-card' : ''}`} style={{ backgroundColor: status.bg }} onClick={() => setActiveChart('AQI')}>
                  <div><div className="hero-aqi-number" style={{ color: status.text }}>{aqi}</div><div style={{ fontSize: '14px', fontWeight: 'bold', opacity: 0.8, color: status.text }}>Indian NAQI</div></div>
                  <div style={{ color: status.text }}><div className="hero-aqi-label">{status.label}</div><div className="hero-health-advice">{status.advice}</div></div>
                  <div className="hero-station-info" style={{ color: status.text, borderLeftColor: `${status.text}40`, borderTopColor: `${status.text}40` }}>
                    <div style={{ fontSize: '13px', fontWeight: 'bold', opacity: 0.8, textTransform: 'uppercase', marginBottom: '5px' }}>Monitoring Station</div>
                    <div style={{ fontSize: '18px', fontWeight: '700', maxWidth: '280px', lineHeight: '1.2' }}>{stationName}</div>
                  </div>
                </div>

                <div className="panel">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', flexWrap: 'wrap', gap: '10px' }}>
                    <h3 style={{ margin: 0 }}>Comprehensive Pollutant Trend</h3>
                    
                    <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                      <button 
                        onClick={() => setShowExportModal(true)}
                        style={{ background: 'transparent', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '5px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', transition: '0.2s' }}
                        onMouseOver={(e) => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
                        onMouseOut={(e) => { e.currentTarget.style.borderColor = 'var(--border-color)'; e.currentTarget.style.color = 'var(--text-main)'; }}
                      >
                        ⬇️ Download Data
                      </button>

                      <div style={{ display: 'flex', backgroundColor: 'var(--bg-main)', borderRadius: '8px', padding: '4px', border: '1px solid var(--border-color)' }}>
                        {[6, 12, 24].map(hours => (
                          <button
                            key={hours}
                            onClick={() => setTimeRange(hours)}
                            style={{
                              background: timeRange === hours ? 'var(--accent)' : 'transparent',
                              color: timeRange === hours ? '#fff' : 'var(--text-muted)',
                              border: 'none', padding: '4px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer'
                            }}
                          >
                            {hours}h
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div style={{ height: '300px', width: '100%' }}>
                    <ResponsiveContainer>
                      <LineChart data={filteredHistoryData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                        <XAxis dataKey="time" stroke={axisColor} tick={{fontSize: 12}} />
                        <YAxis stroke={axisColor} tick={{fontSize: 12}} />
                        <Tooltip contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText }} />
                        <Legend wrapperStyle={{ paddingTop: '15px' }} />
                        {Object.keys(pollutants).map((key, index) => (
                          <Line key={key} type="monotone" dataKey={key} stroke={colors[index % colors.length]} strokeWidth={3} dot={{r: 4, fill: 'var(--bg-main)', strokeWidth: 2}} />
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
                      const displayValue = isOffline ? "NA" : rawValue; const gaugeValue = isOffline ? 0 : rawValue;
                      return (
                        <div className={`kpi-card interactive-card ${activeChart === name ? 'active-card' : ''}`} key={name} onClick={() => setActiveChart(name)}>
                          <div className="kpi-header"><h4 style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 15px 0' }}>{name}{isOffline && <span style={{ color: '#ef4444', fontSize: '9px', background: isLightMode ? '#fee2e2' : '#450a0a', padding: '3px 6px', borderRadius: '4px', border: '1px solid #7f1d1d' }}>OFFLINE</span>}</h4></div>
                          <div className="kpi-top-row"><div className="kpi-text"><h2 style={{ color: isOffline ? 'var(--text-muted)' : 'var(--text-main)' }}>{displayValue} {!isOffline && <span className="kpi-unit">iAQI</span>}</h2></div><HalfGauge value={gaugeValue} max={150} color={isOffline ? 'var(--border-color)' : color} /></div>
                          {!isOffline ? <Sparkline currentValue={gaugeValue} color={color} /> : <div style={{ height: '40px', width: '100%', marginTop: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--border-hover)', fontSize: '11px', fontStyle: 'italic' }}>No historical data</div>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="right-column">
                <div className="panel" style={{ padding: '10px' }}>
                  <div style={{ height: '350px', width: '100%', borderRadius: '12px', overflow: 'hidden', position: 'relative' }}>
                    
                    {/* DROP DOWN ON OVERVIEW MAP */}
                    <select 
                      value={mapParameter}
                      onChange={(e) => setMapParameter(e.target.value)}
                      style={{
                        position: 'absolute', top: '10px', right: '10px', zIndex: 9999, 
                        backgroundColor: 'var(--bg-panel)', color: 'var(--text-main)', border: '2px solid var(--accent)',
                        padding: '6px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer',
                        boxShadow: '0 4px 10px rgba(0,0,0,0.5)', outline: 'none'
                      }}
                    >
                      <option value="AQI">Show: NAQI</option>
                      <option value="PM2.5">Show: PM2.5</option>
                      <option value="PM10">Show: PM10</option>
                      <option value="NO2">Show: NO2</option>
                      <option value="CO">Show: CO</option>
                      <option value="SO2">Show: SO2</option>
                      <option value="OZONE">Show: O3</option>
                    </select>

                    <MapContainer center={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]} zoom={16} style={{ height: '100%', width: '100%' }} zoomControl={false}>
                      <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution="&copy; Esri" />
                      <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}" />
                      <MapUpdater center={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]} bounds={mapBounds} />
                      
                      {/* Standard Marker */}
                      <AutoPopupMarker position={[selectedMapData.lat || 20.5, selectedMapData.lon || 78.9]}><strong>{stationName}</strong></AutoPopupMarker>
                      
                      {/* --- NO MORE POLYLINE, ONLY DOTS WITH DETAILED POPUPS --- */}
                      {selectedUid >= 90000 && customTrailPoints.map((pt, idx) => {
                        const ptStatus = getNaqiStatus(pt.aqi);
                        return (
                          <CircleMarker key={idx} center={[pt.lat, pt.lon]} radius={5} pathOptions={{ color: '#fff', fillColor: ptStatus.bg, fillOpacity: 1, weight: 1.5 }}>
                            <Popup>
                              <div>
                                <strong>Recorded: {pt.time}</strong><br/>
                                <div style={{ borderBottom: '1px solid #ccc', margin: '5px 0' }}></div>
                                AQI: <b>{pt.aqi}</b> ({ptStatus.label})<br/>
                                {pt.pm25 > 0 && <span>PM2.5: {pt.pm25}<br/></span>}
                                {pt.pm10 > 0 && <span>PM10: {pt.pm10}<br/></span>}
                                {pt.no2 > 0 && <span>NO2: {pt.no2}<br/></span>}
                                {pt.co > 0 && <span>CO: {pt.co}<br/></span>}
                                {pt.so2 > 0 && <span>SO2: {pt.so2}<br/></span>}
                                {pt.o3 > 0 && <span>Ozone: {pt.o3}<br/></span>}
                                {pt.temp > 0 && <span>Temp: {pt.temp}°C<br/></span>}
                                {pt.hum > 0 && <span>Humidity: {pt.hum}%</span>}
                              </div>
                            </Popup>
                          </CircleMarker>
                        );
                      })}

                      {userLocation && <AutoPopupMarker position={[userLocation.lat, userLocation.lon]} icon={userLocationIcon}><strong>You are here!</strong></AutoPopupMarker>}
                    </MapContainer>
                  </div>
                </div>

                <div className="panel">
                  <h3><span>{specificChartTitle} Trend ({timeRange}h)</span><span style={{color: getNaqiStatus(specificChartValue).bg, fontSize: '14px', float: 'right'}}>{specificChartValue} {isAqiChart ? '' : 'Index'}</span></h3>
                  <div style={{ height: '180px', width: '100%', marginTop: '15px' }}>
                    <ResponsiveContainer>
                      <BarChart data={specificBarHistory} margin={{ top: 5, right: 0, left: -30, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                        <XAxis dataKey="time" stroke={axisColor} tick={{fontSize: 10}} minTickGap={15} />
                        <YAxis stroke={axisColor} tick={{fontSize: 10}} />
                        <Tooltip cursor={{fill: 'var(--bg-panel)'}} contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText, fontSize: '12px' }} />
                        <Bar dataKey="value" radius={[2, 2, 0, 0]}>
                          {specificBarHistory.map((entry, index) => (<Cell key={`cell-${index}`} fill={getNaqiStatus(entry.value).bg} />))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="panel">
                  <h3>Active NAAQS Violations</h3>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '-10px', marginBottom: '15px' }}>Parameters exceeding Satisfactory limits.</p>
                  {activeAlerts.length === 0 ? (
                    <div style={{ padding: '15px', borderRadius: '8px', backgroundColor: isLightMode ? '#d1fae5' : '#064e3b', border: '1px solid #047857', color: isLightMode ? '#065f46' : '#34d399', textAlign: 'center' }}><span style={{ fontSize: '20px', display: 'block', marginBottom: '5px' }}>✅</span>All parameters safe.</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {activeAlerts.map(alert => (
                        <div key={alert.name} style={{ padding: '12px 15px', borderRadius: '8px', backgroundColor: 'var(--bg-main)', borderLeft: `4px solid ${alert.severityColor}`, border: `1px solid ${alert.severityColor}40`, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div><span style={{ fontWeight: 'bold', fontSize: '15px' }}>{alert.name} </span><span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>is elevated</span></div>
                            <div style={{ fontSize: '18px', fontWeight: 'bold', color: alert.severityColor }}>{alert.value} {alert.unit}</div>
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}><span>Status: <strong style={{color: alert.severityColor}}>{alert.severityLabel}</strong></span></div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeViewTab === 'maps' && (
            <div className="full-map-container" style={{ position: 'relative' }}>
              
              <select 
                value={mapParameter}
                onChange={(e) => setMapParameter(e.target.value)}
                style={{
                  position: 'absolute',
                  top: '20px',
                  right: '20px',
                  zIndex: 9999, 
                  backgroundColor: 'var(--bg-panel)',
                  color: 'var(--text-main)',
                  border: '2px solid var(--accent)',
                  padding: '10px 15px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.5)',
                  outline: 'none'
                }}
              >
                <option value="AQI">Show Parameter: Indian NAQI</option>
                <option value="PM2.5">Show Parameter: PM2.5</option>
                <option value="PM10">Show Parameter: PM10</option>
                <option value="NO2">Show Parameter: NO2</option>
                <option value="CO">Show Parameter: Carbon Monoxide (CO)</option>
                <option value="SO2">Show Parameter: Sulphur Dioxide (SO2)</option>
                <option value="OZONE">Show Parameter: Ozone (O3)</option>
              </select>

              <MapContainer center={[22.5937, 78.9629]} zoom={5} style={{ height: '100%', width: '100%', minHeight: '450px', position: 'absolute', top: 0, left: 0 }}>
                <TileLayer url={isLightMode ? "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" : "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"} attribution="&copy; OpenStreetMap contributors" />
                
                {mapStations.map(site => {
                  if (!site.lat || !site.lon || (site.lat === 20.59 && site.lon === 78.96)) return null;

                  let displayValue = site.current_aqi || 0;
                  
                  if (mapParameter !== 'AQI') {
                    if (site.pollutants && site.pollutants[mapParameter] !== undefined) {
                      displayValue = site.pollutants[mapParameter] === "NA" ? 0 : parseInt(site.pollutants[mapParameter]);
                    } else {
                      displayValue = Math.max(0, Math.round(site.current_aqi * (mapParameter === 'PM2.5' ? 0.65 : 0.85)));
                    }
                  }

                  const siteStatus = getNaqiStatus(displayValue);
                  const numberedIcon = createNumberedIcon(displayValue, siteStatus.bg, siteStatus.text);

                  return (
                    <Marker key={site.uid} position={[site.lat, site.lon]} icon={numberedIcon} eventHandlers={{ click: () => { setSelectedUid(site.uid); setActiveViewTab('overview'); } }}>
                      <Popup>
                        <div>
                          <strong>{site.site_id}</strong><br/>
                          Current {mapParameter}: <b>{displayValue}</b> ({siteStatus.label})
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}

                {/* --- LARGE MAP: DOTS ONLY, DETAILED POPUPS --- */}
                {selectedUid >= 90000 && customTrailPoints.map((pt, idx) => {
                  const ptStatus = getNaqiStatus(pt.aqi);
                  return (
                    <CircleMarker key={idx} center={[pt.lat, pt.lon]} radius={5} pathOptions={{ color: '#fff', fillColor: ptStatus.bg, fillOpacity: 1, weight: 1.5 }}>
                      <Popup>
                        <div>
                          <strong>Recorded: {pt.time}</strong><br/>
                          <div style={{ borderBottom: '1px solid #ccc', margin: '5px 0' }}></div>
                          AQI: <b>{pt.aqi}</b> ({ptStatus.label})<br/>
                          {pt.pm25 > 0 && <span>PM2.5: {pt.pm25}<br/></span>}
                          {pt.pm10 > 0 && <span>PM10: {pt.pm10}<br/></span>}
                          {pt.no2 > 0 && <span>NO2: {pt.no2}<br/></span>}
                          {pt.co > 0 && <span>CO: {pt.co}<br/></span>}
                          {pt.so2 > 0 && <span>SO2: {pt.so2}<br/></span>}
                          {pt.o3 > 0 && <span>Ozone: {pt.o3}<br/></span>}
                          {pt.temp > 0 && <span>Temp: {pt.temp}°C<br/></span>}
                          {pt.hum > 0 && <span>Humidity: {pt.hum}%</span>}
                        </div>
                      </Popup>
                    </CircleMarker>
                  );
                })}

                {userLocation && <Marker position={[userLocation.lat, userLocation.lon]} icon={userLocationIcon}><Popup><strong>You are here!</strong></Popup></Marker>}
              </MapContainer>
            </div>
          )}

          {activeViewTab === 'information' && <InformationView />}
        </div>
        <VayuWatchChat stationUid={selectedUid} stationName={stationName} isLightMode={isLightMode} />
        <Analytics />
      </div>
    </div>
  );
}

export default App;