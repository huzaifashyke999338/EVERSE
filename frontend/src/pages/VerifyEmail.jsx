import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AuthShell from '../components/AuthShell.jsx';
import api from '../api/axios.js';

const VerifyEmail = () => {
  const { token } = useParams();
  const [status, setStatus] = useState('verifying');

  useEffect(() => {
    api
      .get(`/auth/verify-email/${token}`)
      .then(() => setStatus('success'))
      .catch(() => setStatus('error'));
  }, [token]);

  return (
    <AuthShell title="Email verification">
      {status === 'verifying' && <p className="text-gray-400">Verifying your email…</p>}
      {status === 'success' && (
        <div className="space-y-4">
          <p className="text-green-400">✅ Your email has been verified!</p>
          <Link to="/login" className="btn-primary w-full">
            Continue to login
          </Link>
        </div>
      )}
      {status === 'error' && (
        <div className="space-y-4">
          <p className="text-red-400">This verification link is invalid or has expired.</p>
          <Link to="/login" className="btn-ghost w-full">
            Back to login
          </Link>
        </div>
      )}
    </AuthShell>
  );
};

export default VerifyEmail;
