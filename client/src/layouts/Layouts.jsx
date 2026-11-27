import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from '../components/LoadingSkeletons';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

// Public layout with Navbar + Footer
export const MainLayout = () => (
  <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
    <Navbar />
    <main style={{ flex: 1 }}>
      <Outlet />
    </main>
    <Footer />
  </div>
);

// 403 Forbidden View
export const ForbiddenView = ({ userRole, requiredRoles }) => (
  <div className="container" style={{ textAlign: 'center', padding: '5rem 1rem' }}>
    <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🚫</div>
    <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem' }}>403 - Access Forbidden</h1>
    <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', maxWidth: 500, margin: '0 auto 1.5rem' }}>
      Your account role (<strong>{userRole}</strong>) is not authorized to view this page. Required role(s): {requiredRoles.join(', ')}.
    </p>
    <a
      href={
        userRole === 'ADMIN' || userRole === 'admin'
          ? '/admin/dashboard'
          : userRole === 'RETAILER' || userRole === 'retailer'
          ? '/retailer/dashboard'
          : '/customer/dashboard'
      }
      className="btn btn-primary"
    >
      Go to My Dashboard
    </a>
  </div>
);

// Protected route — redirects to /login if not authenticated, or shows Forbidden if role mismatches
export const ProtectedRoute = ({ roles }) => {
  const { user, loading } = useAuth();

  if (loading) return <PageLoader />;

  if (!user) return <Navigate to="/login" replace />;

  if (roles) {
    const userRole = user.role ? user.role.toUpperCase() : '';
    const allowedRoles = roles.map(r => r.toUpperCase());
    if (!allowedRoles.includes(userRole)) {
      return <ForbiddenView userRole={user.role} requiredRoles={roles} />;
    }
  }

  return <Outlet />;
};

// Auth layout (Navbar + Login/Register form)
export const AuthLayout = () => {
  const { user } = useAuth();

  // If already logged in, redirect to appropriate dashboard
  if (user) {
    const role = user.role ? user.role.toUpperCase() : 'CUSTOMER';
    if (role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
    if (role === 'RETAILER') return <Navigate to="/retailer/dashboard" replace />;
    return <Navigate to="/customer/dashboard" replace />;
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse at 20% 50%, rgba(99,102,241,0.15) 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, rgba(6,182,212,0.1) 0%, transparent 50%), var(--surface)',
      display: 'flex',
      flexDirection: 'column',
    }}>
      <Navbar />
      <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem' }}>
        <Outlet />
      </main>
    </div>
  );
};
