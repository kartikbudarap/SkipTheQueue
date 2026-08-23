const mongoose = require('mongoose');

const OTP_TYPES = ['password_reset', 'email_verification'];

const otpSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      index: true,
      lowercase: true,
      trim: true
    },
    otpHash: {
      type: String,
      required: true,
      select: false
    },
    type: {
      type: String,
      enum: OTP_TYPES,
      required: true
    },
    expiresAt: {
      type: Date,
      required: true
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0
    },
    used: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

// MongoDB automatically removes the document after expiresAt is reached.
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('OTP', otpSchema);
