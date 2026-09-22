import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Login from './pages/Login';
import DashboardAdmin from './pages/DashboardAdmin';
import DashboardJJVV from './pages/DashboardJJVV';
import { AuthProvider, useAuth } from './context/AuthContext';
import './index.css';

// Componente para proteger las rutas privadas
const ProtectedRoute = ({ children, requiredRole }) => {
  const { session, profile, loading } = useAuth();

  if (loading) return <div className="text-center mt-5">Cargando...</div>;
  if (!session) return <Navigate to="/login" replace />;
  if (requiredRole && profile?.rol !== requiredRole) return <Navigate to="/" replace />;
  
  return children;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="d-flex flex-column min-vh-100">
          <Navbar />
          <main className="flex-grow-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route 
                path="/dashboard-admin" 
                element={
                  <ProtectedRoute requiredRole="admin">
                    <DashboardAdmin />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/dashboard-jjvv" 
                element={
                  <ProtectedRoute requiredRole="jjvv">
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
