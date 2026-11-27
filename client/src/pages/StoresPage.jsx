import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { storeService } from '../services/api';
import StoreMap from '../components/StoreMap';
import { ListSkeleton } from '../components/LoadingSkeletons';
import { formatDistance } from '../utils/helpers';
import { FiSearch, FiMapPin, FiPhone, FiStar, FiCheckCircle, FiClock, FiGrid } from 'react-icons/fi';

const StoresPage = () => {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [userLocation, setUserLocation] = useState(null);
  const [selectedStore, setSelectedStore] = useState(null);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'map'

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {}
      );
    }
  }, []);

  useEffect(() => {
    fetchStores();
  }, [search, city, userLocation]);

  const fetchStores = async () => {
    setLoading(true);
    try {
      const params = {
        ...(search && { search }),
        ...(city && { city }),
        ...(userLocation && { lat: userLocation.lat, lng: userLocation.lng }),
      };
      const res = await storeService.getStores(params);
      setStores(res.data.data || []);
    } catch {
      setStores([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="container">
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.25rem' }}>Explore Local Stores</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Find verified stores near you holding real-time inventory</p>
          </div>

          <div style={{ display: 'flex', background: 'var(--surface-3)', borderRadius: 'var(--radius-md)', padding: '0.25rem' }}>
            <button
              className={`btn btn-sm ${viewMode === 'grid' ? 'btn-secondary' : 'btn-ghost'}`}
              onClick={() => setViewMode('grid')}
            >
              <FiGrid size={14} /> Grid
            </button>
            <button
              className={`btn btn-sm ${viewMode === 'map' ? 'btn-secondary' : 'btn-ghost'}`}
              onClick={() => setViewMode('map')}
            >
              <FiMapPin size={14} /> Map View
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="card" style={{ padding: '1rem', marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <FiSearch style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} size={16} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '2.25rem' }}
              placeholder="Search store name or address..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <input
            type="text"
            className="form-input"
            style={{ width: 180 }}
            placeholder="Filter by City"
            value={city}
            onChange={e => setCity(e.target.value)}
          />

          {userLocation && (
            <span className="badge badge-primary" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              📍 GPS Active
            </span>
          )}
        </div>

        {viewMode === 'map' ? (
          <StoreMap stores={stores} userLocation={userLocation} height={550} />
        ) : (
          <>
            {loading ? (
              <ListSkeleton count={6} />
            ) : stores.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🏪</div>
                <h3>No stores found</h3>
                <p style={{ color: 'var(--text-muted)' }}>Try adjusting your search query or city filter.</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.25rem' }}>
                {stores.map(store => (
                  <div key={store._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '0.2rem' }}>
                          <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{store.name}</h3>
                          {store.isApproved && (
                            <FiCheckCircle title="Verified Store" style={{ color: 'var(--success)' }} size={14} />
                          )}
                        </div>
                        <span style={{ fontSize: '0.8rem', color: 'var(--primary-light)', fontWeight: 500 }}>
                          Category: {store.category || 'General Retail'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'rgba(245,158,11,0.1)', padding: '0.2rem 0.5rem', borderRadius: 999, border: '1px solid rgba(245,158,11,0.3)' }}>
                        <FiStar style={{ color: 'var(--accent)' }} size={12} />
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent)' }}>
                          {Number(store.rating || 0).toFixed(1)}
                        </span>
                      </div>
                    </div>

                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <FiMapPin size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                        <span>{store.address}, {store.city}</span>
                      </div>
                      {store.distance !== undefined && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--success)', fontWeight: 600, marginLeft: '1.25rem' }}>
                          📍 {formatDistance(store.distance)} away
                        </div>
                      )}
                      {store.phone && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <FiPhone size={14} style={{ color: 'var(--text-muted)' }} />
                          <span>{store.phone}</span>
                        </div>
                      )}
                      {(store.openingTime || store.closingTime || store.businessHours) && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <FiClock size={14} style={{ color: 'var(--text-muted)' }} />
                          <span>{store.businessHours || `${store.openingTime || '09:00 AM'} - ${store.closingTime || '09:00 PM'}`}</span>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto', paddingTop: '0.5rem' }}>
                      <Link to={`/stores/${store._id}`} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                        View Inventory & Details
                      </Link>
                      {store.latitude && (
                        <a
                          href={`https://www.openstreetmap.org/directions?to=${store.latitude},${store.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-ghost btn-sm btn-icon"
                          title="Get Directions"
                        >
                          <FiMapPin size={14} />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default StoresPage;
