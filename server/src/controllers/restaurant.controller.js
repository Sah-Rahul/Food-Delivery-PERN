import  prisma  from "../config/db.js";
import slugify from "slugify";

export const createRestaurant = async (req, res) => {
  try {
    const {
      name,
      description,
      address,
      phone,
      city,
      openTime,
      closeTime,
      email,
    } = req.body;
    if (
      !name ||
      !description ||
      !address ||
      !phone ||
      !city ||
      !openTime ||
      !closeTime ||
      !email
    ) {
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" });
    }
    const slug = slugify(name, { lower: true });

    const existingRestaurant = await prisma.restaurant.findUnique({
      where: { slug },
    });
    if (existingRestaurant) {
      return res
        .status(400)
        .json({ success: false, message: "Restaurant already exists" });
    }

    const restaurant = await prisma.restaurant.create({
      data: {
        name,
        description,
        address,
        phone,
        city,
        openTime,
        closeTime,
        email,
        slug,
        ownerId: req.user.id,
      },
    });
    res.status(201).json({ success: true, data: restaurant });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getAllRestaurants = async (req, res) => {
  try {
    const restaurants = await prisma.restaurant.findMany({
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
    res.status(200).json({ success: true, data: restaurants });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getRestaurantBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const restaurant = await prisma.restaurant.findUnique({
      where: { slug },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
    if (!restaurant) {
      return res
        .status(404)
        .json({ success: false, message: "Restaurant not found" });
    }
    res.status(200).json({ success: true, data: restaurant });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const updateRestaurant = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      description,
      address,
      phone,
      city,
      openTime,
      closeTime,
      email,
    } = req.body;

    const restaurant = await prisma.restaurant.findUnique({
      where: { id },
    });

    if (!restaurant) {
      return res
        .status(404)
        .json({ success: false, message: "Restaurant not found" });
    }

    if (restaurant.ownerId !== req.user.id) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    if (name && name !== restaurant.name) {
      const slug = slugify(name, { lower: true });
      const existingRestaurant = await prisma.restaurant.findUnique({
        where: {
          slug,
          NOT: { id: restaurant.id },
        },
      });
      
      if (existingRestaurant) {
        return res
          .status(400)
          .json({ success: false, message: "Restaurant name already exists" });
      }
    }

    const updatedRestaurant = await prisma.restaurant.update({
      where: { id },
      data: {
        name,
        description,
        address,
        phone,
        city,
        openTime,
        closeTime,
        email,
      },
    });

    res.status(200).json({ success: true, data: updatedRestaurant });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};


export const deleteRestaurant = async (req, res) => {
  try {
    const { id } = req.params;

    const restaurant = await prisma.restaurant.findUnique({
      where: { id },
    });

    if (!restaurant) {
      return res
        .status(404)
        .json({ success: false, message: "Restaurant not found" });
    }

    if (restaurant.ownerId !== req.user.id) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    await prisma.restaurant.delete({
      where: { id },
    });

    res.status(200).json({ success: true, message: "Restaurant deleted" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};