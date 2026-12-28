const mongoose = require('mongoose');

const uploadSessionSchema = new mongoose.Schema({
  uploadId: { type: String, required: true, unique: true, index: true },
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true, maxlength: 5000 },
  price: { type: Number, required: true, min: 0 },
  category: { type: String, enum: ['3D Model', 'Digital Painting'], required: true },
  royaltyPercent: { type: Number, default: 85, min: 0, max: 100 },
  originalName: { type: String, required: true },
  expectedFileSize: { type: Number, required: true, min: 1, max: 100 * 1024 * 1024 },
  totalChunks: { type: Number, required: true, min: 1, max: 20 },
  status: { type: String, enum: ['UPLOADING', 'COMPLETING', 'COMPLETED', 'ABORTED'], default: 'UPLOADING', index: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } }
}, { timestamps: true });

module.exports = mongoose.model('UploadSession', uploadSessionSchema);
