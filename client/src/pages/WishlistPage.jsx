import React, { useState, useEffect } from 'react';
import { wishlistService } from '../services/api';
import ProductCard from '../components/ProductCard';
import { ProductSkeleton } from '../components/LoadingSkeletons';
import { FiHeart, FiShoppingBag } from 'react-icons/fi';
import { Link } from 'react-router-dom';

const WishlistPage = () => {
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWishlist();
  }, []);

  const fetchWishlist = async () => {
    setLoading(true);
    try {
      const res = await wishlistService.getWishlist();
      setWishlist(res.data.data || []);
    } catch {
      setWishlist([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="container">
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FiHeart style={{ color: '#f87171' }} /> My Saved Wishlist
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Keep track of products you are interested in buying locally
          </p>
        </div>

        {loading ? (
          <ProductSkeleton count={4} />
        ) : wishlist.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 1rem', background: 'var(--surface-2)', borderRadius: 'var(--radius-lg)' }}>
            <FiHeart size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
            <h3>Your wishlist is empty</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Browse products and tap the heart icon to save them here.</p>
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
    </div>
  );
};

export default WishlistPage;
