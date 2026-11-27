import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import { formatDistance, getImageUrl } from '../utils/helpers';

// Fix default leaflet icon issue with Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom marker for user location
const userIcon = L.divIcon({
  html: `<div style="width:16px;height:16px;border-radius:50%;background:#6366f1;border:3px solid white;box-shadow:0 0 10px rgba(99,102,241,0.6);"></div>`,
  className: '',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

// Custom store marker
const storeIcon = L.divIcon({
  html: `<div style="width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,#6366f1,#06b6d4);border:2px solid white;display:flex;align-items:center;justify-content:center;font-size:12px;box-shadow:0 2px 8px rgba(0,0,0,0.3);">🏪</div>`,
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

// Recenter map helper
const RecenterMap = ({ lat, lng, zoom = 13 }) => {
  const map = useMap();
  useEffect(() => {
    if (lat && lng) {
      map.flyTo([lat, lng], zoom, { duration: 1 });
    }
  }, [lat, lng]);
  return null;
};

const StoreMap = ({ stores = [], userLocation = null, center = [12.9716, 77.5946], zoom = 12, height = 400 }) => {
  const mapCenter = userLocation ? [userLocation.lat, userLocation.lng] : center;

  return (
    <div style={{ height, borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border)' }}>
      <MapContainer
        center={mapCenter}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        attributionControl={false}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='© OpenStreetMap contributors © CARTO'
        />

        {/* User location */}
        {userLocation && (
          <>
            <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
              <Popup>
                <div style={{ color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 600 }}>📍 Your Location</div>
              </Popup>
            </Marker>
            <Circle
              center={[userLocation.lat, userLocation.lng]}
              radius={1000}
              color="#6366f1"
              fillColor="#6366f1"
              fillOpacity={0.08}
              weight={1}
            />
          </>
        )}

        {/* Store markers */}
        {stores.map((store) => {
          if (!store.latitude || !store.longitude) return null;
          return (
            <Marker
              key={store._id}
              position={[store.latitude, store.longitude]}
              icon={storeIcon}
            >
              <Popup>
                <div style={{ minWidth: 180 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.25rem', color: '#1e293b' }}>{store.name}</div>
                  <div style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '0.375rem' }}>{store.address}, {store.city}</div>
                  {store.distance !== undefined && (
                    <div style={{ fontSize: '0.78rem', color: '#6366f1', marginBottom: '0.5rem' }}>📍 {formatDistance(store.distance)} away</div>
                  )}
                  <div style={{ display: 'flex', gap: '0.375rem' }}>
                    <a href={`/stores/${store._id}`} style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem', background: '#6366f1', color: 'white', borderRadius: '6px', textDecoration: 'none' }}>View Store</a>
                    <a href={`https://www.openstreetmap.org/directions?to=${store.latitude},${store.longitude}`} target="_blank" rel="noreferrer" style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem', background: '#0f172a', color: '#94a3b8', borderRadius: '6px', textDecoration: 'none', border: '1px solid #334155' }}>Directions</a>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {userLocation && <RecenterMap lat={userLocation.lat} lng={userLocation.lng} />}
      </MapContainer>
    </div>
  );
};

export default StoreMap;
