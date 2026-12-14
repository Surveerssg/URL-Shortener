const User = require('../models/user');
const URL = require('../models/url');

async function handleGetAdminDashboard(req, res) {
    try {
        const allUsers = await User.find({}, { password: 0 });
        const allUrls = await URL.find({});
        return res.render('admin', {
            users: allUsers,
            urls: allUrls,
        });
    } catch (err) {
        console.error('Admin dashboard error:', err);
        return res.status(500).send('Internal Server Error');
    }
}

module.exports = {
    handleGetAdminDashboard,
}; 