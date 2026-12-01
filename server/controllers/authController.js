const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Review = require('../models/Review');
const ChallengeProgress = require('../models/ChallengeProgress');
const ChallengeSubmission = require('../models/ChallengeSubmission');
const challenges = require('../../shared/challenges.json');

exports.signup = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ message: "Email already exists" });

        // Pass the plain password; the Model hook will hash it
        const newUser = new User({ name, email, password });

        await newUser.save();
        res.status(201).json({ message: "User registered successfully" });
    } catch (err) {
        console.error("Signup Error:", err);
        res.status(500).json({ message: "Server error during signup" });
    }
};

exports.login = async (req, res) => {
    try {
        if (!process.env.JWT_SECRET) {
            return res.status(500).json({ message: 'JWT_SECRET is not configured on the server' });
        }

        const { email, password } = req.body;
        const user = await User.findOne({ email });

        if (!user) return res.status(400).json({ message: "User not found" });

        // Compare the plain text password from the form with the hashed password in DB
        const isMatch = await bcrypt.compare(password, user.password);
        
        if (!isMatch) {
            return res.status(400).json({ message: "Invalid Password" });
        }

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1d' });

        res.status(200).json({
            token,
            user: { _id: user._id, name: user.name }
        });
    } catch (err) {
        res.status(500).json({ message: "Server error during login" });
    }
};

exports.getProfile = async (req, res) => {
    try {
        const activitySince = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
        const activityGroup = {
            $group: {
                _id: {
                    $dateToString: {
                        format: '%Y-%m-%d',
                        date: '$createdAt',
                        timezone: 'UTC',
                    },
                },
                count: { $sum: 1 },
            },
        };
        const [profilePhoto, progress, reviewCount, languages, recentReviews, legacySolved, submissionsByDay, reviewsByDay] = await Promise.all([
            User.findById(req.user._id).select('profileImage').lean(),
            ChallengeProgress.find({ userId: req.user._id })
                .select('challengeId challengeTitle bestScore lastScore solved completedAt updatedAt')
                .sort({ updatedAt: -1 })
                .lean(),
            Review.countDocuments({ userId: req.user._id }),
            Review.distinct('language', { userId: req.user._id }),
            Review.find({ userId: req.user._id })
                .sort({ createdAt: -1 })
                .limit(8)
                .select('challengeId challengeTitle language efficiencyScore solved createdAt')
                .lean(),
            Review.distinct('challengeId', {
                userId: req.user._id,
                solved: true,
                challengeId: { $exists: true, $ne: null },
            }),
            ChallengeSubmission.aggregate([
                { $match: { userId: req.user._id, createdAt: { $gte: activitySince } } },
                activityGroup,
            ]),
            Review.aggregate([
                { $match: { userId: req.user._id, createdAt: { $gte: activitySince } } },
                activityGroup,
            ]),
        ]);
        const solvedIds = new Set([
            ...progress.filter((item) => item.solved).map((item) => item.challengeId),
            ...legacySolved,
        ]);
        const bestScores = progress.map((item) => item.bestScore || 0);
        const activityByDate = new Map();
        for (const activity of [...submissionsByDay, ...reviewsByDay]) {
            activityByDate.set(
                activity._id,
                (activityByDate.get(activity._id) || 0) + activity.count,
            );
        }

        return res.status(200).json({
            user: {
                id: req.user._id,
                name: req.user.name,
                email: req.user.email,
                profileImage: profilePhoto?.profileImage || '',
                createdAt: req.user.createdAt,
            },
            stats: {
                solved: solvedIds.size,
                totalChallenges: challenges.length,
                attempted: progress.length,
                reviews: reviewCount,
                averageBestScore: bestScores.length
                    ? Math.round(bestScores.reduce((total, score) => total + score, 0) / bestScores.length)
                    : 0,
            },
            languages,
            progress,
            recentReviews,
            activity: [...activityByDate].map(([date, count]) => ({ date, count })),
        });
    } catch (error) {
        return res.status(500).json({ message: 'Could not load your profile', error: error.message });
    }
};

exports.getProfilePhoto = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('profileImage').lean();
        if (!user) return res.status(404).json({ message: 'User not found' });
        return res.status(200).json({ profileImage: user.profileImage || '' });
    } catch (error) {
        return res.status(500).json({ message: 'Could not load your profile photo', error: error.message });
    }
};

exports.updateProfile = async (req, res) => {
    const hasName = Object.prototype.hasOwnProperty.call(req.body, 'name');
    const hasProfileImage = Object.prototype.hasOwnProperty.call(req.body, 'profileImage');
    if (!hasName && !hasProfileImage) {
        return res.status(400).json({ message: 'Provide a display name or profile image to update' });
    }

    const updates = {};
    if (hasName) {
        const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
        if (!name || name.length > 80) {
            return res.status(400).json({ message: 'Name must contain between 1 and 80 characters' });
        }
        updates.name = name;
    }

    if (hasProfileImage) {
        const profileImage = req.body.profileImage;
        if (profileImage === null || profileImage === '') {
            updates.profileImage = '';
        } else if (typeof profileImage !== 'string') {
            return res.status(400).json({ message: 'Profile image must be a PNG, JPEG, or WebP image' });
        } else {
            const imageMatch = profileImage.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
            if (!imageMatch) {
                return res.status(400).json({ message: 'Profile image must be a PNG, JPEG, or WebP image' });
            }
            const imageBuffer = Buffer.from(imageMatch[2], 'base64');
            if (imageBuffer.length > 2 * 1024 * 1024) {
                return res.status(413).json({ message: 'Profile image must be 2 MB or smaller' });
            }
            if (imageBuffer.toString('base64') !== imageMatch[2]) {
                return res.status(400).json({ message: 'Profile image data is invalid' });
            }
            updates.profileImage = profileImage;
        }
    }

    try {
        const selectedFields = hasProfileImage
            ? 'name email createdAt profileImage'
            : 'name email createdAt';
        const user = await User.findByIdAndUpdate(
            req.user._id,
            updates,
            { new: true, runValidators: true },
        ).select(selectedFields);
        if (!user) return res.status(404).json({ message: 'User not found' });
        return res.status(200).json({ user });
    } catch (error) {
        return res.status(500).json({ message: 'Could not update your profile', error: error.message });
    }
};