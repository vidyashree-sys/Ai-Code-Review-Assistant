import { useMemo, useState } from 'react';

function Sidebar({
  challenges,
  topics,
  progress,
  selectedChallengeId,
  completedChallengeIds,
  activeSection,
  onSelectChallenge,
  onChangeSection,
}) {
  const [selectedTopic, setSelectedTopic] = useState('All topics');
  const scoreByChallenge = new Map(progress.map((item) => [item.challengeId, item.bestScore]));
  const visibleChallenges = useMemo(
    () => selectedTopic === 'All topics'
      ? challenges
      : challenges.filter((challenge) => challenge.topic === selectedTopic),
    [challenges, selectedTopic],
  );
  const completedCount = challenges.filter((challenge) => completedChallengeIds.has(challenge.id)).length;

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="brand-mark">C</span>
        <div>
          <strong>Codewise</strong>
          <span>Practice with purpose</span>
        </div>
      </div>

      <div className="sidebar-progress">
        <div className="d-flex justify-content-between align-items-center">
          <span>YOUR PROGRESS</span>
          <strong>{completedCount}/{challenges.length}</strong>
        </div>
        <div className="progress-track">
          <span style={{ width: `${challenges.length ? (completedCount / challenges.length) * 100 : 0}%` }} />
        </div>
      </div>

      <button
        type="button"
        className={`sidebar-section-button ${activeSection === 'challenges' ? 'active' : ''}`}
        onClick={() => onChangeSection('challenges')}
      >
        <span className="nav-glyph">⌘</span> Challenges
        <span className="sidebar-count">{challenges.length}</span>
      </button>
      <button
        type="button"
        className={`sidebar-section-button ${activeSection === 'history' ? 'active' : ''}`}
        onClick={() => onChangeSection('history')}
      >
        <span className="nav-glyph">◷</span> Learning history
      </button>

      <div className="sidebar-list-heading">
        <span>{activeSection === 'history' ? 'PRACTICE LIBRARY' : 'TOPICS'}</span>
        {activeSection !== 'history' && <span>{visibleChallenges.length} problems</span>}
      </div>
      <div className="topic-list">
        <button
          type="button"
          className={`topic-filter ${selectedTopic === 'All topics' ? 'selected' : ''}`}
          onClick={() => setSelectedTopic('All topics')}
        >
          All topics <span>{challenges.length}</span>
        </button>
        {topics.map((topic) => (
          <button
            type="button"
            className={`topic-filter ${selectedTopic === topic ? 'selected' : ''}`}
            key={topic}
            onClick={() => setSelectedTopic(topic)}
          >
            {topic}
            <span>{challenges.filter((challenge) => challenge.topic === topic).length}</span>
          </button>
        ))}
      </div>

      {activeSection !== 'history' && (
        <div className="challenge-list">
          <div className="sidebar-list-heading"><span>PROBLEMS</span></div>
          {visibleChallenges.map((challenge) => {
            const completed = completedChallengeIds.has(challenge.id);
            return (
              <button
                type="button"
                key={challenge.id}
                className={`challenge-nav-item ${selectedChallengeId === challenge.id ? 'selected' : ''}`}
                onClick={() => onSelectChallenge(challenge)}
              >
                <span className={`challenge-status ${completed ? 'complete' : ''}`}>{completed ? '✓' : ''}</span>
                <span className="challenge-nav-title">{challenge.title}</span>
                {completed
                  ? <span className="challenge-best-score">{scoreByChallenge.get(challenge.id) ?? 100}</span>
                  : <span className={`difficulty-dot ${challenge.difficulty.toLowerCase()}`} title={challenge.difficulty} />}
              </button>
            );
          })}
        </div>
      )}

      <div className="sidebar-footer">
        <span className="online-dot" /> Your progress is saved to your account
      </div>
    </aside>
  );
}

export default Sidebar;
