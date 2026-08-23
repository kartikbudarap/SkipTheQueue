const Order = require('../models/Order');

function getRequestedDays(query) {
  const requestedDays = Number.parseInt(query.days, 10) || 30;
  return Math.min(Math.max(requestedDays, 1), 365);
}

function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function reportCutoff(days) {
  const cutoff = startOfToday();
  cutoff.setDate(cutoff.getDate() - (days - 1));
  return cutoff;
}

function buildMetricsReport(today) {
  const isCompleted = { $eq: ['$status', 'completed'] };
  const isActive = {
    $in: ['$status', ['pending', 'accepted', 'preparing', 'ready']]
  };
  const wasCreatedToday = { $gte: ['$createdAt', today] };

  return [{
    $group: {
      _id: null,
      totalOrders: { $sum: 1 },
      completedOrders: { $sum: { $cond: [isCompleted, 1, 0] } },
      activeOrders: { $sum: { $cond: [isActive, 1, 0] } },
      totalRevenue: { $sum: { $cond: [isCompleted, '$total', 0] } },
      todaysOrders: { $sum: { $cond: [wasCreatedToday, 1, 0] } },
      todaysRevenue: {
        $sum: {
          $cond: [
            { $and: [isCompleted, wasCreatedToday] },
            '$total',
            0
          ]
        }
      }
    }
  }];
}

function buildStatusReport() {
  return [
    { $group: { _id: '$status', value: { $sum: 1 } } },
    { $project: { _id: 0, status: '$_id', value: 1 } }
  ];
}

function buildDailyRevenueReport() {
  return [
    { $match: { status: 'completed' } },
    {
      $group: {
        _id: {
          $dateToString: {
            format: '%Y-%m-%d',
            date: '$createdAt',
            timezone: '+05:30'
          }
        },
        revenue: { $sum: '$total' },
        orders: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, date: '$_id', revenue: 1, orders: 1 } }
  ];
}

function buildTopItemsReport() {
  return [
    { $match: { status: 'completed' } },
    { $unwind: '$items' },
    {
      $group: {
        _id: { $ifNull: ['$items.foodItem', '$items.name'] },
        name: { $first: '$items.name' },
        quantity: { $sum: '$items.quantity' },
        revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
      }
    },
    { $sort: { quantity: -1 } },
    { $limit: 5 },
    { $project: { _id: 0, name: 1, quantity: 1, revenue: 1 } }
  ];
}

function buildAnalyticsPipeline(cutoff, today) {
  return [
    { $match: { createdAt: { $gte: cutoff } } },
    {
      // $facet calculates four reports with one MongoDB query.
      $facet: {
        metrics: buildMetricsReport(today),
        statusCounts: buildStatusReport(),
        revenueByDay: buildDailyRevenueReport(),
        topItems: buildTopItemsReport()
      }
    }
  ];
}

function addCalculatedMetrics(rawMetrics) {
  const metrics = rawMetrics || {
    totalOrders: 0,
    completedOrders: 0,
    activeOrders: 0,
    totalRevenue: 0,
    todaysOrders: 0,
    todaysRevenue: 0
  };

  metrics.completionRate = metrics.totalOrders
    ? Math.round((metrics.completedOrders / metrics.totalOrders) * 100)
    : 0;

  metrics.averageOrder = metrics.completedOrders
    ? metrics.totalRevenue / metrics.completedOrders
    : 0;

  return metrics;
}

async function getOrderStats(req, res) {
  try {
    const today = startOfToday();

    const [
      totalOrders,
      completedOrders,
      pendingOrders,
      activeOrders,
      todaysOrders,
      revenueResult
    ] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ status: 'completed' }),
      Order.countDocuments({ status: 'pending' }),
      Order.countDocuments({
        status: { $in: ['accepted', 'preparing', 'ready'] }
      }),
      Order.countDocuments({ createdAt: { $gte: today } }),
      Order.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$total' } } }
      ])
    ]);

    return res.json({
      message: 'Order statistics retrieved successfully',
      data: {
        totalOrders,
        completedOrders,
        pendingOrders,
        activeOrders,
        todaysOrders,
        totalRevenue: revenueResult[0]?.total || 0
      }
    });
  } catch {
    return res.status(500).json({
      error: 'Failed to retrieve order statistics'
    });
  }
}

async function getAnalytics(req, res) {
  try {
    const days = getRequestedDays(req.query);
    const cutoff = reportCutoff(days);
    const today = startOfToday();

    const [analytics, recentOrders] = await Promise.all([
      Order.aggregate(buildAnalyticsPipeline(cutoff, today)),
      Order.find({ createdAt: { $gte: cutoff } })
        .populate('user', 'fullname email phone')
        .sort({ createdAt: -1 })
        .limit(6)
    ]);

    const result = analytics[0] || {};
    const metrics = addCalculatedMetrics(result.metrics?.[0]);

    return res.json({
      message: 'Order analytics retrieved successfully',
      data: {
        days,
        metrics,
        statusCounts: result.statusCounts || [],
        revenueByDay: result.revenueByDay || [],
        topItems: result.topItems || [],
        recentOrders
      }
    });
  } catch {
    return res.status(500).json({
      error: 'Failed to retrieve order analytics'
    });
  }
}

async function getReportRows(req, res) {
  try {
    const days = getRequestedDays(req.query);
    const cutoff = reportCutoff(days);

    const orders = await Order.find({ createdAt: { $gte: cutoff } })
      .select('orderNumber user customerName customerPhone status total items createdAt')
      .populate('user', 'fullname email')
      .sort({ createdAt: -1 })
      .limit(10_000)
      .lean();

    return res.json({
      message: 'Report rows retrieved successfully',
      data: orders,
      days
    });
  } catch {
    return res.status(500).json({ error: 'Failed to retrieve report rows' });
  }
}

module.exports = {
  getOrderStats,
  getAnalytics,
  getReportRows
};
