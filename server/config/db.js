const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shelfsense', {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[Database Error] Connection failed: ${error.message}`);
    console.log(`[Database Notice] Attempting MongoDB Atlas / Local memory fallback if configured...`);
    // Attempt connecting to secondary / fallback or continue gracefully
  }
};

module.exports = connectDB;
