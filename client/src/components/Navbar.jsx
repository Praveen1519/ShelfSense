import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { notificationService } from '../services/api';
import {
  FiSearch, FiMenu, FiX, FiBell, FiUser, FiLogOut,
  FiHome, FiGrid, FiShoppingBag, FiHeart, FiBookmark,
  FiSettings, FiShield, FiShoppingBag as FiStore, FiCpu
} from 'react-icons/fi';
import { AIShoppingAssistant } from './ai';

const Navbar = () => {
  const { user, logout, isAuthenticated, isAdmin, isRetailer, isCustomer } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [aiOpen, setAiOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdownOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    if (isAuthenticated) fetchNotifications();
  }, [isAuthenticated, location]);

  const fetchNotifications = async () => {
    try {
      const res = await notificationService.getNotifications();
      setNotifications(res.data.data.slice(0, 8));
      setUnreadCount(res.data.unreadCount || 0);
    } catch {}
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const getDashboardLink = () => {
    if (isAdmin) return '/admin/dashboard';
    if (isRetailer) return '/retailer/dashboard';
    return '/customer/dashboard';
  };

  const getNavLinks = () => {
    if (!isAuthenticated) {
      return [
        { to: '/', label: 'Home', icon: <FiHome /> },
        { to: '/products', label: 'Products', icon: <FiGrid /> },
        { to: '/stores', label: 'Stores', icon: <FiStore /> },
      ];
    }
    if (isCustomer) {
      return [
        { to: '/', label: 'Home', icon: <FiHome /> },
        { to: '/products', label: 'Products', icon: <FiGrid /> },
        { to: '/stores', label: 'Stores', icon: <FiStore /> },
        { to: '/wishlist', label: 'Wishlist', icon: <FiHeart /> },
        { to: '/reservations', label: 'Reservations', icon: <FiBookmark /> },
      ];
    }
    if (isRetailer) {
      return [
        { to: '/retailer/dashboard', label: 'Dashboard', icon: <FiGrid /> },
        { to: '/products', label: 'Products', icon: <FiShoppingBag /> },
        { to: '/stores', label: 'Stores', icon: <FiStore /> },
      ];
    }
    if (isAdmin) {
      return [
        { to: '/admin/dashboard', label: 'Dashboard', icon: <FiShield /> },
        { to: '/products', label: 'Products', icon: <FiShoppingBag /> },
        { to: '/stores', label: 'Stores', icon: <FiStore /> },
      ];
    }
    return [
      { to: '/', label: 'Home', icon: <FiHome /> },
      { to: '/products', label: 'Products', icon: <FiGrid /> },
      { to: '/stores', label: 'Stores', icon: <FiStore /> },
    ];
  };

  const navLinks = getNavLinks();

  return (
    <>
    <nav style={{
      position: 'sticky', top: 0, zIndex: 50,
      background: 'rgba(15, 23, 42, 0.95)',
      backdropFilter: 'blur(16px)',
      borderBottom: '1px solid rgba(255,255,255,0.08)',
    }}>
      <div className="container" style={{ display: 'flex', alignItems: 'center', height: '64px', gap: '1rem' }}>
        
        {/* Logo */}
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none', flexShrink: 0 }}>
          <div style={{
            width: 36, height: 36,
            background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
            borderRadius: '10px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.1rem',
          }}>🛒</div>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.25rem', color: 'var(--text-primary)' }}>
            Shelf<span style={{ color: '#818cf8' }}>Sense</span>
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <div className="hidden-mobile" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginLeft: '0.5rem' }}>
          {navLinks.map(link => (
            <Link key={link.to} to={link.to} style={{
              display: 'flex', alignItems: 'center', gap: '0.4rem',
              padding: '0.4rem 0.75rem',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.875rem', fontWeight: 500,
              color: location.pathname.startsWith(link.to) ? 'var(--primary-light)' : 'var(--text-secondary)',
              background: location.pathname.startsWith(link.to) ? 'rgba(99,102,241,0.1)' : 'transparent',
              transition: 'var(--transition)',
            }}>
              {link.icon} {link.label}
            </Link>
          ))}
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} style={{ flex: 1, maxWidth: '400px', marginLeft: 'auto' }}>
          <div style={{ position: 'relative' }}>
            <FiSearch style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, brands..."
              style={{
                width: '100%',
                padding: '0.5rem 1rem 0.5rem 2.25rem',
                background: 'var(--surface-3)',
                border: '1px solid var(--border)',
                borderRadius: '999px',
                color: 'var(--text-primary)',
                fontSize: '0.875rem',
                outline: 'none',
              }}
            />
          </div>
        </form>

        {/* Right section */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
          {isAuthenticated ? (
            <>
              {/* Notifications */}
              <div ref={notifRef} style={{ position: 'relative' }}>
                <button
                  className="btn btn-ghost btn-icon"
                  onClick={() => setNotifOpen(p => !p)}
                  style={{ position: 'relative' }}
                >
                  <FiBell size={18} />
                  {unreadCount > 0 && (
                    <span style={{
                      position: 'absolute', top: 2, right: 2,
                      width: 16, height: 16,
                      background: 'var(--danger)',
                      borderRadius: '50%',
                      fontSize: '0.65rem', fontWeight: 700,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: 'white',
                    }}>{unreadCount > 9 ? '9+' : unreadCount}</span>
                  )}
                </button>
                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      style={{
                        position: 'absolute', right: 0, top: '110%',
                        width: 320,
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-lg)',
                        boxShadow: 'var(--shadow-xl)',
                        overflow: 'hidden',
                        zIndex: 100,
                      }}
                    >
                      <div style={{ padding: '1rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Notifications</span>
                        {unreadCount > 0 && (
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={async () => {
                              await notificationService.markAllAsRead();
                              fetchNotifications();
                            }}
                          >Mark all read</button>
                        )}
                      </div>
                      <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                        {notifications.length === 0 ? (
                          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No notifications</div>
                        ) : (
                          notifications.map(n => (
                            <div key={n._id} style={{
                              padding: '0.875rem 1rem',
                              borderBottom: '1px solid var(--border)',
                              background: n.isRead ? 'transparent' : 'rgba(99,102,241,0.05)',
                              cursor: 'pointer',
                            }}
                              onClick={async () => {
                                await notificationService.markAsRead(n._id);
                                fetchNotifications();
                              }}
                            >
                              <div style={{ fontSize: '0.85rem', fontWeight: n.isRead ? 400 : 600, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>{n.title}</div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{n.message.slice(0, 80)}...</div>
                            </div>
                          ))
                        )}
                      </div>
                      <div style={{ padding: '0.75rem 1rem', borderTop: '1px solid var(--border)' }}>
                        <Link to="/notifications" style={{ fontSize: '0.8rem', color: 'var(--primary-light)' }} onClick={() => setNotifOpen(false)}>
                          View all notifications →
                        </Link>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* User Dropdown */}
              <div ref={dropdownRef} style={{ position: 'relative' }}>
                <button
                  onClick={() => setDropdownOpen(p => !p)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    padding: '0.4rem 0.75rem',
                    background: 'var(--surface-3)',
                    border: '1px solid var(--border)',
                    borderRadius: '999px',
                    cursor: 'pointer',
                    transition: 'var(--transition)',
                  }}
                >
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%',
                    background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.75rem', fontWeight: 700, color: 'white',
                  }}>
                    {user.name?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <span className="hidden-mobile" style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user.name?.split(' ')[0]}
                  </span>
                </button>

                <AnimatePresence>
                  {dropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      style={{
                        position: 'absolute', right: 0, top: '110%',
                        minWidth: 200,
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-lg)',
                        boxShadow: 'var(--shadow-xl)',
                        overflow: 'hidden',
                        zIndex: 100,
                      }}
                    >
                      <div style={{ padding: '1rem', borderBottom: '1px solid var(--border)' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{user.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>{user.email}</div>
                        <span className={`badge ${isAdmin ? 'badge-danger' : isRetailer ? 'badge-warning' : 'badge-primary'}`} style={{ marginTop: '0.5rem' }}>
                          {user.role}
                        </span>
                      </div>
                      {[
                        { to: getDashboardLink(), label: 'Dashboard', icon: <FiGrid size={14} /> },
                        ...(isCustomer ? [
                          { to: '/reservations', label: 'My Reservations', icon: <FiBookmark size={14} /> },
                          { to: '/wishlist', label: 'Wishlist', icon: <FiHeart size={14} /> },
                        ] : []),
                        { to: '/profile', label: 'Profile', icon: <FiUser size={14} /> },
                      ].map(item => (
                        <Link key={item.to} to={item.to} onClick={() => setDropdownOpen(false)} style={{
                          display: 'flex', alignItems: 'center', gap: '0.625rem',
                          padding: '0.75rem 1rem',
                          color: 'var(--text-secondary)',
                          fontSize: '0.875rem',
                          transition: 'var(--transition)',
                          borderBottom: '1px solid rgba(255,255,255,0.04)',
                        }}
                          onMouseEnter={e => e.currentTarget.style.background = 'var(--glass)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          {item.icon} {item.label}
                        </Link>
                      ))}
                      <button onClick={() => { logout(); setDropdownOpen(false); }} style={{
                        display: 'flex', alignItems: 'center', gap: '0.625rem',
                        padding: '0.75rem 1rem', width: '100%',
                        background: 'transparent',
                        color: 'var(--danger)', fontSize: '0.875rem',
                        cursor: 'pointer', border: 'none',
                        transition: 'var(--transition)',
                      }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.08)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <FiLogOut size={14} /> Logout
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Sign Up</Link>
            </div>
          )}

          {/* AI Assistant button */}
          <button
            onClick={() => setAiOpen(true)}
            title="ShelfSense AI"
            style={{
              background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
              border: 'none',
              borderRadius: '10px',
              padding: '8px 14px',
              color: '#fff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.8rem',
              fontWeight: 600,
              marginRight: '4px',
            }}
          >
            <FiCpu size={15} />
            <span className="hide-mobile">AI Search</span>
          </button>

          {/* Mobile menu toggle */}
          <button
            className="btn btn-ghost btn-icon show-mobile"
            onClick={() => setMobileOpen(p => !p)}
          >
            {mobileOpen ? <FiX size={20} /> : <FiMenu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{ overflow: 'hidden', borderTop: '1px solid var(--border)', background: 'var(--surface-2)' }}
          >
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              {navLinks.map(link => (
                <Link key={link.to} to={link.to} onClick={() => setMobileOpen(false)} style={{
                  display: 'flex', alignItems: 'center', gap: '0.625rem',
                  padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)',
                  color: 'var(--text-secondary)', fontSize: '0.9rem',
                  background: location.pathname.startsWith(link.to) ? 'rgba(99,102,241,0.1)' : 'transparent',
                }}>
                  {link.icon} {link.label}
                </Link>
              ))}
              {!isAuthenticated && (
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <Link to="/login" className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setMobileOpen(false)}>Login</Link>
                  <Link to="/register" className="btn btn-primary" style={{ flex: 1 }} onClick={() => setMobileOpen(false)}>Sign Up</Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
    <AIShoppingAssistant isOpen={aiOpen} onClose={() => setAiOpen(false)} />
    </>
  );
};

export default Navbar;
