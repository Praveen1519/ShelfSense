import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { storeService } from '../services/api';
import ProductCard from '../components/ProductCard';
import { PageLoader, ProductSkeleton } from '../components/LoadingSkeletons';
import StoreMap from '../components/StoreMap';
import { formatDistance, renderStars } from '../utils/helpers';
import { FiMapPin, FiPhone, FiMail, FiClock, FiCheckCircle, FiStar, FiShoppingBag as FiStore, FiNavigation } from 'react-icons/fi';

const StoreDetailPage = () => {
  const { id } = useParams();
  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {}
      );
    }
  }, []);

  useEffect(() => {
    fetchStoreDetails();
  }, [id, userLocation]);

  const fetchStoreDetails = async () => {
    setLoading(true);
    try {
      const params = userLocation ? { lat: userLocation.lat, lng: userLocation.lng } : {};
      const res = await storeService.getStore(id, params);
      setStore(res.data.data.store);
      setProducts(res.data.data.products || []);
    } catch {
      setStore(null);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <PageLoader />;
  if (!store) return (
    <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
      <h2>Store Not Found</h2>
      <Link to="/stores" className="btn btn-primary" style={{ marginTop: '1rem' }}>Back to Stores</Link>
    </div>
  );

  return (
    <div className="page">
      <div className="container">
        {/* Store Header Banner */}
        <div style={{
          background: 'linear-gradient(135deg, var(--surface-2), var(--surface-3))',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-xl)',
          padding: '2rem',
          marginBottom: '2rem',
          display: 'grid',
          gridTemplateColumns: '1fr 300px',
          gap: '2rem',
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
              <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>{store.name}</h1>
              {store.isApproved && (
                <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <FiCheckCircle /> Verified Retailer
                </span>
              )}
            </div>

            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '1.25rem' }}>
              {store.description || 'Welcome to our store! Browse live stock and reserve items for quick pickup.'}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FiMapPin size={16} style={{ color: 'var(--primary-light)' }} />
                <span>{store.address}, {store.city}, {store.state} - {store.pincode}</span>
                {store.distance !== undefined && (
                  <span className="badge badge-info">📍 {formatDistance(store.distance)} away</span>
                )}
              </div>

              {store.phone && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FiPhone size={16} style={{ color: 'var(--secondary)' }} />
                  <span>{store.phone}</span>
                </div>
              )}

              {(store.openingTime || store.closingTime || store.businessHours) && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FiClock size={16} style={{ color: 'var(--accent)' }} />
                  <span>{store.businessHours || `${store.openingTime || '09:00 AM'} - ${store.closingTime || '09:00 PM'}`}</span>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'rgba(245,158,11,0.15)', padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-md)' }}>
                <span style={{ color: 'var(--accent)', fontSize: '1.1rem' }}>{renderStars(store.rating)}</span>
                <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--accent)' }}>{Number(store.rating || 0).toFixed(1)}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>({store.numReviews || 0} reviews)</span>
              </div>

              {store.latitude && (
                <a
                  href={`https://www.openstreetmap.org/directions?to=${store.latitude},${store.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-ghost btn-sm"
                >
                  <FiNavigation /> Get Directions
                </a>
              )}
            </div>
          </div>

          {/* Mini map */}
          {store.latitude && (
            <div style={{ borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
              <StoreMap stores={[store]} userLocation={userLocation} center={[store.latitude, store.longitude]} zoom={14} height={200} />
            </div>
          )}
        </div>

        {/* Store Inventory Section */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>In-Store Live Inventory ({products.length})</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Items currently available for immediate 30-minute reservation</p>
            </div>
          </div>

          {products.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', background: 'var(--surface-2)', borderRadius: 'var(--radius-lg)' }}>
              <FiShoppingBag size={40} style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }} />
              <h3>No products currently listed</h3>
              <p style={{ color: 'var(--text-muted)' }}>Check back soon as the retailer updates their shelf inventory.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1.25rem' }}>
              {products.map(p => (
                <ProductCard key={p._id} product={{ ...p, store }} showStore={false} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StoreDetailPage;
