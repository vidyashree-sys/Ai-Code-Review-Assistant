const Review = require('../models/Review');
const ChallengeProgress = require('../models/ChallengeProgress');
const ChallengeSubmission = require('../models/ChallengeSubmission');
const challenges = require('../../shared/challenges.json');
const challengeTests = require('../data/challengeTests');
const { LANGUAGE_IDS, runJudge0 } = require('../services/judge0Runner');

const reviewModels = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];

exports.generateReview = async (req, res) => {
    const { code, language, challengeId } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;

    if (typeof code !== 'string' || !code.trim() || typeof language !== 'string' || !language.trim()) {
        return res.status(400).json({ message: 'Code and language are required' });
    }
    if (code.length > 100000) {
        return res.status(413).json({ message: 'Code must be 100,000 characters or fewer' });
    }
    if (!apiKey) {
        return res.status(500).json({ message: 'GEMINI_API_KEY is not configured on the server' });
    }

    const challenge = challenges.find((item) => item.id === challengeId);
    const progress = challenge
        ? await ChallengeProgress.findOne({ userId: req.user._id, challengeId }).lean()
        : null;
    const results = progress?.lastCode === code && progress?.lastLanguage === language
        ? progress.testResults || []
        : [];
    const passedTests = results.filter((result) => result.passed).length;
    const totalTests = results.length;
    const testSummary = totalTests
        ? `${passedTests} of ${totalTests} challenge tests passed.`
        : 'No challenge tests were run.';
    const prompt = `You are a patient programming tutor and code reviewer.
Analyze the submitted ${language} solution${challenge ? ` for "${challenge.title}"` : ''}.
Use these exact Markdown sections:
## Result
## What your code does
## Findings
## Suggested fix
## Learning notes
Be specific to the submitted code. Explain correctness, edge cases, time and space complexity when relevant. If tests were run, use their results as ground truth and do not claim tests passed when they failed. If tests were not run, do not claim the code was executed. Put a complete corrected solution in a fenced code block under Suggested fix only when a fix is needed. End with exactly one score marker in the form [[SCORE: integer from 0 to 100]].

Challenge statement: ${challenge?.description || 'General code review'}
Challenge test result: ${testSummary}
Test details: ${JSON.stringify(results)}

The editor expects only the required method, including its signature and body. In the Suggested fix code block, do not include a surrounding class, main method, imports, or package declaration. For Java, do not wrap the method in class Solution; the runner supplies that class and the test harness.

Submitted code:
\`\`\`${language}
${code}
\`\`\``;

    let reviewText;
    let providerError;
    for (const model of reviewModels) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 25000);

        try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: controller.signal,
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: { temperature: 0.2 },
                }),
            });
            const data = await response.json();

            if (!response.ok || data.error) {
                providerError = data.error?.message || `AI provider returned HTTP ${response.status}`;
                continue;
            }

            reviewText = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (reviewText) break;
            providerError = 'AI provider returned an empty analysis';
        } catch (error) {
            providerError = error.name === 'AbortError'
                ? `The ${model} provider timed out`
                : error.message;
        } finally {
            clearTimeout(timeout);
        }
    }

    if (!reviewText) {
        return res.status(502).json({
            message: providerError || 'AI provider unavailable',
        });
    }

    const scoreMatch = reviewText.match(/\[\[SCORE:\s*(\d{1,3})\]\]/);
    const aiScore = scoreMatch ? Math.min(100, Number(scoreMatch[1])) : 0;
    const efficiencyScore = totalTests
        ? Math.round((passedTests / totalTests) * 100)
        : aiScore;
    const cleanReviewText = reviewText.replace(/\[\[SCORE:\s*\d{1,3}\]\]/g, '').trim();

    try {
        const savedReview = await Review.create({
            userId: req.user._id,
            challengeId: challenge?.id || undefined,
            challengeTitle: challenge?.title || undefined,
            language,
            code,
            review: cleanReviewText,
            efficiencyScore,
            passedTests,
            totalTests: results.length,
            testResults: results,
            solved: Boolean(progress?.solved),
        });

        return res.status(201).json({
            id: savedReview._id,
            review: cleanReviewText,
            efficiencyScore,
            passedTests,
            totalTests,
            solved: savedReview.solved,
        });
    } catch (error) {
        return res.status(500).json({ message: 'Could not save this review', error: error.message });
    }
};

exports.runChallenge = async (req, res) => {
    const { code, language, challengeId } = req.body;
    const challenge = challenges.find((item) => item.id === challengeId);
    const tests = challengeTests[challengeId];
    if (!challenge || !tests) {
        return res.status(404).json({ message: 'Challenge not found' });
    }
    if (typeof code !== 'string' || !code.trim()) {
        return res.status(400).json({ message: 'Solution code is required' });
    }
    if (code.length > 30000) {
        return res.status(413).json({ message: 'Solution code must be 30,000 characters or fewer' });
    }
    if (!LANGUAGE_IDS[language]) {
        return res.status(400).json({ message: 'Select a language supported by the code runner' });
    }

    try {
        const result = await runJudge0(challenge, language, code, tests);
        if (result.error) {
            return res.status(200).json({
                error: result.error,
                details: result.details,
                statusId: result.statusId,
            });
        }

        const passedTests = result.results.filter((item) => item.passed).length;
        const score = Math.round((passedTests / result.results.length) * 100);
        const solved = passedTests === result.results.length;
        const progressUpdate = {
            $set: {
                challengeTitle: challenge.title,
                lastCode: code,
                lastLanguage: language,
                lastScore: score,
                testResults: result.results,
            },
            $max: { bestScore: score },
            $setOnInsert: { userId: req.user._id, challengeId },
        };
        if (solved) {
            progressUpdate.$set.solved = true;
            progressUpdate.$set.completedAt = new Date();
        }
        await ChallengeProgress.findOneAndUpdate(
            { userId: req.user._id, challengeId },
            progressUpdate,
            { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
        );
        await ChallengeSubmission.create({
            userId: req.user._id,
            challengeId,
            language,
            passedTests,
            totalTests: result.results.length,
            score,
            solved,
        });

        return res.status(200).json({
            results: result.results,
            passedTests,
            totalTests: result.results.length,
            score,
            solved,
            runtime: result.runtime,
            memory: result.memory,
        });
    } catch (error) {
        return res.status(502).json({ message: error.message || 'Code runner is unavailable' });
    }
};

exports.getUserHistory = async (req, res) => {
    try {
        const history = await Review.find({ userId: req.user._id })
            .sort({ createdAt: -1 })
            .limit(100)
            .select('challengeId challengeTitle language code review efficiencyScore passedTests totalTests testResults solved createdAt');
        return res.status(200).json(history);
    } catch (error) {
        return res.status(500).json({ message: 'Could not fetch history', error: error.message });
    }
};

exports.getUserProgress = async (req, res) => {
    try {
        const [progress, reviewedChallengeIds] = await Promise.all([
            ChallengeProgress.find({ userId: req.user._id })
                .select('challengeId challengeTitle lastScore bestScore testResults solved completedAt updatedAt')
                .lean(),
            Review.distinct('challengeId', {
            userId: req.user._id,
            solved: true,
            challengeId: { $exists: true, $ne: null },
            }),
        ]);
        const completedChallengeIds = [...new Set([
            ...progress.filter((item) => item.solved).map((item) => item.challengeId),
            ...reviewedChallengeIds,
        ])];
        return res.status(200).json({ completedChallengeIds, progress });
    } catch (error) {
        return res.status(500).json({ message: 'Could not fetch progress', error: error.message });
    }
};

exports.deleteReview = async (req, res) => {
    try {
        const deleted = await Review.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
        if (!deleted) return res.status(404).json({ message: 'Review not found' });
        return res.status(200).json({ message: 'Review deleted successfully' });
    } catch (error) {
        return res.status(400).json({ message: 'Could not delete this review', error: error.message });
    }
};
