import slugify from "slugify";
import prisma from "../config/db.js";
import {
  uploadToCloudinary,
  deleteMediaFromCloudinary,
  getPublicIdFromUrl,
} from "../config/cloudinary.config.js";

export const createFood = async (req, res) => {
  try {
    const { name, description, price, restaurantId, categoryId } = req.body;

    if (!name || !price || !restaurantId || !categoryId) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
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

    if (restaurant.ownerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to add food to this restaurant",
      });
    }

    const category = await prisma.category.findUnique({
      where: { id: categoryId },
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    if (category.restaurantId !== restaurantId) {
      return res.status(400).json({
        success: false,
        message: "Category does not belong to this restaurant",
      });
    }

    const slug = slugify(name, { lower: true, strict: true, trim: true });

    const existingFood = await prisma.food.findUnique({
      where: {
        slug_restaurantId: { slug, restaurantId },
      },
    });

    if (existingFood) {
      return res.status(400).json({
        success: false,
        message: "Food already exists in this restaurant",
      });
    }

    let imageURL = null;
    if (req.file) {
      const result = await uploadToCloudinary(
        req.file.buffer,
        "food-delivery-app/foods",
        "image",
      );
      imageURL = result.secure_url;
    }

    const food = await prisma.food.create({
      data: {
        name,
        description: description || null,
        price: parseFloat(price),
        slug,
        image: imageURL,
        restaurantId,
        categoryId,
      },
    });

    return res.status(201).json({ success: true, data: food });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getAllFoods = async (req, res) => {
  try {
    const foods = await prisma.food.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        restaurant: { select: { id: true, name: true, slug: true } },
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    return res.status(200).json({ success: true, data: foods });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getFoodBySlug = async (req, res) => {
  try {
    const { restaurantId, slug } = req.params;

    const food = await prisma.food.findUnique({
      where: {
        slug_restaurantId: { slug, restaurantId },
      },
      include: {
        restaurant: { select: { id: true, name: true, slug: true } },
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    if (!food) {
      return res.status(404).json({
        success: false,
        message: "Food not found",
      });
    }

    return res.status(200).json({ success: true, data: food });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getFoodById = async (req, res) => {
  try {
    const { id } = req.params;

    const food = await prisma.food.findUnique({
      where: { id },
      include: {
        restaurant: { select: { id: true, name: true, slug: true } },
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    if (!food) {
      return res.status(404).json({
        success: false,
        message: "Food not found",
      });
    }

    return res.status(200).json({ success: true, data: food });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getRestaurantFoods = async (req, res) => {
  try {
    const { restaurantId } = req.params;

    const foods = await prisma.food.findMany({
      where: { restaurantId },
      orderBy: { createdAt: "desc" },
      include: {
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    return res.status(200).json({ success: true, data: foods });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getCategoryFoods = async (req, res) => {
  try {
    const { categoryId } = req.params;

    const foods = await prisma.food.findMany({
      where: { categoryId },
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json({ success: true, data: foods });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const updateFood = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, categoryId, isAvailable } = req.body;

    const food = await prisma.food.findUnique({
      where: { id },
      include: { restaurant: true },
    });

    if (!food) {
      return res.status(404).json({
        success: false,
        message: "Food not found",
      });
    }

    if (food.restaurant.ownerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this food",
      });
    }

    if (categoryId && categoryId !== food.categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: categoryId },
      });

      if (!category || category.restaurantId !== food.restaurantId) {
        return res.status(400).json({
          success: false,
          message: "Category does not belong to this restaurant",
        });
      }
    }

    let slug = food.slug;
    if (name && name !== food.name) {
      slug = slugify(name, { lower: true, strict: true, trim: true });

      const existingFood = await prisma.food.findUnique({
        where: {
          slug_restaurantId: { slug, restaurantId: food.restaurantId },
        },
      });

      if (existingFood && existingFood.id !== id) {
        return res.status(400).json({
          success: false,
          message: "Food already exists in this restaurant",
        });
      }
    }

    let imageURL = food.image;
    if (req.file) {
      if (food.image) {
        const publicId = getPublicIdFromUrl(food.image);
        if (publicId) await deleteMediaFromCloudinary(publicId);
      }

      const result = await uploadToCloudinary(
        req.file.buffer,
        "food-delivery-app/foods",
        "image",
      );
      imageURL = result.secure_url;
    }

    const updatedFood = await prisma.food.update({
      where: { id },
      data: {
        name: name || food.name,
        slug,
        description: description !== undefined ? description : food.description,
        price: price !== undefined ? parseFloat(price) : food.price,
        categoryId: categoryId || food.categoryId,
        isAvailable:
          isAvailable !== undefined
            ? isAvailable === "true" || isAvailable === true
            : food.isAvailable,
        image: imageURL,
      },
    });

    return res.status(200).json({ success: true, data: updatedFood });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const deleteFood = async (req, res) => {
  try {
    const { id } = req.params;

    const food = await prisma.food.findUnique({
      where: { id },
      include: { restaurant: true },
    });

    if (!food) {
      return res.status(404).json({
        success: false,
        message: "Food not found",
      });
    }

    if (food.restaurant.ownerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this food",
      });
    }

    if (food.image) {
      const publicId = getPublicIdFromUrl(food.image);
      if (publicId) await deleteMediaFromCloudinary(publicId);
    }

    await prisma.food.delete({ where: { id } });

    return res.status(200).json({
      success: true,
      message: "Food deleted successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
