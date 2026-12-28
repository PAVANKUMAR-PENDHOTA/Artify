const mongoose = require('mongoose');

const assetSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true, maxlength: 5000 },
  price: { type: Number, required: true, min: 0 },
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  filePath: { type: String, required: true, select: false },
  thumbnailPath: { type: String, default: '', select: false },
  category: { type: String, enum: ['3D Model', 'Digital Painting'], required: true, index: true },
  royaltyPercent: { type: Number, default: 85, min: 0, max: 100 },
  originalName: { type: String, required: true },
  mimeType: { type: String, required: true },
  fileSize: { type: Number, required: true },
  isPublished: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Asset', assetSchema);
