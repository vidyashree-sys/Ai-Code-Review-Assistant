import { useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';

function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/signup`,
        { name, email, password },
      );
      navigate('/login', { replace: true, state: { registered: true } });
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
          <span className="eyebrow">SMALL STEPS. STRONG FOUNDATIONS.</span>
          <h1>Make practice<br /><span>feel like progress.</span></h1>
          <p>A personal workspace for solving problems, learning from mistakes, and seeing how far you have come.</p>
          <div className="auth-feature"><span>01</span><div><strong>Your own learning path</strong><small>Choose topics and work at your pace.</small></div></div>
          <div className="auth-feature"><span>02</span><div><strong>Every attempt matters</strong><small>Keep your solutions and explanations together.</small></div></div>
        </div>
        <div className="auth-story-footer">Start with one problem. Keep going from there.</div>
      </section>
      <section className="auth-form-side">
        <div className="auth-form-wrap">
          <div className="auth-mobile-logo"><span className="brand-mark">C</span> Codewise</div>
          <span className="eyebrow">CREATE YOUR ACCOUNT</span>
          <h2>Start your learning journey</h2>
          <p className="auth-subtitle">Your practice history will be saved here.</p>
          {error && <Alert variant="danger" className="auth-alert">{error}</Alert>}
          <Form onSubmit={handleRegister}>
            <Form.Group className="mb-3">
              <Form.Label>Your name</Form.Label>
              <Form.Control type="text" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="How should we call you?" required maxLength={80} />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Email address</Form.Label>
              <Form.Control type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required />
            </Form.Group>
            <Form.Group className="mb-4">
              <Form.Label>Password</Form.Label>
              <Form.Control type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Choose a password" required minLength={8} />
              <Form.Text className="auth-help">Use at least 8 characters.</Form.Text>
            </Form.Group>
            <Button className="auth-submit" type="submit" disabled={loading}>
              {loading ? <><Spinner size="sm" animation="border" /> Creating account...</> : 'Create account'}
            </Button>
          </Form>
          <div className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></div>
          <div className="auth-privacy">Challenge tests run locally in your browser. Code is sent to Google Gemini only when you request an AI review.</div>
        </div>
      </section>
    </main>
  );
}

export default Register;
