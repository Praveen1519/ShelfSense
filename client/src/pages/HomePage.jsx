import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { productService, storeService, categoryService } from '../services/api';
import ProductCard from '../components/ProductCard';
import StoreMap from '../components/StoreMap';
import { ProductSkeleton } from '../components/LoadingSkeletons';
import {
  FiSearch, FiMapPin, FiClock,
  FiShoppingBag, FiArrowRight, FiZap
} from 'react-icons/fi';

const HomePage = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    fetchInitialData();
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {}
      );
    }
  }, []);

  const fetchInitialData = async () => {
    try {
      const [prodRes, catRes, storeRes] = await Promise.all([
        productService.getProducts({ limit: 8, sort: 'rating' }),
        categoryService.getCategories(),
        storeService.getStores({ limit: 10 }),
      ]);
      setFeaturedProducts(prodRes.data.data || []);
      setCategories(catRes.data.data || []);
      setStores(storeRes.data.data || []);
    } catch (err) {
      console.error('Error fetching home data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4rem', paddingBottom: '4rem' }}>
      {/* Hero Section */}
      <section style={{
        position: 'relative',
        padding: '6rem 0 4rem',
        background: 'radial-gradient(ellipse at 50% 0%, rgba(99,102,241,0.25) 0%, rgba(6,182,212,0.1) 40%, transparent 80%)',
        overflow: 'hidden',
      }}>
        <div className="container" style={{ position: 'relative', zIndex: 2, textAlign: 'center', maxWidth: 900 }}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="badge badge-primary" style={{ padding: '0.4rem 1rem', fontSize: '0.8rem', marginBottom: '1.5rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <FiZap style={{ color: 'var(--accent)' }} /> Real-Time Local Store Availability
            </span>
            <h1 style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1.15, marginBottom: '1.25rem' }}>
              Find It Nearby.<br />
              <span className="gradient-text">Reserve Before You Go.</span>
            </h1>
            <p style={{ fontSize: '1.15rem', color: 'var(--text-secondary)', maxWidth: 650, margin: '0 auto 2.5rem', lineHeight: 1.6 }}>
              Check live stock levels at neighborhood stores, compare prices instantly, and hold your product for 30 minutes. Zero wasted trips.
            </p>
          </motion.div>

          {/* Big Search Bar */}
          <motion.form
            onSubmit={handleSearch}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            style={{
              display: 'flex',
              alignItems: 'center',
              background: 'var(--surface-2)',
              border: '1px solid var(--border-hover)',
              borderRadius: '999px',
              padding: '0.5rem 0.5rem 0.5rem 1.5rem',
              boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
              maxWidth: 680,
              margin: '0 auto',
            }}
          >
            <FiSearch size={22} style={{ color: 'var(--text-muted)', flexShrink: 0, marginRight: '0.75rem' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search products (e.g., iPhone 15, Sony Headphones, Milk)..."
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                color: 'var(--text-primary)',
                fontSize: '1.05rem',
                outline: 'none',
              }}
            />
            <button type="submit" className="btn btn-primary btn-lg" style={{ borderRadius: '999px' }}>
              Search Stores
            </button>
          </motion.form>

          {/* Quick Stats */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            style={{ display: 'flex', justifyContent: 'center', gap: '2.5rem', marginTop: '3rem', flexWrap: 'wrap' }}
          >
            {[
              { label: 'Verified Local Stores', value: '150+' },
              { label: 'Live Inventory Items', value: '25,000+' },
              { label: 'Avg Hold Guarantee', value: '30 Mins' },
            ].map((stat, idx) => (
              <div key={idx} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary-light)' }}>{stat.value}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Explore Categories</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Find what you need across local store inventories</p>
          </div>
          <Link to="/products" className="btn btn-ghost btn-sm">View All →</Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
          {categories.map((cat) => (
            <motion.div
              key={cat._id}
              whileHover={{ y: -4 }}
              onClick={() => navigate(`/products?category=${cat._id}`)}
              style={{
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-lg)',
                padding: '1.25rem',
                cursor: 'pointer',
                textAlign: 'center',
                transition: 'var(--transition)',
              }}
            >
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{cat.icon || '📦'}</div>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)' }}>{cat.name}</h3>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Featured Products (Live Stock) */}
      <section className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Trending Near You</h2>
              <span className="pulse-dot" />
              <span style={{ fontSize: '0.75rem', color: 'var(--success)', fontWeight: 600 }}>LIVE</span>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>High-demand items available for immediate local pickup</p>
          </div>
          <Link to="/products" className="btn btn-ghost btn-sm">Browse Catalog →</Link>
        </div>

        {loading ? (
          <ProductSkeleton count={4} />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1.25rem' }}>
            {featuredProducts.map(p => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Store Map Discovery */}
      <section className="container">
        <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-xl)', padding: '2rem', border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Discover Nearby Stores</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Find verified local retailers offering live reservation</p>
            </div>
            <Link to="/stores" className="btn btn-primary btn-sm">
              <FiMapPin /> View All Stores Map
            </Link>
          </div>
          <StoreMap stores={stores} userLocation={userLocation} height={380} />
        </div>
      </section>

      {/* How ShelfSense Works */}
      <section className="container" style={{ padding: '2rem 0' }}>
        <div style={{ textAlign: 'center', maxWidth: 600, margin: '0 auto 3rem' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem' }}>How ShelfSense Works</h2>
          <p style={{ color: 'var(--text-muted)' }}>Three effortless steps to secure items before walking into a store</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem' }}>
          {[
            {
              step: '01',
              title: 'Search & Compare Stock',
              desc: 'Type the item you need to check real-time stock levels across local retail stores near your location.',
              icon: <FiSearch size={28} style={{ color: 'var(--primary-light)' }} />,
            },
            {
              step: '02',
              title: 'Reserve Instantly',
              desc: 'Click reserve to lock the product for 30 minutes. Retailers get notified immediately and hold it for you.',
              icon: <FiClock size={28} style={{ color: 'var(--secondary)' }} />,
            },
            {
              step: '03',
              title: 'Pick Up & Pay at Store',
              desc: 'Walk into the store, present your 6-digit reservation code, inspect your product, and complete purchase.',
              icon: <FiShoppingBag size={28} style={{ color: 'var(--accent)' }} />,
            },
          ].map((item, idx) => (
            <div key={idx} className="card" style={{ position: 'relative', overflow: 'hidden' }}>
              <div style={{
                position: 'absolute', top: '-10px', right: '10px',
                fontSize: '4rem', fontWeight: 900, opacity: 0.05,
                fontFamily: 'var(--font-display)',
              }}>{item.step}</div>
              <div style={{ marginBottom: '1.25rem' }}>{item.icon}</div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>{item.title}</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Retailer CTA */}
      <section className="container">
        <div style={{
          background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(6,182,212,0.15))',
          border: '1px solid rgba(99,102,241,0.3)',
          borderRadius: 'var(--radius-xl)',
          padding: '3rem 2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '2rem',
        }}>
          <div style={{ maxWidth: 540 }}>
            <span className="badge badge-warning" style={{ marginBottom: '0.75rem' }}>For Local Retailers</span>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.75rem' }}>Own a retail shop? Drive foot traffic today.</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.6 }}>
              Join ShelfSense to list your store, sync stock in real time, and receive guaranteed customer store visits.
            </p>
          </div>
          <Link to="/register?role=RETAILER" className="btn btn-primary btn-lg">
            Register Your Store <FiArrowRight />
          </Link>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
