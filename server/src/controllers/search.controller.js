import prisma from "../config/db.js";

export const searchRestaurants = async (req, res) => {
  try {
    const { keyword, city, isOpen, sort } = req.query;

    const where = {};

    if (city) {
      where.city = { contains: city, mode: "insensitive" };
    }

    if (isOpen !== undefined) {
      where.isOpen = isOpen === "true";
    }

    if (keyword) {
      where.OR = [
        { name: { contains: keyword, mode: "insensitive" } },
        { description: { contains: keyword, mode: "insensitive" } },
        { city: { contains: keyword, mode: "insensitive" } },
        {
          foods: {
            some: { name: { contains: keyword, mode: "insensitive" } },
          },
        },
      ];
    }

    let orderBy = { rating: "desc" };
    if (sort === "newest") orderBy = { createdAt: "desc" };
    if (sort === "reviews") orderBy = { totalReviews: "desc" };

    const restaurants = await prisma.restaurant.findMany({
      where,
      orderBy,
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logo: true,
        coverImage: true,
        city: true,
        address: true,
        isOpen: true,
        rating: true,
        totalReviews: true,
        openTime: true,
        closeTime: true,
      },
    });

    return res.status(200).json({
      success: true,
      count: restaurants.length,
      data: restaurants,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const searchFoods = async (req, res) => {
  try {
    const { keyword, city, minPrice, maxPrice, sort } = req.query;

    const where = { isAvailable: true };

    if (keyword) {
      where.OR = [
        { name: { contains: keyword, mode: "insensitive" } },
        { description: { contains: keyword, mode: "insensitive" } },
        {
          category: {
            name: { contains: keyword, mode: "insensitive" },
          },
        },
      ];
    }

    if (city) {
      where.restaurant = {
        city: { contains: city, mode: "insensitive" },
      };
    }

    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = parseFloat(minPrice);
      if (maxPrice) where.price.lte = parseFloat(maxPrice);
    }

    let orderBy = { createdAt: "desc" };
    if (sort === "priceLow") orderBy = { price: "asc" };
    if (sort === "priceHigh") orderBy = { price: "desc" };

    const foods = await prisma.food.findMany({
      where,
      orderBy,
      include: {
        restaurant: {
          select: {
            id: true,
            name: true,
            slug: true,
            city: true,
            isOpen: true,
            rating: true,
          },
        },
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    return res.status(200).json({
      success: true,
      count: foods.length,
      data: foods,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getPopularRestaurants = async (req, res) => {
  try {
    const { city } = req.query;
    const limit = parseInt(req.query.limit) || 10;

    const where = {};
    if (city) {
      where.city = { contains: city, mode: "insensitive" };
    }

    const restaurants = await prisma.restaurant.findMany({
      where,
      orderBy: [{ rating: "desc" }, { totalReviews: "desc" }],
      take: limit,
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logo: true,
        coverImage: true,
        city: true,
        address: true,
        isOpen: true,
        rating: true,
        totalReviews: true,
      },
    });

    return res.status(200).json({ success: true, data: restaurants });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getPopularFoods = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    const orderItems = await prisma.orderItem.findMany({
      where: { order: { status: "DELIVERED" } },
      select: {
        foodId: true,
        name: true,
        image: true,
        price: true,
        quantity: true,
        food: {
          select: {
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

    const foodMap = {};

    orderItems.forEach((item) => {
      if (!foodMap[item.foodId]) {
        foodMap[item.foodId] = {
          foodId: item.foodId,
          name: item.name,
          image: item.image,
          price: item.price,
          restaurant: item.food.restaurant,
          totalSold: 0,
        };
      }
      foodMap[item.foodId].totalSold += item.quantity;
    });

    let data = Object.values(foodMap)
      .sort((a, b) => b.totalSold - a.totalSold)
      .slice(0, limit);

    if (data.length === 0) {
      const foods = await prisma.food.findMany({
        where: { isAvailable: true },
        orderBy: { createdAt: "desc" },
        take: limit,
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
      });

      data = foods.map((food) => ({
        foodId: food.id,
        name: food.name.trim(),
        image: food.image,
        price: food.price,
        restaurant: food.restaurant,
        totalSold: 0,
      }));
    }

    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
