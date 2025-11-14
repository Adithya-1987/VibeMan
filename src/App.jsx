import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import Login from './pages/Login';
import Home from './pages/Home';
import TestPage from './pages/TestPage';
import React, { useContext } from 'react';

const ProtectedRoute = ({ children }) => {
  const { session, initialChecked } = useContext(AuthContext);
  if (!initialChecked) return <div style={{ color: "white", textAlign: "center", marginTop: "20vh", background: "#000", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>Loading...</div>;
  return session ? children : <Navigate to="/login" replace />;
};

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/test" element={<TestPage />} />
      <Route path="/" element={<ProtectedRoute><Home/></ProtectedRoute>} />
    </Routes>
  );
}
