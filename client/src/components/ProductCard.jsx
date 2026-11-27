import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import {
  formatPrice, getAvailabilityBadge, formatDistance, getDiscount, getImageUrl, truncate
} from '../utils/helpers';
import { useAuth } from '../context/AuthContext';
import { reservationService, wishlistService } from '../services/api';
import toast from 'react-hot-toast';
import { FiHeart, FiNavigation, FiShoppingBag, FiMapPin, FiStar, FiPackage } from 'react-icons/fi';

const ProductCard = ({ product: initialProduct, showStore = true, onWishlistUpdate }) => {
  const { user, isCustomer } = useAuth();
  const { stockUpdates } = useSocket();
  const navigate = useNavigate();
  const [reserving, setReserving] = useState(false);
  const [wishlisting, setWishlisting] = useState(false);

  // Apply real-time socket updates if available
  const product = stockUpdates[initialProduct._id] || initialProduct;

  const badge = getAvailabilityBadge(product);
  const discount = getDiscount(product.mrp, product.sellingPrice);
  const image = product.images?.[0] ? getImageUrl(product.images[0]) : 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80';

  const availableStock = product.availableStock ?? Math.max(0, (product.stockQuantity || 0) - (product.reservedQuantity || 0));

  const handleReserve = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isCustomer) {
      toast.error('Please log in as a customer to reserve products.');
      navigate('/login');
      return;
    }
    if (availableStock === 0) {
      toast.error('Product is out of stock!');
      return;
    }
    setReserving(true);
    try {
      await reservationService.createReservation({ productId: product._id });
      toast.success('Product reserved for 30 minutes! 🎉');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reserve product');
    } finally {
      setReserving(false);
    }
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isCustomer) {
      toast.error('Please log in to add to wishlist.');
      return;
    }
    setWishlisting(true);
    try {
      await wishlistService.addToWishlist(product._id);
      toast.success('Added to wishlist!');
      onWishlistUpdate?.();
    } catch (err) {
      if (err.response?.data?.message?.includes('already')) {
        toast('Already in wishlist', { icon: '❤️' });
      } else {
        toast.error('Failed to add to wishlist');
      }
    } finally {
      setWishlisting(false);
    }
  };

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      style={{
        background: 'var(--surface-2)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        cursor: 'pointer',
        transition: 'var(--transition)',
      }}
    >
      <Link to={`/products/${product._id}`} style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', flex: 1 }}>
        {/* Image */}
        <div style={{ position: 'relative', paddingTop: '60%', background: 'var(--surface-3)', overflow: 'hidden' }}>
          <img
            src={image}
            alt={product.name}
            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s ease' }}
            onError={e => { e.target.src = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80'; }}
          />
          {/* Status badge */}
          <div style={{ position: 'absolute', top: '0.625rem', left: '0.625rem' }}>
            <span className={`badge ${badge.className}`}>
              <span style={{ fontSize: '0.6rem' }}>●</span> {badge.label}
            </span>
          </div>
          {/* Discount badge */}
          {discount > 0 && (
            <div style={{ position: 'absolute', top: '0.625rem', right: '0.625rem' }}>
              <span className="badge badge-warning">{discount}% OFF</span>
            </div>
          )}
          {/* Wishlist button */}
          {isCustomer && (
            <button
              onClick={handleWishlist}
              disabled={wishlisting}
              style={{
                position: 'absolute', bottom: '0.625rem', right: '0.625rem',
                width: 32, height: 32, borderRadius: '50%',
                background: 'rgba(15,23,42,0.8)',
                border: '1px solid var(--border)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', color: '#f87171',
                transition: 'var(--transition)',
              }}
            >
              <FiHeart size={14} />
            </button>
          )}
        </div>

        {/* Content */}
        <div style={{ padding: '1rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {/* Brand */}
          <span style={{ fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--primary-light)' }}>
            {product.brand}
          </span>

          {/* Name */}
          <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.3 }}>
            {truncate(product.name, 55)}
          </h3>

          {/* Rating */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <span style={{ color: 'var(--accent)', fontSize: '0.8rem' }}>★</span>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{Number(product.rating || 0).toFixed(1)} ({product.numReviews || 0})</span>
          </div>

          {/* Price */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {formatPrice(product.sellingPrice)}
            </span>
            {product.mrp > product.sellingPrice && (
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                {formatPrice(product.mrp)}
              </span>
            )}
          </div>

          {/* Stock */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: availableStock > 0 ? 'var(--text-muted)' : 'var(--danger)', fontSize: '0.78rem' }}>
            <FiPackage size={12} />
            {availableStock > 0 ? `${availableStock} units available` : 'Out of stock'}
          </div>

          {/* Store info */}
          {showStore && product.store && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 'auto', paddingTop: '0.25rem', borderTop: '1px solid var(--border)' }}>
              <FiMapPin size={11} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {product.store?.name || 'Store'} {product.distance ? `• ${formatDistance(product.distance)}` : ''}
              </span>
            </div>
          )}
        </div>
      </Link>

      {/* Action buttons */}
      <div style={{ padding: '0 1rem 1rem', display: 'flex', gap: '0.5rem' }}>
        <button
          onClick={handleReserve}
          disabled={reserving || availableStock === 0}
          className={`btn ${availableStock > 0 ? 'btn-primary' : 'btn-secondary'} btn-sm`}
          style={{ flex: 1 }}
        >
          <FiShoppingBag size={13} />
          {reserving ? 'Reserving...' : availableStock > 0 ? 'Reserve' : 'Unavailable'}
        </button>
        {product.store?.latitude && (
          <a
            href={`https://www.openstreetmap.org/directions?from=&to=${product.store.latitude},${product.store.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost btn-sm btn-icon"
            onClick={e => e.stopPropagation()}
          >
            <FiNavigation size={13} />
          </a>
        )}
      </div>
    </motion.div>
  );
};

export default ProductCard;
