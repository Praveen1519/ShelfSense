import React, { useState, useEffect } from 'react';
import { storeService, productService, reservationService, categoryService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import Modal, { ConfirmModal } from '../components/Modal';
import { StatsSkeleton, ListSkeleton } from '../components/LoadingSkeletons';
import { formatPrice, getAvailabilityBadge, formatDate, getImageUrl } from '../utils/helpers';
import toast from 'react-hot-toast';
import {
  FiShoppingBag as FiStore, FiPackage, FiBookmark, FiPlus, FiEdit, FiTrash2,
  FiCheckCircle, FiClock, FiDollarSign, FiSearch, FiRefreshCw
} from 'react-icons/fi';

const RetailerDashboard = () => {
  const { user } = useAuth();
  const { joinStoreRoom } = useSocket();

  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('inventory'); // 'inventory' | 'reservations' | 'store'

  // Verification Code state for completing reservations
  const [verificationCode, setVerificationCode] = useState('');
  const [verifying, setVerifying] = useState(false);

  // Add / Edit Product Modal state
  const [productModal, setProductModal] = useState({ isOpen: false, product: null });
  const [productForm, setProductForm] = useState({
    name: '', category: '', brand: '', mrp: '', sellingPrice: '',
    stockQuantity: '', description: '', sku: '', barcode: '',
  });
  const [images, setImages] = useState([]);
  const [savingProduct, setSavingProduct] = useState(false);

  // Delete product state
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: null });
  const [deleting, setDeleting] = useState(false);

  // Quick Stock Edit state
  const [stockEditId, setStockEditId] = useState(null);
  const [newStockVal, setNewStockVal] = useState('');

  useEffect(() => {
    fetchStoreData();
    fetchCategories();
  }, []);

  useEffect(() => {
    if (store?._id) {
      joinStoreRoom(store._id);
    }
  }, [store]);

  const fetchCategories = async () => {
    try {
      const res = await categoryService.getCategories();
      setCategories(res.data.data || []);
    } catch {}
  };

  const fetchStoreData = async () => {
    setLoading(true);
    try {
      const storeRes = await storeService.getMyStore();
      const storeData = storeRes.data.data;
      setStore(storeData);

      if (storeData) {
        const [prodRes, resRes] = await Promise.all([
          productService.getProducts({ storeId: storeData._id, limit: 100 }),
          reservationService.getReservations({ storeId: storeData._id }),
        ]);
        setProducts(prodRes.data.data || []);
        setReservations(resRes.data.data || []);
      }
    } catch (err) {
      console.error('Error fetching retailer store data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Handle Quick Stock Update
  const handleUpdateStock = async (productId) => {
    if (newStockVal === '' || Number(newStockVal) < 0) return;
    try {
      await productService.updateStock(productId, { stockQuantity: Number(newStockVal) });
      toast.success('Stock updated live! ⚡');
      setStockEditId(null);
      fetchStoreData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update stock');
    }
  };

  // Open Product Modal (Create or Edit)
  const openProductModal = (product = null) => {
    if (product) {
      setProductForm({
        name: product.name,
        category: product.category?._id || product.category || '',
        brand: product.brand || '',
        mrp: product.mrp,
        sellingPrice: product.sellingPrice,
        stockQuantity: product.stockQuantity,
        description: product.description || '',
        sku: product.sku || '',
        barcode: product.barcode || '',
      });
    } else {
      setProductForm({
        name: '', category: categories[0]?._id || '', brand: '', mrp: '', sellingPrice: '',
        stockQuantity: '', description: '', sku: `SKU-${Math.floor(1000 + Math.random() * 9000)}`, barcode: '',
      });
    }
    setImages([]);
    setProductModal({ isOpen: true, product });
  };

  // Save Product (Create / Update)
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!productForm.name || !productForm.category || !productForm.mrp || !productForm.sellingPrice || productForm.stockQuantity === '') {
      toast.error('Please fill in all required fields.');
      return;
    }
    setSavingProduct(true);
    try {
      const formData = new FormData();
      Object.entries(productForm).forEach(([k, v]) => formData.append(k, v));
      images.forEach(img => formData.append('images', img));

      if (productModal.product) {
        await productService.updateProduct(productModal.product._id, formData);
        toast.success('Product updated! 📦');
      } else {
        await productService.createProduct(formData);
        toast.success('New product added to inventory! 🎉');
      }
      setProductModal({ isOpen: false, product: null });
      fetchStoreData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save product');
    } finally {
      setSavingProduct(false);
    }
  };

  // Delete product
  const handleDeleteProduct = async () => {
    if (!deleteModal.id) return;
    setDeleting(true);
    try {
      await productService.deleteProduct(deleteModal.id);
      toast.success('Product deleted.');
      setDeleteModal({ isOpen: false, id: null });
      fetchStoreData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete product');
    } finally {
      setDeleting(false);
    }
  };

  // Complete Reservation via Verification Code
  const handleCompleteReservation = async (e) => {
    e.preventDefault();
    if (!verificationCode.trim()) return;
    setVerifying(true);
    try {
      const cleanCode = verificationCode.trim().toUpperCase();
      const target = reservations.find(r => 
        (r.reservationCode === cleanCode ||
         r.reservationCode === `SS-RES-${cleanCode}` ||
         r.reservationCode?.endsWith(cleanCode)) && r.status === 'ACTIVE'
      );
      if (!target) {
        toast.error('Invalid or expired reservation code!');
        setVerifying(false);
        return;
      }
      await reservationService.completeReservation(target._id);
      toast.success('Reservation completed & sale recorded! ✅');
      setVerificationCode('');
      fetchStoreData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to complete reservation');
    } finally {
      setVerifying(false);
    }
  };

  if (loading) return <div className="page container"><StatsSkeleton /></div>;

  if (!store) {
    return (
      <div className="page container">
        <div className="card" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
          <h2>No Store Registered</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>You haven't set up your store profile yet.</p>
          <button className="btn btn-primary" onClick={() => fetchStoreData()}>Refresh</button>
        </div>
      </div>
    );
  }

  const activeReservations = reservations.filter(r => r.status === 'ACTIVE');
  const completedReservations = reservations.filter(r => r.status === 'COMPLETED');
  const totalRevenue = completedReservations.reduce((sum, r) => sum + (r.reservedPrice || 0), 0);

  return (
    <div className="page">
      <div className="container">
        {/* Banner */}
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.375rem' }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>{store.name}</h1>
              {store.isApproved ? (
                <span className="badge badge-success">Verified</span>
              ) : (
                <span className="badge badge-warning">Pending Approval</span>
              )}
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              📍 {store.address}, {store.city} • Managed by {user.name}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="btn btn-primary" onClick={() => openProductModal()}>
              <FiPlus /> Add New Product
            </button>
          </div>
        </div>

        {/* Verification Code Box (Quick Pickup Desk) */}
        <div className="card" style={{ marginBottom: '2rem', background: 'var(--surface-3)', border: '1px solid var(--primary)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FiCheckCircle style={{ color: 'var(--success)' }} /> Store Counter Pickup Verification
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Enter customer's 6-digit reservation code to confirm pickup & complete sale</p>
            </div>

            <form onSubmit={handleCompleteReservation} style={{ display: 'flex', gap: '0.5rem', flex: 1, maxWidth: 360 }}>
              <input
                type="text"
                className="form-input"
                style={{ textTransform: 'uppercase', fontFamily: 'monospace', fontWeight: 700, letterSpacing: '0.1em' }}
                placeholder="e.g. A1B2C3"
                value={verificationCode}
                onChange={e => setVerificationCode(e.target.value)}
                maxLength={6}
              />
              <button type="submit" className="btn btn-success" disabled={verifying}>
                {verifying ? 'Verifying...' : 'Complete Pickup'}
              </button>
            </form>
          </div>
        </div>

        {/* Stats Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          {[
            { label: 'Total Products', value: products.length, icon: <FiPackage size={20} />, color: '#818cf8' },
            { label: 'Active Holds', value: activeReservations.length, icon: <FiClock size={20} />, color: '#fbbf24' },
            { label: 'Completed Pickups', value: completedReservations.length, icon: <FiCheckCircle size={20} />, color: '#34d399' },
            { label: 'Total Sales Revenue', value: formatPrice(totalRevenue), icon: <FiDollarSign size={20} />, color: '#22d3ee' },
          ].map((s, i) => (
            <div key={i} className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', background: `${s.color}15`, color: s.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {s.icon}
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>{s.label}</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>{s.value}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Tab Buttons */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
          {[
            { key: 'inventory', label: `Inventory (${products.length})`, icon: <FiPackage /> },
            { key: 'reservations', label: `Store Reservations (${reservations.length})`, icon: <FiBookmark /> },
          ].map(t => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`btn ${activeTab === t.key ? 'btn-secondary' : 'btn-ghost'}`}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Inventory View */}
        {activeTab === 'inventory' && (
          <div className="table-wrapper card" style={{ padding: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>MRP</th>
                  <th>Selling Price</th>
                  <th>Live Stock</th>
                  <th>Reserved</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                      No products in store inventory. Click "+ Add New Product" to start selling.
                    </td>
                  </tr>
                ) : (
                  products.map(p => {
                    const badge = getAvailabilityBadge(p);
                    const isEditingStock = stockEditId === p._id;

                    return (
                      <tr key={p._id}>
                        <td style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <img src={getImageUrl(p.images?.[0])} alt="" style={{ width: 40, height: 40, borderRadius: 6, objectFit: 'cover', background: 'var(--surface-3)' }} />
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.brand}</div>
                          </div>
                        </td>
                        <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{p.sku}</td>
                        <td>{p.category?.name || 'Uncategorized'}</td>
                        <td style={{ textDecoration: 'line-through', color: 'var(--text-muted)' }}>{formatPrice(p.mrp)}</td>
                        <td style={{ fontWeight: 700 }}>{formatPrice(p.sellingPrice)}</td>
                        <td>
                          {isEditingStock ? (
                            <div style={{ display: 'flex', gap: '0.25rem' }}>
                              <input
                                type="number"
                                className="form-input"
                                style={{ width: 70, padding: '0.2rem 0.4rem', fontSize: '0.8rem' }}
                                value={newStockVal}
                                onChange={e => setNewStockVal(e.target.value)}
                              />
                              <button className="btn btn-success btn-sm btn-icon" onClick={() => handleUpdateStock(p._id)}>✓</button>
                              <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setStockEditId(null)}>✕</button>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span className={`badge ${badge.className}`}>{p.stockQuantity}</span>
                              <button
                                className="btn btn-ghost btn-icon btn-sm"
                                title="Quick update stock"
                                onClick={() => { setStockEditId(p._id); setNewStockVal(p.stockQuantity); }}
                              >
                                <FiEdit size={12} />
                              </button>
                            </div>
                          )}
                        </td>
                        <td style={{ fontWeight: 600, color: 'var(--warning)' }}>{p.reservedQuantity || 0}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.375rem' }}>
                            <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openProductModal(p)} title="Edit product">
                              <FiEdit size={14} />
                            </button>
                            <button className="btn btn-danger btn-sm btn-icon" onClick={() => setDeleteModal({ isOpen: true, id: p._id })} title="Delete product">
                              <FiTrash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Reservations View */}
        {activeTab === 'reservations' && (
          <div className="table-wrapper card" style={{ padding: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Customer</th>
                  <th>Product</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Reserved At</th>
                </tr>
              </thead>
              <tbody>
                {reservations.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                      No customer reservations recorded yet.
                    </td>
                  </tr>
                ) : (
                  reservations.map(r => (
                    <tr key={r._id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--primary-light)' }}>#{r.reservationCode}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{r.customer?.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.customer?.phone}</div>
                      </td>
                      <td>{r.product?.name}</td>
                      <td>{formatPrice(r.reservedPrice)}</td>
                      <td>
                        <span className={`badge ${r.status === 'ACTIVE' ? 'badge-success' : r.status === 'COMPLETED' ? 'badge-info' : 'badge-danger'}`}>
                          {r.status}
                        </span>
                      </td>
                      <td>{formatDate(r.createdAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Product Modal (Create / Edit) */}
        <Modal
          isOpen={productModal.isOpen}
          onClose={() => setProductModal({ isOpen: false, product: null })}
          title={productModal.product ? 'Edit Product' : 'Add New Product'}
          size="lg"
        >
          <form onSubmit={handleSaveProduct}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Product Name *</label>
                <input type="text" className="form-input" placeholder="e.g. Sony WH-1000XM5 Headphones" value={productForm.name} onChange={e => setProductForm(p => ({ ...p, name: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Brand</label>
                <input type="text" className="form-input" placeholder="e.g. Sony" value={productForm.brand} onChange={e => setProductForm(p => ({ ...p, brand: e.target.value }))} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select className="form-input" value={productForm.category} onChange={e => setProductForm(p => ({ ...p, category: e.target.value }))} required>
                  <option value="">Select Category</option>
                  {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">MRP (₹) *</label>
                <input type="number" className="form-input" placeholder="29990" value={productForm.mrp} onChange={e => setProductForm(p => ({ ...p, mrp: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Selling Price (₹) *</label>
                <input type="number" className="form-input" placeholder="24990" value={productForm.sellingPrice} onChange={e => setProductForm(p => ({ ...p, sellingPrice: e.target.value }))} required />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Stock Quantity *</label>
                <input type="number" className="form-input" placeholder="10" value={productForm.stockQuantity} onChange={e => setProductForm(p => ({ ...p, stockQuantity: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">SKU</label>
                <input type="text" className="form-input" value={productForm.sku} onChange={e => setProductForm(p => ({ ...p, sku: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Barcode</label>
                <input type="text" className="form-input" placeholder="Optional" value={productForm.barcode} onChange={e => setProductForm(p => ({ ...p, barcode: e.target.value }))} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input" rows={3} placeholder="Detailed product specifications and features..." value={productForm.description} onChange={e => setProductForm(p => ({ ...p, description: e.target.value }))} />
            </div>

            <div className="form-group">
              <label className="form-label">Product Images</label>
              <input type="file" className="form-input" accept="image/*" multiple onChange={e => setImages(Array.from(e.target.files))} />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Upload up to 4 images (PNG, JPG, WebP)</span>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setProductModal({ isOpen: false, product: null })}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={savingProduct}>
                {savingProduct ? 'Saving...' : productModal.product ? 'Update Product' : 'Add to Inventory'}
              </button>
            </div>
          </form>
        </Modal>

        {/* Delete Confirmation Modal */}
        <ConfirmModal
          isOpen={deleteModal.isOpen}
          onClose={() => setDeleteModal({ isOpen: false, id: null })}
          onConfirm={handleDeleteProduct}
          title="Delete Product"
          message="Are you sure you want to delete this product from store inventory?"
          confirmLabel="Delete"
          variant="danger"
          loading={deleting}
        />
      </div>
    </div>
  );
};

export default RetailerDashboard;
