const Commission = require('../models/Commission');
const User = require('../models/User');

exports.createCommission = async (req, res, next) => {
  try {
    const { creator, details, budget, deadline } = req.body;
    if (!creator || !details || budget === undefined || !deadline) return res.status(400).json({ success: false, message: 'creator, details, budget and deadline are required' });
    const creatorUser = await User.findOne({ _id: creator, role: 'CREATOR' });
    if (!creatorUser) return res.status(404).json({ success: false, message: 'Creator not found' });
    const parsedDeadline = new Date(deadline);
    if (!Number.isFinite(Number(budget)) || Number(budget) < 0 || Number.isNaN(parsedDeadline.getTime())) return res.status(400).json({ success: false, message: 'Invalid budget or deadline' });
    const commission = await Commission.create({ buyer: req.user._id, creator, details, budget: Number(budget), deadline: parsedDeadline });
    res.status(201).json({ success: true, commission });
  } catch (err) { next(err); }
};
exports.myCommissions = async (req, res, next) => {
  try {
    const filter = req.user.role === 'CREATOR' ? { creator: req.user._id } : { buyer: req.user._id };
    const commissions = await Commission.find(filter).populate('buyer', 'name email').populate('creator', 'name email').sort({ createdAt: -1 });
    res.json({ success: true, commissions });
  } catch (err) { next(err); }
};
exports.updateCommissionStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Accepted', 'Delivered'].includes(status)) return res.status(400).json({ success: false, message: 'Status must be Accepted or Delivered' });
    const commission = await Commission.findOne({ _id: req.params.id, creator: req.user._id });
    if (!commission) return res.status(404).json({ success: false, message: 'Commission not found or not assigned to you' });
    if (commission.status === 'Delivered') return res.status(409).json({ success: false, message: 'Delivered commission cannot be changed' });
    if (status === 'Delivered' && commission.status !== 'Accepted') return res.status(409).json({ success: false, message: 'Accept the commission before marking it delivered' });
    commission.status = status;
    await commission.save();
    res.json({ success: true, commission });
  } catch (err) { next(err); }
};
