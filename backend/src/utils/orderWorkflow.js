const ORDER_STATUSES = [
  'pending',
  'accepted',
  'preparing',
  'ready',
  'completed',
  'cancelled'
];

const ALLOWED_TRANSITIONS = Object.freeze({
  pending: ['accepted', 'cancelled'],
  accepted: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['completed', 'cancelled'],
  completed: [],
  cancelled: []
});

function canTransition(currentStatus, nextStatus) {
  const allowedNextStatuses = ALLOWED_TRANSITIONS[currentStatus] || [];
  return allowedNextStatuses.includes(nextStatus);
}

module.exports = { ORDER_STATUSES, ALLOWED_TRANSITIONS, canTransition };
