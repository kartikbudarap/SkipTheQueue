const mongoose = require('mongoose');

const ORDER_STATUSES = ['pending', 'accepted', 'preparing', 'ready', 'completed', 'cancelled'];
const PAYMENT_STATUSES = ['pending', 'completed', 'failed', 'refunded'];

// Each order stores a snapshot of the item's name and price. That way, an old
// order stays accurate even if the menu item changes later.
const orderItemSchema = new mongoose.Schema({
  foodItem: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FoodItem',
    required: true
  },
  name: String,
  price: Number,
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1']
  }
});

const orderSchema = new mongoose.Schema(
  {
    // Basic order information
    orderNumber: {
      type: String,
      unique: true,
      sparse: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    items: [orderItemSchema],
    total: {
      type: Number,
      required: true,
      min: [0, 'Total cannot be negative']
    },

    // Customer details
    customerName: {
      type: String,
      required: true
    },
    customerPhone: String,
    deliveryAddress: String,
    specialInstructions: String,
    estimatedDelivery: Date,
    notified: {
      type: Boolean,
      default: false
    },

    // Current order status
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'pending'
    },

    // Every status change is recorded for tracking and auditing.
    statusHistory: [
      {
        status: {
          type: String,
          enum: ORDER_STATUSES
        },
        changedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User'
        },
        changedAt: {
          type: Date,
          default: Date.now
        }
      }
    ],

    // One-time credentials used when the customer collects the order.
    pickup: {
      codeHash: { type: String, select: false },
      tokenHash: { type: String, select: false },
      credentialCiphertext: { type: String, select: false },
      expiresAt: Date,
      verifiedAt: Date,
      verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    },

    // Payment provider details. Snake-case names match Razorpay's API fields.
    payment: {
      razorpay_order_id: String,
      razorpay_payment_id: String,
      demo: { type: Boolean, default: false },
      status: {
        type: String,
        enum: PAYMENT_STATUSES,
        default: 'pending'
      },
      amount: Number,
      payment_method: String,
      payment_date: {
        type: Date,
        default: Date.now
      }
    }
  },
  {
    timestamps: true
  }
);

// Before a new order is saved, create its readable order number and record its
// first status. Existing orders are not changed by this hook.
orderSchema.pre('save', function prepareNewOrder(next) {
  if (this.isNew && !this.orderNumber) {
    const timestamp = Date.now().toString(36).toUpperCase();
    const randomPart = Math.random().toString(36).slice(2, 7).toUpperCase();
    this.orderNumber = `ORD-${timestamp}-${randomPart}`;
  }

  if (this.isNew && this.statusHistory.length === 0) {
    this.statusHistory.push({
      status: this.status,
      changedBy: this.user
    });
  }

  next();
});

orderSchema.virtual('formattedDate').get(function getFormattedDate() {
  return this.createdAt.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
});

orderSchema.set('toJSON', { virtuals: true });

// Database indexes for the queries used by the controllers.
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1 });
orderSchema.index({ 'pickup.tokenHash': 1 }, { sparse: true });
orderSchema.index(
  { 'payment.razorpay_payment_id': 1 },
  { unique: true, sparse: true }
);

module.exports = mongoose.model('Order', orderSchema);
