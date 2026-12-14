const User = require("../models/user");
const { setUser } = require("../service/auth");
const bcrypt = require("bcrypt");
const { validationResult } = require("express-validator");

function getCookieOptions(req) {
  const isHttps = req.secure || req.headers["x-forwarded-proto"] === "https";
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
  };
}

function setAuthCookie(req, res, token) {
  res.cookie("uid", token, getCookieOptions(req));
}

async function handleUserSignup(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).render("signup", { error: errors.array()[0].msg });
  }
  const { name, email, password } = req.body;
  if (password.length < 6) {
    return res.status(400).render("signup", { error: "Password must be at least 6 characters." });
  }
  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).render("signup", { error: "An account with this email already exists." });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
    });
    const token = setUser(newUser);
    setAuthCookie(req, res, token);
    return res.redirect("/");
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).render("signup", { error: "An account with this email already exists." });
    }
    console.error("Signup error:", err);
    return res.status(500).render("signup", { error: "Registration failed. Please try again." });
  }
}

async function handleUserLogin(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).render("login", { error: errors.array()[0].msg });
  }
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).render("login", {
        error: "Invalid Email or Password",
      });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).render("login", {
        error: "Invalid Email or Password",
      });
    }
    const token = setUser(user);
    setAuthCookie(req, res, token);
    return res.redirect("/");
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).render("login", { error: "Login failed. Please try again." });
  }
}

function handleUserLogout(req, res) {
  res.clearCookie("uid", getCookieOptions(req));
  return res.redirect("/login");
}

module.exports = {
  handleUserSignup,
  handleUserLogin,
  handleUserLogout,
};