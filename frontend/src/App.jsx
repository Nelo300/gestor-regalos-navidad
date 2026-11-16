import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Login from './pages/Login';
import DashboardAdmin from './pages/DashboardAdmin';
import DashboardJJVV from './pages/DashboardJJVV';
import DashboardSuperAdmin from './pages/DashboardSuperAdmin';
import { AuthProvider, useAuth } from './context/AuthContext';
import './index.css';

// Componente para proteger las rutas privadas según roles permitidos
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { session, profile, loading } = useAuth();

  if (loading) return <div className="text-center py-5"><div className="spinner-border text-danger"></div></div>;
  if (!session) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(profile?.rol)) {
    if (profile?.rol === 'superadmin') return <Navigate to="/dashboard-superadmin" replace />;
    if (profile?.rol === 'admin') return <Navigate to="/dashboard-admin" replace />;
    if (profile?.rol === 'jjvv') return <Navigate to="/dashboard-jjvv" replace />;
    return <Navigate to="/" replace />;
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <div className="d-flex flex-column min-vh-100 bg-light">
          <Navbar />
          <main className="flex-grow-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route
                path="/dashboard-superadmin"
                element={
                  <ProtectedRoute allowedRoles={['superadmin']}>
                    <DashboardSuperAdmin />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard-admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <DashboardAdmin />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard-jjvv"
                element={
                  <ProtectedRoute allowedRoles={['jjvv']}>
                    <DashboardJJVV />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </main>
          <Footer />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
