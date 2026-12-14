const express= require('express');
const URL= require('../models/url');
const router = express.Router();

router.get('/', async (req, res) => {
    if(!req.user){
        return res.redirect('/login');
    }
    try {
        const allURLs = await URL.find({ createdBy: req.user._id });
        // Only those URLs will be shown which are created by the user
        return res.render('home', {
            id: req.query.id || undefined,
            urls: allURLs,
            user: req.user,
        });
    } catch (err) {
        console.error('Error loading home URLs:', err);
        return res.status(500).send('Internal Server Error');
    }
});

router.get('/signup', (req, res) => {
    return res.render('signup');
});
router.get('/login', (req, res) => {
    return res.render('login');
});
module.exports = router;