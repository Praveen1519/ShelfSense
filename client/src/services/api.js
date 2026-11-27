import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
});

// Request interceptor – attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('shelfsense_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor – handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('shelfsense_token');
      localStorage.removeItem('shelfsense_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ======== Auth API ========
export const authService = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
};

// ======== User Profile API ========
export const userService = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  changePassword: (data) => api.patch('/users/change-password', data),
};

// ======== Products API ========
export const productService = {
  getProducts: (params) => api.get('/products', { params }),
  getProduct: (id, params) => api.get(`/products/${id}`, { params }),
  createProduct: (data) => api.post('/products', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateProduct: (id, data) => api.put(`/products/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateStock: (id, data) => api.patch(`/products/${id}/stock`, data),
  deleteProduct: (id) => api.delete(`/products/${id}`),
};

// ======== Stores API ========
export const storeService = {
  getStores: (params) => api.get('/stores', { params }),
  getStore: (id, params) => api.get(`/stores/${id}`, { params }),
  getMyStore: () => api.get('/stores/my-store'),
  createStore: (data) => api.post('/stores', data),
  updateStore: (id, data) => api.put(`/stores/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

// ======== Reservations API ========
export const reservationService = {
  createReservation: (data) => api.post('/reservations', data),
  getReservations: (params) => api.get('/reservations', { params }),
  getReservation: (id) => api.get(`/reservations/${id}`),
  cancelReservation: (id) => api.patch(`/reservations/${id}/cancel`),
  completeReservation: (id) => api.patch(`/reservations/${id}/complete`),
};

// ======== Categories API ========
export const categoryService = {
  getCategories: () => api.get('/categories'),
  createCategory: (data) => api.post('/categories', data),
  updateCategory: (id, data) => api.put(`/categories/${id}`, data),
  deleteCategory: (id) => api.delete(`/categories/${id}`),
};

// ======== Reviews API ========
export const reviewService = {
  getReviews: (params) => api.get('/reviews', { params }),
  createReview: (data) => api.post('/reviews', data),
};

// ======== Wishlist API ========
export const wishlistService = {
  getWishlist: () => api.get('/wishlist'),
  addToWishlist: (productId) => api.post('/wishlist', { productId }),
  removeFromWishlist: (productId) => api.delete(`/wishlist/${productId}`),
};

// ======== Notifications API ========
export const notificationService = {
  getNotifications: () => api.get('/notifications'),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/notifications/read-all'),
};

// ======== Admin API ========
export const adminService = {
  getStats: () => api.get('/admin/stats'),
  getUsers: () => api.get('/admin/users'),
  getRetailers: (params) => api.get('/admin/retailers', { params }),
  approveRetailer: (storeId) => api.patch(`/admin/retailers/${storeId}/approve`),
  rejectRetailer: (storeId) => api.patch(`/admin/retailers/${storeId}/reject`),
  suspendRetailer: (storeId) => api.patch(`/admin/retailers/${storeId}/suspend`),
};

export default api;
