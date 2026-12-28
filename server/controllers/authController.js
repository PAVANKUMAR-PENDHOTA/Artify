const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function issueToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role, bio } = req.body;
    if (!name || !email || !password || !role) return res.status(400).json({ success: false, message: 'name, email, password and role are required' });
    if (!['CREATOR', 'BUYER'].includes(role)) return res.status(400).json({ success: false, message: 'Role must be CREATOR or BUYER' });
    if (String(password).length < 8) return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
    const normalizedEmail = String(email).toLowerCase().trim();
    if (await User.findOne({ email: normalizedEmail })) return res.status(409).json({ success: false, message: 'Email is already registered' });
    const hashed = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email: normalizedEmail, password: hashed, role, bio });
    return res.status(201).json({ success: true, token: issueToken(user), user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) { next(err); }
};
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: String(email || '').toLowerCase().trim() }).select('+password');
    if (!user || !await bcrypt.compare(password || '', user.password)) return res.status(401).json({ success: false, message: 'Invalid email or password' });
    return res.json({ success: true, token: issueToken(user), user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) { next(err); }
};
exports.me = async (req, res) => res.json({ success: true, user: { id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role, bio: req.user.bio } });

exports.listCreators = async (req, res, next) => {
  try {
    const creators = await User.find({ role: 'CREATOR' }).select('name bio createdAt').sort({ name: 1 });
    res.json({ success: true, creators });
  } catch (err) { next(err); }
};
