/**
 * ProductComparison.jsx
 * Side-by-side comparison table for the same/similar product across multiple stores.
 * Used by AI assistant when user asks to compare prices.
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiMapPin, FiStar, FiTrendingDown, FiShoppingCart } from 'react-icons/fi';

const ProductComparison = ({ products = [], title = 'Price Comparison' }) => {
  const navigate = useNavigate();

  if (!products || products.length === 0) return null;

  const minPrice = Math.min(...products.map(p => p.sellingPrice).filter(Boolean));

  return (
    <div style={{
      background: 'var(--surface-2)',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: '12px',
      overflow: 'hidden',
      marginTop: '8px',
    }}>
      <div style={{
        padding: '10px 16px',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        background: 'rgba(99,102,241,0.08)',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
      }}>
        <FiTrendingDown size={14} color="var(--primary-light)" />
        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
          {title}
        </span>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              {['Product', 'Store', 'Price', 'Stock', ''].map(h => (
                <th key={h} style={{
                  padding: '8px 12px',
                  textAlign: 'left',
                  color: 'var(--text-muted)',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {products.map((product, idx) => {
              const isBestPrice = product.sellingPrice === minPrice;
              const available = product.availableStock ?? 0;
              const avStatus = available > 5 ? 'IN STOCK' : available >= 1 ? 'LOW STOCK' : 'OUT OF STOCK';
              const statusColor = avStatus === 'IN STOCK' ? '#10b981' : avStatus === 'LOW STOCK' ? '#f59e0b' : '#ef4444';

              return (
                <tr
                  key={product.id || idx}
                  style={{
                    borderBottom: idx < products.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                    background: isBestPrice ? 'rgba(16,185,129,0.04)' : 'transparent',
                    transition: 'background 0.2s',
                    cursor: 'pointer',
                  }}
                  onClick={() => navigate(`/products/${product.id || product._id}`)}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                  onMouseLeave={e => e.currentTarget.style.background = isBestPrice ? 'rgba(16,185,129,0.04)' : 'transparent'}
                >
                  <td style={{ padding: '8px 12px', maxWidth: '140px' }}>
                    <div style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                      {product.name}
                    </div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>
                      {product.brand}
                    </div>
                  </td>
                  <td style={{ padding: '8px 12px', maxWidth: '140px' }}>
                    <div style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <FiMapPin size={10} />
                      {product.store?.name || '—'}
                    </div>
                    {product.store?.city && (
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.68rem' }}>
                        {product.store.city}
                      </div>
                    )}
                    {product.store?.rating && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '3px', color: '#f59e0b', fontSize: '0.68rem' }}>
                        <FiStar size={9} />
                        {product.store.rating}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '8px 12px', whiteSpace: 'nowrap' }}>
                    <span style={{
                      fontWeight: 700,
                      color: isBestPrice ? '#10b981' : 'var(--primary-light)',
                      fontSize: '0.9rem',
                    }}>
                      ₹{product.sellingPrice?.toLocaleString('en-IN')}
                    </span>
                    {isBestPrice && (
                      <span style={{
                        marginLeft: '4px',
                        fontSize: '0.6rem',
                        background: 'rgba(16,185,129,0.15)',
                        color: '#10b981',
                        borderRadius: '4px',
                        padding: '1px 4px',
                      }}>
                        BEST
                      </span>
                    )}
                    {product.mrp > product.sellingPrice && (
                      <div style={{ color: 'var(--text-muted)', textDecoration: 'line-through', fontSize: '0.68rem' }}>
                        ₹{product.mrp?.toLocaleString('en-IN')}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '8px 12px' }}>
                    <span style={{ color: statusColor, fontSize: '0.7rem', fontWeight: 600 }}>
                      {available > 0 ? `${available} left` : 'None'}
                    </span>
                  </td>
                  <td style={{ padding: '8px 12px' }}>
                    {available > 0 && (
                      <button
                        onClick={e => { e.stopPropagation(); navigate(`/products/${product.id || product._id}`); }}
                        style={{
                          background: 'var(--primary)',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '4px 8px',
                          color: '#fff',
                          fontSize: '0.65rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '3px',
                        }}
                      >
                        <FiShoppingCart size={10} />
                        Reserve
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ProductComparison;
