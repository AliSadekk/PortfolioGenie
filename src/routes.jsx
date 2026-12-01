import { Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import CvMaker from './pages/CvMaker';
import Builder from './pages/Builder';

/**
 * App Routes
 * /            → Home
 * /dashboard   → My Portfolios
 * /cv          → CV Maker
 * /builder/:id → Builder (multi-step form)
 * *            → redirect to /
 */
export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/cv" element={<CvMaker />} />
      <Route path="/builder/:id" element={<Builder />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
