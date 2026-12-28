const mongoose = require('mongoose');

const commissionSchema = new mongoose.Schema({
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  details: { type: String, required: true, trim: true, maxlength: 5000 },
  budget: { type: Number, required: true, min: 0 },
  deadline: { type: Date, required: true },
  status: { type: String, enum: ['Pending', 'Accepted', 'Delivered'], default: 'Pending' }
}, { timestamps: true });

module.exports = mongoose.model('Commission', commissionSchema);
