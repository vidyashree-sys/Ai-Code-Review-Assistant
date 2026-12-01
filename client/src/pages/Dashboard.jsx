import { useCallback, useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';
import MyNavbar from '../components/MyNavbar';
import Sidebar from '../components/Sidebar';
import EditorComponent from '../components/EditorComponent';
import API from '../api';
import { challengeTopics, challenges, getChallengeStarter, supportedLanguages } from '../data/challenges';

function normalizeSuggestedCode(code, language) {
  if (language !== 'java') return code.trim();

  const source = code.replace(/^\s*package\s+[\w.]+\s*;\s*/m, '').trim();
  const methodOnly = source.match(/^(?:import\s+[^;]+;\s*)*(?:(?:public|final|abstract)\s+)*class\s+Solution\b[^{]*\{([\s\S]*)\}\s*$/);
  return (methodOnly?.[1] || source).trim();
}

function extractCode(text, language) {
  const match = text?.match(/```[^\n]*\n([\s\S]*?)```/);
  return match ? normalizeSuggestedCode(match[1], language) : '';
}

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

function Dashboard() {
  const [selectedChallenge, setSelectedChallenge] = useState(null);
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [drafts, setDrafts] = useState({});
  const [activeSection, setActiveSection] = useState('challenges');
  const [activePanel, setActivePanel] = useState('problem');
  const [runResult, setRunResult] = useState(null);
  const [runCode, setRunCode] = useState('');
  const [runnerError, setRunnerError] = useState('');
  const [runnerDetails, setRunnerDetails] = useState('');
  const [review, setReview] = useState('');
  const [reviewedCode, setReviewedCode] = useState('');
  const [optimizedCode, setOptimizedCode] = useState('');
  const [score, setScore] = useState(null);
  const [analysisError, setAnalysisError] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [selectedHistoryId, setSelectedHistoryId] = useState(null);
  const [completedChallengeIds, setCompletedChallengeIds] = useState(new Set());
  const [challengeProgress, setChallengeProgress] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const isReviewedVersion = reviewedCode === code;
  const solvedCount = completedChallengeIds.size;
  const selectedHistory = useMemo(
    () => history.find((item) => item._id === selectedHistoryId),
    [history, selectedHistoryId],
  );

  const refreshHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const [historyResponse, progressResponse] = await Promise.all([
        API.get('/review/history'),
        API.get('/review/progress'),
      ]);
      setHistory(historyResponse.data);
      setCompletedChallengeIds(new Set(progressResponse.data.completedChallengeIds || []));
      setChallengeProgress(progressResponse.data.progress || []);
    } catch (error) {
      setHistoryError(getErrorMessage(error, 'Could not load your saved practice history.'));
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory, refreshKey]);

  const selectChallenge = (challenge) => {
    setSelectedChallenge(challenge);
    setLanguage('javascript');
    setCode(drafts[`${challenge.id}:javascript`] || getChallengeStarter(challenge, 'javascript'));
    setRunResult(null);
    setRunCode('');
    setRunnerError('');
    setRunnerDetails('');
    setReview('');
    setReviewedCode('');
    setOptimizedCode('');
    setScore(null);
    setAnalysisError('');
    setActivePanel('problem');
    setActiveSection('challenges');
    setSelectedHistoryId(null);
  };

  const handleRun = async () => {
    setIsRunning(true);
    setRunResult(null);
    setRunCode('');
    setScore(null);
    setRunnerError('');
    setRunnerDetails('');
    setActivePanel('results');
    try {
      const { data: result } = await API.post('/review/run', {
        challengeId: selectedChallenge.id,
        language,
        code,
      });
      setRunCode(code);
      setRunResult(result.results || null);
      setRunnerError(result.error || '');
      setRunnerDetails(result.details || '');
      if (result.results?.length) {
        setScore(result.score);
        setRefreshKey((value) => value + 1);
      }
    } catch (error) {
      setRunResult(null);
      setRunnerError(getErrorMessage(error, 'Could not run these tests.'));
      setRunnerDetails(error.response?.data?.details || '');
    } finally {
      setIsRunning(false);
    }
  };

  const handleAnalyze = async () => {
    const codeSnapshot = code;
    const matchingRun = runCode === codeSnapshot && runResult
      ? { results: runResult }
      : undefined;
    setIsAnalyzing(true);
    setAnalysisError('');
    try {
      const { data } = await API.post('/review/analyze', {
        code: codeSnapshot,
        language,
        challengeId: selectedChallenge.id,
      });
      setReview(data.review);
      setReviewedCode(codeSnapshot);
      setOptimizedCode(extractCode(data.review, language));
      setScore(data.efficiencyScore);
      if (matchingRun) {
        setRunResult(matchingRun.results);
        setRunCode(codeSnapshot);
      }
      setActivePanel('analysis');
      setRefreshKey((value) => value + 1);
    } catch (error) {
      setAnalysisError(getErrorMessage(error, 'Could not analyze this solution. Check the backend connection and try again.'));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const selectHistory = (item) => {
    setSelectedHistoryId(item._id);
    setActiveSection('history');
  };

  const restoreHistoryItem = (item) => {
    const challenge = challenges.find((entry) => entry.id === item.challengeId);
    if (challenge) setSelectedChallenge(challenge);
    if (challenge) {
      setDrafts((existing) => ({ ...existing, [`${challenge.id}:${item.language}`]: item.code }));
    }
    setCode(item.code);
    setLanguage(item.language);
    setReview(item.review);
    setReviewedCode(item.code);
    setOptimizedCode(extractCode(item.review, item.language));
    setScore(item.efficiencyScore);
    setRunResult(item.testResults?.length ? item.testResults : null);
    setRunCode(item.testResults?.length ? item.code : '');
    setSelectedHistoryId(item._id);
    setActiveSection('challenges');
    setActivePanel('analysis');
    setAnalysisError('');
  };

  const deleteHistory = async (item) => {
    try {
      await API.delete(`/review/${item._id}`);
      setHistory((items) => items.filter((entry) => entry._id !== item._id));
      if (selectedHistoryId === item._id) setSelectedHistoryId(null);
      setRefreshKey((value) => value + 1);
    } catch (error) {
      setHistoryError(getErrorMessage(error, 'Could not delete this review.'));
    }
  };

  const applyFix = () => {
    if (!optimizedCode || !isReviewedVersion) return;
    setCode(optimizedCode);
    setDrafts((existing) => ({ ...existing, [`${selectedChallenge.id}:${language}`]: optimizedCode }));
    setRunResult(null);
    setRunCode('');
    setRunnerError('');
    setRunnerDetails('');
    setActivePanel('analysis');
  };

  return (
    <div className="app-shell">
      <MyNavbar />
      <div className="workspace">
        <Sidebar
          challenges={challenges}
          topics={challengeTopics}
          progress={challengeProgress}
          selectedChallengeId={selectedChallenge?.id}
          completedChallengeIds={completedChallengeIds}
          activeSection={activeSection}
          onSelectChallenge={selectChallenge}
          onChangeSection={(section) => {
            setActiveSection(section);
            if (section === 'history' && history.length) setSelectedHistoryId(history[0]._id);
          }}
        />

        <main className="main-workspace">
          {activeSection === 'challenges' && !selectedChallenge ? (
            <section className="practice-landing">
              <div className="practice-hero">
                <div className="practice-hero-copy">
                  <span className="eyebrow">YOUR CODEWISE PRACTICE SPACE</span>
                  <h1>What will you solve today?</h1>
                  <p>Choose a topic, work through a challenge, and use your AI tutor to understand the reasoning behind your solution.</p>
                  <div className="practice-method-note">
                    <span>01</span>
                    Write only the required method. Private tests run when you are ready.
                  </div>
                </div>
                <div className="practice-progress-card">
                  <span className="score-caption">YOUR PROGRESS</span>
                  <strong>{solvedCount}<small> / {challenges.length}</small></strong>
                  <div className="progress-track">
                    <span style={{ width: `${challenges.length ? (solvedCount / challenges.length) * 100 : 0}%` }} />
                  </div>
                  <p>Challenges completed</p>
                </div>
              </div>

              <div className="practice-section-heading">
                <div>
                  <span className="eyebrow">FIND A STARTING POINT</span>
                  <h2>Practice by topic</h2>
                </div>
                <span>{challenges.length} challenges</span>
              </div>
              <div className="practice-topic-grid">
                {challengeTopics.map((topic, index) => {
                  const challenge = challenges.find((entry) => entry.topic === topic);
                  const topicCount = challenges.filter((entry) => entry.topic === topic).length;
                  return (
                    <button
                      type="button"
                      className="practice-topic-card"
                      key={topic}
                      onClick={() => challenge && selectChallenge(challenge)}
                    >
                      <span className="practice-topic-meta">{String(index + 1).padStart(2, '0')} · {topicCount} problems</span>
                      <strong>{topic}</strong>
                      <span className="practice-topic-start">Start with {challenge?.title}<b>→</b></span>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : activeSection === 'challenges' ? (
            <>
              <div className="workspace-heading">
                <div>
                  <div className="breadcrumb-line">PRACTICE <span>/</span> {selectedChallenge.topic.toUpperCase()}</div>
                  <h1>{selectedChallenge.title}</h1>
                </div>
                <div className="challenge-heading-meta">
                  <span className={`difficulty-pill ${selectedChallenge.difficulty.toLowerCase()}`}>{selectedChallenge.difficulty}</span>
                  <span className="progress-summary">{solvedCount} of {challenges.length} completed</span>
                </div>
              </div>

              <div className="coding-layout">
                <section className="editor-column">
                  <div className="editor-toolbar">
                    <div className="editor-file-label"><span className="file-indicator" /> solution.<span>{language === 'javascript' ? 'js' : language}</span></div>
                    <Form.Select
                      className="language-select"
                      size="sm"
                      value={language}
                      aria-label="Programming language"
                      onChange={(event) => {
                        const nextLanguage = event.target.value;
                        setDrafts((existing) => ({
                          ...existing,
                          [`${selectedChallenge.id}:${language}`]: code,
                        }));
                        setCode(drafts[`${selectedChallenge.id}:${nextLanguage}`]
                          || getChallengeStarter(selectedChallenge, nextLanguage));
                        setLanguage(nextLanguage);
                        setRunResult(null);
                        setRunCode('');
                        setRunnerError('');
                        setRunnerDetails('');
                        setReview('');
                        setReviewedCode('');
                        setOptimizedCode('');
                        setScore(null);
                      }}
                    >
                      {supportedLanguages.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
                    </Form.Select>
                  </div>

                  <div className="code-editor">
                    <EditorComponent
                      language={language}
                      value={code}
                      onChange={(nextCode) => {
                        setCode(nextCode);
                        setDrafts((existing) => ({
                          ...existing,
                          [`${selectedChallenge.id}:${language}`]: nextCode,
                        }));
                        if (nextCode !== runCode) {
                          setRunResult(null);
                          setRunCode('');
                        }
                      }}
                    />
                  </div>

                  <div className="editor-actions">
                    <div className="runner-note">
                      Run your method with private tests in an isolated Judge0 sandbox.
                    </div>
                    <div className="action-buttons">
                      <Button
                        className="run-button"
                        onClick={handleRun}
                        disabled={isRunning || isAnalyzing}
                      >
                        {isRunning ? <><Spinner size="sm" animation="border" /> Running</> : '▶ Run tests'}
                      </Button>
                      <Button className="analyze-button" onClick={handleAnalyze} disabled={isAnalyzing || isRunning}>
                        {isAnalyzing ? <><Spinner size="sm" animation="border" /> Reviewing</> : '✦ Analyze solution'}
                      </Button>
                    </div>
                  </div>

                  <section className="console-panel" aria-live="polite">
                    <div className="console-heading">
                      <span>TEST RESULTS</span>
                      {runResult && <span className="console-count">{runResult.filter((test) => test.passed).length}/{runResult.length} passed</span>}
                    </div>
                    {isRunning ? (
                      <div className="empty-console"><Spinner size="sm" animation="border" /> Running your solution in an isolated sandbox...</div>
                    ) : runnerError ? (
                      <div className="console-error">
                        <strong>{runnerError}</strong>
                        {runnerDetails && <pre className="runner-details">{runnerDetails}</pre>}
                      </div>
                    ) : runResult ? (
                      <div className="test-list">
                        {runResult.map((test, index) => (
                          <div className="test-row" key={`${selectedChallenge.id}-${index}`}>
                            <span className={`test-indicator ${test.passed ? 'passed' : 'failed'}`}>{test.passed ? '✓' : '×'}</span>
                            <span>Test {index + 1}</span>
                            <span className={`test-status ${test.passed ? 'passed' : 'failed'}`}>{test.passed ? 'Passed' : 'Expected'}{!test.passed && ` ${JSON.stringify(test.expected)}`}</span>
                            {!test.passed && <code>Got {test.actual}</code>}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="empty-console">Run the tests to see how your solution performs.</div>
                    )}
                  </section>
                </section>

                <section className="learning-panel">
                  <div className="panel-tabs" role="tablist" aria-label="Challenge information">
                    <button type="button" className={activePanel === 'problem' ? 'active' : ''} onClick={() => setActivePanel('problem')}>Problem</button>
                    <button type="button" className={activePanel === 'results' ? 'active' : ''} onClick={() => setActivePanel('results')}>Results</button>
                    <button type="button" className={activePanel === 'analysis' ? 'active' : ''} onClick={() => setActivePanel('analysis')}>AI tutor</button>
                  </div>

                  <div className="learning-panel-content">
                    {activePanel === 'problem' && (
                      <div className="problem-description">
                        <div className="problem-topic-tag">{selectedChallenge.topic}</div>
                        <p>{selectedChallenge.description}</p>
                        <h3>Examples</h3>
                        {selectedChallenge.examples.map((example, index) => (
                          <div className="example-card" key={`${selectedChallenge.id}-example-${index}`}>
                            <strong>Example {index + 1}</strong>
                            <code><b>Input</b> {example.input}</code>
                            <code><b>Output</b> {example.output}</code>
                          </div>
                        ))}
                        <div className="learning-hint">
                          <span>LEARNING TIP</span>
                          Try a straightforward solution first. Then look for a data structure that can reduce repeated work.
                        </div>
                      </div>
                    )}

                    {activePanel === 'results' && (
                      <div className="results-panel">
                        <div className="result-score-card">
                          <span className="score-caption">CHALLENGE SCORE</span>
                          <strong>{runResult ? `${Math.round((runResult.filter((test) => test.passed).length / runResult.length) * 100)}%` : score !== null ? `${score}%` : '—'}</strong>
                          <span>{runResult ? `${runResult.filter((test) => test.passed).length} of ${runResult.length} tests passed` : 'Run tests to see your score'}</span>
                        </div>
                        {runnerError && <Alert variant="danger" className="mt-3">{runnerError}</Alert>}
                        {runResult?.every((test) => test.passed) && (
                          <div className="success-learning">
                            <span className="success-check">✓</span>
                            <div><strong>All challenge tests passed</strong><p>Your score and completion are saved. Ask your AI tutor for an explanation and learning notes.</p></div>
                          </div>
                        )}
                        {runResult?.some((test) => !test.passed) && (
                          <div className="result-guidance">Review the failing examples, compare expected and actual output, then adjust your solution and run the tests again.</div>
                        )}
                        {!runResult && !runnerError && <div className="empty-learning">Your test results will appear here after you run the solution.</div>}
                      </div>
                    )}

                    {activePanel === 'analysis' && (
                      <div className="analysis-panel">
                        {analysisError && <Alert variant="danger">{analysisError}</Alert>}
                        {review ? (
                          <>
                            <div className="analysis-score">
                              <div><span className="score-caption">SOLUTION SCORE</span><strong>{score ?? '—'}<small>{score === null ? '' : '/100'}</small></strong></div>
                              {reviewedCode !== code && <span className="stale-note">Review is for an earlier code version</span>}
                              {reviewedCode === code && runResult?.length > 0 && runResult.every((test) => test.passed) && (
                                <span className="completion-badge">✓ Problem completed</span>
                              )}
                            </div>
                            <div className="markdown-content"><ReactMarkdown>{review}</ReactMarkdown></div>
                            {optimizedCode && isReviewedVersion && optimizedCode !== code && (
                              <Button className="apply-fix-button" onClick={applyFix}>Apply suggested fix</Button>
                            )}
                          </>
                        ) : (
                          <div className="empty-learning">
                            <div className="tutor-mark">✦</div>
                            <h3>Your AI tutor is ready</h3>
                            <p>Run the challenge and ask for an analysis to get clear feedback, a suggested fix, and learning notes.</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            </>
          ) : (
            <section className="history-page">
              <div className="workspace-heading">
                <div>
                  <div className="breadcrumb-line">YOUR LEARNING JOURNEY</div>
                  <h1>Practice history</h1>
                </div>
                <div className="progress-summary">{history.length} saved {history.length === 1 ? 'review' : 'reviews'}</div>
              </div>
              {historyError && <Alert variant="danger">{historyError}</Alert>}
              {historyLoading ? (
                <div className="history-empty"><Spinner animation="border" /> Loading your history...</div>
              ) : history.length === 0 ? (
                <div className="history-empty"><span className="tutor-mark">◷</span><h2>Your learning story starts here</h2><p>Review a solution and it will be saved here with the code, results, and explanation.</p></div>
              ) : (
                <div className="history-layout">
                  <div className="history-list">
                    {history.map((item) => (
                      <button
                        type="button"
                        key={item._id}
                        className={`history-item ${selectedHistoryId === item._id ? 'selected' : ''}`}
                        onClick={() => selectHistory(item)}
                      >
                        <span className={`history-item-status ${item.solved ? 'complete' : ''}`}>{item.solved ? '✓' : '•'}</span>
                        <span className="history-item-copy">
                          <strong>{item.challengeTitle || 'Code review'}</strong>
                          <small>{new Date(item.createdAt).toLocaleString()} · {item.language}</small>
                        </span>
                        <span className="history-score">{item.efficiencyScore ?? 0}</span>
                      </button>
                    ))}
                  </div>
                  <div className="history-detail">
                    {selectedHistory ? (
                      <>
                        <div className="history-detail-heading">
                          <div><span className="breadcrumb-line">SAVED REVIEW</span><h2>{selectedHistory.challengeTitle || 'Code review'}</h2></div>
                          <div className="history-detail-actions">
                            <Button className="secondary-button" onClick={() => restoreHistoryItem(selectedHistory)}>Open in editor</Button>
                            <Button className="delete-button" onClick={() => deleteHistory(selectedHistory)}>Delete</Button>
                          </div>
                        </div>
                        <div className="history-meta">
                          <span>{new Date(selectedHistory.createdAt).toLocaleString()}</span>
                          <span>{selectedHistory.language}</span>
                          <span>{selectedHistory.passedTests}/{selectedHistory.totalTests} tests passed</span>
                          <span>Score {selectedHistory.efficiencyScore ?? 0}/100</span>
                        </div>
                        <div className="history-code"><pre><code>{selectedHistory.code}</code></pre></div>
                        <div className="markdown-content history-review"><ReactMarkdown>{selectedHistory.review}</ReactMarkdown></div>
                      </>
                    ) : <div className="empty-learning">Choose a saved review to see the solution and tutor notes.</div>}
                  </div>
                </div>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

export default Dashboard;
