require('dotenv').config({ quiet: true });

const express = require('express');
const bcrypt = require('bcrypt');
const session = require('express-session');
const mongoose = require('mongoose');
const path = require('path');
const Furniture = require('./models/Furniture');
const User = require('./models/User');
const { requireAdmin } = require('./middleware/auth');
const adminRoutes = require('./routes/admin');
const reservationRoutes = require('./routes/reservations');

const app = express();
const PORT = process.env.PORT || 3000;

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET is not configured in .env.');
}

const connectToMongoDB = async () => {
  if (!process.env.MONGO_URI) {
    console.warn('MongoDB not connected: MONGO_URI is not configured in .env.');
    return;
  }

  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log('MongoDB connected successfully.');
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
  }
};

connectToMongoDB();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));
app.use(
  session({
    name: 'fixtures.sid',
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

app.use((req, res, next) => {
  res.locals.user = req.session.user
    ? { ...req.session.user, id: req.session.userId }
    : null;
  next();
});

const redirectIfAuthenticated = (req, res, next) => {
  if (req.session.userId) {
    return res.redirect('/');
  }

  next();
};

app.get('/register', redirectIfAuthenticated, (req, res) => {
  res.render('register', {
    error: null,
    formData: { name: '', email: '' },
  });
});

app.post('/register', redirectIfAuthenticated, async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const confirmPassword = String(req.body.confirmPassword || '');
  const formData = { name, email };
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  let error = null;

  if (!name || !email || !password.trim() || !confirmPassword.trim()) {
    error = 'All fields are required.';
  } else if (!emailPattern.test(email)) {
    error = 'Please enter a valid email address.';
  } else if (password.length < 6) {
    error = 'Password must be at least 6 characters long.';
  } else if (password !== confirmPassword) {
    error = 'Passwords do not match.';
  }

  if (error) {
    return res.status(400).render('register', { error, formData });
  }

  try {
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).render('register', {
        error: 'An account with that email already exists.',
        formData,
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await User.create({
      name,
      email,
      password: hashedPassword,
    });

    res.redirect('/login');
  } catch (registrationError) {
    if (registrationError.code === 11000) {
      return res.status(400).render('register', {
        error: 'An account with that email already exists.',
        formData,
      });
    }

    console.error(`Registration error: ${registrationError.message}`);
    res.status(500).render('register', {
      error: 'Registration could not be completed. Please try again.',
      formData,
    });
  }
});

app.get('/login', redirectIfAuthenticated, (req, res) => {
  res.render('login', {
    error: null,
    formData: { email: '' },
  });
});

app.post('/login', redirectIfAuthenticated, async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const formData = { email };

  if (!email || !password.trim()) {
    return res.status(400).render('login', {
      error: 'Email and password are required.',
      formData,
    });
  }

  try {
    const user = await User.findOne({ email });
    const passwordMatches = user
      ? await bcrypt.compare(password, user.password)
      : false;

    if (!user || !passwordMatches) {
      return res.status(400).render('login', {
        error: 'Invalid email or password.',
        formData,
      });
    }

    req.session.userId = user._id.toString();
    req.session.user = {
      name: user.name,
      email: user.email,
      role: user.role,
    };

    req.session.save((sessionError) => {
      if (sessionError) {
        console.error(`Session save error: ${sessionError.message}`);
        return res.status(500).render('login', {
          error: 'Login could not be completed. Please try again.',
          formData,
        });
      }

      res.redirect('/');
    });
  } catch (loginError) {
    console.error(`Login error: ${loginError.message}`);
    res.status(500).render('login', {
      error: 'Login could not be completed. Please try again.',
      formData,
    });
  }
});

app.get('/logout', (req, res) => {
  req.session.destroy((sessionError) => {
    if (sessionError) {
      console.error(`Logout error: ${sessionError.message}`);
    }

    res.clearCookie('fixtures.sid');
    res.redirect('/');
  });
});

app.use('/admin', requireAdmin, adminRoutes);
app.use(reservationRoutes);

app.get('/', (req, res) => {
  res.render('index');
});

app.get('/about', (req, res) => {
  res.render('about');
});

app.get('/furnitures', async (req, res) => {
  let furnitures = [];
  let categories = [];
  const search = String(req.query.search || '').trim();
  const category = String(req.query.category || '').trim();

  if (mongoose.connection.readyState === 1) {
    try {
      const filter = {};

      if (search) {
        const searchPattern = new RegExp(escapeRegex(search), 'i');
        filter.$or = [
          { name: searchPattern },
          { description: searchPattern },
          { category: searchPattern },
        ];
      }

      if (category) {
        filter.category = category;
      }

      [furnitures, categories] = await Promise.all([
        Furniture.find(filter),
        Furniture.distinct('category'),
      ]);

      categories.sort((first, second) => first.localeCompare(second));
    } catch (error) {
      console.error(`Furniture query error: ${error.message}`);
    }
  }

  res.render('furnitures', {
    furnitures,
    categories,
    search,
    selectedCategory: category,
  });
});

app.get('/contact', (req, res) => {
  res.render('contact');
});

app.listen(PORT, () => {
  console.log(`Fixtures is running at http://localhost:${PORT}`);
});
