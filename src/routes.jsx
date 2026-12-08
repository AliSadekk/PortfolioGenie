import { Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import CvMaker from './pages/CvMaker';
import Builder from './pages/Builder';
import PublishedPortfolio from './pages/PublishedPortfolio';
import Login from './pages/Login';
import Register from './pages/Register';
import ProtectedRoute from './components/ProtectedRoute';

/**
 * App Routes
 * /            → Home
 * /dashboard   → My Portfolios
 * /cv          → CV Maker
 * /builder/:id → Builder (multi-step form)
 * /p/:id       → PublishedPortfolio (public live link)
 * *            → redirect to /
 */
export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/p/:id" element={<PublishedPortfolio />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/cv" element={<CvMaker />} />
        <Route path="/builder/:id" element={<Builder />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
