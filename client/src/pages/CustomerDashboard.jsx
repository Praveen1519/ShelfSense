import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { reservationService, wishlistService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { ListSkeleton } from '../components/LoadingSkeletons';
import ProductCard from '../components/ProductCard';
import { ConfirmModal } from '../components/Modal';
import { getReservationBadge, getTimeRemaining, formatPrice, formatDate, getImageUrl } from '../utils/helpers';
import toast from 'react-hot-toast';
import {
  FiBookmark, FiHeart, FiClock, FiCheckCircle, FiXCircle,
  FiMapPin, FiNavigation, FiShoppingBag, FiUser
} from 'react-icons/fi';

const CustomerDashboard = () => {
  const { user } = useAuth();
  const [reservations, setReservations] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [loadingRes, setLoadingRes] = useState(true);
  const [loadingWish, setLoadingWish] = useState(true);
  const [tab, setTab] = useState('reservations'); // 'reservations' | 'wishlist'
  const [cancelModal, setCancelModal] = useState({ isOpen: false, id: null });
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    fetchReservations();
    fetchWishlist();

    // Timer tick every second for real-time reservation countdowns
    const timer = setInterval(() => {
      setReservations(prev => [...prev]);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const fetchReservations = async () => {
    setLoadingRes(true);
    try {
      const res = await reservationService.getReservations();
      setReservations(res.data.data || []);
    } catch {
      setReservations([]);
    } finally {
      setLoadingRes(false);
    }
  };

  const fetchWishlist = async () => {
    setLoadingWish(true);
    try {
      const res = await wishlistService.getWishlist();
      setWishlist(res.data.data || []);
    } catch {
      setWishlist([]);
    } finally {
      setLoadingWish(false);
    }
  };

  const handleCancelReservation = async () => {
    if (!cancelModal.id) return;
    setCancelling(true);
    try {
      await reservationService.cancelReservation(cancelModal.id);
      toast.success('Reservation cancelled');
      setCancelModal({ isOpen: false, id: null });
      fetchReservations();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel reservation');
    } finally {
      setCancelling(false);
    }
  };

  const activeReservations = reservations.filter(r => r.status === 'ACTIVE');
  const pastReservations = reservations.filter(r => r.status !== 'ACTIVE');

  return (
    <div className="page">
      <div className="container">
        {/* Welcome Header */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(6,182,212,0.1))',
          borderRadius: 'var(--radius-xl)',
          padding: '2rem',
          border: '1px solid rgba(99,102,241,0.2)',
          marginBottom: '2rem',
          display: 'flex',
          justify: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}>
          <div>
            <span className="badge badge-primary" style={{ marginBottom: '0.5rem' }}>Customer Dashboard</span>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Welcome, {user?.name}! 👋</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Track your active product reservations & saved wishlist items</p>
          </div>
          <Link to="/products" className="btn btn-primary">
            <FiShoppingBag /> Browse Products
          </Link>
        </div>

        {/* Tab Buttons */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
          {[
            { key: 'reservations', label: `My Reservations (${reservations.length})`, icon: <FiBookmark /> },
            { key: 'wishlist', label: `Wishlist (${wishlist.length})`, icon: <FiHeart /> },
          ].map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`btn ${tab === t.key ? 'btn-secondary' : 'btn-ghost'}`}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Reservations View */}
        {tab === 'reservations' && (
          <div>
            {loadingRes ? (
              <ListSkeleton count={4} />
            ) : reservations.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem 1rem', background: 'var(--surface-2)', borderRadius: 'var(--radius-lg)' }}>
                <FiBookmark size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
                <h3>No reservations yet</h3>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Reserve products from local stores and pick them up within 30 minutes.</p>
                <Link to="/products" className="btn btn-primary">Explore Products</Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {/* Active Reservations Section */}
                {activeReservations.length > 0 && (
                  <div>
                    <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className="pulse-dot" /> Active Holds ({activeReservations.length})
                    </h2>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {activeReservations.map(res => {
                        const badge = getReservationBadge(res.status);
                        const timeLeft = getTimeRemaining(res.expiresAt);
                        const image = res.product?.images?.[0] ? getImageUrl(res.product.images[0]) : 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80';

                        return (
                          <div key={res._id} className="card" style={{ display: 'grid', gridTemplateColumns: '80px 1fr auto', gap: '1.25rem', alignItems: 'center', border: '1px solid rgba(16,185,129,0.3)' }}>
                            <img src={image} alt="" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 'var(--radius-md)', background: 'var(--surface-3)' }} />
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                                <span className={`badge ${badge.className}`}>{badge.label}</span>
                                <span style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--primary-light)', fontSize: '0.9rem' }}>
                                  CODE: {res.reservationCode}
                                </span>
                              </div>
                              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.25rem' }}>{res.product?.name}</h3>
                              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                                <span>🏪 {res.store?.name}</span>
                                <span>📍 {res.store?.address}, {res.store?.city}</span>
                                <span>💰 {formatPrice(res.reservedPrice)}</span>
                              </div>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
                              <div style={{ background: 'rgba(245,158,11,0.15)', padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-md)', border: '1px solid rgba(245,158,11,0.3)', textAlign: 'right' }}>
                                <div style={{ fontSize: '0.7rem', color: 'var(--warning)', fontWeight: 600, textTransform: 'uppercase' }}>Time Left</div>
                                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--warning)', fontFamily: 'monospace' }}>
                                  ⏱️ {timeLeft}
                                </div>
                              </div>
                              <div style={{ display: 'flex', gap: '0.375rem' }}>
                                {res.store?.latitude && (
                                  <a href={`https://www.openstreetmap.org/directions?to=${res.store.latitude},${res.store.longitude}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm btn-icon" title="Directions">
                                    <FiNavigation size={14} />
                                  </a>
                                )}
                                <button className="btn btn-danger btn-sm" onClick={() => setCancelModal({ isOpen: true, id: res._id })}>
                                  Cancel
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Past Reservations Section */}
                {pastReservations.length > 0 && (
                  <div>
                    <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--text-muted)' }}>
                      History ({pastReservations.length})
                    </h2>
                    <div className="table-wrapper card" style={{ padding: 0 }}>
                      <table>
                        <thead>
                          <tr>
                            <th>Code</th>
                            <th>Product</th>
                            <th>Store</th>
                            <th>Price</th>
                            <th>Status</th>
                            <th>Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pastReservations.map(res => {
                            const badge = getReservationBadge(res.status);
                            return (
                              <tr key={res._id}>
                                <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>#{res.reservationCode}</td>
                                <td style={{ fontWeight: 600 }}>{res.product?.name}</td>
                                <td>{res.store?.name}</td>
                                <td>{formatPrice(res.reservedPrice)}</td>
                                <td><span className={`badge ${badge.className}`}>{badge.label}</span></td>
                                <td>{formatDate(res.createdAt)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Wishlist View */}
        {tab === 'wishlist' && (
          <div>
            {loadingWish ? (
              <ListSkeleton count={4} />
            ) : wishlist.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem 1rem', background: 'var(--surface-2)', borderRadius: 'var(--radius-lg)' }}>
                <FiHeart size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
                <h3>Your wishlist is empty</h3>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Save products you want to keep an eye on.</p>
                <Link to="/products" className="btn btn-primary">Browse Catalog</Link>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1.25rem' }}>
                {wishlist.map(item => (
                  item.product ? <ProductCard key={item._id} product={item.product} onWishlistUpdate={fetchWishlist} /> : null
                ))}
              </div>
            )}
          </div>
        )}

        {/* Cancel Confirmation Modal */}
        <ConfirmModal
          isOpen={cancelModal.isOpen}
          onClose={() => setCancelModal({ isOpen: false, id: null })}
          onConfirm={handleCancelReservation}
          title="Cancel Reservation"
          message="Are you sure you want to cancel this reservation? The held item will be released back to the store inventory immediately."
          confirmLabel="Yes, Cancel Hold"
          variant="danger"
          loading={cancelling}
        />
      </div>
    </div>
  );
};

export default CustomerDashboard;
