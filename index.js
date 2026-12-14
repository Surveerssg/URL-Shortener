require('dotenv').config();
const express = require('express');
const app = express();
const port = process.env.PORT || 8000;

app.set('trust proxy', 1);

const path = require('path');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const { connectMongoDB } = require('./connection');
const URL = require('./models/url');

const { restrictToLoggedinUserOnly, checkAuth } = require('./middlewares/auth');

const urlRouter = require('./routes/url');
const staticRoutes = require('./routes/staticRouter');
const userRouter = require('./routes/user');
const adminRouter = require('./routes/admin');

// Rate limiting
const rateLimit = require('express-rate-limit');
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/url/stats',
  skip: (req) => req.path === '/url/stats',
});
app.use(limiter);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

app.get('/health', (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  return res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? 'ok' : 'degraded',
    dbConnected,
  });
});

async function handleShortRedirect(req, res) {
  try {
    const shortId = req.params.shortId;
    const entry = await URL.findOneAndUpdate(
      { shortId },
      {
        $push: {
          visitHistory: {
            timestamp: Date.now(),
          },
        },
      }
    );
    if (!entry) {
      return res.status(404).send('Short URL not found');
    }
    return res.redirect(entry.redirectUrl);
  } catch (err) {
    console.error('Redirect error:', err);
    return res.status(500).send('Internal Server Error');
  }
}

app.get('/url/:shortId', (req, res, next) => {
  if (req.params.shortId === 'stats') {
    return next();
  }
  return handleShortRedirect(req, res);
});

app.use("/url", restrictToLoggedinUserOnly, urlRouter);
app.use("/user", userRouter);
app.use("/admin", adminRouter);
app.use("/", checkAuth, staticRoutes);

app.get('/:shortId', handleShortRedirect);

app.set('view engine', 'ejs');
app.set('views', path.resolve('./views'));

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  if (res.headersSent) {
    return next(err);
  }
  return res.status(500).send('Internal Server Error');
});

async function startServer() {
  const MONGODB_URI = process.env.MONGODB_URI;
  if (!MONGODB_URI) {
    console.error('Missing required environment variable: MONGODB_URI');
    process.exit(1);
  }
  if (!process.env.JWT_SECRET) {
    console.error('Missing required environment variable: JWT_SECRET');
    process.exit(1);
  }

  try {
    await connectMongoDB(MONGODB_URI);
    console.log('MongoDB connected');

    // Create admin user if it doesn't exist
    const User = require('./models/user');
    const bcrypt = require('bcrypt');
    const adminEmail = 'admin1@gmail.com';
    const adminPassword = '123';

    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      await User.create({
        name: 'Admin',
        email: adminEmail,
        password: hashedPassword,
        isAdmin: true,
      });
      console.log('Admin user created');
    }

    app.listen(port, () => {
      console.log(`Server started on port: ${port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();