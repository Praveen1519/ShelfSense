require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const seedAdmin = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shelfsense';
    await mongoose.connect(mongoURI);
    console.log('[Seed Admin] Connected to MongoDB.');

    const adminEmail = process.env.ADMIN_EMAIL || 'admin@shelfsense.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';

    let admin = await User.findOne({ email: adminEmail });
    if (admin) {
      console.log(`[Seed Admin] Admin account (${adminEmail}) already exists.`);
    } else {
      admin = await User.create({
        name: 'System Admin',
        email: adminEmail,
        phone: '9999999999',
        password: adminPassword,
        role: 'ADMIN',
        isVerified: true,
      });
      console.log(`[Seed Admin] Development admin account created: ${adminEmail}`);
    }
  } catch (error) {
    console.error('[Seed Admin Error]:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('[Seed Admin] Disconnected from MongoDB.');
  }
};

if (require.main === module) {
  seedAdmin();
}

module.exports = seedAdmin;
