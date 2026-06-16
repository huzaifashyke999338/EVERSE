import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import RoleDashboard from './pages/RoleDashboard.jsx';

import Landing from './pages/Landing.jsx';
import Register from './pages/Register.jsx';
import Login from './pages/Login.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import VerifyEmail from './pages/VerifyEmail.jsx';

import PlayerDashboard from './pages/PlayerDashboard.jsx';
import OrganizerDashboard from './pages/OrganizerDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import Profile from './pages/Profile.jsx';
import EditProfile from './pages/EditProfile.jsx';

import Teams from './pages/Teams.jsx';
import TeamDetails from './pages/TeamDetails.jsx';
import Tournaments from './pages/Tournaments.jsx';
import CreateTournament from './pages/CreateTournament.jsx';
import TournamentDetails from './pages/TournamentDetails.jsx';
import Bracket from './pages/Bracket.jsx';
import Circles from './pages/Circles.jsx';
import CircleDetails from './pages/CircleDetails.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Search from './pages/Search.jsx';
import Feed from './pages/Feed.jsx';
import Messages from './pages/Messages.jsx';
import Notifications from './pages/Notifications.jsx';

const App = () => (
  <Routes>
    {/* Auth pages (no app chrome) */}
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/forgot-password" element={<ForgotPassword />} />
    <Route path="/reset-password/:token" element={<ResetPassword />} />
    <Route path="/verify-email/:token" element={<VerifyEmail />} />

    {/* App shell */}
    <Route element={<Layout />}>
      <Route path="/" element={<Landing />} />
      <Route path="/tournaments" element={<Tournaments />} />
      <Route path="/tournaments/:id" element={<TournamentDetails />} />
      <Route path="/tournaments/:id/bracket" element={<Bracket />} />
      <Route path="/teams" element={<Teams />} />
      <Route path="/teams/:id" element={<TeamDetails />} />
      <Route path="/circles" element={<Circles />} />
      <Route path="/circles/:id" element={<CircleDetails />} />
      <Route path="/leaderboard" element={<Leaderboard />} />
      <Route path="/feed" element={<Feed />} />
      <Route path="/search" element={<Search />} />
      <Route path="/profile/:id" element={<Profile />} />

      {/* Protected */}
      <Route path="/dashboard" element={<ProtectedRoute><RoleDashboard /></ProtectedRoute>} />
      <Route path="/player-dashboard" element={<ProtectedRoute><PlayerDashboard /></ProtectedRoute>} />
      <Route
        path="/organizer-dashboard"
        element={<ProtectedRoute roles={['organizer', 'admin']}><OrganizerDashboard /></ProtectedRoute>}
      />
      <Route
        path="/admin"
        element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>}
      />
      <Route path="/edit-profile" element={<ProtectedRoute><EditProfile /></ProtectedRoute>} />
      <Route
        path="/create-tournament"
        element={<ProtectedRoute roles={['organizer', 'admin']}><CreateTournament /></ProtectedRoute>}
      />
      <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
      <Route path="/messages/:type/:id" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
      <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
    </Route>

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default App;
