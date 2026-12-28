const mongoose = require('mongoose');

const purchaseSchema = new mongoose.Schema({
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', required: true },
  downloadToken: { type: String, required: true, unique: true, select: false },
  tokenExpiresAt: { type: Date, required: true, index: true },
  amount: { type: Number, required: true, min: 0 },
  creatorEarnings: { type: Number, required: true, min: 0 },
  platformFee: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['COMPLETED', 'REFUNDED'], default: 'COMPLETED' }
}, { timestamps: true });

module.exports = mongoose.model('Purchase', purchaseSchema);
