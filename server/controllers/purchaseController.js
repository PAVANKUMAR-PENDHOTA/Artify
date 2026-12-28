const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const Asset = require('../models/Asset');
const Purchase = require('../models/Purchase');

exports.purchaseAsset = async (req, res, next) => {
  try {
    const asset = await Asset.findOne({ _id: req.params.assetId, isPublished: true });
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found' });
    if (String(asset.creator) === String(req.user._id)) return res.status(400).json({ success: false, message: 'You cannot purchase your own asset' });
    const already = await Purchase.findOne({ buyer: req.user._id, asset: asset._id, status: 'COMPLETED' });
    if (already) return res.status(409).json({ success: false, message: 'You already purchased this asset', purchaseId: already._id });
    const token = crypto.randomBytes(32).toString('hex');
    const hours = Math.max(1, Number(process.env.DOWNLOAD_TOKEN_HOURS) || 24);
    const amount = Number(asset.price.toFixed(2));
    const creatorEarnings = Number((amount * 0.85).toFixed(2));
    const platformFee = Number((amount - creatorEarnings).toFixed(2));
    const purchase = await Purchase.create({ buyer: req.user._id, asset: asset._id, downloadToken: token, tokenExpiresAt: new Date(Date.now() + hours * 60 * 60 * 1000), amount, creatorEarnings, platformFee });
    res.status(201).json({ success: true, message: 'Purchase recorded. This demo does not process real payments.', purchase: { id: purchase._id, asset: asset._id, amount, creatorEarnings, platformFee, tokenExpiresAt: purchase.tokenExpiresAt, downloadUrl: `/api/download/${token}` } });
  } catch (err) { next(err); }
};
exports.myPurchases = async (req, res, next) => {
  try {
    const purchases = await Purchase.find({ buyer: req.user._id }).select('+downloadToken').populate({ path: 'asset', select: 'title description price category creator originalName +thumbnailPath', populate: { path: 'creator', select: 'name' } }).sort({ createdAt: -1 });
    const safePurchases = purchases.map(p => {
      const asset = p.asset ? p.asset.toObject() : null;
      if (asset) {
        const hasPreview = Boolean(asset.thumbnailPath);
        delete asset.thumbnailPath;
        asset.previewUrl = hasPreview ? `/api/assets/${asset._id}/preview` : null;
      }
      return { id: p._id, buyer: p.buyer, asset, tokenExpiresAt: p.tokenExpiresAt, amount: p.amount, creatorEarnings: p.creatorEarnings, platformFee: p.platformFee, status: p.status, createdAt: p.createdAt, downloadUrl: `/api/download/${p.downloadToken}`, expired: p.tokenExpiresAt.getTime() < Date.now() };
    });
    res.json({ success: true, purchases: safePurchases });
  } catch (err) { next(err); }
};
exports.creatorEarnings = async (req, res, next) => {
  try {
    const purchases = await Purchase.find({ status: 'COMPLETED' }).populate({ path: 'asset', select: 'creator title' });
    const mine = purchases.filter(p => p.asset && String(p.asset.creator) === String(req.user._id));
    const totalEarnings = Number(mine.reduce((sum, p) => sum + p.creatorEarnings, 0).toFixed(2));
    res.json({ success: true, totalEarnings, salesCount: mine.length, sales: mine.map(p => ({ purchaseId: p._id, assetTitle: p.asset.title, amount: p.amount, creatorEarnings: p.creatorEarnings, platformFee: p.platformFee, date: p.createdAt })) });
  } catch (err) { next(err); }
};
exports.downloadAsset = async (req, res, next) => {
  try {
    const purchase = await Purchase.findOne({ downloadToken: req.params.token, status: 'COMPLETED' }).select('+downloadToken').populate({ path: 'asset', select: '+filePath originalName mimeType' });
    if (!purchase) return res.status(404).send('Invalid download link');
    if (purchase.tokenExpiresAt.getTime() < Date.now()) return res.status(410).send('Link Expired');
    if (!purchase.asset) return res.status(404).send('Asset not found');
    const filePath = path.resolve(__dirname, '..', purchase.asset.filePath);
    if (!fs.existsSync(filePath)) return res.status(404).send('Original file is missing from server storage');
    res.setHeader('Cache-Control', 'no-store, private');
    res.download(filePath, purchase.asset.originalName);
  } catch (err) { next(err); }
};
