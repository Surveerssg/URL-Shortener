const express = require('express');
const {
  handleGenerateNewShortUrl,
  handleGetAnalytics,
  handleDeleteShortUrl,
  handleGetQrCode,
  handleGetStats,
} = require('../controllers/url');
const { body } = require('express-validator');
const router = express.Router();

const RESERVED_SHORT_IDS = new Set([
  'login',
  'signup',
  'user',
  'admin',
  'url',
  'health',
  'analytics',
  'delete',
  'qr',
  'stats',
  'favicon.ico',
]);

router.post(
  '/',
  [
    body('url')
      .trim()
      .isURL({ protocols: ['http', 'https'], require_protocol: true })
      .withMessage('A valid http:// or https:// URL is required'),
    body('customShortId')
      .optional({ checkFalsy: true })
      .trim()
      .isLength({ min: 3, max: 30 }).withMessage('Custom short link must be 3-30 characters')
      .matches(/^[a-zA-Z0-9-_]+$/).withMessage('Custom short link can only contain letters, numbers, hyphens, and underscores')
      .custom((val) => {
        if (RESERVED_SHORT_IDS.has(val.toLowerCase())) {
          throw new Error('This custom short link is reserved. Please choose another.');
        }
        return true;
      })
  ],
  handleGenerateNewShortUrl
);
router.get('/stats', handleGetStats);
router.get('/analytics/:shortId', handleGetAnalytics);
router.get('/qr/:shortId', handleGetQrCode);
router.post('/delete/:shortId', handleDeleteShortUrl);
router.delete('/:shortId', handleDeleteShortUrl);

module.exports = router;