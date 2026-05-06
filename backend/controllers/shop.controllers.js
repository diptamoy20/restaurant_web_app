import prisma from "../config/db.js";
import uploadOnCloudinary from "../utils/cloudinary.js";

export const createEditShop = async (req, res) => {
  try {
    const { name, city, state, address } = req.body;
    let image;
    if (req.file) {
      image = await uploadOnCloudinary(req.file.path);
    }

    let shop = await prisma.shop.findUnique({ where: { ownerId: req.userId } });

    if (!shop) {
      shop = await prisma.shop.create({
        data: { name, city, state, address, image, ownerId: req.userId },
        include: { owner: true, items: { orderBy: { updatedAt: "desc" } } },
      });
    } else {
      const updateData = { name, city, state, address, ownerId: req.userId };
      if (image) updateData.image = image;
      shop = await prisma.shop.update({
        where: { id: shop.id },
        data: updateData,
        include: { owner: true, items: { orderBy: { updatedAt: "desc" } } },
      });
    }

    return res.status(201).json(shop);
  } catch (error) {
    return res.status(500).json({ message: `create shop error ${error.message}` });
  }
};

export const getMyShop = async (req, res) => {
  try {
    const shop = await prisma.shop.findUnique({
      where: { ownerId: req.userId },
      include: {
        owner: true,
        items: { orderBy: { updatedAt: "desc" } },
      },
    });

    if (!shop) {
      return res.status(200).json(null);
    }

    return res.status(200).json(shop);
  } catch (error) {
    return res.status(500).json({ message: `get my shop error ${error.message}` });
  }
};

export const getShopByCity = async (req, res) => {
  try {
    const { city } = req.params;

    const shops = await prisma.shop.findMany({
      where: {
        city: { equals: city, mode: "insensitive" },
      },
      include: {
        items: true,
      },
    });

    return res.status(200).json(shops);
  } catch (error) {
    return res.status(500).json({ message: `get shop by city error ${error.message}` });
  }
};
