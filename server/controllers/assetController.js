const path = require('path');
const fs = require('fs');
const Asset = require('../models/Asset');
const Purchase = require('../models/Purchase');
const { previewsDir } = require('../middleware/upload');

function publicAsset(asset) {
  const obj = asset.toObject ? asset.toObject() : { ...asset };
  delete obj.filePath;
  const hasPreview = Boolean(obj.thumbnailPath);
  delete obj.thumbnailPath;
  obj.previewUrl = hasPreview ? `/api/assets/${obj._id}/preview` : null;
  return obj;
}

exports.createAsset = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'Asset file is required (multipart field name: file)' });
    const { title, description, price, category, royaltyPercent } = req.body;
    if (!title || !description || price === undefined || !category) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ success: false, message: 'title, description, price and category are required' });
    }
    if (!['3D Model', 'Digital Painting'].includes(category)) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ success: false, message: 'Invalid category' });
    }
    const numericPrice = Number(price);
    const royalty = royaltyPercent === undefined ? 85 : Number(royaltyPercent);
    if (!Number.isFinite(numericPrice) || numericPrice < 0 || !Number.isFinite(royalty) || royalty < 0 || royalty > 100) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ success: false, message: 'Invalid price or royaltyPercent' });
    }
    const asset = await Asset.create({
      title, description, price: numericPrice, creator: req.user._id,
      filePath: path.relative(path.resolve(__dirname, '..'), req.file.path).replace(/\\/g, '/'),
      thumbnailPath: '', category, royaltyPercent: royalty,
      originalName: path.basename(req.file.originalname), mimeType: req.file.mimetype, fileSize: req.file.size
    });
    res.status(201).json({ success: true, asset: publicAsset(asset), message: 'Asset uploaded successfully' });
  } catch (err) { if (req.file?.path) fs.unlink(req.file.path, () => {}); next(err); }
};

exports.listAssets = async (req, res, next) => {
  try {
    const filter = { isPublished: true };
    if (req.query.category && ['3D Model', 'Digital Painting'].includes(req.query.category)) filter.category = req.query.category;
    const assets = await Asset.find(filter).select('+thumbnailPath').populate('creator', 'name bio').sort({ createdAt: -1 });
    res.json({ success: true, count: assets.length, assets: assets.map(publicAsset) });
  } catch (err) { next(err); }
};
exports.getAsset = async (req, res, next) => {
  try {
    const asset = await Asset.findOne({ _id: req.params.id, isPublished: true }).select('+thumbnailPath').populate('creator', 'name bio');
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found' });
    res.json({ success: true, asset: publicAsset(asset) });
  } catch (err) { next(err); }
};
exports.myAssets = async (req, res, next) => {
  try {
    const assets = await Asset.find({ creator: req.user._id }).select('+thumbnailPath').sort({ createdAt: -1 });
    res.json({ success: true, assets: assets.map(publicAsset) });
  } catch (err) { next(err); }
};
exports.deleteAsset = async (req, res, next) => {
  try {
    const asset = await Asset.findOne({ _id: req.params.id, creator: req.user._id }).select('+filePath +thumbnailPath');
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found or not yours' });
    const sold = await Purchase.exists({ asset: asset._id, status: 'COMPLETED' });
    if (sold) return res.status(409).json({ success: false, message: 'This asset has purchases; unpublish it instead of deleting it' });
    await Asset.deleteOne({ _id: asset._id });
    fs.unlink(path.resolve(__dirname, '..', asset.filePath), () => {});
    if (asset.thumbnailPath) fs.unlink(path.resolve(__dirname, '..', asset.thumbnailPath), () => {});
    res.json({ success: true, message: 'Asset deleted' });
  } catch (err) { next(err); }
};

exports.uploadPreview = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'Preview image is required (multipart field name: preview)' });
    const asset = await Asset.findOne({ _id: req.params.id, creator: req.user._id }).select('+thumbnailPath');
    if (!asset) {
      fs.unlink(req.file.path, () => {});
      return res.status(404).json({ success: false, message: 'Asset not found or not yours' });
    }
    const oldPreview = asset.thumbnailPath;
    asset.thumbnailPath = path.relative(path.resolve(__dirname, '..'), req.file.path).replace(/\\/g, '/');
    await asset.save();
    if (oldPreview) fs.unlink(path.resolve(__dirname, '..', oldPreview), () => {});
    res.status(200).json({ success: true, message: 'Preview image uploaded', previewUrl: `/api/assets/${asset._id}/preview` });
  } catch (err) { if (req.file?.path) fs.unlink(req.file.path, () => {}); next(err); }
};

exports.getAssetPreview = async (req, res, next) => {
  try {
    const asset = await Asset.findOne({ _id: req.params.id, isPublished: true }).select('+thumbnailPath');
    if (!asset || !asset.thumbnailPath) return res.status(404).json({ success: false, message: 'Preview not found' });
    const absolutePath = path.resolve(__dirname, '..', asset.thumbnailPath);
    const allowedRoot = path.resolve(previewsDir) + path.sep;
    if (!absolutePath.startsWith(allowedRoot) || !fs.existsSync(absolutePath)) {
      return res.status(404).json({ success: false, message: 'Preview file is missing' });
    }
    const ext = path.extname(absolutePath).toLowerCase();
    const mime = ({ '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' })[ext];
    if (!mime) return res.status(415).json({ success: false, message: 'Unsupported preview format' });
    res.setHeader('Content-Type', mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.sendFile(absolutePath);
  } catch (err) { next(err); }
};
