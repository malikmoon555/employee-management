import React, { useState } from 'react';
import { Routes, Route, useNavigate, Navigate, Link } from "react-router-dom";
import { Toaster } from 'react-hot-toast';
import { useAuth } from "./context/AuthContext";
import { useTheme } from "./context/ThemeContext";
import { User, Sun, Moon } from "lucide-react";
import EmployeeDashboard from "./Pages/EmployeeDashboard";

import CommissionReport from "./Pages/CommissionReport";
import Login from "./Pages/Login";
import Signup from "./Pages/Signup";
import ForgotPassword from "./Pages/ForgotPassword";
import ResetPassword from "./Pages/ResetPassword";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminPanel from "./Pages/AdminPanel";
import Settings from "./Pages/Settings";
import Logo from "./components/Logo";
function App() {
  const { isAuthenticated, user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleProfileClick = () => {
    setIsProfileOpen(false);
    const targetRoute = user?.role === 'admin' ? '/admin' : '/';
    
    if (user?.role === 'admin') {
        localStorage.setItem('admin_panel_active_tab', 'settings');
    } else {
        localStorage.setItem('employee_active_tab', 'settings');
    }
    
    if (window.location.pathname === targetRoute) {
        window.dispatchEvent(new Event('dashboardTabChange'));
    } else {
        navigate(targetRoute);
    }
  };

  /* eslint-disable no-unused-vars */
  /* const isActive = (path) => location.pathname === path; */

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Toaster position="top-center" reverseOrder={false} />

      {isAuthenticated && (
        <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 print:hidden">
          <div className="w-full px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              <div className="flex items-center space-x-8">
                <Link to="/" className="flex-shrink-0 flex items-center hover:opacity-90 transition-opacity">
                  <Logo />
                </Link>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative">
                  <button 
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-full border border-gray-100 hover:bg-gray-100 transition-colors"
                  >
                    <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold overflow-hidden">
                      {user?.avatar ? (
                        <img src={user.avatar} alt="Profile" className="w-full h-full object-cover" />
                      ) : (
                        <User size={14} />
                      )}
                    </div>
                    <span className="hidden sm:inline-block text-sm font-semibold text-gray-700">{user.name}</span>
                    <span className="hidden sm:inline-block text-xs px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-medium capitalize">
                      {user.role}
                    </span>
                    <svg className={`w-4 h-4 text-gray-500 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                  </button>

                  {isProfileOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50 animate-fadeIn">
                      <div className="sm:hidden px-4 py-2 border-b border-gray-50 mb-1">
                        <p className="text-sm font-bold text-gray-900">{user.name}</p>
                        <p className="text-xs text-gray-500 capitalize">{user.role}</p>
                      </div>
                      <button
                        onClick={handleProfileClick}
                        className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors flex items-center gap-2"
                      >
                        <User size={16} /> Profile Settings
                      </button>
                      <button
                        onClick={() => {
                          setIsProfileOpen(false);
                          handleLogout();
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2 border-t border-gray-50 mt-1 pt-2"
                      >
                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
                         Logout
                      </button>
                    </div>
                  )}
                </div>

                {/* Theme Toggle in Navbar */}
                <button
                  onClick={toggleTheme}
                  title={isDark ? 'Light Mode' : 'Dark Mode'}
                  className="relative w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center text-gray-500 hover:text-indigo-600 hover:border-indigo-300 hover:bg-indigo-50 transition-all duration-200"
                >
                  {isDark ? <Sun size={16} /> : <Moon size={16} />}
                </button>
              </div>
            </div>
          </div>
        </nav>
      )}

      {/* Small theme toggle for auth pages (no navbar) */}
      {!isAuthenticated && (
        <button
          onClick={toggleTheme}
          title={isDark ? 'Light Mode' : 'Dark Mode'}
          className="fixed top-5 right-5 z-50 w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white hover:bg-white/30 transition-all duration-200 shadow-lg"
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      )}

      <main className="flex-1 flex flex-col">
        <Routes>
          <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to={user?.role === 'admin' ? '/admin' : '/'} />} />
          <Route path="/signup" element={!isAuthenticated ? <Signup /> : <Navigate to={user?.role === 'admin' ? '/admin' : '/'} />} />
          <Route path="/forgot-password" element={!isAuthenticated ? <ForgotPassword /> : <Navigate to={user?.role === 'admin' ? '/admin' : '/'} />} />
          <Route path="/reset-password/:token" element={!isAuthenticated ? <ResetPassword /> : <Navigate to={user?.role === 'admin' ? '/admin' : '/'} />} />
          <Route path="/" element={<ProtectedRoute><EmployeeDashboard /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute requiredRole="admin"><AdminPanel /></ProtectedRoute>} />
          <Route path="/reports" element={<ProtectedRoute requiredRole="admin"><CommissionReport /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        </Routes>
      </main>
    </div>
  );
}

export default App;