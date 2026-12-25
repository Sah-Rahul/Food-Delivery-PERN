import jwt from "jsonwebtoken";
import prisma from "../config/db.js";


export const isAuthenticated = async (req, res, next) => {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized access",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: {
        id: decoded.userId,
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized access",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.log("error", error);
    return res.status(401).json({
      success: false,
      message: "Unauthorized access",
    });
  }
};
