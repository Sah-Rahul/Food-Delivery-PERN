import prisma from "../config/db.js";

export const addToWishlist = async (req, res) => {
  try {
    const { foodId } = req.body;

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

    const existing = await prisma.wishlist.findUnique({
      where: {
        userId_foodId: { userId: req.user.id, foodId },
      },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Food already in wishlist",
      });
    }

    const wishlist = await prisma.wishlist.create({
      data: { userId: req.user.id, foodId },
      include: {
        food: {
          include: {
            restaurant: {
              select: {
                id: true,
                name: true,
                slug: true,
                city: true,
                rating: true,
              },
            },
          },
        },
      },
    });

    return res.status(201).json({ success: true, data: wishlist });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getMyWishlist = async (req, res) => {
  try {
    const wishlist = await prisma.wishlist.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
      include: {
        food: {
          include: {
            restaurant: {
              select: {
                id: true,
                name: true,
                slug: true,
                city: true,
                rating: true,
                isOpen: true,
              },
            },
            category: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      count: wishlist.length,
      data: wishlist,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const removeFromWishlist = async (req, res) => {
  try {
    const { id } = req.params;

    const wishlist = await prisma.wishlist.findUnique({
      where: { id },
    });

    if (!wishlist) {
      return res.status(404).json({
        success: false,
        message: "Wishlist item not found",
      });
    }

    if (wishlist.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to remove this item",
      });
    }

    await prisma.wishlist.delete({ where: { id } });

    return res.status(200).json({
      success: true,
      message: "Removed from wishlist",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const clearWishlist = async (req, res) => {
  try {
    await prisma.wishlist.deleteMany({
      where: { userId: req.user.id },
    });

    return res.status(200).json({
      success: true,
      message: "Wishlist cleared successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const toggleWishlist = async (req, res) => {
  try {
    const { foodId } = req.body;

    if (!foodId) {
      return res.status(400).json({
        success: false,
        message: "Food id is required",
      });
    }

    const existing = await prisma.wishlist.findUnique({
      where: {
        userId_foodId: { userId: req.user.id, foodId },
      },
    });

    if (existing) {
      await prisma.wishlist.delete({ where: { id: existing.id } });

      return res.status(200).json({
        success: true,
        message: "Removed from wishlist",
        data: { isWishlisted: false },
      });
    }

    const food = await prisma.food.findUnique({ where: { id: foodId } });

    if (!food) {
      return res.status(404).json({
        success: false,
        message: "Food not found",
      });
    }

    const wishlist = await prisma.wishlist.create({
      data: { userId: req.user.id, foodId },
      include: { food: true },
    });

    return res.status(201).json({
      success: true,
      message: "Added to wishlist",
      data: { ...wishlist, isWishlisted: true },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
