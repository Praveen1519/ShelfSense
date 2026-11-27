import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { productService, reviewService, reservationService, wishlistService } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from '../components/LoadingSkeletons';
import ProductCard from '../components/ProductCard';
import { formatPrice, getAvailabilityBadge, getDiscount, formatDate, getImageUrl, renderStars } from '../utils/helpers';
import toast from 'react-hot-toast';
import {
  FiMapPin, FiStar, FiPackage, FiHeart, FiNavigation,
  FiClock, FiPhone, FiShoppingBag, FiChevronRight, FiShoppingBag as FiStore
} from 'react-icons/fi';

const ProductDetailPage = () => {
  const { id } = useParams();
  const { user, isCustomer } = useAuth();
  const { joinProductRoom, leaveProductRoom, stockUpdates } = useSocket();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [reserving, setReserving] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);

  useEffect(() => {
    fetchProduct();
    joinProductRoom(id);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {}
      );
    }
    return () => leaveProductRoom(id);
  }, [id]);

  const fetchProduct = async () => {
    setLoading(true);
    try {
      const params = userLocation ? { lat: userLocation.lat, lng: userLocation.lng } : {};
      const res = await productService.getProduct(id, params);
      setData(res.data.data);

      // Fetch reviews
      const revRes = await reviewService.getReviews({ productId: id });
      setReviews(revRes.data.data || []);
    } catch {
      toast.error('Product not found');
      navigate('/products');
    } finally {
      setLoading(false);
    }
  };

  // Live stock updates from socket
  const product = (data?.product && stockUpdates[data.product._id])
    ? { ...data.product, ...stockUpdates[data.product._id] }
    : data?.product;

  if (loading) return <PageLoader />;
  if (!product) return null;

  const badge = getAvailabilityBadge(product);
  const discount = getDiscount(product.mrp, product.sellingPrice);
  const availableStock = product.availableStock ?? Math.max(0, (product.stockQuantity || 0) - (product.reservedQuantity || 0));

  const handleReserve = async () => {
    if (!isCustomer) {
      toast.error('Please log in as a Customer to reserve.');
      navigate(`/login?redirect=/products/${id}`);
      return;
    }
    if (availableStock === 0) {
      toast.error('Product is out of stock.');
      return;
    }
    setReserving(true);
    try {
      const res = await reservationService.createReservation({ productId: product._id });
      toast.success('Product reserved for 30 minutes! 🎉');
      navigate('/reservations');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reservation failed');
    } finally {
      setReserving(false);
    }
  };

  const handleWishlist = async () => {
    if (!isCustomer) { toast.error('Please log in as a Customer.'); return; }
    try {
      await wishlistService.addToWishlist(product._id);
      toast.success('Added to wishlist! ❤️');
    } catch (err) {
      if (err.response?.data?.message?.includes('already')) toast('Already in wishlist', { icon: '❤️' });
      else toast.error('Failed to add to wishlist');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isCustomer) { toast.error('Please log in as a Customer.'); return; }
    if (!reviewForm.comment.trim()) { toast.error('Please write a comment.'); return; }
    setSubmittingReview(true);
    try {
      await reviewService.createReview({ productId: product._id, storeId: product.store._id, ...reviewForm });
      toast.success('Review submitted! ⭐');
      setShowReviewForm(false);
      const revRes = await reviewService.getReviews({ productId: id });
      setReviews(revRes.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const images = product.images?.length > 0
    ? product.images.map(getImageUrl)
    : ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80'];

  return (
    <div className="page">
      <div className="container">
        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          <Link to="/products" style={{ color: 'var(--text-muted)' }}>Products</Link>
          <FiChevronRight size={12} />
          <span style={{ color: 'var(--text-secondary)' }}>{product.category?.name}</span>
          <FiChevronRight size={12} />
          <span style={{ color: 'var(--text-primary)' }}>{product.name}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2.5rem' }}>
          {/* Images */}
          <div>
            <div style={{ borderRadius: 'var(--radius-xl)', overflow: 'hidden', background: 'var(--surface-3)', aspectRatio: '1', marginBottom: '0.75rem' }}>
              <motion.img
                key={selectedImage}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                src={images[selectedImage]}
                alt={product.name}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                onError={e => { e.target.src = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80'; }}
              />
            </div>
            {images.length > 1 && (
              <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto' }}>
                {images.map((img, i) => (
                  <button key={i} onClick={() => setSelectedImage(i)} style={{
                    width: 64, height: 64, flexShrink: 0, border: `2px solid ${selectedImage === i ? 'var(--primary)' : 'var(--border)'}`,
                    borderRadius: 'var(--radius-sm)', overflow: 'hidden', cursor: 'pointer', padding: 0, background: 'var(--surface-3)'
                  }}>
                    <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Brand */}
            <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--primary-light)' }}>
              {product.brand} • {product.category?.name}
            </span>

            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, lineHeight: 1.25 }}>{product.name}</h1>

            {/* Rating */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ color: 'var(--accent)', fontSize: '1rem' }}>{renderStars(product.rating)}</span>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{Number(product.rating || 0).toFixed(1)} ({product.numReviews || 0} reviews)</span>
            </div>

            {/* Availability badge - live! */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span className={`badge ${badge.className}`} style={{ fontSize: '0.75rem' }}>
                <span style={{ animation: 'pulse 2s infinite' }}>●</span> {badge.label}
              </span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <FiPackage size={12} style={{ marginRight: 4 }} />
                {availableStock} units available
              </span>
              <span style={{ fontSize: '0.7rem', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <span className="pulse-dot" /> Live
              </span>
            </div>

            {/* Price */}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)' }}>{formatPrice(product.sellingPrice)}</span>
              {product.mrp > product.sellingPrice && (
                <>
                  <span style={{ fontSize: '1.1rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>{formatPrice(product.mrp)}</span>
                  <span className="badge badge-warning">{discount}% OFF</span>
                </>
              )}
            </div>

            {/* SKU / Barcode */}
            <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              <span>SKU: {product.sku}</span>
              {product.barcode && <span>Barcode: {product.barcode}</span>}
            </div>

            {/* Description */}
            {product.description && (
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.8, fontSize: '0.9rem' }}>{product.description}</p>
            )}

            {/* Store info */}
            {product.store && (
              <div style={{ background: 'var(--surface-3)', borderRadius: 'var(--radius-md)', padding: '1rem', border: '1px solid var(--border)' }}>
                <Link to={`/stores/${product.store._id}`} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 8, background: 'linear-gradient(135deg, var(--primary), var(--secondary))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', flexShrink: 0 }}>🏪</div>
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.9rem' }}>{product.store.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', gap: '0.75rem' }}>
                      <span><FiStar size={10} /> {Number(product.store.rating || 0).toFixed(1)}</span>
                      {product.distance && <span><FiMapPin size={10} /> {product.distance} km away</span>}
                      <span>{product.store.city}</span>
                    </div>
                  </div>
                </Link>
              </div>
            )}

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                className={`btn ${availableStock > 0 ? 'btn-primary' : 'btn-secondary'} btn-lg`}
                style={{ flex: 1 }}
                onClick={handleReserve}
                disabled={reserving || availableStock === 0}
              >
                <FiShoppingBag />
                {reserving ? 'Reserving...' : availableStock > 0 ? 'Reserve Now (30 min)' : 'Out of Stock'}
              </button>
              <button className="btn btn-ghost" style={{ padding: '0.875rem' }} onClick={handleWishlist}>
                <FiHeart />
              </button>
              {product.store?.latitude && (
                <a
                  href={`https://www.openstreetmap.org/directions?to=${product.store.latitude},${product.store.longitude}`}
                  target="_blank" rel="noreferrer"
                  className="btn btn-ghost"
                  style={{ padding: '0.875rem' }}
                >
                  <FiNavigation />
                </a>
              )}
            </div>

            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center' }}>
              🕐 Reservations hold your item for 30 minutes. Visit the store to complete purchase.
            </p>
          </div>
        </div>

        {/* Reviews */}
        <div style={{ marginTop: '3rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Customer Reviews ({reviews.length})</h2>
            {isCustomer && (
              <button className="btn btn-ghost btn-sm" onClick={() => setShowReviewForm(p => !p)}>
                {showReviewForm ? 'Cancel' : '+ Write Review'}
              </button>
            )}
          </div>

          {/* Review form */}
          {showReviewForm && (
            <motion.form
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              onSubmit={handleSubmitReview}
              style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', marginBottom: '1.5rem' }}
            >
              <div className="form-group">
                <label className="form-label">Rating</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {[1, 2, 3, 4, 5].map(star => (
                    <button key={star} type="button" onClick={() => setReviewForm(p => ({ ...p, rating: star }))}
                      style={{ fontSize: '1.5rem', background: 'none', border: 'none', cursor: 'pointer', color: star <= reviewForm.rating ? 'var(--accent)' : 'var(--text-muted)', transition: 'var(--transition)' }}>
                      ★
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Comment</label>
                <textarea className="form-input" rows={4} placeholder="Share your experience with this product..."
                  value={reviewForm.comment} onChange={e => setReviewForm(p => ({ ...p, comment: e.target.value }))} />
              </div>
              <button type="submit" className="btn btn-primary" disabled={submittingReview}>
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </motion.form>
          )}

          {reviews.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', padding: '2rem 0' }}>No reviews yet. Be the first to review this product!</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {reviews.map(review => (
                <div key={review._id} style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <div>
                      <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{review.customer?.name}</span>
                      <span style={{ marginLeft: '0.75rem', color: 'var(--accent)' }}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDate(review.createdAt)}</span>
                  </div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{review.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Other stores */}
        {data?.otherStores?.length > 0 && (
          <div style={{ marginTop: '3rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem' }}>Also Available At</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1.25rem' }}>
              {data.otherStores.slice(0, 4).map(p => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductDetailPage;
