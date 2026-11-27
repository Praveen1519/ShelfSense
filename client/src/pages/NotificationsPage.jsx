import React, { useState, useEffect } from 'react';
import { notificationService } from '../services/api';
import { ListSkeleton } from '../components/LoadingSkeletons';
import { formatDate } from '../utils/helpers';
import toast from 'react-hot-toast';
import { FiBell, FiCheckCircle, FiTrash2 } from 'react-icons/fi';

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await notificationService.getNotifications();
      setNotifications(res.data.data || []);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      toast.success('All notifications marked as read');
      fetchNotifications();
    } catch {}
  };

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 700 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FiBell style={{ color: 'var(--primary-light)' }} /> Notifications
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Real-time alerts regarding reservations and stock updates</p>
          </div>
          {notifications.some(n => !n.isRead) && (
            <button className="btn btn-ghost btn-sm" onClick={handleMarkAllRead}>
              <FiCheckCircle /> Mark all read
            </button>
          )}
        </div>

        {loading ? (
          <ListSkeleton count={5} />
        ) : notifications.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 1rem', background: 'var(--surface-2)', borderRadius: 'var(--radius-lg)' }}>
            <FiBell size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
            <h3>No notifications yet</h3>
            <p style={{ color: 'var(--text-muted)' }}>You will receive updates here when you reserve items or stock changes.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {notifications.map(n => (
              <div
                key={n._id}
                className="card"
                style={{
                  background: n.isRead ? 'var(--surface-2)' : 'rgba(99,102,241,0.08)',
                  border: `1px solid ${n.isRead ? 'var(--border)' : 'rgba(99,102,241,0.3)'}`,
                  padding: '1.25rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.375rem' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>{n.title}</h3>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDate(n.createdAt)}</span>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
