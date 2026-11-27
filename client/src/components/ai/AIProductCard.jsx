/**
 * AIProductCard.jsx
 * Compact product card for AI assistant results — shows real-time availability,
 * price, store info, and a reserve button.
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiMapPin, FiStar, FiShoppingCart } from 'react-icons/fi';

const statusColors = {
  'IN STOCK': { bg: 'rgba(16,185,129,0.15)', text: '#10b981', dot: '#10b981' },
  'LOW STOCK': { bg: 'rgba(245,158,11,0.15)', text: '#f59e0b', dot: '#f59e0b' },
  'OUT OF STOCK': { bg: 'rgba(239,68,68,0.15)', text: '#ef4444', dot: '#ef4444' },
};

const AIProductCard = ({ product }) => {
  const navigate = useNavigate();

  if (!product) return null;

  const status = product.availabilityStatus || 'OUT OF STOCK';
  const colors = statusColors[status] || statusColors['OUT OF STOCK'];
  const discount = product.mrp > product.sellingPrice
    ? Math.round(((product.mrp - product.sellingPrice) / product.mrp) * 100)
    : 0;

  const handleClick = () => {
    if (product.id || product._id) {
      navigate(`/products/${product.id || product._id}`);
    }
  };

  return (
    <div
      onClick={handleClick}
      style={{
        background: 'var(--surface-2)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: '12px',
        padding: '12px',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        minWidth: '200px',
        maxWidth: '240px',
        flexShrink: 0,
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = 'rgba(99,102,241,0.4)';
        e.currentTarget.style.transform = 'translateY(-2px)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)';
        e.currentTarget.style.transform = 'translateY(0)';
      }}
    >
      {/* Product image */}
      <div style={{
        width: '100%',
        height: '100px',
        borderRadius: '8px',
        overflow: 'hidden',
        background: 'var(--surface)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        {product.images?.[0] ? (
          <img
            src={product.images[0]}
            alt={product.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            onError={e => { e.target.style.display = 'none'; }}
          />
        ) : (
          <span style={{ fontSize: '2rem' }}>📦</span>
        )}
      </div>

      {/* Product name & brand */}
      <div>
        <p style={{
          fontSize: '0.8rem',
          fontWeight: 600,
          color: 'var(--text-primary)',
          margin: 0,
          lineHeight: 1.3,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}>
          {product.name}
        </p>
        <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: '2px 0 0' }}>
          {product.brand}
        </p>
      </div>

      {/* Availability badge */}
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '2px 8px',
        borderRadius: '20px',
        background: colors.bg,
        color: colors.text,
        fontSize: '0.65rem',
        fontWeight: 600,
        alignSelf: 'flex-start',
      }}>
        <span style={{
          width: '5px',
          height: '5px',
          borderRadius: '50%',
          background: colors.dot,
          display: 'inline-block',
        }} />
        {status}
        {product.availableStock > 0 && ` (${product.availableStock})`}
      </span>

      {/* Price */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--primary-light)' }}>
          ₹{product.sellingPrice?.toLocaleString('en-IN')}
        </span>
        {discount > 0 && (
          <>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
              ₹{product.mrp?.toLocaleString('en-IN')}
            </span>
            <span style={{ fontSize: '0.65rem', color: '#10b981', fontWeight: 600 }}>
              {discount}% off
            </span>
          </>
        )}
      </div>

      {/* Store info */}
      {product.store && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <FiMapPin size={10} color="var(--text-muted)" />
          <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', lineHeight: 1.2 }}>
            {product.store.name}
            {product.store.city && `, ${product.store.city}`}
          </span>
          {product.store.rating && (
            <span style={{ display: 'flex', alignItems: 'center', gap: '2px', marginLeft: 'auto', fontSize: '0.65rem', color: '#f59e0b' }}>
              <FiStar size={9} />
              {product.store.rating}
            </span>
          )}
        </div>
      )}

      {/* Reserve button */}
      {product.availableStock > 0 && (
        <button
          onClick={e => { e.stopPropagation(); navigate(`/products/${product.id || product._id}`); }}
          style={{
            background: 'var(--primary)',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            padding: '6px 10px',
            fontSize: '0.72rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            marginTop: 'auto',
          }}
        >
          <FiShoppingCart size={11} />
          Reserve Now
        </button>
      )}
    </div>
  );
};

export default AIProductCard;
