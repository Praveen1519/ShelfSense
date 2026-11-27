import React, { useState, useEffect } from 'react';
import { adminService, categoryService } from '../services/api';
import { StatsSkeleton } from '../components/LoadingSkeletons';
import Modal, { ConfirmModal } from '../components/Modal';
import { formatPrice, formatDate } from '../utils/helpers';
import toast from 'react-hot-toast';
import {
  FiUsers, FiShoppingBag as FiStore, FiPackage, FiBookmark, FiCheckCircle,
  FiXCircle, FiSlash, FiPlus, FiGrid, FiShield
} from 'react-icons/fi';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [retailers, setRetailers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('retailers'); // 'retailers' | 'categories'

  // New Category Modal
  const [catModal, setCatModal] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', icon: '📦', description: '' });
  const [savingCat, setSavingCat] = useState(false);

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, retRes, catRes] = await Promise.all([
        adminService.getStats(),
        adminService.getRetailers(),
        categoryService.getCategories(),
      ]);
      setStats(statsRes.data.data);
      setRetailers(retRes.data.data || []);
      setCategories(catRes.data.data || []);
    } catch (err) {
      console.error('Error fetching admin stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (storeId) => {
    try {
      await adminService.approveRetailer(storeId);
      toast.success('Retailer store approved! Store is now visible on ShelfSense.');
      fetchAdminData();
    } catch (err) {
      toast.error('Failed to approve retailer');
    }
  };

  const handleReject = async (storeId) => {
    try {
      await adminService.rejectRetailer(storeId);
      toast.success('Retailer store rejected.');
      fetchAdminData();
    } catch (err) {
      toast.error('Failed to reject retailer');
    }
  };

  const handleSuspend = async (storeId) => {
    try {
      await adminService.suspendRetailer(storeId);
      toast.success('Retailer store suspended.');
      fetchAdminData();
    } catch (err) {
      toast.error('Failed to suspend retailer');
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!catForm.name.trim()) return;
    setSavingCat(true);
    try {
      await categoryService.createCategory(catForm);
      toast.success('New category added!');
      setCatModal(false);
      setCatForm({ name: '', icon: '📦', description: '' });
      fetchAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add category');
    } finally {
      setSavingCat(false);
    }
  };

  if (loading) return <div className="page container"><StatsSkeleton /></div>;

  return (
    <div className="page">
      <div className="container">
        {/* Banner */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(239,68,68,0.15), rgba(99,102,241,0.1))',
          borderRadius: 'var(--radius-xl)',
          padding: '2rem',
          border: '1px solid rgba(239,68,68,0.2)',
          marginBottom: '2rem',
          display: 'flex',
          justify: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}>
          <div>
            <span className="badge badge-danger" style={{ marginBottom: '0.5rem' }}>Admin Control Center</span>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>ShelfSense System Platform</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Approve new local stores, manage taxonomy, and monitor overall platform stats</p>
          </div>
          <button className="btn btn-primary" onClick={() => setCatModal(true)}>
            <FiPlus /> Create Category
          </button>
        </div>

        {/* Stats Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          {[
            { label: 'Total Customers', value: stats?.totalUsers || 0, icon: <FiUsers size={20} />, color: '#818cf8' },
            { label: 'Verified Stores', value: stats?.approvedStores || 0, icon: <FiStore size={20} />, color: '#34d399' },
            { label: 'Pending Approvals', value: stats?.pendingStores || 0, icon: <FiCheckCircle size={20} />, color: '#fbbf24' },
            { label: 'Listed Products', value: stats?.totalProducts || 0, icon: <FiPackage size={20} />, color: '#22d3ee' },
            { label: 'Completed Holds', value: stats?.completedReservations || 0, icon: <FiBookmark size={20} />, color: '#a855f7' },
          ].map((s, i) => (
            <div key={i} className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', background: `${s.color}15`, color: s.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {s.icon}
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>{s.label}</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)' }}>{s.value}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Tab Buttons */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
          {[
            { key: 'retailers', label: `Retailer Stores (${retailers.length})`, icon: <FiStore /> },
            { key: 'categories', label: `Categories (${categories.length})`, icon: <FiGrid /> },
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

        {/* Retailer Store Verification Management View */}
        {activeTab === 'retailers' && (
          <div className="table-wrapper card" style={{ padding: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Store</th>
                  <th>Owner</th>
                  <th>City</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {retailers.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                      No retailer applications.
                    </td>
                  </tr>
                ) : (
                  retailers.map(s => (
                    <tr key={s._id}>
                      <td style={{ fontWeight: 700 }}>{s.name}</td>
                      <td>{s.owner?.name} ({s.owner?.email})</td>
                      <td>{s.city}</td>
                      <td>{s.phone}</td>
                      <td>
                        <span className={`badge ${
                          s.verificationStatus === 'APPROVED' ? 'badge-success' :
                          s.verificationStatus === 'REJECTED' ? 'badge-danger' :
                          s.verificationStatus === 'SUSPENDED' ? 'badge-warning' :
                          'badge-info'
                        }`}>
                          {s.verificationStatus || 'PENDING'}
                        </span>
                      </td>
                      <td>{formatDate(s.createdAt)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.375rem', flexWrap: 'wrap' }}>
                          {s.verificationStatus !== 'APPROVED' && (
                            <button className="btn btn-success btn-sm" onClick={() => handleApprove(s._id)}>Approve</button>
                          )}
                          {s.verificationStatus === 'PENDING' && (
                            <button className="btn btn-danger btn-sm" onClick={() => handleReject(s._id)}>Reject</button>
                          )}
                          {s.verificationStatus === 'APPROVED' && (
                            <button className="btn btn-ghost btn-sm" onClick={() => handleSuspend(s._id)}>Suspend</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Categories View */}
        {activeTab === 'categories' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
            {categories.map(c => (
              <div key={c._id} className="card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>{c.icon || '📦'}</div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>{c.name}</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{c.description || 'System taxonomy category'}</p>
              </div>
            ))}
          </div>
        )}

        {/* Add Category Modal */}
        <Modal
          isOpen={catModal}
          onClose={() => setCatModal(false)}
          title="Create Product Category"
          size="sm"
        >
          <form onSubmit={handleAddCategory}>
            <div className="form-group">
              <label className="form-label">Category Name *</label>
              <input type="text" className="form-input" placeholder="e.g. Footwear" value={catForm.name} onChange={e => setCatForm(p => ({ ...p, name: e.target.value }))} required />
            </div>

            <div className="form-group">
              <label className="form-label">Emoji Icon</label>
              <input type="text" className="form-input" placeholder="👟" value={catForm.icon} onChange={e => setCatForm(p => ({ ...p, icon: e.target.value }))} />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input" rows={3} placeholder="Brief category description..." value={catForm.description} onChange={e => setCatForm(p => ({ ...p, description: e.target.value }))} />
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setCatModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={savingCat}>
                {savingCat ? 'Creating...' : 'Create Category'}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
};

export default AdminDashboard;
