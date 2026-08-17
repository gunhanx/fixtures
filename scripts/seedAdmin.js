require('dotenv').config({ quiet: true });

const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const User = require('../models/User');

const adminData = {
  name: String(process.env.ADMIN_NAME || '').trim(),
  email: String(process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  password: String(process.env.ADMIN_PASSWORD || ''),
  role: 'admin',
};

const seedAdmin = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not configured in .env.');
  }

  if (!adminData.name || !adminData.email || !adminData.password) {
    throw new Error(
      'ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD must be configured in .env.'
    );
  }

  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    const hashedPassword = await bcrypt.hash(adminData.password, 10);

    await User.findOneAndUpdate(
      { email: adminData.email },
      {
        name: adminData.name,
        email: adminData.email,
        password: hashedPassword,
        role: adminData.role,
      },
      {
        upsert: true,
        returnDocument: 'after',
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    console.log(`Admin user is ready: ${adminData.email}`);
  } finally {
    await mongoose.disconnect();
  }
};

seedAdmin().catch((error) => {
  console.error(`Admin seed error: ${error.message}`);
  process.exitCode = 1;
});
