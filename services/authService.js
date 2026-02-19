const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

async function register(email, password, role) {
  const existing = await User.findOne({ email });
  if (existing) {
    const err = new Error('Email already registered');
    err.statusCode = 400;
    throw err;
  }
  const hashedPassword = await bcrypt.hash(password, 12);
  const user = await User.create({
    email,
    password: hashedPassword,
    role,
  });
  const token = jwt.sign(
    { userId: user._id.toString(), role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
  const userObj = user.toObject();
  delete userObj.password;
  return { token, user: userObj };
}

async function login(email, password) {
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }
  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }
  if (user.role === 'AGENT') {
    await User.findByIdAndUpdate(user._id, { $set: { isOnline: true } });
  }

  const token = jwt.sign(
    { userId: user._id.toString(), role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
  const userObj = user.toObject();
  delete userObj.password;
  return { token, user: userObj };
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

async function logout(userId, role) {
  if (role === 'AGENT') {
    await User.findByIdAndUpdate(userId, { $set: { isOnline: false } });
  }
}

module.exports = {
  register,
  login,
  verifyToken,
  logout,
};
