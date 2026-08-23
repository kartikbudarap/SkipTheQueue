const mongoose = require('mongoose');

const PAYMENT_SESSION_STATUSES = [
  'pending',
  'processing',
  'completed',
  'failed'
];

const paymentItemSchema = new mongoose.Schema(
  {
    foodItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodItem',
      required: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 50
    }
  },
  {
    _id: false
  }
);

const paymentSessionSchema = new mongoose.Schema(
  {
    // Who owns this checkout and which provider order it represents
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    providerOrderId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    // Server-authoritative price snapshot
    amountPaise: {
      type: Number,
      required: true,
      min: 0
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true
    },
    items: [paymentItemSchema],

    // Customer details copied into the final order after payment
    customerName: {
      type: String,
      required: true,
      trim: true
    },
    customerPhone: {
      type: String,
      trim: true
    },
    deliveryAddress: {
      type: String,
      trim: true
    },
    specialInstructions: {
      type: String,
      maxlength: 500,
      trim: true
    },

    // Payment confirmation state
    demo: {
      type: Boolean,
      default: false
    },
    status: {
      type: String,
      enum: PAYMENT_SESSION_STATUSES,
      default: 'pending',
      index: true
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order'
    },
    expiresAt: {
      type: Date,
      required: true
    }
  },
  {
    timestamps: true
  }
);

// MongoDB automatically deletes abandoned checkout sessions after expiration.
paymentSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('PaymentSession', paymentSessionSchema);
