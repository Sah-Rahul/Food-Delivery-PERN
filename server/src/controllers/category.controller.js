import slugify from "slugify";
import prisma from "../config/db.js";
import {
  uploadToCloudinary,
  deleteMediaFromCloudinary,
  getPublicIdFromUrl,
} from "../config/cloudinary.config.js";

export const createCategory = async (req, res) => {
  try {
    const { name, restaurantId } = req.body;

    if (!name || !restaurantId) {
      return res.status(400).json({
        success: false,
        message: "Name and restaurantId are required!",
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
        message: "You are not authorized to add to this restaurant",
      });
    }

    const slug = slugify(name, { lower: true, strict: true, trim: true });

    const existingCategory = await prisma.category.findUnique({
      where: {
        slug_restaurantId: { slug, restaurantId },
      },
    });

    if (existingCategory) {
      return res.status(400).json({
        success: false,
        message: "Category already exists for this restaurant",
      });
    }

    let imageURL = null;
    if (req.file) {
      const result = await uploadToCloudinary(
        req.file.buffer,
        "food-delivery-app/categories",
        "image",
      );
      imageURL = result.secure_url;
    }

    const category = await prisma.category.create({
      data: { name, slug, restaurantId, image: imageURL },
    });

    return res.status(201).json({ success: true, data: category });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

export const getAllCategories = async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { createdAt: "desc" },
    });
    return res.status(200).json({ success: true, data: categories });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

export const getRestaurantCategories = async (req, res) => {
  try {
    const { restaurantId } = req.params;
    const categories = await prisma.category.findMany({
      where: { restaurantId },
      orderBy: { createdAt: "desc" },
    });
    return res.status(200).json({ success: true, data: categories });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    const category = await prisma.category.findUnique({
      where: { id },
      include: { restaurant: true },
    });

    if (!category) {
      return res
        .status(404)
        .json({ success: false, message: "Category not found" });
    }

    if (category.restaurant.ownerId !== req.user.id) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    let slug = category.slug;
    if (name && name !== category.name) {
      slug = slugify(name, { lower: true, strict: true, trim: true });

      const existingCategory = await prisma.category.findUnique({
        where: {
          slug_restaurantId: { slug, restaurantId: category.restaurantId },
        },
      });

      if (existingCategory && existingCategory.id !== id) {
        return res.status(400).json({
          success: false,
          message: "Category already exists for this restaurant",
        });
      }
    }

    let imageURL = category.image;

    if (req.file) {
      const result = await uploadToCloudinary(
        req.file.buffer,
        "food-delivery-app/categories",
        "image",
      );
      imageURL = result.secure_url;

     
      const oldPublicId = getPublicIdFromUrl(category.image);
      if (oldPublicId) {
        await deleteMediaFromCloudinary(oldPublicId, "image");
      }
    }

    const updatedCategory = await prisma.category.update({
      where: { id },
      data: { name: name || category.name, slug, image: imageURL },
    });

    return res.status(200).json({ success: true, data: updatedCategory });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const category = await prisma.category.findUnique({
      where: { id },
      include: { restaurant: true },
    });

    if (!category) {
      return res
        .status(404)
        .json({ success: false, message: "Category not found" });
    }

    if (category.restaurant.ownerId !== req.user.id) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

     
    const publicId = getPublicIdFromUrl(category.image);
    if (publicId) {
      await deleteMediaFromCloudinary(publicId, "image");
    }

    await prisma.category.delete({ where: { id } });

    return res.status(200).json({ success: true, message: "Category deleted" });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};
