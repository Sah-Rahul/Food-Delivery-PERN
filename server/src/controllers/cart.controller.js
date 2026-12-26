import prisma from "../config/db.js";

export const addToCart = async (req, res) => {
  try {
    const { foodId, quantity = 1 } = req.body;

    if (!foodId) {
      return res.status(400).json({
        success: false,
        message: "Food id is required",
      });
    }

    const food = await prisma.food.findUnique({
      where: { id: foodId },
    });

    if (!food) {
      return res.status(404).json({
        success: false,
        message: "Food not found",
      });
    }

    if (!food.isAvailable) {
      return res.status(400).json({
        success: false,
        message: "Food is not available",
      });
    }

    let cart = await prisma.cart.findUnique({
      where: { userId: req.user.id },
      include: {
        items: {
          include: { food: { select: { restaurantId: true } } },
          take: 1,
        },
      },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId: req.user.id },
        include: { items: true },
      });
    }

    if (
      cart.items.length > 0 &&
      cart.items[0].food.restaurantId !== food.restaurantId
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Your cart has items from another restaurant. Please clear your cart first",
      });
    }

    const cartItem = await prisma.cartItem.upsert({
      where: {
        foodId_cartId: { foodId, cartId: cart.id },
      },
      update: {
        quantity: { increment: parseInt(quantity) },
      },
      create: {
        cartId: cart.id,
        foodId,
        quantity: parseInt(quantity),
      },
      include: { food: true },
    });

    return res.status(200).json({ success: true, data: cartItem });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getCart = async (req, res) => {
  try {
    const cart = await prisma.cart.findUnique({
      where: { userId: req.user.id },
      include: {
        items: {
          include: {
            food: {
              select: {
                id: true,
                name: true,
                slug: true,
                image: true,
                price: true,
                isAvailable: true,
                restaurantId: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!cart) {
      return res.status(200).json({
        success: true,
        data: { items: [], totalItems: 0, totalPrice: 0 },
      });
    }

    const totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);

    const totalPrice = cart.items.reduce(
      (sum, item) => sum + item.food.price * item.quantity,
      0,
    );

    return res.status(200).json({
      success: true,
      data: { ...cart, totalItems, totalPrice },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const updateCartItem = async (req, res) => {
  try {
    const { itemId } = req.params;
    const { quantity } = req.body;

    if (quantity === undefined) {
      return res.status(400).json({
        success: false,
        message: "Quantity is required",
      });
    }

    const cartItem = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true },
    });

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: "Cart item not found",
      });
    }

    if (cartItem.cart.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this cart item",
      });
    }

    if (parseInt(quantity) <= 0) {
      await prisma.cartItem.delete({ where: { id: itemId } });

      return res.status(200).json({
        success: true,
        message: "Item removed from cart",
      });
    }

    const updatedItem = await prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity: parseInt(quantity) },
      include: { food: true },
    });

    return res.status(200).json({ success: true, data: updatedItem });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const removeFromCart = async (req, res) => {
  try {
    const { itemId } = req.params;

    const cartItem = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true },
    });

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: "Cart item not found",
      });
    }

    if (cartItem.cart.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to remove this cart item",
      });
    }

    await prisma.cartItem.delete({ where: { id: itemId } });

    return res.status(200).json({
      success: true,
      message: "Item removed from cart",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const clearCart = async (req, res) => {
  try {
    const cart = await prisma.cart.findUnique({
      where: { userId: req.user.id },
    });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found",
      });
    }

    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id },
    });

    return res.status(200).json({
      success: true,
      message: "Cart cleared successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
