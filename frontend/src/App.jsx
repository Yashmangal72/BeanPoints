import { Navigate, Route, Routes } from 'react-router-dom';

import AppLayout from './components/AppLayout.jsx';
import { ProtectedRoute, PublicOnlyRoute } from './components/RouteGuards.jsx';
import ComingSoonPage from './pages/ComingSoonPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MemberDetailsPage from './pages/MemberDetailsPage.jsx';
import MemberFormPage from './pages/MemberFormPage.jsx';
import MemberLookupPage from './pages/MemberLookupPage.jsx';
import MembersPage from './pages/MembersPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import PurchasesPage from './pages/PurchasesPage.jsx';
import RecordPurchasePage from './pages/RecordPurchasePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import RewardsPage from './pages/RewardsPage.jsx';
import RedeemRewardPage from './pages/RedeemRewardPage.jsx';
import RedemptionsPage from './pages/RedemptionsPage.jsx';
import TransactionsPage from './pages/TransactionsPage.jsx';
import StaffPage from './pages/StaffPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      {/* Open to everyone: members check their own points (phone + date of birth) */}
      <Route path="/lookup" element={<MemberLookupPage />} />

      {/* Only for people who are NOT logged in */}
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Only for logged-in staff; they all share the sidebar layout */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />

          <Route path="/members" element={<MembersPage />} />
          <Route path="/members/new" element={<MemberFormPage />} />
          <Route path="/members/:id" element={<MemberDetailsPage />} />
          <Route path="/members/:id/edit" element={<MemberFormPage />} />

          <Route path="/purchases" element={<PurchasesPage />} />
          <Route path="/purchases/new" element={<RecordPurchasePage />} />
          <Route path="/rewards" element={<RewardsPage />} />
          <Route path="/redemptions" element={<RedemptionsPage />} />
          <Route path="/redemptions/new" element={<RedeemRewardPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          {/* OWNER only; other roles are sent back to the dashboard */}
          <Route element={<ProtectedRoute roles={['OWNER']} />}>
          <Route path="/staff" element={<StaffPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}