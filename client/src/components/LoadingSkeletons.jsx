import React from 'react';

// Product card skeleton
export const ProductSkeleton = ({ count = 4 }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1.25rem' }}>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border)' }}>
        <div className="skeleton" style={{ paddingTop: '60%' }} />
        <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
          <div className="skeleton" style={{ height: 12, width: '40%' }} />
          <div className="skeleton" style={{ height: 16, width: '90%' }} />
          <div className="skeleton" style={{ height: 12, width: '60%' }} />
          <div className="skeleton" style={{ height: 20, width: '50%' }} />
          <div className="skeleton" style={{ height: 32, width: '100%', borderRadius: 8 }} />
        </div>
      </div>
    ))}
  </div>
);

// Generic list skeleton
export const ListSkeleton = ({ count = 5 }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-md)', padding: '1rem', border: '1px solid var(--border)', display: 'flex', gap: '1rem', alignItems: 'center' }}>
        <div className="skeleton" style={{ width: 56, height: 56, borderRadius: 8, flexShrink: 0 }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div className="skeleton" style={{ height: 14, width: '70%' }} />
          <div className="skeleton" style={{ height: 12, width: '50%' }} />
          <div className="skeleton" style={{ height: 12, width: '40%' }} />
        </div>
        <div className="skeleton" style={{ width: 80, height: 32, borderRadius: 8 }} />
      </div>
    ))}
  </div>
);

// Dashboard stats skeleton
export const StatsSkeleton = () => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '1rem' }}>
    {Array.from({ length: 5 }).map((_, i) => (
      <div key={i} style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', border: '1px solid var(--border)' }}>
        <div className="skeleton" style={{ height: 12, width: '60%', marginBottom: '0.75rem' }} />
        <div className="skeleton" style={{ height: 32, width: '40%', marginBottom: '0.5rem' }} />
        <div className="skeleton" style={{ height: 10, width: '80%' }} />
      </div>
    ))}
  </div>
);

// Page-level loading spinner
export const Spinner = ({ size = 32 }) => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '3rem' }}>
    <div style={{
      width: size, height: size,
      borderRadius: '50%',
      border: '3px solid var(--surface-3)',
      borderTopColor: 'var(--primary)',
      animation: 'spin 0.8s linear infinite',
    }} />
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
);

// Full page loading
export const PageLoader = () => (
  <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
    <div style={{
      width: 48, height: 48,
      borderRadius: '50%',
      border: '3px solid var(--surface-3)',
      borderTopColor: 'var(--primary)',
      animation: 'spin 0.8s linear infinite',
    }} />
    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Loading...</p>
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
);
