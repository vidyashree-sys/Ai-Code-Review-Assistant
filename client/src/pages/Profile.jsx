import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';
import MyNavbar from '../components/MyNavbar';
import API from '../api';

function formatDate(value) {
  if (!value) return 'Not yet completed';
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function getActivityWeeks(activity) {
  const counts = new Map(activity.map((item) => [item.date, item.count]));
  const today = new Date();
  const end = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
  const firstDay = new Date(end);
  firstDay.setUTCDate(firstDay.getUTCDate() - 364);
  firstDay.setUTCDate(firstDay.getUTCDate() - firstDay.getUTCDay());
  const weeks = [];
  const cursor = new Date(firstDay);
  let previousMonth = -1;

  while (cursor <= end) {
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(cursor);
      date.setUTCDate(date.getUTCDate() + index);
      const dateKey = date.toISOString().slice(0, 10);
      const inRange = date >= new Date(end.getTime() - 364 * 24 * 60 * 60 * 1000) && date <= end;
      return {
        dateKey,
        count: inRange ? counts.get(dateKey) || 0 : 0,
        label: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' }),
        inRange,
      };
    });
    const monthStart = days.find((day) => day.dateKey.endsWith('-01'));
    const month = cursor.getUTCMonth();
    weeks.push({
      monthLabel: weeks.length === 0 || month !== previousMonth
        ? (monthStart?.label.split(' ')[0] || cursor.toLocaleDateString(undefined, { month: 'short', timeZone: 'UTC' }))
        : '',
      days,
    });
    previousMonth = month;
    cursor.setUTCDate(cursor.getUTCDate() + 7);
  }
  return weeks;
}

function activityLevel(count) {
  if (count === 0) return 'level-0';
  if (count === 1) return 'level-1';
  if (count <= 3) return 'level-2';
  if (count <= 6) return 'level-3';
  return 'level-4';
}

function Profile() {
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState(localStorage.getItem('userName') || '');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const avatarInput = useRef(null);

  useEffect(() => {
    let active = true;
    API.get('/auth/profile')
      .then(({ data }) => {
        if (!active) return;
        setProfile(data);
        setName(data.user.name);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not load your profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const { data } = await API.patch('/auth/profile', { name });
      setName(data.user.name);
      localStorage.setItem('userName', data.user.name);
      setProfile((current) => ({ ...current, user: { ...current.user, ...data.user } }));
      setEditing(false);
      setNotice('Your profile has been updated.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update your profile.');
    } finally {
      setSaving(false);
    }
  };

  const saveProfileImage = async (profileImage) => {
    setAvatarSaving(true);
    setError('');
    setNotice('');
    try {
      const { data } = await API.patch('/auth/profile', { profileImage });
      setProfile((current) => ({ ...current, user: { ...current.user, ...data.user } }));
      setNotice(profileImage ? 'Your profile photo has been updated.' : 'Your profile photo has been removed.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update your profile photo.');
    } finally {
      setAvatarSaving(false);
    }
  };

  const handleProfileImageChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Choose a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Profile photos must be 2 MB or smaller.');
      return;
    }

    try {
      const profileImage = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') resolve(reader.result);
          else reject(new Error('Could not read the selected image.'));
        };
        reader.onerror = () => reject(new Error('Could not read the selected image.'));
        reader.readAsDataURL(file);
      });
      await saveProfileImage(profileImage);
    } catch (readError) {
      setError(readError.message || 'Could not read the selected image.');
    }
  };

  const stats = profile?.stats;
  const activityWeeks = useMemo(() => getActivityWeeks(profile?.activity || []), [profile?.activity]);
  const activeDays = (profile?.activity || []).filter((item) => item.count > 0).length;

  return (
    <div className="app-shell profile-shell">
      <MyNavbar profileImage={profile?.user.profileImage ?? ''} />
      <main className="profile-main">
        <div className="profile-heading">
          <div>
            <div className="breadcrumb-line">ACCOUNT <span>/</span> PROFILE</div>
            <h1>Your learning profile</h1>
            <p>Track your coding practice, solved challenges, and review activity.</p>
          </div>
          <a className="profile-practice-link" href="/">Continue practicing <span>→</span></a>
        </div>

        {error && <Alert variant="danger">{error}</Alert>}
        {notice && <Alert variant="success">{notice}</Alert>}
        {loading ? (
          <div className="profile-loading"><Spinner animation="border" size="sm" /> Loading your profile…</div>
        ) : profile ? (
          <>
            <section className="profile-card profile-identity">
              <div className="profile-avatar">
                {profile.user.profileImage
                  ? <img src={profile.user.profileImage} alt={`${profile.user.name}'s profile`} />
                  : profile.user.name.trim().charAt(0).toUpperCase()}
              </div>
              <div className="profile-photo-controls">
                <Button
                  type="button"
                  className="profile-edit-button"
                  disabled={avatarSaving}
                  onClick={() => avatarInput.current?.click()}
                >
                  {avatarSaving ? 'Uploading…' : 'Change photo'}
                </Button>
                {profile.user.profileImage && (
                  <Button
                    type="button"
                    className="profile-remove-photo"
                    disabled={avatarSaving}
                    onClick={() => saveProfileImage(null)}
                  >
                    Remove
                  </Button>
                )}
                <Form.Control
                  ref={avatarInput}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="visually-hidden"
                  onChange={handleProfileImageChange}
                  aria-label="Upload a profile photo"
                />
                <small>PNG, JPG, or WebP · up to 2 MB</small>
              </div>
              <div className="profile-identity-copy">
                <h2>{profile.user.name}</h2>
                <span>{profile.user.email}</span>
                <small>Learning since {formatDate(profile.user.createdAt)}</small>
              </div>
              {editing ? (
                <Form className="profile-edit-form" onSubmit={saveProfile}>
                  <Form.Label htmlFor="profile-name">Display name</Form.Label>
                  <div className="profile-edit-row">
                    <Form.Control
                      id="profile-name"
                      value={name}
                      maxLength={80}
                      onChange={(event) => setName(event.target.value)}
                      required
                      autoFocus
                    />
                    <Button type="submit" disabled={saving || !name.trim()}>
                      {saving ? 'Saving…' : 'Save'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline-secondary"
                      disabled={saving}
                      onClick={() => {
                        setName(profile.user.name);
                        setEditing(false);
                        setError('');
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </Form>
              ) : (
                <Button
                  type="button"
                  className="profile-edit-button"
                  onClick={() => {
                    setName(profile.user.name);
                    setError('');
                    setNotice('');
                    setEditing(true);
                  }}
                >
                  Edit profile
                </Button>
              )}
            </section>

            <section className="profile-stat-grid" aria-label="Practice statistics">
              <div className="profile-stat-card"><span>CHALLENGES SOLVED</span><strong>{stats.solved}<small> / {stats.totalChallenges}</small></strong></div>
              <div className="profile-stat-card"><span>CHALLENGES ATTEMPTED</span><strong>{stats.attempted}</strong></div>
              <div className="profile-stat-card"><span>AI REVIEWS</span><strong>{stats.reviews}</strong></div>
              <div className="profile-stat-card"><span>AVERAGE BEST SCORE</span><strong>{stats.averageBestScore}<small> / 100</small></strong></div>
            </section>

            <section className="profile-card activity-card">
              <div className="profile-section-heading">
                <div><span>CONSISTENCY</span><h2>Practice activity</h2></div>
                <strong>{activeDays} active days in the past year</strong>
              </div>
              <div className="activity-scroll">
                <div className="activity-calendar">
                  <div className="activity-day-labels" aria-hidden="true">
                    <span />
                    <span>Mon</span>
                    <span />
                    <span>Wed</span>
                    <span />
                    <span>Fri</span>
                    <span />
                  </div>
                  <div className="activity-weeks">
                    {activityWeeks.map((week, weekIndex) => (
                      <div className="activity-week" key={`week-${weekIndex}`}>
                        <span className="activity-month-label">{week.monthLabel}</span>
                        <div className="activity-week-days">
                          {week.days.map((day) => (
                            <span
                              className={`activity-square ${day.inRange ? activityLevel(day.count) : 'out-of-range'}`}
                              key={day.dateKey}
                              title={day.inRange ? `${day.count} practice ${day.count === 1 ? 'activity' : 'activities'} on ${day.label}` : ''}
                              aria-label={day.inRange ? `${day.count} practice activities on ${day.label}` : undefined}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="activity-legend">
                <span>Less</span>
                {[0, 1, 2, 4, 7].map((count) => (
                  <span className={`activity-square ${activityLevel(count)}`} key={count} />
                ))}
                <span>More</span>
              </div>
            </section>

            <div className="profile-content-grid">
              <section className="profile-card">
                <div className="profile-section-heading">
                  <div><span>YOUR PRACTICE</span><h2>Challenge progress</h2></div>
                  <strong>{profile.progress.length} attempted</strong>
                </div>
                {profile.progress.length ? (
                  <div className="profile-progress-list">
                    {profile.progress.map((item) => (
                      <div className="profile-progress-row" key={item.challengeId}>
                        <span className={`profile-progress-mark ${item.solved ? 'solved' : ''}`}>{item.solved ? '✓' : '·'}</span>
                        <div className="profile-progress-title">
                          <strong>{item.challengeTitle}</strong>
                          <span>{item.solved ? `Completed ${formatDate(item.completedAt)}` : `Last attempted ${formatDate(item.updatedAt)}`}</span>
                        </div>
                        <span className="profile-progress-score">{item.bestScore ?? 0}% best</span>
                      </div>
                    ))}
                  </div>
                ) : <p className="profile-empty">Run a challenge to start tracking your progress here.</p>}
              </section>

              <div className="profile-side-column">
                <section className="profile-card">
                  <div className="profile-section-heading">
                    <div><span>TOOLKIT</span><h2>Languages practiced</h2></div>
                  </div>
                  {profile.languages.length
                    ? <div className="profile-language-list">{profile.languages.map((item) => <span key={item}>{item}</span>)}</div>
                    : <p className="profile-empty">Your languages will appear after your first AI review.</p>}
                </section>
                <section className="profile-card">
                  <div className="profile-section-heading">
                    <div><span>RECENT ACTIVITY</span><h2>Latest reviews</h2></div>
                  </div>
                  {profile.recentReviews.length ? (
                    <div className="profile-recent-list">
                      {profile.recentReviews.map((item) => (
                        <div className="profile-recent-row" key={item._id}>
                          <strong>{item.challengeTitle || 'Code review'}</strong>
                          <span>{item.language} · {formatDate(item.createdAt)}</span>
                        </div>
                      ))}
                    </div>
                  ) : <p className="profile-empty">Your saved AI reviews will appear here.</p>}
                </section>
              </div>
            </div>
          </>
        ) : null}
      </main>
    </div>
  );
}

export default Profile;
