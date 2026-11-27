// Format price to Indian Rupee format
export const formatPrice = (price) => {
  if (!price && price !== 0) return '₹0';
  return `₹${Number(price).toLocaleString('en-IN')}`;
};

// Get availability status badge info
export const getAvailabilityBadge = (product) => {
  const stock = product.availableStock ?? (product.stockQuantity - (product.reservedQuantity || 0));
  if (stock > 5) return { label: 'IN STOCK', className: 'badge-success', dot: '●' };
  if (stock >= 1) return { label: 'LOW STOCK', className: 'badge-warning', dot: '●' };
  return { label: 'OUT OF STOCK', className: 'badge-danger', dot: '●' };
};

// Get status badge info for reservations
export const getReservationBadge = (status) => {
  const map = {
    ACTIVE: { label: 'Active', className: 'badge-success' },
    COMPLETED: { label: 'Completed', className: 'badge-info' },
    CANCELLED: { label: 'Cancelled', className: 'badge-danger' },
    EXPIRED: { label: 'Expired', className: 'badge-warning' },
  };
  return map[status] || { label: status, className: 'badge-primary' };
};

// Format distance
export const formatDistance = (dist) => {
  if (dist === null || dist === undefined) return 'N/A';
  return dist < 1 ? `${Math.round(dist * 1000)}m` : `${dist} km`;
};

// Calculate discount percentage
export const getDiscount = (mrp, sellingPrice) => {
  if (!mrp || mrp <= sellingPrice) return 0;
  return Math.round(((mrp - sellingPrice) / mrp) * 100);
};

// Format date
export const formatDate = (dateStr) => {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// Format relative time (e.g., "5 minutes ago")
export const timeAgo = (dateStr) => {
  const now = new Date();
  const date = new Date(dateStr);
  const diff = Math.floor((now - date) / 1000);

  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
};

// Get time remaining for reservation
export const getTimeRemaining = (expiresAt) => {
  const now = new Date();
  const expiry = new Date(expiresAt);
  const diff = Math.max(0, Math.floor((expiry - now) / 1000));

  if (diff === 0) return 'Expired';
  const mins = Math.floor(diff / 60);
  const secs = diff % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// Truncate string
export const truncate = (str, n = 100) => {
  if (!str) return '';
  return str.length > n ? str.slice(0, n) + '...' : str;
};

// Get image URL from path
export const getImageUrl = (path) => {
  if (!path) return 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80';
  if (path.startsWith('http')) return path;
  const baseUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001';
  return `${baseUrl}${path}`;
};

// Star rating display
export const renderStars = (rating, max = 5) => {
  const stars = [];
  for (let i = 1; i <= max; i++) {
    stars.push(i <= Math.round(rating) ? '★' : '☆');
  }
  return stars.join('');
};
