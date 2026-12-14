const nanoId = require('nano-id');
const QRCode = require('qrcode');
const URL = require('../models/url');
const { validationResult } = require('express-validator');

async function respondUrlError(req, res, statusCode, message) {
    if (req.accepts(['html', 'json']) === 'html') {
        try {
            const allURLs = await URL.find({ createdBy: req.user._id });
            return res.status(statusCode).render('home', {
                error: message,
                urls: allURLs,
                user: req.user,
            });
        } catch (err) {
            console.error('Error fetching user URLs:', err);
        }
    }
    return res.status(statusCode).json({ error: message });
}

async function handleGenerateNewShortUrl(req, res) {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return respondUrlError(req, res, 400, errors.array()[0].msg);
    }

    const body = req.body;
    const customShortId = body.customShortId;

    try {
        let shortID;
        if (customShortId) {
            const existing = await URL.findOne({ shortId: customShortId });
            if (existing) {
                return respondUrlError(req, res, 400, 'Custom short link is already taken. Please choose another.');
            }
            shortID = customShortId;
            await URL.create({
                redirectUrl: body.url,
                shortId: shortID,
                visitHistory: [],
                createdBy: req.user._id,
            });
        } else {
            const MAX_ATTEMPTS = 5;
            let created = false;
            for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
                shortID = nanoId(8);
                try {
                    await URL.create({
                        redirectUrl: body.url,
                        shortId: shortID,
                        visitHistory: [],
                        createdBy: req.user._id,
                    });
                    created = true;
                    break;
                } catch (err) {
                    if (err.code !== 11000) throw err;
                }
            }
            if (!created) {
                return respondUrlError(req, res, 500, 'Could not generate a unique short link. Please try again.');
            }
        }

        if (req.accepts(['html', 'json']) === 'html') {
            return res.redirect('/?id=' + encodeURIComponent(shortID));
        }
        return res.status(200).json({ id: shortID });
    } catch (err) {
        if (err.code === 11000 && customShortId) {
            return respondUrlError(req, res, 400, 'Custom short link is already taken. Please choose another.');
        }
        console.error('Create short URL error:', err);
        return respondUrlError(req, res, 500, 'Failed to create short URL. Please try again.');
    }
}

async function handleGetAnalytics(req, res) {
    try {
        const shortId = req.params.shortId;
        const filter = req.user.isAdmin ? { shortId } : { shortId, createdBy: req.user._id };
        const entry = await URL.findOne(filter);
        if (!entry) {
            return respondUrlError(req, res, 404, 'URL not found');
        }

        const countsByDay = {};
        for (const visit of entry.visitHistory) {
            if (!visit || !visit.timestamp) continue;
            const day = new Date(visit.timestamp).toISOString().slice(0, 10);
            countsByDay[day] = (countsByDay[day] || 0) + 1;
        }
        const clicksByDay = Object.keys(countsByDay)
            .sort()
            .map((date) => ({ date, count: countsByDay[date] }));

        if (req.accepts(['html', 'json']) === 'html') {
            return res.render('analytics', {
                url: entry,
                clicksByDay,
                user: req.user,
            });
        }

        return res.status(200).json({
            analytics: entry.visitHistory,
            totalClicks: entry.visitHistory.length,
            clicksByDay,
        });
    } catch (err) {
        console.error('Analytics error:', err);
        return respondUrlError(req, res, 500, 'Failed to fetch analytics');
    }
}

async function handleGetQrCode(req, res) {
    try {
        const shortId = req.params.shortId;
        const filter = req.user.isAdmin ? { shortId } : { shortId, createdBy: req.user._id };
        const entry = await URL.findOne(filter);
        if (!entry) {
            return res.status(404).send('Short URL not found');
        }
        const fullShortUrl = `${req.protocol}://${req.get('host')}/${entry.shortId}`;
        const pngBuffer = await QRCode.toBuffer(fullShortUrl, {
            type: 'png',
            width: 300,
            margin: 2,
        });
        const disposition = req.query.download === '1' ? 'attachment' : 'inline';
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Content-Disposition', `${disposition}; filename="${entry.shortId}-qr.png"`);
        return res.send(pngBuffer);
    } catch (err) {
        console.error('QR code error:', err);
        return res.status(500).send('Failed to generate QR code');
    }
}

async function handleDeleteShortUrl(req, res) {
    try {
        const shortId = req.params.shortId;
        const filter = req.user.isAdmin ? { shortId } : { shortId, createdBy: req.user._id };
        const deleted = await URL.findOneAndDelete(filter);
        if (!deleted) {
            return respondUrlError(req, res, 404, 'Short URL not found.');
        }
        if (req.accepts(['html', 'json']) === 'html') {
            return res.redirect('/');
        }
        return res.status(200).json({ deleted: shortId });
    } catch (err) {
        console.error('Delete short URL error:', err);
        return respondUrlError(req, res, 500, 'Failed to delete short URL. Please try again.');
    }
}

async function handleGetStats(req, res) {
    try {
        const urls = await URL.find({ createdBy: req.user._id }, { shortId: 1, visitHistory: 1 }).lean();
        const counts = {};
        let totalClicks = 0;
        for (const item of urls) {
            const len = item.visitHistory ? item.visitHistory.length : 0;
            counts[item.shortId] = len;
            totalClicks += len;
        }
        return res.status(200).json({ counts, totalClicks });
    } catch (err) {
        console.error('Stats error:', err);
        return res.status(500).json({ error: 'Failed to fetch stats' });
    }
}

module.exports = {
  handleGenerateNewShortUrl,
  handleGetAnalytics,
  handleDeleteShortUrl,
  handleGetQrCode,
  handleGetStats,
};