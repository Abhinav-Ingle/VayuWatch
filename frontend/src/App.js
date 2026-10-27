// import React, { useState, useEffect, useRef } from 'react';
// import axios from 'axios';
// import Select, { components } from 'react-select';
// import { LineChart, Line, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
// import { MapContainer, TileLayer, Marker, Popup, useMap, CircleMarker } from 'react-leaflet';
// import 'leaflet/dist/leaflet.css';
// import { Analytics } from "@vercel/analytics/react"
// import L from 'leaflet';
// import jsPDF from 'jspdf';
// import autoTable from 'jspdf-autotable';
// import './App.css';
// import logo from './logo.png';

// const API = process.env.REACT_APP_API_URL || 'https://vayuwatch.onrender.com';
// const REFRESH_MS = 20000; // every screen re-reads the database every 20 seconds

// // Actual-value cards: unit, and the reading at which the gauge is full (top of CPCB's "Very Poor" band).
// const POLLUTANT_META = {
//   'PM2.5': { unit: 'µg/m³', max: 250 }, 'PM10': { unit: 'µg/m³', max: 430 },
//   'NO2': { unit: 'µg/m³', max: 400 },   'SO2': { unit: 'µg/m³', max: 1600 },
//   'OZONE': { unit: 'µg/m³', max: 748 }, 'NH3': { unit: 'µg/m³', max: 1800 },
//   'CO': { unit: 'mg/m³', max: 34 },
// };

// const POLLUTANT_ORDER = ['PM2.5', 'PM10', 'NO2', 'SO2', 'CO', 'OZONE', 'NH3'];

// // Export columns hold the ACTUAL measured values (r.raw), never the calculated index (only AQI itself is an index).
// // kind 'int' = whole number (AQI);  'v2' = always exactly 2 decimals (11.3 -> 11.30).
// const EXPORT_COLUMNS = [
//   { csv: 'AQI', pdf: 'AQI', kind: 'int', get: r => r.AQI },
//   { csv: 'PM2.5 (µg/m³)', pdf: 'PM2.5 µg/m³', kind: 'v2', get: r => r.raw?.['PM2.5'] },
//   { csv: 'PM10 (µg/m³)', pdf: 'PM10 µg/m³', kind: 'v2', get: r => r.raw?.PM10 },
//   { csv: 'NO2 (µg/m³)', pdf: 'NO2 µg/m³', kind: 'v2', get: r => r.raw?.NO2 },
//   { csv: 'SO2 (µg/m³)', pdf: 'SO2 µg/m³', kind: 'v2', get: r => r.raw?.SO2 },
//   { csv: 'CO (mg/m³)', pdf: 'CO mg/m³', kind: 'v2', get: r => r.raw?.CO },
//   { csv: 'O3 (µg/m³)', pdf: 'O3 µg/m³', kind: 'v2', get: r => r.raw?.OZONE },
//   { csv: 'NH3 (µg/m³)', pdf: 'NH3 µg/m³', kind: 'v2', get: r => r.raw?.NH3 },
//   { csv: 'Temperature (°C)', pdf: 'Temp °C', kind: 'v2', get: r => r.TEMPERATURE },
//   { csv: 'Humidity (%)', pdf: 'Hum %', kind: 'v2', get: r => r.HUMIDITY },
// ];

// const isNum = (v) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));

// // One cell of a measured-value column: exactly 2 decimals, or `empty` when there is no value.
// const fmtValue = (col, row, empty) => {
//   const v = col.get(row);
//   if (!isNum(v)) return empty;
//   return col.kind === 'int' ? String(Math.round(Number(v))) : Number(v).toFixed(2);
// };

// // Coordinates are NOT rounded to 2 decimals: every stored digit is kept, and short values are padded to
// // at least 6 decimals so the column lines up (73.002893, 23.035800).
// const fmtCoord = (v, empty) => {
//   if (!isNum(v)) return empty;
//   const n = Number(v);
//   const decimals = (String(n).split('.')[1] || '').length;
//   return decimals >= 6 ? String(n) : n.toFixed(6);
// };

// // ===================== Google Earth (KML / KMZ) =====================
// // How long a moving sensor's recent readings stay on the map as dots (and what the quick KML/KMZ download contains).
// const TRAIL_HOURS = 8;

// // Same category limits as getNaqiStatus; `kml` colours are KML's aabbggrr format.
// const NAQI_BANDS = [
//   { max: 50, label: 'Good', kml: 'ff50b000' },
//   { max: 100, label: 'Satisfactory', kml: 'ff50d092' },
//   { max: 200, label: 'Moderate', kml: 'ff15ccfa' },
//   { max: 300, label: 'Poor', kml: 'ff3c92fb' },
//   { max: 400, label: 'Very Poor', kml: 'ff4444ef' },
//   { max: Infinity, label: 'Severe', kml: 'ff39129f' },
// ];
// const naqiBandIndex = (aqi) => { const i = NAQI_BANDS.findIndex(b => Number(aqi) <= b.max); return i < 0 ? NAQI_BANDS.length - 1 : i; };
// const escXml = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// const safeFileName = (s) => String(s || 'station').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '');

// // [history key, label, unit]
// const KML_PARAMS = [
//   ['PM2.5', 'PM2.5', 'µg/m³'], ['PM10', 'PM10', 'µg/m³'], ['NO2', 'NO2', 'µg/m³'], ['SO2', 'SO2', 'µg/m³'],
//   ['CO', 'CO', 'mg/m³'], ['OZONE', 'O3', 'µg/m³'], ['NH3', 'NH3', 'µg/m³'],
// ];

// const hasGps = (r) => isNum(r.lat) && isNum(r.lon) && !(Number(r.lat) === 0 && Number(r.lon) === 0);

// const kmlTime = (r) => {
//   if (Number.isFinite(r.ts)) return new Date(r.ts).toISOString();
//   if (r.timestamp) return `${String(r.timestamp).replace(' ', 'T')}+05:30`;   // history timestamps are IST
//   return null;
// };

// // One Placemark per reading (coloured by NAQI category, with the time so Google Earth's time slider works)
// // plus one line joining them in time order (the route). Returns null when no reading has a GPS position.
// const buildKml = (stationName, rows, rangeText) => {
//   const pts = rows.filter(hasGps);
//   if (pts.length === 0) return null;
//   const lonLat = (r) => `${Number(r.lon)},${Number(r.lat)},0`;      // KML order is longitude,latitude,altitude

//   const styles = NAQI_BANDS.map((b, i) =>
//     `<Style id="aqi${i}"><IconStyle><color>${b.kml}</color><scale>0.9</scale><Icon><href>https://maps.google.com/mapfiles/kml/shapes/placemark_circle.png</href></Icon></IconStyle><LabelStyle><scale>0</scale></LabelStyle></Style>`
//   ).join('\n');

//   const marks = pts.map((r) => {
//     const aqi = isNum(r.AQI) ? Math.round(Number(r.AQI)) : null;
//     const band = NAQI_BANDS[naqiBandIndex(aqi)];
//     const when = kmlTime(r);
//     const values = KML_PARAMS
//       .map(([key, label, unit]) => ({ label, unit, v: r.raw ? r.raw[key] : undefined }))
//       .filter(p => isNum(p.v));
//     const rowsHtml = [
//       `<tr><td>Time (IST)</td><td><b>${escXml(r.timestamp || r.time || '')}</b></td></tr>`,
//       aqi !== null ? `<tr><td>AQI (NAQI)</td><td><b>${aqi}</b> ${escXml(band.label)}</td></tr>` : '',
//       ...values.map(p => `<tr><td>${escXml(p.label)}</td><td>${Number(p.v).toFixed(2)} ${escXml(p.unit)}</td></tr>`),
//       isNum(r.TEMPERATURE) ? `<tr><td>Temperature</td><td>${Number(r.TEMPERATURE).toFixed(2)} °C</td></tr>` : '',
//       isNum(r.HUMIDITY) ? `<tr><td>Humidity</td><td>${Number(r.HUMIDITY).toFixed(2)} %</td></tr>` : '',
//       `<tr><td>Position</td><td>${Number(r.lat)}, ${Number(r.lon)}</td></tr>`,
//     ].filter(Boolean).join('');
//     const data = [
//       aqi !== null ? `<Data name="AQI"><value>${aqi}</value></Data><Data name="Category"><value>${escXml(band.label)}</value></Data>` : '',
//       ...values.map(p => `<Data name="${escXml(p.label)} (${escXml(p.unit)})"><value>${Number(p.v).toFixed(2)}</value></Data>`),
//       isNum(r.TEMPERATURE) ? `<Data name="Temperature (°C)"><value>${Number(r.TEMPERATURE).toFixed(2)}</value></Data>` : '',
//       isNum(r.HUMIDITY) ? `<Data name="Humidity (%)"><value>${Number(r.HUMIDITY).toFixed(2)}</value></Data>` : '',
//     ].join('');
//     return `<Placemark><name>${escXml(`${r.time || r.timestamp || ''}${aqi !== null ? ` · AQI ${aqi}` : ''}`)}</name>`
//       + `<styleUrl>#aqi${naqiBandIndex(aqi)}</styleUrl>${when ? `<TimeStamp><when>${when}</when></TimeStamp>` : ''}`
//       + `<description><![CDATA[<table>${rowsHtml}</table>]]></description><ExtendedData>${data}</ExtendedData>`
//       + `<Point><coordinates>${lonLat(r)}</coordinates></Point></Placemark>`;
//   }).join('\n');

//   const title = `VayuWatch ${stationName || 'sensor'} - ${rangeText}`;
//   return `<?xml version="1.0" encoding="UTF-8"?>
// <kml xmlns="http://www.opengis.net/kml/2.2">
// <Document>
// <name>${escXml(title)}</name>
// <description>${escXml(`${pts.length} readings. Point colour = Indian NAQI category (green = Good ... maroon = Severe). Values are actual measurements.`)}</description>
// ${styles}
// <Style id="route"><LineStyle><color>fff6823b</color><width>3</width></LineStyle></Style>
// <Folder><name>Route</name><Placemark><name>Route</name><styleUrl>#route</styleUrl><LineString><tessellate>1</tessellate><coordinates>${pts.map(lonLat).join(' ')}</coordinates></LineString></Placemark></Folder>
// <Folder><name>Readings (${pts.length})</name>
// ${marks}
// </Folder>
// </Document>
// </kml>`;
// };

// // ---- minimal ZIP writer: a KMZ is a zip file holding doc.kml (no extra library needed) ----
// const CRC_TABLE = (() => {
//   const t = new Uint32Array(256);
//   for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
//   return t;
// })();
// const crc32 = (bytes) => { let c = 0xFFFFFFFF; for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };

// const deflateRaw = async (bytes) => {
//   if (typeof CompressionStream === 'undefined') return null;      // very old browser: store uncompressed
//   try {
//     const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
//     return new Uint8Array(await new Response(stream).arrayBuffer());
//   } catch (e) { return null; }
// };

// const makeZip = async (files) => {
//   const enc = new TextEncoder();
//   const parts = []; const central = []; let offset = 0;
//   const now = new Date();
//   const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
//   const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
//   for (const f of files) {
//     const name = enc.encode(f.name);
//     const crc = crc32(f.data);
//     const packed = await deflateRaw(f.data);
//     const useDeflate = packed && packed.length < f.data.length;
//     const body = useDeflate ? packed : f.data;
//     const method = useDeflate ? 8 : 0;

//     const lh = new DataView(new ArrayBuffer(30));
//     lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, method, true);
//     lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true); lh.setUint32(14, crc, true);
//     lh.setUint32(18, body.length, true); lh.setUint32(22, f.data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
//     parts.push(new Uint8Array(lh.buffer), name, body);

//     const ch = new DataView(new ArrayBuffer(46));
//     ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, method, true);
//     ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true);
//     ch.setUint32(20, body.length, true); ch.setUint32(24, f.data.length, true); ch.setUint16(28, name.length, true);
//     ch.setUint16(30, 0, true); ch.setUint16(32, 0, true); ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, 0, true); ch.setUint32(42, offset, true);
//     central.push(new Uint8Array(ch.buffer), name);
//     offset += 30 + name.length + body.length;
//   }
//   const cdSize = central.reduce((n, c) => n + c.length, 0);
//   const end = new DataView(new ArrayBuffer(22));
//   end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
//   end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
//   return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/vnd.google-earth.kmz' });
// };

// const downloadBlob = (blob, filename) => {
//   const url = URL.createObjectURL(blob);
//   const a = document.createElement('a');
//   a.href = url; a.download = filename;
//   document.body.appendChild(a); a.click(); document.body.removeChild(a);
//   setTimeout(() => URL.revokeObjectURL(url), 3000);
// };

// // format: 'kml' | 'kmz'
// const saveEarthFile = async (format, kmlText, baseName) => {
//   if (format === 'kml') {
//     downloadBlob(new Blob([kmlText], { type: 'application/vnd.google-earth.kml+xml' }), `${baseName}.kml`);
//   } else {
//     downloadBlob(await makeZip([{ name: 'doc.kml', data: new TextEncoder().encode(kmlText) }]), `${baseName}.kmz`);
//   }
// };

// // Evenly pick at most `max` items (always keeps the first and last) - for the small sparklines/bars.
// const thin = (arr, max) => {
//   if (arr.length <= max) return arr;
//   const step = (arr.length - 1) / (max - 1);
//   return Array.from({ length: max }, (_, i) => arr[Math.round(i * step)]);
// };

// // Sparkline value: the actual reading when the server sends it, otherwise the index value.
// const sparkValue = (r, name) => (r.raw && r.raw[name] !== undefined && r.raw[name] !== null) ? r.raw[name] : r[name];

// // The trend chart plots EVERY reading on a real time axis. Where the sensor was offline for much longer
// // than its normal reporting interval, a blank row is inserted so the line breaks instead of bridging the gap.
// const withGaps = (rows) => {
//   if (rows.length < 3) return rows;
//   const diffs = [];
//   for (let i = 1; i < rows.length; i++) { const d = rows[i].ts - rows[i - 1].ts; if (d > 0) diffs.push(d); }
//   diffs.sort((a, b) => a - b);
//   const median = diffs.length ? diffs[Math.floor(diffs.length / 2)] : 0;
//   const gapMs = Math.max(10 * 60 * 1000, 3 * median);
//   const out = [];
//   rows.forEach((r, i) => {
//     if (i > 0 && r.ts - rows[i - 1].ts > gapMs) out.push({ ts: rows[i - 1].ts + 1 });
//     out.push(r);
//   });
//   return out;
// };
// const fmtAxisTime = (ts) => new Date(ts).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
// // Text inside a map marker for an ACTUAL value: 156 / 45.3 / 0.85 (short enough to fit the marker).
// const fmtMarkerValue = (v) => (v >= 100 ? String(Math.round(v)) : v >= 10 ? v.toFixed(1) : v.toFixed(2));
// const paramLabel = (k) => (k === 'OZONE' ? 'O3' : k === 'AQI' ? 'NAQI' : k);
// const fmtAxisDateTime = (ts) => new Date(ts).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
// const todayIST = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });   // YYYY-MM-DD
// const shiftDate = (ymd, days) => { const d = new Date(`${ymd}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
// const fmtFullTime = (ts) => new Date(ts).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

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
//   }, [position[0], position[1]]);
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
//       const response = await fetch(`${API}/api/chat`, {
//         method: "POST", headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ message: userMessage, uid: stationUid, stationName: stationName })
//       });
//       const data = await response.json();
//       if (data.status === "success") { setMessages(prev => [...prev, { text: data.reply, sender: "ai" }]); } 
//       else { setMessages(prev => [...prev, { text: data.message || "Sorry, something went wrong.", sender: "ai" }]); }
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
//             <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendMessage()} placeholder="Ask about this station..."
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

// const Sparkline = ({ currentValue, color, data }) => {
//   const series = data && data.length > 1 ? data : [{ val: currentValue }, { val: currentValue }];
//   return (
//     <div style={{ height: '40px', width: '100%', marginTop: '15px' }}>
//       <ResponsiveContainer><LineChart data={series}><Line type="monotone" dataKey="val" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer>
//     </div>
//   );
// };

// const MapUpdater = ({ lat, lon, bounds }) => {
//   const map = useMap();
//   useEffect(() => {
//     if (bounds) map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
//     else if (Number.isFinite(lat) && Number.isFinite(lon)) map.setView([lat, lon], 15);
//   }, [lat, lon, bounds, map]);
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
//   const [errorMessage, setErrorMessage] = useState(null);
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
//   // Custom date range for the trend chart (separate from the download dialog)
//   const [customRange, setCustomRange] = useState(null);            // applied: { start, end } as YYYY-MM-DD (IST)
//   const [showCustomModal, setShowCustomModal] = useState(false);
//   const [draftStart, setDraftStart] = useState(null);
//   const [draftEnd, setDraftEnd] = useState(null);
//   const [customPicking, setCustomPicking] = useState(null);        // 'start' | 'end' | null
//   const [customMonth, setCustomMonth] = useState(new Date());
//   const [trendMeta, setTrendMeta] = useState(null);                // { readings, bucketed, bucket_seconds } for custom ranges
//   const [trendError, setTrendError] = useState(null);
//   const [rangeStart, setRangeStart] = useState(null);
//   const [rangeEnd, setRangeEnd] = useState(null);
//   const [isDownloading, setIsDownloading] = useState(false);
//   const [showEarthMenu, setShowEarthMenu] = useState(false);
//   const [trailData, setTrailData] = useState([]);          // a moving sensor's last TRAIL_HOURS hours (for the map dots)

//   useEffect(() => {
//     if (isLightMode) document.body.classList.add('light-mode');
//     else document.body.classList.remove('light-mode');
//   }, [isLightMode]);

//   // Station list (map markers, search, nearest-station): loaded once, then refreshed every 20s.
//   // Render's free tier can take a while to wake up, so a failed first load simply retries.
//   useEffect(() => {
//     let cancelled = false;
//     let firstLoadDone = false;
//     const loadStations = () => {
//       if (document.visibilityState === 'hidden' && firstLoadDone) return; // don't poll a background tab
//       axios.get(`${API}/api/all-stations?t=${new Date().getTime()}`)
//         .then(response => {
//           if (cancelled) return;
//           const sites = response.data?.data?.sites || [];
//           if (response.data.status === "success" && sites.length > 0) {
//             setMapStations(sites);
//             if (!firstLoadDone) setSelectedUid(sites[0].uid);   // only choose a default once
//             firstLoadDone = true;
//             setErrorMessage(null);
//           } else if (!firstLoadDone) {
//             setErrorMessage("Connected to backend, but no station data was returned.");
//           }
//           setLoadingMap(false);
//         }).catch((error) => {
//           if (cancelled || firstLoadDone) return;               // keep showing old data if a refresh fails
//           setErrorMessage(error.response?.data?.message || `Backend Error (${error.message}). Retrying...`);
//           setLoadingMap(false);
//         });
//     };
//     loadStations();
//     const timer = setInterval(loadStations, REFRESH_MS);
//     return () => { cancelled = true; clearInterval(timer); };
//   }, []);

//   // Latest reading + available dates for the selected station
//   useEffect(() => {
//     if (!selectedUid) return;
//     let cancelled = false;
//     setStationDetails(null);
//     setHistoryData([]);

//     const fetchStationData = (isInitialLoad = false) => {
//       if (isInitialLoad) setLoadingDetails(true);
//       axios.get(`${API}/api/station/${selectedUid}`)
//         .then(res => { if (!cancelled && res.data.status === "success") setStationDetails(res.data.data); })
//         .catch(() => {})
//         .finally(() => { if (!cancelled && isInitialLoad) setLoadingDetails(false); });

//       axios.get(`${API}/api/station/${selectedUid}/available-dates`)
//         .then(res => { if (!cancelled && res.data.status === "success") setAvailableDates(res.data.available_dates); })
//         .catch(() => {});
//     };

//     fetchStationData(true);
//     const refreshTimer = setInterval(() => fetchStationData(false), REFRESH_MS);
//     return () => { cancelled = true; clearInterval(refreshTimer); };
//   }, [selectedUid]);

//   // Chart history: re-fetched when the station OR the range (6h / 12h / 24h / custom dates) changes.
//   // 6h/12h/24h: every reading of the last N hours. Custom: every reading between the two dates (the server
//   // averages them into ~4000 points only when a range holds more than 5000 readings).
//   useEffect(() => {
//     if (!selectedUid) return;
//     if (timeRange === 'custom' && !customRange) return;
//     let cancelled = false;
//     const isCustom = timeRange === 'custom';
//     const url = isCustom
//       ? `${API}/api/station/${selectedUid}/history?start=${customRange.start}&end=${customRange.end}&trend=1`
//       : `${API}/api/station/${selectedUid}/history?hours=${timeRange}`;
//     const loadHistory = () => {
//       axios.get(url)
//         .then(res => {
//           if (cancelled || res.data.status !== "success") return;
//           setHistoryData(res.data.data); setTrendMeta(res.data.meta || null); setTrendError(null);
//         })
//         .catch(err => { if (!cancelled && isCustom) setTrendError(err.response?.data?.message || "Could not load this date range."); });
//     };
//     loadHistory();
//     // A past range never changes, so only poll when the range still includes today (or is a "last N hours" view).
//     const live = !isCustom || customRange.end >= todayIST();
//     const t = live ? setInterval(loadHistory, REFRESH_MS) : null;
//     return () => { cancelled = true; if (t) clearInterval(t); };
//   }, [selectedUid, timeRange, customRange]);

//   // Moving sensor (your car device): load its last TRAIL_HOURS hours for the dots on the map, independent of the chart range.
//   useEffect(() => {
//     setTrailData([]);
//     if (!selectedUid || !(Number(selectedUid) >= 90000)) {
//       setExportFormat(f => (f === 'kml' || f === 'kmz') ? 'csv' : f);   // KML/KMZ are only offered for moving sensors
//       setShowEarthMenu(false);
//       return;
//     }
//     let cancelled = false;
//     const loadTrail = () => {
//       axios.get(`${API}/api/station/${selectedUid}/history?hours=${TRAIL_HOURS}`)
//         .then(res => { if (!cancelled && res.data.status === "success") setTrailData(res.data.data); })
//         .catch(() => {});
//     };
//     loadTrail();
//     const t = setInterval(loadTrail, REFRESH_MS);
//     return () => { cancelled = true; clearInterval(t); };
//   }, [selectedUid]);

//   const handleExecuteDownload = async () => {
//     if (!rangeStart || !rangeEnd) {
//       alert("Please select both a start and end date.");
//       return;
//     }
    
//     setIsDownloading(true);
    
//     try {
//       const res = await axios.get(`${API}/api/station/${selectedUid}/history?start=${rangeStart}&end=${rangeEnd}`);
//       const exportData = res.data.data;

//       if (!exportData || exportData.length === 0) {
//         alert("No data available for the selected dates.");
//         setIsDownloading(false);
//         return;
//       }

//       // Columns with no data at all (e.g. NO2 for a sensor that has none) are left out.
//       const columns = EXPORT_COLUMNS.filter(c => exportData.some(row => c.get(row) !== undefined && c.get(row) !== null));
//       const timeOf = (row) => row.timestamp || row.time;
//       // A row's own logged position (moving / GPS sensors); stations that do not log one (CPCB) use their fixed location.
//       const latOf = (row) => (isNum(row.lat) ? row.lat : mapLat);
//       const lonOf = (row) => (isNum(row.lon) ? row.lon : mapLon);
//       const fileBase = `VayuWatch_${stationName?.replace(/\s+/g, '_')}_${rangeStart}_to_${rangeEnd}`;

//       if (exportFormat === 'kml' || exportFormat === 'kmz') {
//         const kml = buildKml(stationName, exportData, `${rangeStart} to ${rangeEnd}`);
//         if (!kml) {
//           alert("None of the readings in these dates has a GPS position, so there is nothing to plot.");
//           setIsDownloading(false);
//           return;
//         }
//         await saveEarthFile(exportFormat, kml, fileBase);

//       } else if (exportFormat === 'csv') {
//         const headers = ['Date & Time (IST)', 'Latitude', 'Longitude', ...columns.map(c => c.csv)];
//         const csvRows = exportData.map(row => [
//           timeOf(row), fmtCoord(latOf(row), 'NA'), fmtCoord(lonOf(row), 'NA'),
//           ...columns.map(c => fmtValue(c, row, 'NA')),
//         ].join(','));
//         const csvContent = '\uFEFF' + [headers.join(','), ...csvRows].join('\n');   // BOM so Excel reads µ and ° correctly
//         const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
//         const url = URL.createObjectURL(blob);
//         const link = document.createElement('a');
//         link.href = url;
//         link.setAttribute('download', `${fileBase}.csv`);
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
//         doc.setFontSize(9);
//         doc.text("Values are actual measurements to 2 decimals (pollutants in ug/m3, CO in mg/m3); AQI is the calculated Indian NAQI. Latitude/Longitude in decimal degrees.", 14, 43);

//         const tableRows = exportData.map(row => [
//           timeOf(row), fmtCoord(latOf(row), "-"), fmtCoord(lonOf(row), "-"),
//           ...columns.map(c => fmtValue(c, row, "-")),
//         ]);

//         autoTable(doc, {
//           head: [['Date & Time (IST)', 'Latitude', 'Longitude', ...columns.map(c => c.pdf)]], body: tableRows, startY: 48, theme: 'striped',
//           styles: { fontSize: 7, halign: 'center', cellPadding: 1.5 },
//           headStyles: { fillColor: [59, 130, 246], textColor: 255 },
//           columnStyles: { 0: { cellWidth: 30 }, 1: { cellWidth: 21 }, 2: { cellWidth: 21 } }
//         });

//         doc.save(`${fileBase}.pdf`);
//       }

//       setShowExportModal(false);
//       setRangeStart(null);
//       setRangeEnd(null);
      
//     } catch (error) {
//       alert("Failed to fetch data for export.");
//     }
    
//     setIsDownloading(false);
//   };

//   // Calendar cells for a month. Days that have data for this station are green.
//   const buildCalendarCells = (month, startVal, endVal, onPickDate) => {
//     const year = month.getFullYear();
//     const m = month.getMonth();
//     const firstDayIndex = new Date(year, m, 1).getDay();
//     const totalDays = new Date(year, m + 1, 0).getDate();
//     const cells = [];
//     for (let i = 0; i < firstDayIndex; i++) {
//       cells.push(<div key={`empty-${i}`} className="calendar-day-cell" style={{visibility: 'hidden'}} />);
//     }
//     for (let day = 1; day <= totalDays; day++) {
//       const dateString = `${year}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
//       const hasData = availableDates.includes(dateString);
//       const isSelected = startVal === dateString || endVal === dateString;
//       cells.push(
//         <button
//           key={day}
//           className={`calendar-day-cell ${hasData ? 'calendar-day-has-data' : ''} ${isSelected ? 'calendar-day-selected' : ''}`}
//           onClick={() => onPickDate(dateString)}
//         >
//           {day}
//         </button>
//       );
//     }
//     return cells;
//   };

//   const renderModalCalendar = () => buildCalendarCells(calendarMonth, rangeStart, rangeEnd, (dateString) => {
//     if (pickingDate === 'start') {
//       setRangeStart(dateString); setPickingDate(null);
//     } else if (pickingDate === 'end') {
//       if (rangeStart && new Date(dateString) < new Date(rangeStart)) {
//         alert("End date cannot be before start date!");
//       } else {
//         setRangeEnd(dateString); setPickingDate(null);
//       }
//     }
//   });

//   const renderCustomCalendar = () => buildCalendarCells(customMonth, draftStart, draftEnd, (dateString) => {
//     if (customPicking === 'start') {
//       setDraftStart(dateString);
//       if (draftEnd && dateString > draftEnd) setDraftEnd(null);      // the old end date no longer fits
//       setCustomPicking(null);
//     } else if (customPicking === 'end') {
//       if (draftStart && dateString < draftStart) {
//         alert("End date cannot be before start date!");
//       } else {
//         setDraftEnd(dateString); setCustomPicking(null);
//       }
//     }
//   });

//   const openCustomRange = () => {
//     if (customRange) {
//       setDraftStart(customRange.start); setDraftEnd(customRange.end);
//       setCustomMonth(new Date(`${customRange.end}T00:00:00`));
//     } else {
//       // suggest the 7 days ending with this station's newest day of data
//       const last = availableDates.length ? availableDates[availableDates.length - 1] : todayIST();
//       const first = availableDates.length ? availableDates[0] : shiftDate(last, -6);
//       const suggestedStart = shiftDate(last, -6) < first ? first : shiftDate(last, -6);
//       setDraftStart(suggestedStart); setDraftEnd(last);
//       setCustomMonth(new Date(`${last}T00:00:00`));
//     }
//     setCustomPicking(null);
//     setShowCustomModal(true);
//   };

//   const applyCustomRange = () => {
//     if (!draftStart || !draftEnd) return;
//     setTrendError(null); setTrendMeta(null);
//     setCustomRange({ start: draftStart, end: draftEnd });
//     setTimeRange('custom');
//     setShowCustomModal(false); setCustomPicking(null);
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
//           if (!Number.isFinite(station.lat) || !Number.isFinite(station.lon)) return;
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

//   if (errorMessage) {
//     return (
//       <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', padding: '20px', textAlign: 'center', color: 'var(--text-main)' }}>
//         <div style={{ fontSize: '48px', marginBottom: '15px' }}>⚠️</div>
//         <h2 style={{ color: '#ef4444', marginBottom: '10px' }}>Server Connection Failed</h2>
//         <p style={{ color: 'var(--text-muted)', maxWidth: '500px', marginBottom: '20px', lineHeight: '1.5' }}>{errorMessage}</p>
//         <button 
//           onClick={() => window.location.reload()} 
//           style={{ padding: '10px 24px', backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
//         >
//           Retry Connection
//         </button>
//       </div>
//     );
//   }
  
//   if (mapStations.length === 0) return <div style={{ padding: '50px', color: 'white' }}>Waiting for data...</div>;

//   const selectedMapData = mapStations.find(site => site.uid === selectedUid) || mapStations[0];
//   const latestLoggedPoint = [...historyData].reverse().find(r => Number.isFinite(r.lat) && Number.isFinite(r.lon));
//   // The backend already returns the latest logged lat/lon (or the station's fixed coordinates).
//   const mapLat = [stationDetails?.lat, selectedMapData.lat, latestLoggedPoint?.lat].find(Number.isFinite);
//   const mapLon = [stationDetails?.lon, selectedMapData.lon, latestLoggedPoint?.lon].find(Number.isFinite);
//   const hasCoords = Number.isFinite(mapLat) && Number.isFinite(mapLon);
//   const pollutants = stationDetails?.pollutants || {};
//   const aqi = stationDetails?.current_aqi || selectedMapData.current_aqi;
//   const stationName = stationDetails?.site_id || selectedMapData.site_id;
//   const labelFor = (site) => (site.uid === selectedUid && stationDetails?.site_id) ? stationDetails.site_id : site.site_id;
//   const searchOptions = mapStations.filter(site => !(/^\d+$/.test(String(site.site_id)) && !Number.isFinite(site.lat))).map(site => ({ value: site.uid, label: labelFor(site), search: `${labelFor(site)} ${site.search || ''}` }));
//   const selectedOption = searchOptions.find(o => o.value === selectedUid) || null;
//   const stationTimestamp = stationDetails?.last_update || "Fetching..."; 
//   const colors = ['#a855f7', '#3b82f6', '#14b8a6', '#f43f5e', '#f59e0b', '#ec4899', '#84cc16'];

//   const activePollutantEntries = Object.entries(pollutants).filter(
//     ([_, val]) => val !== null && val !== undefined && val !== "NA"
//   );
//   // Non-pollutant readings from the sensor (temperature, humidity) are shown as their own cards
//   const READING_META = { TEMPERATURE: { unit: '°C', max: 50 }, HUMIDITY: { unit: '%', max: 100 } };
//   const readingEntries = Object.entries(stationDetails?.readings || {}).filter(
//     ([_, val]) => val !== null && val !== undefined && val !== "NA"
//   );
//   // Pollutant cards show the ACTUAL measured value (stationDetails.raw_values); the index (iAQI) is only
//   // a fallback if the server did not send raw values.
//   const rawValues = stationDetails?.raw_values || {};
//   const breakdownEntries = [
//     ...activePollutantEntries.map(([k, iaqi]) => [k, (k in rawValues) ? rawValues[k] : iaqi]),
//     ...readingEntries,
//   ];
//   const allValues = { ...pollutants, ...(stationDetails?.readings || {}) };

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
//   if (historyData.length === 0 && stationDetails && timeRange !== 'custom') {
//       const singlePoint = { time: 'Now', ts: Date.now(), AQI: aqi, raw: stationDetails?.raw_values || {} };
//       Object.keys(pollutants).forEach(k => { singlePoint[k] = pollutants[k] === "NA" ? 0 : pollutants[k]; });
//       comprehensiveData = [singlePoint];
//   }

//   const filteredHistoryData = comprehensiveData;
//   // The trend chart plots the ACTUAL measured values (r.raw), not the calculated index.
//   const lineData = withGaps(comprehensiveData.filter(r => Number.isFinite(r.ts)).map(r => {
//     const base = (r.raw && Object.keys(r.raw).length) ? r.raw : r;
//     const row = { ts: r.ts, ...base };
//     Object.keys(READING_META).forEach(k => { if (r[k] !== undefined && r[k] !== null) row[k] = r[k]; });   // temperature, humidity
//     return row;
//   }));
//   // Every parameter that has data in this window gets a line. A pollutant that is 0 in every row means
//   // "not measured" (e.g. gases on a PM-only sensor) and is skipped.
//   // Ranges longer than about a day need the date on the time axis, not just the clock time.
//   const trendSpanMs = lineData.length > 1 ? lineData[lineData.length - 1].ts - lineData[0].ts : 0;
//   const axisFmt = trendSpanMs > 30 * 3600 * 1000 ? fmtAxisDateTime : fmtAxisTime;
//   const trendKeys = [...POLLUTANT_ORDER, ...Object.keys(READING_META)].filter(k =>
//     lineData.some(r => r[k] !== undefined && r[k] !== null && ((k in READING_META) || r[k] !== 0)));
//   const hasReadingLines = trendKeys.some(k => k in READING_META);
//   const trendLabel = (k) => k === 'OZONE' ? 'O3' : k === 'TEMPERATURE' ? 'Temperature' : k === 'HUMIDITY' ? 'Humidity' : k;
//   const trendColor = (k, i) => k === 'TEMPERATURE' ? '#f97316' : k === 'HUMIDITY' ? '#06b6d4' : colors[i % colors.length];

//   let specificChartTitle = activeChart;
//   let specificChartValue = aqi;
//   let isAqiChart = activeChart === 'AQI';
//   if (!isAqiChart && allValues[activeChart] !== undefined && allValues[activeChart] !== null) specificChartValue = allValues[activeChart] === "NA" ? 0 : allValues[activeChart];
//   const activeReadingMeta = READING_META[activeChart];

//   const specificBarHistory = thin(filteredHistoryData, 72).map(item => ({ time: item.time, value: Number(item[activeChart] || 0) }));

//   const activeAlerts = activePollutantEntries
//     .map(([name, value]) => {
//       const standardLimit = 100; const ratio = value / standardLimit; 
//       let severityLabel = "Warning"; let severityColor = "#fb923c"; 
//       if (ratio > 2.0) { severityLabel = "Critical"; severityColor = "#ef4444"; }
//       if (ratio > 3.0) { severityLabel = "Hazardous"; severityColor = "#9f1239"; }
//       return { name, value, limit: standardLimit, unit: "Index Score", isViolating: value > standardLimit, severityColor, severityLabel };
//     }).filter(p => p && p.isViolating).sort((a, b) => (b.value) - (a.value)); 

//   // Wider "pill" marker for actual values (e.g. 45.3), coloured by that parameter's category.
//   const createValueIcon = (text, bgColor, textColor) => {
//     return L.divIcon({
//       className: 'custom-div-icon',
//       html: `<div style="background-color: ${bgColor}; color: ${textColor}; width: 44px; height: 26px; box-sizing: border-box; border-radius: 13px; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; white-space: nowrap; border: 2px solid rgba(255,255,255,0.2); box-shadow: 0 2px 5px rgba(0,0,0,0.5);">${text}</div>`,
//       iconSize: [44, 26], iconAnchor: [22, 13], popupAnchor: [0, -13]
//     });
//   };

//   const smallMapLine = mapParameter === 'AQI'
//     ? `NAQI: ${aqi}`
//     : (isNum(rawValues[mapParameter]) ? `${paramLabel(mapParameter)}: ${Number(rawValues[mapParameter]).toFixed(2)} ${(POLLUTANT_META[mapParameter] || {}).unit || ''}`.trim() : null);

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

//   const currentTimestamp = new Date().getTime();
  
//   const isCustomSelected = Number(selectedUid) >= 90000;

//   // Readings with a real GPS position from the last TRAIL_HOURS hours: the dots on the map AND the quick KML/KMZ download.
//   const trailRows = trailData.filter(log => {
//     if (!hasGps(log)) return false;
//     const t = Number.isFinite(log.ts) ? log.ts : new Date(log.timestamp).getTime();
//     return (currentTimestamp - t) <= TRAIL_HOURS * 60 * 60 * 1000;
//   });

//   const customTrailPoints = trailRows
//     .map(log => ({
//       lat: log.lat,
//       lon: log.lon,
//       aqi: log.AQI,
//       time: log.time,
//       pm25: log.raw ? log.raw['PM2.5'] : undefined,     // ACTUAL measured values
//       pm10: log.raw ? log.raw['PM10'] : undefined,
//       no2: log.raw ? log.raw['NO2'] : undefined,
//       co: log.raw ? log.raw['CO'] : undefined,
//       so2: log.raw ? log.raw['SO2'] : undefined,
//       o3: log.raw ? log.raw['OZONE'] : undefined,
//       temp: log['TEMPERATURE'],
//       hum: log['HUMIDITY']
//     }));

//   const quickEarthExport = async (format) => {
//     setShowEarthMenu(false);
//     const kml = buildKml(stationName, trailRows, `last ${TRAIL_HOURS} hours`);
//     if (!kml) { alert(`No readings with a GPS position in the last ${TRAIL_HOURS} hours.`); return; }
//     const stamp = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).replace(' ', '_').replace(/:/g, '').slice(0, 15);
//     await saveEarthFile(format, kml, `VayuWatch_${safeFileName(stationName)}_last${TRAIL_HOURS}h_${stamp}`);
//   };

//   // "Other dates...": open the download dialog on KMZ with today already selected
//   const openEarthDialog = () => {
//     setShowEarthMenu(false);
//     const day = todayIST();
//     setExportFormat('kmz'); setRangeStart(day); setRangeEnd(day); setPickingDate(null);
//     setShowExportModal(true);
//   };

//   const earthItem = { display: 'block', width: '100%', textAlign: 'left', background: 'transparent', color: 'var(--text-main)', border: 'none', padding: '9px 14px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap' };

//   // `up` opens the menu upwards (for buttons placed at the bottom of a map)
//   const renderEarthMenu = (position, up) => !isCustomSelected ? null : (
//     <div style={{ position: 'absolute', zIndex: 9999, display: 'flex', flexDirection: up ? 'column-reverse' : 'column', gap: '6px', ...position }}>
//       <button
//         onClick={() => setShowEarthMenu(v => !v)}
//         title="Download this sensor's readings for Google Earth"
//         style={{ backgroundColor: 'var(--bg-panel)', color: 'var(--text-main)', border: '2px solid var(--accent)', padding: '6px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}
//       >🌍 Google Earth ▾</button>
//       {showEarthMenu && (
//         <div style={{ backgroundColor: 'var(--bg-panel)', border: '1px solid var(--border-hover)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 4px 15px rgba(0,0,0,0.5)' }}>
//           <button style={earthItem} onClick={() => quickEarthExport('kmz')}>⬇️ KMZ · last {TRAIL_HOURS} hours</button>
//           <button style={earthItem} onClick={() => quickEarthExport('kml')}>⬇️ KML · last {TRAIL_HOURS} hours</button>
//           <button style={earthItem} onClick={openEarthDialog}>📅 Other dates…</button>
//         </div>
//       )}
//     </div>
//   );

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
//                 {isCustomSelected && (
//                   <>
//                     <button className={`format-btn ${exportFormat === 'kmz' ? 'active' : ''}`} onClick={() => setExportFormat('kmz')}>🌍 KMZ</button>
//                     <button className={`format-btn ${exportFormat === 'kml' ? 'active' : ''}`} onClick={() => setExportFormat('kml')}>🌍 KML</button>
//                   </>
//                 )}
//               </div>
//               {isCustomSelected && (exportFormat === 'kmz' || exportFormat === 'kml') && (
//                 <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px' }}>
//                   For Google Earth: one point per reading (coloured by air-quality category, with its time) plus the route line. Readings without a GPS position are skipped.
//                 </div>
//               )}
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
//                     <button onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))}>◀</button>
//                     <span>{calendarMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
//                     <button onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))}>▶</button>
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

//       {showCustomModal && (
//         <div className="export-modal-overlay">
//           <div className="export-modal">
//             <div className="export-modal-header">
//               <h3>📅 Custom Trend Range</h3>
//             </div>
//             <div className="export-modal-section" style={{position: 'relative'}}>
//               <label>Select Date Range</label>
//               <div className="export-date-row">
//                 <button
//                   className="date-picker-btn"
//                   style={{borderColor: customPicking === 'start' ? 'var(--accent)' : 'var(--border-hover)'}}
//                   onClick={() => setCustomPicking(customPicking === 'start' ? null : 'start')}
//                 >
//                   <span>Start Date</span>
//                   {draftStart || 'YYYY-MM-DD'}
//                 </button>
//                 <button
//                   className="date-picker-btn"
//                   style={{borderColor: customPicking === 'end' ? 'var(--accent)' : 'var(--border-hover)'}}
//                   onClick={() => setCustomPicking(customPicking === 'end' ? null : 'end')}
//                 >
//                   <span>End Date</span>
//                   {draftEnd || 'YYYY-MM-DD'}
//                 </button>
//               </div>
//               {customPicking && (
//                 <div className="modal-calendar-popover">
//                   <div className="calendar-header">
//                     <button onClick={() => setCustomMonth(new Date(customMonth.getFullYear(), customMonth.getMonth() - 1, 1))}>◀</button>
//                     <span>{customMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
//                     <button onClick={() => setCustomMonth(new Date(customMonth.getFullYear(), customMonth.getMonth() + 1, 1))}>▶</button>
//                   </div>
//                   <div className="calendar-days-grid">
//                     {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (<div key={d} className="calendar-day-label">{d}</div>))}
//                     {renderCustomCalendar()}
//                   </div>
//                   <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '10px', textAlign: 'center' }}>
//                     Select <b>{customPicking === 'start' ? 'Start Date' : 'End Date'}</b> (green days have data)
//                   </div>
//                 </div>
//               )}
//               <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>The trend shows every reading from the start of the first day to the end of the last day (IST). Up to one year.</div>
//             </div>
//             <div className="export-actions">
//               <button className="btn-cancel" onClick={() => { setShowCustomModal(false); setCustomPicking(null); }}>Cancel</button>
//               <button className="btn-download" onClick={applyCustomRange} disabled={!draftStart || !draftEnd}>Show Trend</button>
//             </div>
//           </div>
//         </div>
//       )}

//       <div className="sidebar"><div style={{ cursor: 'pointer', transition: 'transform 0.2s' }}><img src={logo} alt="VayuWatch Logo" style={{ width: '46px', height: '46px' }} /></div></div>
//       <div className="main-content">
//         <header className="header">
//           <div className="header-left">
//             <div className="header-title">
//               <div className="header-logo-mobile"><img src={logo} alt="VayuWatch Logo" style={{ width: '40px', height: '40px' }} /></div>
//               <div className="header-text-block"><span style={{ fontSize: '24px', letterSpacing: '-0.5px' }}>VayuWatch</span><span className="header-subtitle">Indian Air Quality Monitor</span></div>
//             </div>
//             <div className="search-wrapper">
//               <div className="search-container">
//                 <Select components={{ DropdownIndicator }} options={searchOptions} value={selectedOption} filterOption={(opt, input) => (opt.data.search || opt.label).toLowerCase().includes(input.toLowerCase())}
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
//                     <h3 style={{ margin: 0 }}>Comprehensive Pollutant Trend <span style={{ fontSize: '12px', fontWeight: 400, color: 'var(--text-muted)' }}>({trendMeta && trendMeta.bucketed ? `${trendMeta.readings} readings, averaged into ${historyData.length} points` : `${historyData.length} readings`})</span></h3>
                    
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
//                         <button
//                           onClick={openCustomRange}
//                           title="Choose your own dates"
//                           style={{
//                             background: timeRange === 'custom' ? 'var(--accent)' : 'transparent',
//                             color: timeRange === 'custom' ? '#fff' : 'var(--text-muted)',
//                             border: 'none', padding: '4px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer'
//                           }}
//                         >
//                           📅 Custom
//                         </button>
//                       </div>
//                     </div>
//                   </div>

//                   <div style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '-5px 0 10px' }}>{hasReadingLines ? 'Actual measured values. Pollutants in µg/m³ (CO in mg/m³) on the left axis; temperature (°C) and humidity (%) on the right axis.' : 'Actual measured values in µg/m³ (CO in mg/m³)'}</div>
//                   {timeRange === 'custom' && customRange && (
//                     <div style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '0 0 10px' }}>
//                       📅 Showing {customRange.start} to {customRange.end} (IST).
//                       {trendMeta && trendMeta.bucketed ? ` Long range: readings are averaged over about ${Math.max(1, Math.round(trendMeta.bucket_seconds / 60))}-minute periods so the chart stays readable.` : ''}
//                     </div>
//                   )}
//                   {timeRange === 'custom' && trendError && (
//                     <div style={{ fontSize: '13px', color: '#ef4444', margin: '0 0 10px' }}>{trendError}</div>
//                   )}
//                   {timeRange === 'custom' && !trendError && customRange && historyData.length === 0 && (
//                     <div style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 10px' }}>No readings for this station between these dates. Days with data are green in the date picker.</div>
//                   )}
//                   <div style={{ height: '300px', width: '100%' }}>
//                     <ResponsiveContainer>
//                       <LineChart data={lineData} margin={{ top: 10, right: hasReadingLines ? 0 : 20, left: -20, bottom: 0 }}>
//                         <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
//                         <XAxis dataKey="ts" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={axisFmt} minTickGap={50} stroke={axisColor} tick={{fontSize: 12}} />
//                         <YAxis yAxisId="left" stroke={axisColor} tick={{fontSize: 12}} />
//                         {hasReadingLines && <YAxis yAxisId="right" orientation="right" stroke={axisColor} tick={{fontSize: 12}} />}
//                         <Tooltip labelFormatter={fmtFullTime} formatter={(v, n, e) => [`${v} ${((READING_META[e?.dataKey] || POLLUTANT_META[e?.dataKey]) || {}).unit || ''}`.trim(), n]} contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText }} />
//                         <Legend wrapperStyle={{ paddingTop: '15px' }} />
                        
//                         {trendKeys.map((key, index) => (
//                           <Line key={key} type="monotone" dataKey={key} name={trendLabel(key)} yAxisId={key in READING_META ? 'right' : 'left'} strokeDasharray={key in READING_META ? '6 4' : undefined} stroke={trendColor(key, index)} strokeWidth={lineData.length > 200 ? 2 : 3} dot={lineData.length > 80 ? false : {r: 3, fill: 'var(--bg-main)', strokeWidth: 2}} isAnimationActive={false} connectNulls={false} />
//                         ))}
//                       </LineChart>
//                     </ResponsiveContainer>
//                   </div>
//                 </div>

//                 <div className="panel">
//                   <h3>Current Pollutants Breakdown</h3>
//                   <div className="pollutant-grid">
//                     {breakdownEntries.length > 0 ? breakdownEntries.map(([name, rawValue], index) => {
//                       const color = colors[index % colors.length];
//                       const gaugeValue = typeof rawValue === 'number' ? rawValue : parseFloat(rawValue) || 0;
//                       const readingMeta = READING_META[name] || ((name in rawValues) ? POLLUTANT_META[name] : null);
//                       return (
//                         <div className={`kpi-card interactive-card ${activeChart === name ? 'active-card' : ''}`} key={name} onClick={() => setActiveChart(name)}>
//                           <div className="kpi-header"><h4 style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 15px 0' }}>{name === 'OZONE' ? 'O3' : name}</h4></div>
//                           <div className="kpi-top-row"><div className="kpi-text"><h2>{rawValue} <span className="kpi-unit">{readingMeta ? readingMeta.unit : 'iAQI'}</span></h2></div><HalfGauge value={gaugeValue} max={readingMeta ? readingMeta.max : 500} color={color} /></div>
//                           <Sparkline currentValue={gaugeValue} color={color} data={thin(filteredHistoryData, 60).map(r => ({ val: Number(sparkValue(r, name)) || 0 }))} />
//                         </div>
//                       );
//                     }) : (
//                       <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', padding: '10px' }}>No active pollutants detected.</div>
//                     )}
//                   </div>
//                 </div>
//               </div>

//               <div className="right-column">
//                 <div className="panel" style={{ padding: '10px' }}>
//                   <div style={{ height: '350px', width: '100%', borderRadius: '12px', overflow: 'hidden', position: 'relative' }}>
                    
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
//                       <option value="NH3">Show: NH3</option>
//                     </select>
//                     {renderEarthMenu({ left: '10px', top: '10px' }, false)}

//                     {!hasCoords ? (
//                       <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '20px', color: 'var(--text-muted)', backgroundColor: 'var(--bg-main)' }}>
//                         Location not available for this station yet.
//                       </div>
//                     ) : (
//                     <MapContainer key={selectedUid} center={[mapLat, mapLon]} zoom={15} style={{ height: '100%', width: '100%' }} zoomControl={false} preferCanvas={true}>
//                       <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution="&copy; Esri" />
//                       <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}" />
//                       <MapUpdater lat={mapLat} lon={mapLon} bounds={mapBounds} />
                      
//                       <AutoPopupMarker position={[mapLat, mapLon]}><strong>{stationName}</strong>{smallMapLine && (<><br/>{smallMapLine}</>)}</AutoPopupMarker>
                      
//                       {isCustomSelected && thin(customTrailPoints, 1500).map((pt, idx) => {
//                         const ptStatus = getNaqiStatus(pt.aqi);
//                         return (
//                           <CircleMarker key={idx} center={[pt.lat, pt.lon]} radius={5} pathOptions={{ color: '#fff', fillColor: ptStatus.bg, fillOpacity: 1, weight: 1.5 }}>
//                             <Popup>
//                               <div>
//                                 <strong>Recorded: {pt.time}</strong><br/>
//                                 <div style={{ borderBottom: '1px solid #ccc', margin: '5px 0' }}></div>
//                                 AQI: <b>{pt.aqi}</b> ({ptStatus.label})<br/>
//                                 {isNum(pt.pm25) && <span>PM2.5: {Number(pt.pm25).toFixed(2)} µg/m³<br/></span>}
//                                 {isNum(pt.pm10) && <span>PM10: {Number(pt.pm10).toFixed(2)} µg/m³<br/></span>}
//                                 {isNum(pt.no2) && <span>NO2: {Number(pt.no2).toFixed(2)} µg/m³<br/></span>}
//                                 {isNum(pt.co) && <span>CO: {Number(pt.co).toFixed(2)} mg/m³<br/></span>}
//                                 {isNum(pt.so2) && <span>SO2: {Number(pt.so2).toFixed(2)} µg/m³<br/></span>}
//                                 {isNum(pt.o3) && <span>O3: {Number(pt.o3).toFixed(2)} µg/m³<br/></span>}
//                                 {isNum(pt.temp) && <span>Temp: {Number(pt.temp).toFixed(2)}°C<br/></span>}
//                                 {isNum(pt.hum) && <span>Humidity: {Number(pt.hum).toFixed(2)}%</span>}
//                               </div>
//                             </Popup>
//                           </CircleMarker>
//                         );
//                       })}

//                       {userLocation && <AutoPopupMarker position={[userLocation.lat, userLocation.lon]} icon={userLocationIcon}><strong>You are here!</strong></AutoPopupMarker>}
//                     </MapContainer>
//                     )}
//                   </div>
//                 </div>

//                 <div className="panel">
//                   <h3><span>{specificChartTitle} Trend ({timeRange === 'custom' && customRange ? `${customRange.start} to ${customRange.end}` : `${timeRange}h`})</span><span style={{color: activeReadingMeta ? 'var(--text-main)' : getNaqiStatus(specificChartValue).bg, fontSize: '14px', float: 'right'}}>{specificChartValue} {activeReadingMeta ? activeReadingMeta.unit : (isAqiChart ? '' : 'Index')}</span></h3>
//                   <div style={{ height: '180px', width: '100%', marginTop: '15px' }}>
//                     <ResponsiveContainer>
//                       <BarChart data={specificBarHistory} margin={{ top: 5, right: 0, left: -30, bottom: 0 }}>
//                         <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
//                         <XAxis dataKey="time" stroke={axisColor} tick={{fontSize: 10}} minTickGap={15} />
//                         <YAxis stroke={axisColor} tick={{fontSize: 10}} />
//                         <Tooltip cursor={{fill: 'var(--bg-panel)'}} contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText, fontSize: '12px' }} />
//                         <Bar dataKey="value" radius={[2, 2, 0, 0]}>
//                           {specificBarHistory.map((entry, index) => (<Cell key={`cell-${index}`} fill={activeReadingMeta ? '#3b82f6' : getNaqiStatus(entry.value).bg} />))}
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
//                 <option value="NH3">Show Parameter: Ammonia (NH3)</option>
//               </select>
//               {renderEarthMenu({ left: '20px', bottom: '30px' }, true)}

//               <MapContainer preferCanvas={true} center={[22.5937, 78.9629]} zoom={5} style={{ height: '100%', width: '100%', minHeight: '450px', position: 'absolute', top: 0, left: 0 }}>
//                 <TileLayer
//                   key={isLightMode ? 'light-base' : 'dark-base'}
//                   url={isLightMode ? "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}" : "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"}
//                   attribution="&copy; Esri" />
//                 <TileLayer
//                   key={isLightMode ? 'light-ref' : 'dark-ref'}
//                   url={isLightMode ? "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}" : "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}"} />
                
//                 {mapStations.map(site => {
//                   if (!Number.isFinite(site.lat) || !Number.isFinite(site.lon)) return null;

//                   let displayValue = site.current_aqi || 0;      // NAQI (an index) when "NAQI" is selected
//                   let markerText = displayValue;
//                   let actualLine = null;
//                   // Another parameter selected: the marker shows the ACTUAL measured value; the colour still follows
//                   // that parameter's category. (Older backends without `raw` fall back to the index.)
//                   const useActual = mapParameter !== 'AQI' && site.raw && typeof site.raw === 'object';
//                   if (mapParameter !== 'AQI') {
//                     const pv = site.pollutants ? site.pollutants[mapParameter] : null;      // sub-index
//                     if (pv === null || pv === undefined || pv === "NA") return null;
//                     displayValue = Math.round(Number(pv));
//                     if (useActual) {
//                       const actual = site.raw[mapParameter];
//                       if (!isNum(actual)) return null;
//                       markerText = fmtMarkerValue(Number(actual));
//                       actualLine = `${Number(actual).toFixed(2)} ${(POLLUTANT_META[mapParameter] || {}).unit || ''}`.trim();
//                     } else {
//                       markerText = displayValue;
//                     }
//                   }

//                   const siteStatus = getNaqiStatus(displayValue);
//                   const numberedIcon = useActual
//                     ? createValueIcon(markerText, siteStatus.bg, siteStatus.text)
//                     : createNumberedIcon(markerText, siteStatus.bg, siteStatus.text);

//                   return (
//                     <Marker key={site.uid} position={[site.lat, site.lon]} icon={numberedIcon} eventHandlers={{ click: () => { setSelectedUid(site.uid); setMapBounds(null); setActiveViewTab('overview'); } }}>
//                       <Popup>
//                         <div>
//                           <strong>{site.site_id}</strong><br/>
//                           {actualLine ? (<>{paramLabel(mapParameter)}: <b>{actualLine}</b><br/>Index {displayValue} ({siteStatus.label})</>) : (<>Current {paramLabel(mapParameter)}: <b>{displayValue}</b> ({siteStatus.label})</>)}
//                         </div>
//                       </Popup>
//                     </Marker>
//                   );
//                 })}

//                 {isCustomSelected && thin(customTrailPoints, 1500).map((pt, idx) => {
//                   const ptStatus = getNaqiStatus(pt.aqi);
//                   return (
//                     <CircleMarker key={idx} center={[pt.lat, pt.lon]} radius={5} pathOptions={{ color: '#fff', fillColor: ptStatus.bg, fillOpacity: 1, weight: 1.5 }}>
//                       <Popup>
//                         <div>
//                           <strong>Recorded: {pt.time}</strong><br/>
//                           <div style={{ borderBottom: '1px solid #ccc', margin: '5px 0' }}></div>
//                           AQI: <b>{pt.aqi}</b> ({ptStatus.label})<br/>
//                           {isNum(pt.pm25) && <span>PM2.5: {Number(pt.pm25).toFixed(2)} µg/m³<br/></span>}
//                           {isNum(pt.pm10) && <span>PM10: {Number(pt.pm10).toFixed(2)} µg/m³<br/></span>}
//                           {isNum(pt.no2) && <span>NO2: {Number(pt.no2).toFixed(2)} µg/m³<br/></span>}
//                           {isNum(pt.co) && <span>CO: {Number(pt.co).toFixed(2)} mg/m³<br/></span>}
//                           {isNum(pt.so2) && <span>SO2: {Number(pt.so2).toFixed(2)} µg/m³<br/></span>}
//                           {isNum(pt.o3) && <span>O3: {Number(pt.o3).toFixed(2)} µg/m³<br/></span>}
//                           {isNum(pt.temp) && <span>Temp: {Number(pt.temp).toFixed(2)}°C<br/></span>}
//                           {isNum(pt.hum) && <span>Humidity: {Number(pt.hum).toFixed(2)}%</span>}
//                         </div>
//                       </Popup>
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
import { MapContainer, TileLayer, Marker, Popup, useMap, CircleMarker, ZoomControl } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Analytics } from "@vercel/analytics/react"
import L from 'leaflet';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import './App.css';
import logo from './logo.png';

const API = process.env.REACT_APP_API_URL || 'https://vayuwatch.onrender.com';
const REFRESH_MS = 20000; // every screen re-reads the database every 20 seconds

// Actual-value cards: unit, and the reading at which the gauge is full (top of CPCB's "Very Poor" band).
const POLLUTANT_META = {
  'PM2.5': { unit: 'µg/m³', max: 250 }, 'PM10': { unit: 'µg/m³', max: 430 },
  'NO2': { unit: 'µg/m³', max: 400 },   'SO2': { unit: 'µg/m³', max: 1600 },
  'OZONE': { unit: 'µg/m³', max: 748 }, 'NH3': { unit: 'µg/m³', max: 1800 },
  'CO': { unit: 'mg/m³', max: 34 },
};

const POLLUTANT_ORDER = ['PM2.5', 'PM10', 'NO2', 'SO2', 'CO', 'OZONE', 'NH3'];

// Export columns hold the ACTUAL measured values (r.raw), never the calculated index (only AQI itself is an index).
// kind 'int' = whole number (AQI);  'v2' = always exactly 2 decimals (11.3 -> 11.30).
const EXPORT_COLUMNS = [
  { csv: 'AQI', pdf: 'AQI', kind: 'int', get: r => r.AQI },
  { csv: 'PM2.5 (µg/m³)', pdf: 'PM2.5 µg/m³', kind: 'v2', get: r => r.raw?.['PM2.5'] },
  { csv: 'PM10 (µg/m³)', pdf: 'PM10 µg/m³', kind: 'v2', get: r => r.raw?.PM10 },
  { csv: 'NO2 (µg/m³)', pdf: 'NO2 µg/m³', kind: 'v2', get: r => r.raw?.NO2 },
  { csv: 'SO2 (µg/m³)', pdf: 'SO2 µg/m³', kind: 'v2', get: r => r.raw?.SO2 },
  { csv: 'CO (mg/m³)', pdf: 'CO mg/m³', kind: 'v2', get: r => r.raw?.CO },
  { csv: 'O3 (µg/m³)', pdf: 'O3 µg/m³', kind: 'v2', get: r => r.raw?.OZONE },
  { csv: 'NH3 (µg/m³)', pdf: 'NH3 µg/m³', kind: 'v2', get: r => r.raw?.NH3 },
  { csv: 'Temperature (°C)', pdf: 'Temp °C', kind: 'v2', get: r => r.TEMPERATURE },
  { csv: 'Humidity (%)', pdf: 'Hum %', kind: 'v2', get: r => r.HUMIDITY },
];

const isNum = (v) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));

// One cell of a measured-value column: exactly 2 decimals, or `empty` when there is no value.
const fmtValue = (col, row, empty) => {
  const v = col.get(row);
  if (!isNum(v)) return empty;
  return col.kind === 'int' ? String(Math.round(Number(v))) : Number(v).toFixed(2);
};

// Coordinates are NOT rounded to 2 decimals: every stored digit is kept, and short values are padded to
// at least 6 decimals so the column lines up (73.002893, 23.035800).
const fmtCoord = (v, empty) => {
  if (!isNum(v)) return empty;
  const n = Number(v);
  const decimals = (String(n).split('.')[1] || '').length;
  return decimals >= 6 ? String(n) : n.toFixed(6);
};

// ===================== Google Earth (KML / KMZ) =====================
// How long a moving sensor's recent readings stay on the map as dots (and what the quick KML/KMZ download contains).
const TRAIL_HOURS = 8;

// Same category limits as getNaqiStatus; `kml` colours are KML's aabbggrr format.
const NAQI_BANDS = [
  { max: 50, label: 'Good', kml: 'ff50b000' },
  { max: 100, label: 'Satisfactory', kml: 'ff50d092' },
  { max: 200, label: 'Moderate', kml: 'ff15ccfa' },
  { max: 300, label: 'Poor', kml: 'ff3c92fb' },
  { max: 400, label: 'Very Poor', kml: 'ff4444ef' },
  { max: Infinity, label: 'Severe', kml: 'ff39129f' },
];
const naqiBandIndex = (aqi) => { const i = NAQI_BANDS.findIndex(b => Number(aqi) <= b.max); return i < 0 ? NAQI_BANDS.length - 1 : i; };
const escXml = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const safeFileName = (s) => String(s || 'station').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '');

// [history key, label, unit]
const KML_PARAMS = [
  ['PM2.5', 'PM2.5', 'µg/m³'], ['PM10', 'PM10', 'µg/m³'], ['NO2', 'NO2', 'µg/m³'], ['SO2', 'SO2', 'µg/m³'],
  ['CO', 'CO', 'mg/m³'], ['OZONE', 'O3', 'µg/m³'], ['NH3', 'NH3', 'µg/m³'],
];

const hasGps = (r) => isNum(r.lat) && isNum(r.lon) && !(Number(r.lat) === 0 && Number(r.lon) === 0);

const kmlTime = (r) => {
  if (Number.isFinite(r.ts)) return new Date(r.ts).toISOString();
  if (r.timestamp) return `${String(r.timestamp).replace(' ', 'T')}+05:30`;   // history timestamps are IST
  return null;
};

// One Placemark per reading (coloured by NAQI category, with the time so Google Earth's time slider works)
// plus one line joining them in time order (the route). Returns null when no reading has a GPS position.
const buildKml = (stationName, rows, rangeText) => {
  const pts = rows.filter(hasGps);
  if (pts.length === 0) return null;
  const lonLat = (r) => `${Number(r.lon)},${Number(r.lat)},0`;      // KML order is longitude,latitude,altitude

  const styles = NAQI_BANDS.map((b, i) =>
    `<Style id="aqi${i}"><IconStyle><color>${b.kml}</color><scale>0.9</scale><Icon><href>https://maps.google.com/mapfiles/kml/shapes/placemark_circle.png</href></Icon></IconStyle><LabelStyle><scale>0</scale></LabelStyle></Style>`
  ).join('\n');

  const marks = pts.map((r) => {
    const aqi = isNum(r.AQI) ? Math.round(Number(r.AQI)) : null;
    const band = NAQI_BANDS[naqiBandIndex(aqi)];
    const when = kmlTime(r);
    const values = KML_PARAMS
      .map(([key, label, unit]) => ({ label, unit, v: r.raw ? r.raw[key] : undefined }))
      .filter(p => isNum(p.v));
    const rowsHtml = [
      `<tr><td>Time (IST)</td><td><b>${escXml(r.timestamp || r.time || '')}</b></td></tr>`,
      aqi !== null ? `<tr><td>AQI (NAQI)</td><td><b>${aqi}</b> ${escXml(band.label)}</td></tr>` : '',
      ...values.map(p => `<tr><td>${escXml(p.label)}</td><td>${Number(p.v).toFixed(2)} ${escXml(p.unit)}</td></tr>`),
      isNum(r.TEMPERATURE) ? `<tr><td>Temperature</td><td>${Number(r.TEMPERATURE).toFixed(2)} °C</td></tr>` : '',
      isNum(r.HUMIDITY) ? `<tr><td>Humidity</td><td>${Number(r.HUMIDITY).toFixed(2)} %</td></tr>` : '',
      `<tr><td>Position</td><td>${Number(r.lat)}, ${Number(r.lon)}</td></tr>`,
    ].filter(Boolean).join('');
    const data = [
      aqi !== null ? `<Data name="AQI"><value>${aqi}</value></Data><Data name="Category"><value>${escXml(band.label)}</value></Data>` : '',
      ...values.map(p => `<Data name="${escXml(p.label)} (${escXml(p.unit)})"><value>${Number(p.v).toFixed(2)}</value></Data>`),
      isNum(r.TEMPERATURE) ? `<Data name="Temperature (°C)"><value>${Number(r.TEMPERATURE).toFixed(2)}</value></Data>` : '',
      isNum(r.HUMIDITY) ? `<Data name="Humidity (%)"><value>${Number(r.HUMIDITY).toFixed(2)}</value></Data>` : '',
    ].join('');
    return `<Placemark><name>${escXml(`${r.time || r.timestamp || ''}${aqi !== null ? ` · AQI ${aqi}` : ''}`)}</name>`
      + `<styleUrl>#aqi${naqiBandIndex(aqi)}</styleUrl>${when ? `<TimeStamp><when>${when}</when></TimeStamp>` : ''}`
      + `<description><![CDATA[<table>${rowsHtml}</table>]]></description><ExtendedData>${data}</ExtendedData>`
      + `<Point><coordinates>${lonLat(r)}</coordinates></Point></Placemark>`;
  }).join('\n');

  const title = `VayuWatch ${stationName || 'sensor'} - ${rangeText}`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
<name>${escXml(title)}</name>
<description>${escXml(`${pts.length} readings. Point colour = Indian NAQI category (green = Good ... maroon = Severe). Values are actual measurements.`)}</description>
${styles}
<Style id="route"><LineStyle><color>fff6823b</color><width>3</width></LineStyle></Style>
<Folder><name>Route</name><Placemark><name>Route</name><styleUrl>#route</styleUrl><LineString><tessellate>1</tessellate><coordinates>${pts.map(lonLat).join(' ')}</coordinates></LineString></Placemark></Folder>
<Folder><name>Readings (${pts.length})</name>
${marks}
</Folder>
</Document>
</kml>`;
};

// ---- minimal ZIP writer: a KMZ is a zip file holding doc.kml (no extra library needed) ----
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
  return t;
})();
const crc32 = (bytes) => { let c = 0xFFFFFFFF; for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };

const deflateRaw = async (bytes) => {
  if (typeof CompressionStream === 'undefined') return null;      // very old browser: store uncompressed
  try {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch (e) { return null; }
};

const makeZip = async (files) => {
  const enc = new TextEncoder();
  const parts = []; const central = []; let offset = 0;
  const now = new Date();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  for (const f of files) {
    const name = enc.encode(f.name);
    const crc = crc32(f.data);
    const packed = await deflateRaw(f.data);
    const useDeflate = packed && packed.length < f.data.length;
    const body = useDeflate ? packed : f.data;
    const method = useDeflate ? 8 : 0;

    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, method, true);
    lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true); lh.setUint32(14, crc, true);
    lh.setUint32(18, body.length, true); lh.setUint32(22, f.data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
    parts.push(new Uint8Array(lh.buffer), name, body);

    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, method, true);
    ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true);
    ch.setUint32(20, body.length, true); ch.setUint32(24, f.data.length, true); ch.setUint16(28, name.length, true);
    ch.setUint16(30, 0, true); ch.setUint16(32, 0, true); ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, 0, true); ch.setUint32(42, offset, true);
    central.push(new Uint8Array(ch.buffer), name);
    offset += 30 + name.length + body.length;
  }
  const cdSize = central.reduce((n, c) => n + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/vnd.google-earth.kmz' });
};

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 3000);
};

// format: 'kml' | 'kmz'
const saveEarthFile = async (format, kmlText, baseName) => {
  if (format === 'kml') {
    downloadBlob(new Blob([kmlText], { type: 'application/vnd.google-earth.kml+xml' }), `${baseName}.kml`);
  } else {
    downloadBlob(await makeZip([{ name: 'doc.kml', data: new TextEncoder().encode(kmlText) }]), `${baseName}.kmz`);
  }
};

// Evenly pick at most `max` items (always keeps the first and last) - for the small sparklines/bars.
const thin = (arr, max) => {
  if (arr.length <= max) return arr;
  const step = (arr.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => arr[Math.round(i * step)]);
};

// Sparkline value: the actual reading when the server sends it, otherwise the index value.
const sparkValue = (r, name) => (r.raw && r.raw[name] !== undefined && r.raw[name] !== null) ? r.raw[name] : r[name];

// The trend chart plots EVERY reading on a real time axis. Where the sensor was offline for much longer
// than its normal reporting interval, a blank row is inserted so the line breaks instead of bridging the gap.
const withGaps = (rows) => {
  if (rows.length < 3) return rows;
  const diffs = [];
  for (let i = 1; i < rows.length; i++) { const d = rows[i].ts - rows[i - 1].ts; if (d > 0) diffs.push(d); }
  diffs.sort((a, b) => a - b);
  const median = diffs.length ? diffs[Math.floor(diffs.length / 2)] : 0;
  const gapMs = Math.max(10 * 60 * 1000, 3 * median);
  const out = [];
  rows.forEach((r, i) => {
    if (i > 0 && r.ts - rows[i - 1].ts > gapMs) out.push({ ts: rows[i - 1].ts + 1 });
    out.push(r);
  });
  return out;
};
const fmtAxisTime = (ts) => new Date(ts).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
// Text inside a map marker for an ACTUAL value: 156 / 45.3 / 0.85 (short enough to fit the marker).
const fmtMarkerValue = (v) => (v >= 100 ? String(Math.round(v)) : v >= 10 ? v.toFixed(1) : v.toFixed(2));
const paramLabel = (k) => (k === 'OZONE' ? 'O3' : k === 'AQI' ? 'NAQI' : k);
const fmtAxisDateTime = (ts) => new Date(ts).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
const todayIST = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });   // YYYY-MM-DD
const shiftDate = (ymd, days) => { const d = new Date(`${ymd}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
const fmtFullTime = (ts) => new Date(ts).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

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
  }, [position[0], position[1]]);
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
      const response = await fetch(`${API}/api/chat`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMessage, uid: stationUid, stationName: stationName })
      });
      const data = await response.json();
      if (data.status === "success") { setMessages(prev => [...prev, { text: data.reply, sender: "ai" }]); } 
      else { setMessages(prev => [...prev, { text: data.message || "Sorry, something went wrong.", sender: "ai" }]); }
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
            <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendMessage()} placeholder="Ask about this station..."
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

const Sparkline = ({ currentValue, color, data }) => {
  const series = data && data.length > 1 ? data : [{ val: currentValue }, { val: currentValue }];
  return (
    <div style={{ height: '40px', width: '100%', marginTop: '15px' }}>
      <ResponsiveContainer><LineChart data={series}><Line type="monotone" dataKey="val" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer>
    </div>
  );
};

const SATELLITE_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const SATELLITE_LABELS_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';

// Leaflet must be told when its container changes size (entering / leaving full screen), or it draws grey tiles.
const MapResizer = ({ trigger }) => {
  const map = useMap();
  useEffect(() => {
    const a = setTimeout(() => map.invalidateSize(), 60);
    const b = setTimeout(() => map.invalidateSize(), 350);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [trigger, map]);
  return null;
};

const MapUpdater = ({ lat, lon, bounds }) => {
  const map = useMap();
  useEffect(() => {
    if (bounds) map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    else if (Number.isFinite(lat) && Number.isFinite(lon)) map.setView([lat, lon], 15);
  }, [lat, lon, bounds, map]);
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
  const [errorMessage, setErrorMessage] = useState(null);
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
  // Custom date range for the trend chart (separate from the download dialog)
  const [customRange, setCustomRange] = useState(null);            // applied: { start, end } as YYYY-MM-DD (IST)
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [draftStart, setDraftStart] = useState(null);
  const [draftEnd, setDraftEnd] = useState(null);
  const [customPicking, setCustomPicking] = useState(null);        // 'start' | 'end' | null
  const [customMonth, setCustomMonth] = useState(new Date());
  const [trendMeta, setTrendMeta] = useState(null);                // { readings, bucketed, bucket_seconds } for custom ranges
  const [trendError, setTrendError] = useState(null);
  const [rangeStart, setRangeStart] = useState(null);
  const [rangeEnd, setRangeEnd] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [showEarthMenu, setShowEarthMenu] = useState(false);
  const [mapMaximized, setMapMaximized] = useState(false);   // small map on the Overview page in full screen
  const [baseLayer, setBaseLayer] = useState('map');          // Maps tab: 'map' | 'satellite'
  const [trailData, setTrailData] = useState([]);          // a moving sensor's last TRAIL_HOURS hours (for the map dots)

  useEffect(() => {
    if (isLightMode) document.body.classList.add('light-mode');
    else document.body.classList.remove('light-mode');
  }, [isLightMode]);

  // Station list (map markers, search, nearest-station): loaded once, then refreshed every 20s.
  // Render's free tier can take a while to wake up, so a failed first load simply retries.
  useEffect(() => {
    let cancelled = false;
    let firstLoadDone = false;
    const loadStations = () => {
      if (document.visibilityState === 'hidden' && firstLoadDone) return; // don't poll a background tab
      axios.get(`${API}/api/all-stations?t=${new Date().getTime()}`)
        .then(response => {
          if (cancelled) return;
          const sites = response.data?.data?.sites || [];
          if (response.data.status === "success" && sites.length > 0) {
            setMapStations(sites);
            if (!firstLoadDone) setSelectedUid(sites[0].uid);   // only choose a default once
            firstLoadDone = true;
            setErrorMessage(null);
          } else if (!firstLoadDone) {
            setErrorMessage("Connected to backend, but no station data was returned.");
          }
          setLoadingMap(false);
        }).catch((error) => {
          if (cancelled || firstLoadDone) return;               // keep showing old data if a refresh fails
          setErrorMessage(error.response?.data?.message || `Backend Error (${error.message}). Retrying...`);
          setLoadingMap(false);
        });
    };
    loadStations();
    const timer = setInterval(loadStations, REFRESH_MS);
    return () => { cancelled = true; clearInterval(timer); };
  }, []);

  // Latest reading + available dates for the selected station
  useEffect(() => {
    if (!selectedUid) return;
    let cancelled = false;
    setStationDetails(null);
    setHistoryData([]);

    const fetchStationData = (isInitialLoad = false) => {
      if (isInitialLoad) setLoadingDetails(true);
      axios.get(`${API}/api/station/${selectedUid}`)
        .then(res => { if (!cancelled && res.data.status === "success") setStationDetails(res.data.data); })
        .catch(() => {})
        .finally(() => { if (!cancelled && isInitialLoad) setLoadingDetails(false); });

      axios.get(`${API}/api/station/${selectedUid}/available-dates`)
        .then(res => { if (!cancelled && res.data.status === "success") setAvailableDates(res.data.available_dates); })
        .catch(() => {});
    };

    fetchStationData(true);
    const refreshTimer = setInterval(() => fetchStationData(false), REFRESH_MS);
    return () => { cancelled = true; clearInterval(refreshTimer); };
  }, [selectedUid]);

  // Chart history: re-fetched when the station OR the range (6h / 12h / 24h / custom dates) changes.
  // 6h/12h/24h: every reading of the last N hours. Custom: every reading between the two dates (the server
  // averages them into ~4000 points only when a range holds more than 5000 readings).
  useEffect(() => {
    if (!selectedUid) return;
    if (timeRange === 'custom' && !customRange) return;
    let cancelled = false;
    const isCustom = timeRange === 'custom';
    const url = isCustom
      ? `${API}/api/station/${selectedUid}/history?start=${customRange.start}&end=${customRange.end}&trend=1`
      : `${API}/api/station/${selectedUid}/history?hours=${timeRange}`;
    const loadHistory = () => {
      axios.get(url)
        .then(res => {
          if (cancelled || res.data.status !== "success") return;
          setHistoryData(res.data.data); setTrendMeta(res.data.meta || null); setTrendError(null);
        })
        .catch(err => { if (!cancelled && isCustom) setTrendError(err.response?.data?.message || "Could not load this date range."); });
    };
    loadHistory();
    // A past range never changes, so only poll when the range still includes today (or is a "last N hours" view).
    const live = !isCustom || customRange.end >= todayIST();
    const t = live ? setInterval(loadHistory, REFRESH_MS) : null;
    return () => { cancelled = true; if (t) clearInterval(t); };
  }, [selectedUid, timeRange, customRange]);

  // Full-screen map: Esc closes it, and the page behind it does not scroll.
  useEffect(() => {
    if (!mapMaximized) return;
    const onKey = (e) => { if (e.key === 'Escape') setMapMaximized(false); };
    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = previousOverflow; };
  }, [mapMaximized]);

  // Moving sensor (your car device): load its last TRAIL_HOURS hours for the dots on the map, independent of the chart range.
  useEffect(() => {
    setTrailData([]);
    if (!selectedUid || !(Number(selectedUid) >= 90000)) {
      setExportFormat(f => (f === 'kml' || f === 'kmz') ? 'csv' : f);   // KML/KMZ are only offered for moving sensors
      setShowEarthMenu(false);
      return;
    }
    let cancelled = false;
    const loadTrail = () => {
      axios.get(`${API}/api/station/${selectedUid}/history?hours=${TRAIL_HOURS}`)
        .then(res => { if (!cancelled && res.data.status === "success") setTrailData(res.data.data); })
        .catch(() => {});
    };
    loadTrail();
    const t = setInterval(loadTrail, REFRESH_MS);
    return () => { cancelled = true; clearInterval(t); };
  }, [selectedUid]);

  const handleExecuteDownload = async () => {
    if (!rangeStart || !rangeEnd) {
      alert("Please select both a start and end date.");
      return;
    }
    
    setIsDownloading(true);
    
    try {
      const res = await axios.get(`${API}/api/station/${selectedUid}/history?start=${rangeStart}&end=${rangeEnd}`);
      const exportData = res.data.data;

      if (!exportData || exportData.length === 0) {
        alert("No data available for the selected dates.");
        setIsDownloading(false);
        return;
      }

      // Columns with no data at all (e.g. NO2 for a sensor that has none) are left out.
      const columns = EXPORT_COLUMNS.filter(c => exportData.some(row => c.get(row) !== undefined && c.get(row) !== null));
      const timeOf = (row) => row.timestamp || row.time;
      // A row's own logged position (moving / GPS sensors); stations that do not log one (CPCB) use their fixed location.
      const latOf = (row) => (isNum(row.lat) ? row.lat : mapLat);
      const lonOf = (row) => (isNum(row.lon) ? row.lon : mapLon);
      const fileBase = `VayuWatch_${stationName?.replace(/\s+/g, '_')}_${rangeStart}_to_${rangeEnd}`;

      if (exportFormat === 'kml' || exportFormat === 'kmz') {
        const kml = buildKml(stationName, exportData, `${rangeStart} to ${rangeEnd}`);
        if (!kml) {
          alert("None of the readings in these dates has a GPS position, so there is nothing to plot.");
          setIsDownloading(false);
          return;
        }
        await saveEarthFile(exportFormat, kml, fileBase);

      } else if (exportFormat === 'csv') {
        const headers = ['Date & Time (IST)', 'Latitude', 'Longitude', ...columns.map(c => c.csv)];
        const csvRows = exportData.map(row => [
          timeOf(row), fmtCoord(latOf(row), 'NA'), fmtCoord(lonOf(row), 'NA'),
          ...columns.map(c => fmtValue(c, row, 'NA')),
        ].join(','));
        const csvContent = '\uFEFF' + [headers.join(','), ...csvRows].join('\n');   // BOM so Excel reads µ and ° correctly
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${fileBase}.csv`);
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
        doc.setFontSize(9);
        doc.text("Values are actual measurements to 2 decimals (pollutants in ug/m3, CO in mg/m3); AQI is the calculated Indian NAQI. Latitude/Longitude in decimal degrees.", 14, 43);

        const tableRows = exportData.map(row => [
          timeOf(row), fmtCoord(latOf(row), "-"), fmtCoord(lonOf(row), "-"),
          ...columns.map(c => fmtValue(c, row, "-")),
        ]);

        autoTable(doc, {
          head: [['Date & Time (IST)', 'Latitude', 'Longitude', ...columns.map(c => c.pdf)]], body: tableRows, startY: 48, theme: 'striped',
          styles: { fontSize: 7, halign: 'center', cellPadding: 1.5 },
          headStyles: { fillColor: [59, 130, 246], textColor: 255 },
          columnStyles: { 0: { cellWidth: 30 }, 1: { cellWidth: 21 }, 2: { cellWidth: 21 } }
        });

        doc.save(`${fileBase}.pdf`);
      }

      setShowExportModal(false);
      setRangeStart(null);
      setRangeEnd(null);
      
    } catch (error) {
      alert("Failed to fetch data for export.");
    }
    
    setIsDownloading(false);
  };

  // Calendar cells for a month. Days that have data for this station are green.
  const buildCalendarCells = (month, startVal, endVal, onPickDate) => {
    const year = month.getFullYear();
    const m = month.getMonth();
    const firstDayIndex = new Date(year, m, 1).getDay();
    const totalDays = new Date(year, m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayIndex; i++) {
      cells.push(<div key={`empty-${i}`} className="calendar-day-cell" style={{visibility: 'hidden'}} />);
    }
    for (let day = 1; day <= totalDays; day++) {
      const dateString = `${year}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const hasData = availableDates.includes(dateString);
      const isSelected = startVal === dateString || endVal === dateString;
      cells.push(
        <button
          key={day}
          className={`calendar-day-cell ${hasData ? 'calendar-day-has-data' : ''} ${isSelected ? 'calendar-day-selected' : ''}`}
          onClick={() => onPickDate(dateString)}
        >
          {day}
        </button>
      );
    }
    return cells;
  };

  const renderModalCalendar = () => buildCalendarCells(calendarMonth, rangeStart, rangeEnd, (dateString) => {
    if (pickingDate === 'start') {
      setRangeStart(dateString); setPickingDate(null);
    } else if (pickingDate === 'end') {
      if (rangeStart && new Date(dateString) < new Date(rangeStart)) {
        alert("End date cannot be before start date!");
      } else {
        setRangeEnd(dateString); setPickingDate(null);
      }
    }
  });

  const renderCustomCalendar = () => buildCalendarCells(customMonth, draftStart, draftEnd, (dateString) => {
    if (customPicking === 'start') {
      setDraftStart(dateString);
      if (draftEnd && dateString > draftEnd) setDraftEnd(null);      // the old end date no longer fits
      setCustomPicking(null);
    } else if (customPicking === 'end') {
      if (draftStart && dateString < draftStart) {
        alert("End date cannot be before start date!");
      } else {
        setDraftEnd(dateString); setCustomPicking(null);
      }
    }
  });

  const openCustomRange = () => {
    if (customRange) {
      setDraftStart(customRange.start); setDraftEnd(customRange.end);
      setCustomMonth(new Date(`${customRange.end}T00:00:00`));
    } else {
      // suggest the 7 days ending with this station's newest day of data
      const last = availableDates.length ? availableDates[availableDates.length - 1] : todayIST();
      const first = availableDates.length ? availableDates[0] : shiftDate(last, -6);
      const suggestedStart = shiftDate(last, -6) < first ? first : shiftDate(last, -6);
      setDraftStart(suggestedStart); setDraftEnd(last);
      setCustomMonth(new Date(`${last}T00:00:00`));
    }
    setCustomPicking(null);
    setShowCustomModal(true);
  };

  const applyCustomRange = () => {
    if (!draftStart || !draftEnd) return;
    setTrendError(null); setTrendMeta(null);
    setCustomRange({ start: draftStart, end: draftEnd });
    setTimeRange('custom');
    setShowCustomModal(false); setCustomPicking(null);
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
          if (!Number.isFinite(station.lat) || !Number.isFinite(station.lon)) return;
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

  if (errorMessage) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', padding: '20px', textAlign: 'center', color: 'var(--text-main)' }}>
        <div style={{ fontSize: '48px', marginBottom: '15px' }}>⚠️</div>
        <h2 style={{ color: '#ef4444', marginBottom: '10px' }}>Server Connection Failed</h2>
        <p style={{ color: 'var(--text-muted)', maxWidth: '500px', marginBottom: '20px', lineHeight: '1.5' }}>{errorMessage}</p>
        <button 
          onClick={() => window.location.reload()} 
          style={{ padding: '10px 24px', backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
        >
          Retry Connection
        </button>
      </div>
    );
  }
  
  if (mapStations.length === 0) return <div style={{ padding: '50px', color: 'white' }}>Waiting for data...</div>;

  const selectedMapData = mapStations.find(site => site.uid === selectedUid) || mapStations[0];
  const latestLoggedPoint = [...historyData].reverse().find(r => Number.isFinite(r.lat) && Number.isFinite(r.lon));
  // The backend already returns the latest logged lat/lon (or the station's fixed coordinates).
  const mapLat = [stationDetails?.lat, selectedMapData.lat, latestLoggedPoint?.lat].find(Number.isFinite);
  const mapLon = [stationDetails?.lon, selectedMapData.lon, latestLoggedPoint?.lon].find(Number.isFinite);
  const hasCoords = Number.isFinite(mapLat) && Number.isFinite(mapLon);
  const pollutants = stationDetails?.pollutants || {};
  const aqi = stationDetails?.current_aqi || selectedMapData.current_aqi;
  const stationName = stationDetails?.site_id || selectedMapData.site_id;
  const labelFor = (site) => (site.uid === selectedUid && stationDetails?.site_id) ? stationDetails.site_id : site.site_id;
  const searchOptions = mapStations.filter(site => !(/^\d+$/.test(String(site.site_id)) && !Number.isFinite(site.lat))).map(site => ({ value: site.uid, label: labelFor(site), search: `${labelFor(site)} ${site.search || ''}` }));
  const selectedOption = searchOptions.find(o => o.value === selectedUid) || null;
  const stationTimestamp = stationDetails?.last_update || "Fetching..."; 
  const colors = ['#a855f7', '#3b82f6', '#14b8a6', '#f43f5e', '#f59e0b', '#ec4899', '#84cc16'];

  const activePollutantEntries = Object.entries(pollutants).filter(
    ([_, val]) => val !== null && val !== undefined && val !== "NA"
  );
  // Non-pollutant readings from the sensor (temperature, humidity) are shown as their own cards
  const READING_META = { TEMPERATURE: { unit: '°C', max: 50 }, HUMIDITY: { unit: '%', max: 100 } };
  const readingEntries = Object.entries(stationDetails?.readings || {}).filter(
    ([_, val]) => val !== null && val !== undefined && val !== "NA"
  );
  // Pollutant cards show the ACTUAL measured value (stationDetails.raw_values); the index (iAQI) is only
  // a fallback if the server did not send raw values.
  const rawValues = stationDetails?.raw_values || {};
  const breakdownEntries = [
    ...activePollutantEntries.map(([k, iaqi]) => [k, (k in rawValues) ? rawValues[k] : iaqi]),
    ...readingEntries,
  ];
  const allValues = { ...pollutants, ...(stationDetails?.readings || {}) };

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
  if (historyData.length === 0 && stationDetails && timeRange !== 'custom') {
      const singlePoint = { time: 'Now', ts: Date.now(), AQI: aqi, raw: stationDetails?.raw_values || {} };
      Object.keys(pollutants).forEach(k => { singlePoint[k] = pollutants[k] === "NA" ? 0 : pollutants[k]; });
      comprehensiveData = [singlePoint];
  }

  const filteredHistoryData = comprehensiveData;
  // The trend chart plots the ACTUAL measured values (r.raw), not the calculated index.
  const lineData = withGaps(comprehensiveData.filter(r => Number.isFinite(r.ts)).map(r => {
    const base = (r.raw && Object.keys(r.raw).length) ? r.raw : r;
    const row = { ts: r.ts, ...base };
    Object.keys(READING_META).forEach(k => { if (r[k] !== undefined && r[k] !== null) row[k] = r[k]; });   // temperature, humidity
    return row;
  }));
  // Every parameter that has data in this window gets a line. A pollutant that is 0 in every row means
  // "not measured" (e.g. gases on a PM-only sensor) and is skipped.
  // Ranges longer than about a day need the date on the time axis, not just the clock time.
  const trendSpanMs = lineData.length > 1 ? lineData[lineData.length - 1].ts - lineData[0].ts : 0;
  const axisFmt = trendSpanMs > 30 * 3600 * 1000 ? fmtAxisDateTime : fmtAxisTime;
  const trendKeys = [...POLLUTANT_ORDER, ...Object.keys(READING_META)].filter(k =>
    lineData.some(r => r[k] !== undefined && r[k] !== null && ((k in READING_META) || r[k] !== 0)));
  const hasReadingLines = trendKeys.some(k => k in READING_META);
  const trendLabel = (k) => k === 'OZONE' ? 'O3' : k === 'TEMPERATURE' ? 'Temperature' : k === 'HUMIDITY' ? 'Humidity' : k;
  const trendColor = (k, i) => k === 'TEMPERATURE' ? '#f97316' : k === 'HUMIDITY' ? '#06b6d4' : colors[i % colors.length];

  let specificChartTitle = activeChart;
  let specificChartValue = aqi;
  let isAqiChart = activeChart === 'AQI';
  if (!isAqiChart && allValues[activeChart] !== undefined && allValues[activeChart] !== null) specificChartValue = allValues[activeChart] === "NA" ? 0 : allValues[activeChart];
  const activeReadingMeta = READING_META[activeChart];

  const specificBarHistory = thin(filteredHistoryData, 72).map(item => ({ time: item.time, value: Number(item[activeChart] || 0) }));

  const activeAlerts = activePollutantEntries
    .map(([name, value]) => {
      const standardLimit = 100; const ratio = value / standardLimit; 
      let severityLabel = "Warning"; let severityColor = "#fb923c"; 
      if (ratio > 2.0) { severityLabel = "Critical"; severityColor = "#ef4444"; }
      if (ratio > 3.0) { severityLabel = "Hazardous"; severityColor = "#9f1239"; }
      return { name, value, limit: standardLimit, unit: "Index Score", isViolating: value > standardLimit, severityColor, severityLabel };
    }).filter(p => p && p.isViolating).sort((a, b) => (b.value) - (a.value)); 

  // Wider "pill" marker for actual values (e.g. 45.3), coloured by that parameter's category.
  const createValueIcon = (text, bgColor, textColor) => {
    return L.divIcon({
      className: 'custom-div-icon',
      html: `<div style="background-color: ${bgColor}; color: ${textColor}; width: 44px; height: 26px; box-sizing: border-box; border-radius: 13px; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; white-space: nowrap; border: 2px solid rgba(255,255,255,0.2); box-shadow: 0 2px 5px rgba(0,0,0,0.5);">${text}</div>`,
      iconSize: [44, 26], iconAnchor: [22, 13], popupAnchor: [0, -13]
    });
  };

  const smallMapLine = mapParameter === 'AQI'
    ? `NAQI: ${aqi}`
    : (isNum(rawValues[mapParameter]) ? `${paramLabel(mapParameter)}: ${Number(rawValues[mapParameter]).toFixed(2)} ${(POLLUTANT_META[mapParameter] || {}).unit || ''}`.trim() : null);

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

  const currentTimestamp = new Date().getTime();
  
  const isCustomSelected = Number(selectedUid) >= 90000;

  // Readings with a real GPS position from the last TRAIL_HOURS hours: the dots on the map AND the quick KML/KMZ download.
  const trailRows = trailData.filter(log => {
    if (!hasGps(log)) return false;
    const t = Number.isFinite(log.ts) ? log.ts : new Date(log.timestamp).getTime();
    return (currentTimestamp - t) <= TRAIL_HOURS * 60 * 60 * 1000;
  });

  const customTrailPoints = trailRows
    .map(log => ({
      lat: log.lat,
      lon: log.lon,
      aqi: log.AQI,
      time: log.time,
      pm25: log.raw ? log.raw['PM2.5'] : undefined,     // ACTUAL measured values
      pm10: log.raw ? log.raw['PM10'] : undefined,
      no2: log.raw ? log.raw['NO2'] : undefined,
      co: log.raw ? log.raw['CO'] : undefined,
      so2: log.raw ? log.raw['SO2'] : undefined,
      o3: log.raw ? log.raw['OZONE'] : undefined,
      temp: log['TEMPERATURE'],
      hum: log['HUMIDITY']
    }));

  const quickEarthExport = async (format) => {
    setShowEarthMenu(false);
    const kml = buildKml(stationName, trailRows, `last ${TRAIL_HOURS} hours`);
    if (!kml) { alert(`No readings with a GPS position in the last ${TRAIL_HOURS} hours.`); return; }
    const stamp = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).replace(' ', '_').replace(/:/g, '').slice(0, 15);
    await saveEarthFile(format, kml, `VayuWatch_${safeFileName(stationName)}_last${TRAIL_HOURS}h_${stamp}`);
  };

  // "Other dates...": open the download dialog on KMZ with today already selected
  const openEarthDialog = () => {
    setShowEarthMenu(false);
    const day = todayIST();
    setExportFormat('kmz'); setRangeStart(day); setRangeEnd(day); setPickingDate(null);
    setShowExportModal(true);
  };

  const earthItem = { display: 'block', width: '100%', textAlign: 'left', background: 'transparent', color: 'var(--text-main)', border: 'none', padding: '9px 14px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap' };

  // `up` opens the menu upwards (for buttons placed at the bottom of a map)
  const renderEarthMenu = (position, up) => !isCustomSelected ? null : (
    <div style={{ position: 'absolute', zIndex: 9999, display: 'flex', flexDirection: up ? 'column-reverse' : 'column', gap: '6px', ...position }}>
      <button
        onClick={() => setShowEarthMenu(v => !v)}
        title="Download this sensor's readings for Google Earth"
        style={{ backgroundColor: 'var(--bg-panel)', color: 'var(--text-main)', border: '2px solid var(--accent)', padding: '6px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}
      >🌍 Google Earth ▾</button>
      {showEarthMenu && (
        <div style={{ backgroundColor: 'var(--bg-panel)', border: '1px solid var(--border-hover)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 4px 15px rgba(0,0,0,0.5)' }}>
          <button style={earthItem} onClick={() => quickEarthExport('kmz')}>⬇️ KMZ · last {TRAIL_HOURS} hours</button>
          <button style={earthItem} onClick={() => quickEarthExport('kml')}>⬇️ KML · last {TRAIL_HOURS} hours</button>
          <button style={earthItem} onClick={openEarthDialog}>📅 Other dates…</button>
        </div>
      )}
    </div>
  );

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
                {isCustomSelected && (
                  <>
                    <button className={`format-btn ${exportFormat === 'kmz' ? 'active' : ''}`} onClick={() => setExportFormat('kmz')}>🌍 KMZ</button>
                    <button className={`format-btn ${exportFormat === 'kml' ? 'active' : ''}`} onClick={() => setExportFormat('kml')}>🌍 KML</button>
                  </>
                )}
              </div>
              {isCustomSelected && (exportFormat === 'kmz' || exportFormat === 'kml') && (
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px' }}>
                  For Google Earth: one point per reading (coloured by air-quality category, with its time) plus the route line. Readings without a GPS position are skipped.
                </div>
              )}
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

              {/* CALENDAR POPOVER */}
              {pickingDate && (
                <div className="modal-calendar-popover">
                  <div className="calendar-header">
                    <button onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))}>◀</button>
                    <span>{calendarMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
                    <button onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))}>▶</button>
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

      {showCustomModal && (
        <div className="export-modal-overlay">
          <div className="export-modal">
            <div className="export-modal-header">
              <h3>📅 Custom Trend Range</h3>
            </div>
            <div className="export-modal-section" style={{position: 'relative'}}>
              <label>Select Date Range</label>
              <div className="export-date-row">
                <button
                  className="date-picker-btn"
                  style={{borderColor: customPicking === 'start' ? 'var(--accent)' : 'var(--border-hover)'}}
                  onClick={() => setCustomPicking(customPicking === 'start' ? null : 'start')}
                >
                  <span>Start Date</span>
                  {draftStart || 'YYYY-MM-DD'}
                </button>
                <button
                  className="date-picker-btn"
                  style={{borderColor: customPicking === 'end' ? 'var(--accent)' : 'var(--border-hover)'}}
                  onClick={() => setCustomPicking(customPicking === 'end' ? null : 'end')}
                >
                  <span>End Date</span>
                  {draftEnd || 'YYYY-MM-DD'}
                </button>
              </div>
              {customPicking && (
                <div className="modal-calendar-popover">
                  <div className="calendar-header">
                    <button onClick={() => setCustomMonth(new Date(customMonth.getFullYear(), customMonth.getMonth() - 1, 1))}>◀</button>
                    <span>{customMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
                    <button onClick={() => setCustomMonth(new Date(customMonth.getFullYear(), customMonth.getMonth() + 1, 1))}>▶</button>
                  </div>
                  <div className="calendar-days-grid">
                    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (<div key={d} className="calendar-day-label">{d}</div>))}
                    {renderCustomCalendar()}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '10px', textAlign: 'center' }}>
                    Select <b>{customPicking === 'start' ? 'Start Date' : 'End Date'}</b> (green days have data)
                  </div>
                </div>
              )}
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>The trend shows every reading from the start of the first day to the end of the last day (IST). Up to one year.</div>
            </div>
            <div className="export-actions">
              <button className="btn-cancel" onClick={() => { setShowCustomModal(false); setCustomPicking(null); }}>Cancel</button>
              <button className="btn-download" onClick={applyCustomRange} disabled={!draftStart || !draftEnd}>Show Trend</button>
            </div>
          </div>
        </div>
      )}

      <div className="sidebar"><div style={{ cursor: 'pointer', transition: 'transform 0.2s' }}><img src={logo} alt="VayuWatch Logo" style={{ width: '46px', height: '46px' }} /></div></div>
      <div className="main-content">
        <header className="header">
          <div className="header-left">
            <div className="header-title">
              <div className="header-logo-mobile"><img src={logo} alt="VayuWatch Logo" style={{ width: '40px', height: '40px' }} /></div>
              <div className="header-text-block"><span style={{ fontSize: '24px', letterSpacing: '-0.5px' }}>VayuWatch</span><span className="header-subtitle">Indian Air Quality Monitor</span></div>
            </div>
            <div className="search-wrapper">
              <div className="search-container">
                <Select components={{ DropdownIndicator }} options={searchOptions} value={selectedOption} filterOption={(opt, input) => (opt.data.search || opt.label).toLowerCase().includes(input.toLowerCase())}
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
                    <h3 style={{ margin: 0 }}>Comprehensive Pollutant Trend <span style={{ fontSize: '12px', fontWeight: 400, color: 'var(--text-muted)' }}>({trendMeta && trendMeta.bucketed ? `${trendMeta.readings} readings, averaged into ${historyData.length} points` : `${historyData.length} readings`})</span></h3>
                    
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
                        <button
                          onClick={openCustomRange}
                          title="Choose your own dates"
                          style={{
                            background: timeRange === 'custom' ? 'var(--accent)' : 'transparent',
                            color: timeRange === 'custom' ? '#fff' : 'var(--text-muted)',
                            border: 'none', padding: '4px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer'
                          }}
                        >
                          📅 Custom
                        </button>
                      </div>
                    </div>
                  </div>

                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '-5px 0 10px' }}>{hasReadingLines ? 'Actual measured values. Pollutants in µg/m³ (CO in mg/m³) on the left axis; temperature (°C) and humidity (%) on the right axis.' : 'Actual measured values in µg/m³ (CO in mg/m³)'}</div>
                  {timeRange === 'custom' && customRange && (
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '0 0 10px' }}>
                      📅 Showing {customRange.start} to {customRange.end} (IST).
                      {trendMeta && trendMeta.bucketed ? ` Long range: readings are averaged over about ${Math.max(1, Math.round(trendMeta.bucket_seconds / 60))}-minute periods so the chart stays readable.` : ''}
                    </div>
                  )}
                  {timeRange === 'custom' && trendError && (
                    <div style={{ fontSize: '13px', color: '#ef4444', margin: '0 0 10px' }}>{trendError}</div>
                  )}
                  {timeRange === 'custom' && !trendError && customRange && historyData.length === 0 && (
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 10px' }}>No readings for this station between these dates. Days with data are green in the date picker.</div>
                  )}
                  <div style={{ height: '300px', width: '100%' }}>
                    <ResponsiveContainer>
                      <LineChart data={lineData} margin={{ top: 10, right: hasReadingLines ? 0 : 20, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                        <XAxis dataKey="ts" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={axisFmt} minTickGap={50} stroke={axisColor} tick={{fontSize: 12}} />
                        <YAxis yAxisId="left" stroke={axisColor} tick={{fontSize: 12}} />
                        {hasReadingLines && <YAxis yAxisId="right" orientation="right" stroke={axisColor} tick={{fontSize: 12}} />}
                        <Tooltip labelFormatter={fmtFullTime} formatter={(v, n, e) => [`${v} ${((READING_META[e?.dataKey] || POLLUTANT_META[e?.dataKey]) || {}).unit || ''}`.trim(), n]} contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText }} />
                        <Legend wrapperStyle={{ paddingTop: '15px' }} />
                        
                        {trendKeys.map((key, index) => (
                          <Line key={key} type="monotone" dataKey={key} name={trendLabel(key)} yAxisId={key in READING_META ? 'right' : 'left'} strokeDasharray={key in READING_META ? '6 4' : undefined} stroke={trendColor(key, index)} strokeWidth={lineData.length > 200 ? 2 : 3} dot={lineData.length > 80 ? false : {r: 3, fill: 'var(--bg-main)', strokeWidth: 2}} isAnimationActive={false} connectNulls={false} />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="panel">
                  <h3>Current Pollutants Breakdown</h3>
                  <div className="pollutant-grid">
                    {breakdownEntries.length > 0 ? breakdownEntries.map(([name, rawValue], index) => {
                      const color = colors[index % colors.length];
                      const gaugeValue = typeof rawValue === 'number' ? rawValue : parseFloat(rawValue) || 0;
                      const readingMeta = READING_META[name] || ((name in rawValues) ? POLLUTANT_META[name] : null);
                      return (
                        <div className={`kpi-card interactive-card ${activeChart === name ? 'active-card' : ''}`} key={name} onClick={() => setActiveChart(name)}>
                          <div className="kpi-header"><h4 style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 15px 0' }}>{name === 'OZONE' ? 'O3' : name}</h4></div>
                          <div className="kpi-top-row"><div className="kpi-text"><h2>{rawValue} <span className="kpi-unit">{readingMeta ? readingMeta.unit : 'iAQI'}</span></h2></div><HalfGauge value={gaugeValue} max={readingMeta ? readingMeta.max : 500} color={color} /></div>
                          <Sparkline currentValue={gaugeValue} color={color} data={thin(filteredHistoryData, 60).map(r => ({ val: Number(sparkValue(r, name)) || 0 }))} />
                        </div>
                      );
                    }) : (
                      <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', padding: '10px' }}>No active pollutants detected.</div>
                    )}
                  </div>
                </div>
              </div>

              <div className="right-column">
                <div className="panel" style={{ padding: '10px' }}>
                  <div style={mapMaximized
                    ? { position: 'fixed', top: 0, right: 0, bottom: 0, left: 0, width: '100%', height: '100%', zIndex: 10000, borderRadius: 0, overflow: 'hidden', backgroundColor: 'var(--bg-main)' }
                    : { height: '350px', width: '100%', borderRadius: '12px', overflow: 'hidden', position: 'relative' }}>
                    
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
                      <option value="NH3">Show: NH3</option>
                    </select>
                    {renderEarthMenu({ left: '10px', top: '10px' }, false)}
                    <button
                      onClick={() => setMapMaximized(v => !v)}
                      title={mapMaximized ? 'Exit full screen (Esc)' : 'Open map full screen'}
                      aria-label={mapMaximized ? 'Exit full screen' : 'Open map full screen'}
                      style={{
                        position: 'absolute', top: '48px', right: '10px', zIndex: 9999, height: '38px', minWidth: '38px',
                        padding: mapMaximized ? '0 12px' : '0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                        backgroundColor: 'var(--bg-panel)', color: 'var(--text-main)', border: '2px solid var(--accent)', borderRadius: '8px',
                        fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 4px 10px rgba(0,0,0,0.5)', touchAction: 'manipulation'
                      }}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        {mapMaximized ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
                      </svg>
                      {mapMaximized && <span>Exit</span>}
                    </button>

                    {!hasCoords ? (
                      <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '20px', color: 'var(--text-muted)', backgroundColor: 'var(--bg-main)' }}>
                        Location not available for this station yet.
                      </div>
                    ) : (
                    <MapContainer key={selectedUid} center={[mapLat, mapLon]} zoom={15} style={{ height: '100%', width: '100%' }} zoomControl={false} preferCanvas={true}>
                      <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution="&copy; Esri" />
                      <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}" />
                      <MapUpdater lat={mapLat} lon={mapLon} bounds={mapBounds} />
                      <MapResizer trigger={mapMaximized} />
                      {mapMaximized && <ZoomControl position="bottomright" />}
                      
                      <AutoPopupMarker position={[mapLat, mapLon]}><strong>{stationName}</strong>{smallMapLine && (<><br/>{smallMapLine}</>)}</AutoPopupMarker>
                      
                      {isCustomSelected && thin(customTrailPoints, 1500).map((pt, idx) => {
                        const ptStatus = getNaqiStatus(pt.aqi);
                        return (
                          <CircleMarker key={idx} center={[pt.lat, pt.lon]} radius={5} pathOptions={{ color: '#fff', fillColor: ptStatus.bg, fillOpacity: 1, weight: 1.5 }}>
                            <Popup>
                              <div>
                                <strong>Recorded: {pt.time}</strong><br/>
                                <div style={{ borderBottom: '1px solid #ccc', margin: '5px 0' }}></div>
                                AQI: <b>{pt.aqi}</b> ({ptStatus.label})<br/>
                                {isNum(pt.pm25) && <span>PM2.5: {Number(pt.pm25).toFixed(2)} µg/m³<br/></span>}
                                {isNum(pt.pm10) && <span>PM10: {Number(pt.pm10).toFixed(2)} µg/m³<br/></span>}
                                {isNum(pt.no2) && <span>NO2: {Number(pt.no2).toFixed(2)} µg/m³<br/></span>}
                                {isNum(pt.co) && <span>CO: {Number(pt.co).toFixed(2)} mg/m³<br/></span>}
                                {isNum(pt.so2) && <span>SO2: {Number(pt.so2).toFixed(2)} µg/m³<br/></span>}
                                {isNum(pt.o3) && <span>O3: {Number(pt.o3).toFixed(2)} µg/m³<br/></span>}
                                {isNum(pt.temp) && <span>Temp: {Number(pt.temp).toFixed(2)}°C<br/></span>}
                                {isNum(pt.hum) && <span>Humidity: {Number(pt.hum).toFixed(2)}%</span>}
                              </div>
                            </Popup>
                          </CircleMarker>
                        );
                      })}

                      {userLocation && <AutoPopupMarker position={[userLocation.lat, userLocation.lon]} icon={userLocationIcon}><strong>You are here!</strong></AutoPopupMarker>}
                    </MapContainer>
                    )}
                  </div>
                </div>

                <div className="panel">
                  <h3><span>{specificChartTitle} Trend ({timeRange === 'custom' && customRange ? `${customRange.start} to ${customRange.end}` : `${timeRange}h`})</span><span style={{color: activeReadingMeta ? 'var(--text-main)' : getNaqiStatus(specificChartValue).bg, fontSize: '14px', float: 'right'}}>{specificChartValue} {activeReadingMeta ? activeReadingMeta.unit : (isAqiChart ? '' : 'Index')}</span></h3>
                  <div style={{ height: '180px', width: '100%', marginTop: '15px' }}>
                    <ResponsiveContainer>
                      <BarChart data={specificBarHistory} margin={{ top: 5, right: 0, left: -30, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                        <XAxis dataKey="time" stroke={axisColor} tick={{fontSize: 10}} minTickGap={15} />
                        <YAxis stroke={axisColor} tick={{fontSize: 10}} />
                        <Tooltip cursor={{fill: 'var(--bg-panel)'}} contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText, fontSize: '12px' }} />
                        <Bar dataKey="value" radius={[2, 2, 0, 0]}>
                          {specificBarHistory.map((entry, index) => (<Cell key={`cell-${index}`} fill={activeReadingMeta ? '#3b82f6' : getNaqiStatus(entry.value).bg} />))}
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
                <option value="NH3">Show Parameter: Ammonia (NH3)</option>
              </select>
              {renderEarthMenu({ left: '20px', bottom: '30px' }, true)}

              <div style={{ position: 'absolute', top: '72px', right: '20px', zIndex: 9999, display: 'flex', borderRadius: '8px', overflow: 'hidden', border: '2px solid var(--accent)', boxShadow: '0 4px 15px rgba(0,0,0,0.5)' }}>
                {[['map', '🗺️ Map'], ['satellite', '🛰️ Satellite']].map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => setBaseLayer(id)}
                    aria-pressed={baseLayer === id}
                    style={{
                      backgroundColor: baseLayer === id ? 'var(--accent)' : 'var(--bg-panel)', color: baseLayer === id ? '#fff' : 'var(--text-main)',
                      border: 'none', padding: '9px 14px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', touchAction: 'manipulation'
                    }}
                  >{label}</button>
                ))}
              </div>

              <MapContainer preferCanvas={true} center={[22.5937, 78.9629]} zoom={5} style={{ height: '100%', width: '100%', minHeight: '450px', position: 'absolute', top: 0, left: 0 }}>
                {baseLayer === 'satellite' ? (
                  <>
                    <TileLayer key="sat-base" url={SATELLITE_URL} attribution="&copy; Esri" maxNativeZoom={18} maxZoom={19} />
                    <TileLayer key="sat-labels" url={SATELLITE_LABELS_URL} maxNativeZoom={18} maxZoom={19} />
                  </>
                ) : (
                  <>
                <TileLayer
                  key={isLightMode ? 'light-base' : 'dark-base'}
                  url={isLightMode ? "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}" : "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"}
                  attribution="&copy; Esri" />
                <TileLayer
                  key={isLightMode ? 'light-ref' : 'dark-ref'}
                  url={isLightMode ? "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}" : "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}"} />
                  </>
                )}
                
                {mapStations.map(site => {
                  if (!Number.isFinite(site.lat) || !Number.isFinite(site.lon)) return null;

                  let displayValue = site.current_aqi || 0;      // NAQI (an index) when "NAQI" is selected
                  let markerText = displayValue;
                  let actualLine = null;
                  // Another parameter selected: the marker shows the ACTUAL measured value; the colour still follows
                  // that parameter's category. (Older backends without `raw` fall back to the index.)
                  const useActual = mapParameter !== 'AQI' && site.raw && typeof site.raw === 'object';
                  if (mapParameter !== 'AQI') {
                    const pv = site.pollutants ? site.pollutants[mapParameter] : null;      // sub-index
                    if (pv === null || pv === undefined || pv === "NA") return null;
                    displayValue = Math.round(Number(pv));
                    if (useActual) {
                      const actual = site.raw[mapParameter];
                      if (!isNum(actual)) return null;
                      markerText = fmtMarkerValue(Number(actual));
                      actualLine = `${Number(actual).toFixed(2)} ${(POLLUTANT_META[mapParameter] || {}).unit || ''}`.trim();
                    } else {
                      markerText = displayValue;
                    }
                  }

                  const siteStatus = getNaqiStatus(displayValue);
                  const numberedIcon = useActual
                    ? createValueIcon(markerText, siteStatus.bg, siteStatus.text)
                    : createNumberedIcon(markerText, siteStatus.bg, siteStatus.text);

                  return (
                    <Marker key={site.uid} position={[site.lat, site.lon]} icon={numberedIcon} eventHandlers={{ click: () => { setSelectedUid(site.uid); setMapBounds(null); setActiveViewTab('overview'); } }}>
                      <Popup>
                        <div>
                          <strong>{site.site_id}</strong><br/>
                          {actualLine ? (<>{paramLabel(mapParameter)}: <b>{actualLine}</b><br/>Index {displayValue} ({siteStatus.label})</>) : (<>Current {paramLabel(mapParameter)}: <b>{displayValue}</b> ({siteStatus.label})</>)}
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}

                {isCustomSelected && thin(customTrailPoints, 1500).map((pt, idx) => {
                  const ptStatus = getNaqiStatus(pt.aqi);
                  return (
                    <CircleMarker key={idx} center={[pt.lat, pt.lon]} radius={5} pathOptions={{ color: '#fff', fillColor: ptStatus.bg, fillOpacity: 1, weight: 1.5 }}>
                      <Popup>
                        <div>
                          <strong>Recorded: {pt.time}</strong><br/>
                          <div style={{ borderBottom: '1px solid #ccc', margin: '5px 0' }}></div>
                          AQI: <b>{pt.aqi}</b> ({ptStatus.label})<br/>
                          {isNum(pt.pm25) && <span>PM2.5: {Number(pt.pm25).toFixed(2)} µg/m³<br/></span>}
                          {isNum(pt.pm10) && <span>PM10: {Number(pt.pm10).toFixed(2)} µg/m³<br/></span>}
                          {isNum(pt.no2) && <span>NO2: {Number(pt.no2).toFixed(2)} µg/m³<br/></span>}
                          {isNum(pt.co) && <span>CO: {Number(pt.co).toFixed(2)} mg/m³<br/></span>}
                          {isNum(pt.so2) && <span>SO2: {Number(pt.so2).toFixed(2)} µg/m³<br/></span>}
                          {isNum(pt.o3) && <span>O3: {Number(pt.o3).toFixed(2)} µg/m³<br/></span>}
                          {isNum(pt.temp) && <span>Temp: {Number(pt.temp).toFixed(2)}°C<br/></span>}
                          {isNum(pt.hum) && <span>Humidity: {Number(pt.hum).toFixed(2)}%</span>}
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