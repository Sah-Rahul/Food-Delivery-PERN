import prisma from "../config/db.js";

const updateRestaurantRating = async (restaurantId) => {
  const result = await prisma.review.aggregate({
    where: { restaurantId },
    _avg: { rating: true },
    _count: { rating: true },
  });

  await prisma.restaurant.update({
    where: { id: restaurantId },
    data: {
      rating: result._avg.rating || 0,
      totalReviews: result._count.rating,
    },
  });
};

export const addReview = async (req, res) => {
  try {
    const { restaurantId, rating, comment } = req.body;

    if (!restaurantId || rating === undefined) {
      return res.status(400).json({
        success: false,
        message: "Restaurant id and rating are required",
      });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
    }

    if (restaurant.ownerId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot review your own restaurant",
      });
    }

    const deliveredOrder = await prisma.order.findFirst({
      where: {
        userId: req.user.id,
        restaurantId,
        status: "DELIVERED",
      },
    });

    if (!deliveredOrder) {
      return res.status(400).json({
        success: false,
        message: "You can review only after your order is delivered",
      });
    }

    const existingReview = await prisma.review.findUnique({
      where: {
        userId_restaurantId: { userId: req.user.id, restaurantId },
      },
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: "You have already reviewed this restaurant",
      });
    }

    const review = await prisma.review.create({
      data: {
        userId: req.user.id,
        restaurantId,
        rating: parseInt(rating),
        comment: comment?.trim() || null,
      },
      include: {
        user: { select: { id: true, name: true, avatar: true } },
      },
    });

    await updateRestaurantRating(restaurantId);

    return res.status(201).json({ success: true, data: review });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getRestaurantReviews = async (req, res) => {
  try {
    const { restaurantId } = req.params;

    const reviews = await prisma.review.findMany({
      where: { restaurantId },
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, avatar: true } },
      },
    });

    return res.status(200).json({ success: true, data: reviews });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const updateReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    const review = await prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    if (review.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this review",
      });
    }

    if (rating !== undefined && (rating < 1 || rating > 5)) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    const updatedReview = await prisma.review.update({
      where: { id },
      data: {
        rating: rating !== undefined ? parseInt(rating) : review.rating,
        comment: comment !== undefined ? comment.trim() : review.comment,
      },
      include: {
        user: { select: { id: true, name: true, avatar: true } },
      },
    });

    await updateRestaurantRating(review.restaurantId);

    return res.status(200).json({ success: true, data: updatedReview });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const deleteReview = async (req, res) => {
  try {
    const { id } = req.params;

    const review = await prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    if (review.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this review",
      });
    }

    await prisma.review.delete({ where: { id } });

    await updateRestaurantRating(review.restaurantId);

    return res.status(200).json({
      success: true,
      message: "Review deleted successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
