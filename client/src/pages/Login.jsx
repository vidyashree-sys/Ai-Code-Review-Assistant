import { useState } from 'react';
import axios from 'axios';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(() => {
    const message = sessionStorage.getItem('authMessage') || '';
    sessionStorage.removeItem('authMessage');
    return message;
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogin = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await axios.post(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/login`,
        { email, password },
      );
      localStorage.setItem('token', data.token);
      localStorage.setItem('userId', data.user._id);
      localStorage.setItem('userName', data.user.name);
      localStorage.removeItem('profileImage');
      navigate('/dashboard', { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="auth-logo"><span className="brand-mark">C</span> Codewise</div>
        <div className="auth-story-copy">
          <span className="eyebrow">YOUR NEXT BREAKTHROUGH STARTS HERE</span>
          <h1>Think clearly.<br /><span>Code confidently.</span></h1>
          <p>Practice real algorithms, understand every fix, and build habits that last beyond the interview.</p>
          <div className="auth-feature"><span>01</span><div><strong>Learn by doing</strong><small>Focused challenges from arrays to linked lists.</small></div></div>
          <div className="auth-feature"><span>02</span><div><strong>Understand the why</strong><small>Helpful reviews that explain the thinking.</small></div></div>
        </div>
        <div className="auth-story-footer">A calmer space to become a better engineer.</div>
      </section>
      <section className="auth-form-side">
        <div className="auth-form-wrap">
          <div className="auth-mobile-logo"><span className="brand-mark">C</span> Codewise</div>
          <span className="eyebrow">WELCOME BACK</span>
          <h2>Sign in to your space</h2>
          <p className="auth-subtitle">Pick up where your curiosity left off.</p>
          {location.state?.registered && <Alert variant="success" className="auth-alert">Your account is ready. Sign in to begin practicing.</Alert>}
          {error && <Alert variant="danger" className="auth-alert">{error}</Alert>}
          <Form onSubmit={handleLogin}>
            <Form.Group className="mb-3">
              <Form.Label>Email address</Form.Label>
              <Form.Control type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required />
            </Form.Group>
            <Form.Group className="mb-4">
              <Form.Label>Password</Form.Label>
              <Form.Control type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" required />
            </Form.Group>
            <Button className="auth-submit" type="submit" disabled={loading}>
              {loading ? <><Spinner size="sm" animation="border" /> Signing in...</> : 'Sign in'}
            </Button>
          </Form>
          <div className="auth-switch">New to Codewise? <Link to="/register">Create an account</Link></div>
          <div className="auth-privacy">Challenge tests run locally in your browser. Code is sent to Google Gemini only when you request an AI review.</div>
        </div>
      </section>
    </main>
  );
}

export default Login;
