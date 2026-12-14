const { getUser } = require("../service/auth");

function extractUserFromCookie(req) {
  const userUid = req.cookies?.uid;
  return getUser(userUid);
}

function restrictToLoggedinUserOnly(req, res, next) {
  const user = extractUserFromCookie(req);
  if (!user) return res.redirect("/login");
  req.user = user;
  next();
}

function checkAuth(req, res, next) {
  req.user = extractUserFromCookie(req);
  next();
}

function checkAdmin(req, res, next) {
  if (req.user && req.user.isAdmin) {
    next();
  } else {
    res.status(403).send('Forbidden: Admins only');
  }
}

module.exports = {
  restrictToLoggedinUserOnly,
  checkAuth,
  checkAdmin,
};