import prisma from "../config/db.js";

export const placeOrder = async (req, res) => {
  try {
    const { addressId, paymentMethod = "CASH_ON_DELIVERY" } = req.body;

    if (!addressId) {
      return res.status(400).json({
        success: false,
        message: "Address id is required",
      });
    }

    const allowedPaymentMethods = ["CASH_ON_DELIVERY", "ONLINE"];
    if (!allowedPaymentMethods.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    const address = await prisma.address.findUnique({
      where: { id: addressId },
    });

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    if (address.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to use this address",
      });
    }

    const cart = await prisma.cart.findUnique({
      where: { userId: req.user.id },
      include: { items: { include: { food: true } } },
    });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty",
      });
    }

    const unavailable = cart.items.find((item) => !item.food.isAvailable);
    if (unavailable) {
      return res.status(400).json({
        success: false,
        message: `${unavailable.food.name.trim()} is not available`,
      });
    }

    const restaurantId = cart.items[0].food.restaurantId;

    const subTotal = cart.items.reduce(
      (sum, item) => sum + item.food.price * item.quantity,
      0,
    );
    const deliveryFee = subTotal >= 500 ? 0 : 50;
    const totalAmount = subTotal + deliveryFee;

    const order = await prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          userId: req.user.id,
          restaurantId,
          addressId,
          paymentMethod,
          subTotal,
          deliveryFee,
          totalAmount,
          items: {
            create: cart.items.map((item) => ({
              foodId: item.foodId,
              name: item.food.name.trim(),
              price: item.food.price,
              quantity: item.quantity,
              image: item.food.image,
            })),
          },
        },
        include: {
          items: true,
          address: true,
          restaurant: { select: { id: true, name: true, slug: true } },
        },
      });

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      return newOrder;
    });

    return res.status(201).json({ success: true, data: order });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getMyOrders = async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
      include: {
        items: true,
        restaurant: { select: { id: true, name: true, slug: true } },
        address: true,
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

export const getSingleOrder = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        restaurant: true,
        address: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const isCustomer = order.userId === req.user.id;
    const isOwner = order.restaurant.ownerId === req.user.id;

    if (!isCustomer && !isOwner) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this order",
      });
    }

    return res.status(200).json({ success: true, data: order });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getRestaurantOrders = async (req, res) => {
  try {
    const { restaurantId } = req.params;

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    if (restaurant.ownerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view these orders",
      });
    }

    const orders = await prisma.order.findMany({
      where: { restaurantId },
      orderBy: { createdAt: "desc" },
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

export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatus = [
      "PENDING",
      "CONFIRMED",
      "PREPARING",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
      "CANCELLED",
    ];

    if (!allowedStatus.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: { restaurant: true },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.restaurant.ownerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this order",
      });
    }

    if (order.status === "DELIVERED" || order.status === "CANCELLED") {
      return res.status(400).json({
        success: false,
        message: `Order is already ${order.status.toLowerCase()}`,
      });
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        status,
        paymentStatus:
          status === "DELIVERED" && order.paymentMethod === "CASH_ON_DELIVERY"
            ? "PAID"
            : order.paymentStatus,
      },
      include: { items: true },
    });

    return res.status(200).json({ success: true, data: updatedOrder });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to cancel this order",
      });
    }

    if (order.status !== "PENDING" && order.status !== "CONFIRMED") {
      return res.status(400).json({
        success: false,
        message: "Order cannot be cancelled now",
      });
    }

    const cancelledOrder = await prisma.order.update({
      where: { id },
      data: { status: "CANCELLED" },
      include: { items: true },
    });

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      data: cancelledOrder,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
