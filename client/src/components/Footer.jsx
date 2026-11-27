import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => (
  <footer style={{
    marginTop: 'auto',
    background: 'var(--surface-2)',
    borderTop: '1px solid var(--border)',
    padding: '3rem 0 1.5rem',
  }}>
    <div className="container">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <div style={{
              width: 32, height: 32,
              background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
              borderRadius: '8px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1rem',
            }}>🛒</div>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.1rem', color: 'var(--text-primary)' }}>
              Shelf<span style={{ color: '#818cf8' }}>Sense</span>
            </span>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', maxWidth: 220, lineHeight: '1.7' }}>
            Real-time product availability across nearby stores. Find it before you go.
          </p>
        </div>

        <div>
          <h4 style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '1rem' }}>Platform</h4>
          {[['/', 'Home'], ['/products', 'Browse Products'], ['/stores', 'Explore Stores'], ['/register', 'Get Started']].map(([to, label]) => (
            <Link key={to} to={to} style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem', transition: 'var(--transition)' }}
              onMouseEnter={e => e.target.style.color = 'var(--text-primary)'}
              onMouseLeave={e => e.target.style.color = 'var(--text-secondary)'}
            >{label}</Link>
          ))}
        </div>

        <div>
          <h4 style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '1rem' }}>For Retailers</h4>
          {[['/register?role=RETAILER', 'Register Store'], ['/retailer/dashboard', 'Dashboard'], ['/retailer/products', 'Manage Inventory']].map(([to, label]) => (
            <Link key={to} to={to} style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem', transition: 'var(--transition)' }}
              onMouseEnter={e => e.target.style.color = 'var(--text-primary)'}
              onMouseLeave={e => e.target.style.color = 'var(--text-secondary)'}
            >{label}</Link>
          ))}
        </div>

        <div>
          <h4 style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '1rem' }}>Features</h4>
          {['Real-Time Inventory', 'Store Discovery', 'Price Comparison', 'Product Reservation', 'Location Maps'].map(f => (
            <div key={f} style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>✓ {f}</div>
          ))}
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          © {new Date().getFullYear()} ShelfSense. All rights reserved.
        </p>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <span className="pulse-dot" />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Live Inventory Updates</span>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
