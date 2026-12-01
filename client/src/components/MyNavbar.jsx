import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api';

function MyNavbar({ profileImage: profileImageProp }) {
  const navigate = useNavigate();
  const userName = localStorage.getItem('userName') || 'Learner';
  const [loadedProfileImage, setLoadedProfileImage] = useState('');

  useEffect(() => {
    if (typeof profileImageProp === 'string') return undefined;

    let active = true;
    API.get('/auth/profile/photo')
      .then(({ data }) => {
        if (active) setLoadedProfileImage(data.profileImage || '');
      })
      .catch((error) => {
        if (active && error.response?.status !== 401) {
          console.error('Could not load the profile photo:', error.message);
        }
      });
    return () => { active = false; };
  }, [profileImageProp]);

  const profileImage = typeof profileImageProp === 'string' ? profileImageProp : loadedProfileImage;

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('userName');
    localStorage.removeItem('profileImage');
    navigate('/login', { replace: true });
  };

  return (
    <header className="topbar">
      <div className="topbar-mobile-brand"><span className="brand-mark">C</span> Codewise</div>
      <div className="topbar-context"><span className="online-dot" /> Interactive coding studio</div>
      <div className="topbar-user">
        <span className="avatar">
          {profileImage ? <img src={profileImage} alt="" /> : userName.trim().charAt(0).toUpperCase()}
        </span>
        <span className="user-name">{userName}</span>
        <button type="button" className="quiet-button" onClick={() => navigate('/profile')}>Profile</button>
        <button type="button" className="quiet-button" onClick={handleLogout}>Log out</button>
      </div>
    </header>
  );
}

export default MyNavbar;
