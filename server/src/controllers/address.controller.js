import prisma from "../config/db.js";

export const createAddress = async (req, res) => {
  try {
    const {
      fullName,
      phone,
      street,
      city,
      state,
      postalCode,
      country,
      isDefault,
    } = req.body;

    if (!fullName || !phone || !street || !city) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const existingCount = await prisma.address.count({
      where: { userId: req.user.id },
    });

  
    const makeDefault = existingCount === 0 || isDefault === true;

    if (makeDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user.id, isDefault: true },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.create({
      data: {
        userId: req.user.id,
        fullName: fullName.trim(),
        phone: phone.trim(),
        street: street.trim(),
        city: city.trim(),
        state: state || null,
        postalCode: postalCode || null,
        country: country || "Nepal",
        isDefault: makeDefault,
      },
    });

    return res.status(201).json({ success: true, data: address });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getMyAddresses = async (req, res) => {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });

    return res.status(200).json({ success: true, data: addresses });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const updateAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const { fullName, phone, street, city, state, postalCode, country } =
      req.body;

    const address = await prisma.address.findUnique({
      where: { id },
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
        message: "You are not authorized to update this address",
      });
    }

    const updatedAddress = await prisma.address.update({
      where: { id },
      data: {
        fullName: fullName?.trim() || address.fullName,
        phone: phone?.trim() || address.phone,
        street: street?.trim() || address.street,
        city: city?.trim() || address.city,
        state: state !== undefined ? state : address.state,
        postalCode: postalCode !== undefined ? postalCode : address.postalCode,
        country: country || address.country,
      },
    });

    return res.status(200).json({ success: true, data: updatedAddress });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const deleteAddress = async (req, res) => {
  try {
    const { id } = req.params;

    const address = await prisma.address.findUnique({
      where: { id },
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
        message: "You are not authorized to delete this address",
      });
    }

    await prisma.address.delete({ where: { id } });

    
    if (address.isDefault) {
      const nextAddress = await prisma.address.findFirst({
        where: { userId: req.user.id },
        orderBy: { createdAt: "desc" },
      });

      if (nextAddress) {
        await prisma.address.update({
          where: { id: nextAddress.id },
          data: { isDefault: true },
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: "Address deleted successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const setDefaultAddress = async (req, res) => {
  try {
    const { id } = req.params;

    const address = await prisma.address.findUnique({
      where: { id },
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
        message: "You are not authorized to update this address",
      });
    }

    await prisma.address.updateMany({
      where: { userId: req.user.id, isDefault: true },
      data: { isDefault: false },
    });

    const updatedAddress = await prisma.address.update({
      where: { id },
      data: { isDefault: true },
    });

    return res.status(200).json({ success: true, data: updatedAddress });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
