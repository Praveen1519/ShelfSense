import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { productService, categoryService } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import { ProductSkeleton } from '../components/LoadingSkeletons';
import { FiSearch, FiFilter, FiX, FiMapPin, FiSliders } from 'react-icons/fi';

const ProductsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isCustomer } = useAuth();
  const { stockUpdates } = useSocket();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [userLocation, setUserLocation] = useState(null);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    brand: '',
    minPrice: '',
    maxPrice: '',
    availability: 'all',
    sort: 'newest',
  });

  useEffect(() => {
    fetchCategories();
    // Try get user location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {} // Silently fail
      );
    }
  }, []);

  useEffect(() => {
    setPage(1);
    fetchProducts(1);
  }, [filters, userLocation]);

  const fetchCategories = async () => {
    try {
      const res = await categoryService.getCategories();
      setCategories(res.data.data);
    } catch {}
  };

  const fetchProducts = async (pageNum = 1) => {
    setLoading(true);
    try {
      const params = {
        page: pageNum,
        limit: 20,
        sort: filters.sort,
        ...(filters.search && { search: filters.search }),
        ...(filters.category && { category: filters.category }),
        ...(filters.brand && { brand: filters.brand }),
        ...(filters.minPrice && { minPrice: filters.minPrice }),
        ...(filters.maxPrice && { maxPrice: filters.maxPrice }),
        ...(filters.availability !== 'all' && { availability: filters.availability }),
        ...(userLocation && { lat: userLocation.lat, lng: userLocation.lng }),
      };
      const res = await productService.getProducts(params);
      setProducts(res.data.data || []);
      setTotalCount(res.data.count || 0);
      setTotalPages(res.data.pages || 1);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    if (key === 'search') {
      setSearchParams(value ? { search: value } : {});
    }
  };

  const clearFilters = () => {
    setFilters({ search: '', category: '', brand: '', minPrice: '', maxPrice: '', availability: 'all', sort: 'newest' });
    setSearchParams({});
  };

  // Merge real-time updates from socket
  const displayedProducts = products.map(p => stockUpdates[p._id] || p);

  const sortOptions = [
    { value: 'newest', label: 'Newest First' },
    { value: 'nearest', label: 'Nearest' },
    { value: 'price_asc', label: 'Price: Low to High' },
    { value: 'price_desc', label: 'Price: High to Low' },
    { value: 'rating', label: 'Highest Rated' },
  ];

  const availabilityOptions = [
    { value: 'all', label: 'All Products' },
    { value: 'in_stock', label: 'In Stock Only' },
    { value: 'low_stock', label: 'Low Stock' },
  ];

  return (
    <div className="page">
      <div className="container">
        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem' }}>
            {filters.search ? `Search: "${filters.search}"` : 'Browse Products'}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {loading ? 'Searching...' : `${totalCount} products found across verified stores`}
            {userLocation && <span style={{ marginLeft: '0.5rem' }}>📍 Near your location</span>}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>
          {/* Filters sidebar */}
          <motion.div
            initial={false}
            animate={{ x: showFilters ? 0 : -300, opacity: showFilters ? 1 : 0 }}
            style={{
              width: 260, flexShrink: 0,
              background: 'var(--surface-2)', borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border)', padding: '1.5rem',
              position: 'sticky', top: '80px',
              display: showFilters || window.innerWidth >= 1024 ? 'block' : 'none',
            }}
            className="hidden-mobile"
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 700 }}>Filters</h3>
              <button className="btn btn-ghost btn-sm" onClick={clearFilters}>Clear</button>
            </div>

            {/* Search */}
            <div className="form-group">
              <label className="form-label">Search</label>
              <div style={{ position: 'relative' }}>
                <FiSearch style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} size={14} />
                <input className="form-input" style={{ paddingLeft: '2.25rem' }} placeholder="Product name, brand..." value={filters.search}
                  onChange={e => handleFilterChange('search', e.target.value)} />
              </div>
            </div>

            {/* Category */}
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-input" value={filters.category} onChange={e => handleFilterChange('category', e.target.value)}>
                <option value="">All Categories</option>
                {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>

            {/* Brand */}
            <div className="form-group">
              <label className="form-label">Brand</label>
              <input className="form-input" placeholder="Samsung, Apple..." value={filters.brand}
                onChange={e => handleFilterChange('brand', e.target.value)} />
            </div>

            {/* Price Range */}
            <div className="form-group">
              <label className="form-label">Price Range (₹)</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input className="form-input" type="number" placeholder="Min" value={filters.minPrice}
                  onChange={e => handleFilterChange('minPrice', e.target.value)} />
                <input className="form-input" type="number" placeholder="Max" value={filters.maxPrice}
                  onChange={e => handleFilterChange('maxPrice', e.target.value)} />
              </div>
            </div>

            {/* Availability */}
            <div className="form-group">
              <label className="form-label">Availability</label>
              {availabilityOptions.map(opt => (
                <label key={opt.value} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', cursor: 'pointer', fontSize: '0.875rem', color: filters.availability === opt.value ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                  <input type="radio" name="availability" value={opt.value} checked={filters.availability === opt.value}
                    onChange={() => handleFilterChange('availability', opt.value)} />
                  {opt.label}
                </label>
              ))}
            </div>
          </motion.div>

          {/* Main content */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Toolbar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button className="btn btn-ghost btn-sm show-mobile" onClick={() => setShowFilters(p => !p)}>
                  <FiFilter size={14} /> Filters
                </button>
                {/* Active filter chips */}
                {filters.category && (
                  <span className="badge badge-primary" style={{ cursor: 'pointer' }} onClick={() => handleFilterChange('category', '')}>
                    {categories.find(c => c._id === filters.category)?.name} <FiX size={10} />
                  </span>
                )}
                {filters.brand && (
                  <span className="badge badge-primary" style={{ cursor: 'pointer' }} onClick={() => handleFilterChange('brand', '')}>
                    {filters.brand} <FiX size={10} />
                  </span>
                )}
                {filters.availability !== 'all' && (
                  <span className="badge badge-warning" style={{ cursor: 'pointer' }} onClick={() => handleFilterChange('availability', 'all')}>
                    {availabilityOptions.find(o => o.value === filters.availability)?.label} <FiX size={10} />
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FiSliders size={14} style={{ color: 'var(--text-muted)' }} />
                <select className="form-input" style={{ width: 'auto', padding: '0.375rem 0.75rem', fontSize: '0.8rem' }}
                  value={filters.sort} onChange={e => handleFilterChange('sort', e.target.value)}>
                  {sortOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>

            {loading ? (
              <ProductSkeleton count={12} />
            ) : displayedProducts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '5rem 2rem' }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🔍</div>
                <h3 style={{ marginBottom: '0.5rem' }}>No products found</h3>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Try adjusting your filters or search terms.</p>
                <button className="btn btn-primary" onClick={clearFilters}>Clear Filters</button>
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1.25rem' }}>
                  {displayedProducts.map(product => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginTop: '2rem' }}>
                    <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => { setPage(p => p - 1); fetchProducts(page - 1); }}>← Prev</button>
                    <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Page {page} of {totalPages}</span>
                    <button className="btn btn-ghost btn-sm" disabled={page >= totalPages} onClick={() => { setPage(p => p + 1); fetchProducts(page + 1); }}>Next →</button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductsPage;
