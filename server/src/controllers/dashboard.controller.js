import prisma from "../config/db.js";

const getOwnerRestaurant = async (ownerId) => {
  return await prisma.restaurant.findFirst({ where: { ownerId } });
};

export const getDashboardOverview = async (req, res) => {
  try {
    const restaurant = await getOwnerRestaurant(req.user.id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      totalOrders,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      totalFoods,
      totalCategories,
      revenue,
      todayOrders,
      todayRevenue,
      recentOrders,
    ] = await Promise.all([
      prisma.order.count({
        where: { restaurantId: restaurant.id },
      }),
      prisma.order.count({
        where: { restaurantId: restaurant.id, status: "PENDING" },
      }),
      prisma.order.count({
        where: { restaurantId: restaurant.id, status: "DELIVERED" },
      }),
      prisma.order.count({
        where: { restaurantId: restaurant.id, status: "CANCELLED" },
      }),
      prisma.food.count({
        where: { restaurantId: restaurant.id },
      }),
      prisma.category.count({
        where: { restaurantId: restaurant.id },
      }),
      prisma.order.aggregate({
        where: { restaurantId: restaurant.id, status: "DELIVERED" },
        _sum: { totalAmount: true },
      }),
      prisma.order.count({
        where: {
          restaurantId: restaurant.id,
          createdAt: { gte: todayStart },
        },
      }),
      prisma.order.aggregate({
        where: {
          restaurantId: restaurant.id,
          status: "DELIVERED",
          createdAt: { gte: todayStart },
        },
        _sum: { totalAmount: true },
      }),
      prisma.order.findMany({
        where: { restaurantId: restaurant.id },
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          items: true,
          user: { select: { id: true, name: true, email: true } },
        },
      }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        restaurant: {
          id: restaurant.id,
          name: restaurant.name,
          slug: restaurant.slug,
          isOpen: restaurant.isOpen,
          rating: restaurant.rating,
          totalReviews: restaurant.totalReviews,
        },
        totalOrders,
        pendingOrders,
        deliveredOrders,
        cancelledOrders,
        totalFoods,
        totalCategories,
        totalRevenue: revenue._sum.totalAmount || 0,
        todayOrders,
        todayRevenue: todayRevenue._sum.totalAmount || 0,
        recentOrders,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getRecentOrders = async (req, res) => {
  try {
    const restaurant = await getOwnerRestaurant(req.user.id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    const limit = parseInt(req.query.limit) || 5;

    const orders = await prisma.order.findMany({
      where: { restaurantId: restaurant.id },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        items: true,
        address: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getTopFoods = async (req, res) => {
  try {
    const restaurant = await getOwnerRestaurant(req.user.id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    const topFoods = await prisma.orderItem.groupBy({
      by: ["foodId", "name", "image"],
      where: {
        order: { restaurantId: restaurant.id, status: "DELIVERED" },
      },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    });

    const data = topFoods.map((item) => ({
      foodId: item.foodId,
      name: item.name,
      image: item.image,
      totalSold: item._sum.quantity || 0,
    }));

    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getTopSellingFoods = async (req, res) => {
  try {
    const restaurant = await getOwnerRestaurant(req.user.id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    const limit = parseInt(req.query.limit) || 5;

    const orderItems = await prisma.orderItem.findMany({
      where: {
        order: { restaurantId: restaurant.id, status: "DELIVERED" },
      },
      select: {
        foodId: true,
        name: true,
        image: true,
        price: true,
        quantity: true,
      },
    });

    const foodMap = {};

    orderItems.forEach((item) => {
      if (!foodMap[item.foodId]) {
        foodMap[item.foodId] = {
          foodId: item.foodId,
          name: item.name,
          image: item.image,
          price: item.price,
          totalSold: 0,
          totalRevenue: 0,
        };
      }

      foodMap[item.foodId].totalSold += item.quantity;
      foodMap[item.foodId].totalRevenue += item.price * item.quantity;
    });

    const data = Object.values(foodMap)
      .sort((a, b) => b.totalSold - a.totalSold)
      .slice(0, limit);

    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getOrderStatusStats = async (req, res) => {
  try {
    const restaurant = await getOwnerRestaurant(req.user.id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    const stats = await prisma.order.groupBy({
      by: ["status"],
      where: { restaurantId: restaurant.id },
      _count: { status: true },
    });

    const data = {
      PENDING: 0,
      CONFIRMED: 0,
      PREPARING: 0,
      OUT_FOR_DELIVERY: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    };

    stats.forEach((item) => {
      data[item.status] = item._count.status;
    });

    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getSalesLast7Days = async (req, res) => {
  try {
    const restaurant = await getOwnerRestaurant(req.user.id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    const days = [];

    for (let i = 6; i >= 0; i--) {
      const start = new Date();
      start.setDate(start.getDate() - i);
      start.setHours(0, 0, 0, 0);

      const end = new Date(start);
      end.setDate(end.getDate() + 1);

      const result = await prisma.order.aggregate({
        where: {
          restaurantId: restaurant.id,
          status: "DELIVERED",
          createdAt: { gte: start, lt: end },
        },
        _sum: { totalAmount: true },
        _count: { id: true },
      });

      days.push({
        date: start.toISOString().split("T")[0],
        orders: result._count.id,
        revenue: result._sum.totalAmount || 0,
      });
    }

    return res.status(200).json({ success: true, data: days });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
