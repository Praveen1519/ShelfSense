import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { FiUser, FiMail, FiPhone, FiLock, FiEye, FiEyeOff, FiShoppingBag as FiStore } from 'react-icons/fi';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const defaultRole = searchParams.get('role') === 'RETAILER' ? 'RETAILER' : 'CUSTOMER';

  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '', confirmPassword: '',
    role: defaultRole, storeName: '', city: 'Bengaluru', state: 'Karnataka',
    address: '', pincode: '',
  });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Valid email is required';
    if (!/^[0-9]{10}$/.test(form.phone)) errs.phone = 'Valid 10-digit phone number required';
    if (form.password.length < 6) errs.password = 'Password must be at least 6 characters';
    if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    if (form.role === 'RETAILER' && !form.storeName.trim()) errs.storeName = 'Store name is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const user = await register(form);
      toast.success(
        form.role === 'RETAILER'
          ? 'Registration successful! Pending admin approval. 📋'
          : `Welcome to ShelfSense, ${form.name.split(' ')[0]}! 🎉`
      );
      if (user.role === 'RETAILER') navigate('/retailer/dashboard');
      else navigate('/customer/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ width: '100%', maxWidth: 520 }}
    >
      <div className="card" style={{ padding: '2.5rem' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', textDecoration: 'none' }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg, #6366f1, #06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>🛒</div>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.4rem', color: 'var(--text-primary)' }}>Shelf<span style={{ color: '#818cf8' }}>Sense</span></span>
          </Link>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.375rem' }}>Create your account</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Join ShelfSense to discover nearby products</p>
        </div>

        {/* Role Toggle */}
        <div style={{ display: 'flex', background: 'var(--surface-3)', borderRadius: 'var(--radius-md)', padding: '0.25rem', marginBottom: '1.5rem' }}>
          {[['CUSTOMER', '🛒 Customer'], ['RETAILER', '🏪 Retailer']].map(([role, label]) => (
            <button
              key={role}
              type="button"
              onClick={() => setForm(p => ({ ...p, role }))}
              style={{
                flex: 1, padding: '0.5rem', border: 'none', cursor: 'pointer',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.875rem', fontWeight: 500,
                background: form.role === role ? 'var(--surface-2)' : 'transparent',
                color: form.role === role ? 'var(--text-primary)' : 'var(--text-muted)',
                boxShadow: form.role === role ? 'var(--shadow-sm)' : 'none',
                transition: 'var(--transition)',
              }}
            >{label}</button>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <div style={{ position: 'relative' }}>
              <FiUser style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} size={16} />
              <input id="reg-name" type="text" className={`form-input ${errors.name ? 'error' : ''}`} style={{ paddingLeft: '2.25rem' }} placeholder="Your full name" value={form.name} onChange={set('name')} />
            </div>
            {errors.name && <p className="form-error">{errors.name}</p>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Email</label>
              <div style={{ position: 'relative' }}>
                <FiMail style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} size={14} />
                <input id="reg-email" type="email" className={`form-input ${errors.email ? 'error' : ''}`} style={{ paddingLeft: '2.25rem' }} placeholder="you@email.com" value={form.email} onChange={set('email')} />
              </div>
              {errors.email && <p className="form-error">{errors.email}</p>}
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <div style={{ position: 'relative' }}>
                <FiPhone style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} size={14} />
                <input id="reg-phone" type="tel" className={`form-input ${errors.phone ? 'error' : ''}`} style={{ paddingLeft: '2.25rem' }} placeholder="9876543210" value={form.phone} onChange={set('phone')} maxLength={10} />
              </div>
              {errors.phone && <p className="form-error">{errors.phone}</p>}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position: 'relative' }}>
                <FiLock style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} size={14} />
                <input id="reg-password" type={showPw ? 'text' : 'password'} className={`form-input ${errors.password ? 'error' : ''}`} style={{ paddingLeft: '2.25rem', paddingRight: '2.5rem' }} placeholder="Min. 6 chars" value={form.password} onChange={set('password')} />
                <button type="button" onClick={() => setShowPw(p => !p)} style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                  {showPw ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                </button>
              </div>
              {errors.password && <p className="form-error">{errors.password}</p>}
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <div style={{ position: 'relative' }}>
                <FiLock style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} size={14} />
                <input id="reg-confirm" type={showPw ? 'text' : 'password'} className={`form-input ${errors.confirmPassword ? 'error' : ''}`} style={{ paddingLeft: '2.25rem' }} placeholder="Repeat password" value={form.confirmPassword} onChange={set('confirmPassword')} />
              </div>
              {errors.confirmPassword && <p className="form-error">{errors.confirmPassword}</p>}
            </div>
          </div>

          {/* Retailer-specific fields */}
          {form.role === 'RETAILER' && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} style={{ overflow: 'hidden' }}>
              <hr className="divider" />
              <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary-light)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem' }}>🏪 Store Details</p>
              <div className="form-group">
                <label className="form-label">Store Name</label>
                <div style={{ position: 'relative' }}>
                  <FiStore style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} size={14} />
                  <input type="text" className={`form-input ${errors.storeName ? 'error' : ''}`} style={{ paddingLeft: '2.25rem' }} placeholder="My Electronics Store" value={form.storeName} onChange={set('storeName')} />
                </div>
                {errors.storeName && <p className="form-error">{errors.storeName}</p>}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input type="text" className="form-input" placeholder="Bengaluru" value={form.city} onChange={set('city')} />
                </div>
                <div className="form-group">
                  <label className="form-label">Pincode</label>
                  <input type="text" className="form-input" placeholder="560001" value={form.pincode} onChange={set('pincode')} maxLength={6} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Store Address</label>
                <input type="text" className="form-input" placeholder="Shop #12, MG Road, Bengaluru" value={form.address} onChange={set('address')} />
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', background: 'rgba(245,158,11,0.08)', padding: '0.625rem 0.875rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(245,158,11,0.2)' }}>
                ⚠️ Your store will be pending Admin verification before appearing publicly.
              </p>
            </motion.div>
          )}

          {/* Password Strength Indicator */}
          {form.password && (
            <div style={{ marginTop: '-0.5rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', gap: '0.25rem', height: 4, borderRadius: 2, overflow: 'hidden', background: 'var(--surface-3)' }}>
                <div style={{ flex: 1, background: form.password.length > 0 ? '#ef4444' : 'transparent' }} />
                <div style={{ flex: 1, background: form.password.length >= 6 ? '#f59e0b' : 'transparent' }} />
                <div style={{ flex: 1, background: form.password.length >= 8 && /[A-Z]/.test(form.password) && /[0-9]/.test(form.password) ? '#10b981' : 'transparent' }} />
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Password Strength: {form.password.length < 6 ? 'Weak' : form.password.length < 8 ? 'Medium' : 'Strong'}
              </div>
            </div>
          )}

          {/* Terms & Conditions Checkbox */}
          <div className="form-group" style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
              <input type="checkbox" required defaultChecked style={{ accentColor: 'var(--primary)' }} />
              <span>I agree to the <a href="#terms" onClick={e => e.preventDefault()} style={{ color: 'var(--primary-light)' }}>Terms of Service</a> & <a href="#privacy" onClick={e => e.preventDefault()} style={{ color: 'var(--primary-light)' }}>Privacy Policy</a></span>
            </label>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary-light)', fontWeight: 500 }}>Sign in</Link>
        </p>
      </div>
    </motion.div>
  );
};

export default RegisterPage;
