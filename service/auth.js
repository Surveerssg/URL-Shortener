// Stateful authentication
// const sessionIdToUserMap = new Map(); 
// function setUser(id, user) {
//   sessionIdToUserMap.set(id, user);
// }

// function getUser(id) {
//   return sessionIdToUserMap.get(id);
// }

//Stateless authentication
const jwt = require('jsonwebtoken');

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }
  return secret;
}

function setUser(user) {
  return jwt.sign(
    {
      _id: user._id,
      name: user.name,
      email: user.email,
      isAdmin: user.isAdmin,
    },
    getJwtSecret()
  );
}

function getUser(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, getJwtSecret());
  } catch (error) {
    return null;
  }
}

module.exports = {
  setUser,
  getUser,
};