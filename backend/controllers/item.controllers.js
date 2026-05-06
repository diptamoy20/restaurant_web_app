import prisma from "../config/db.js";
import uploadOnCloudinary from "../utils/cloudinary.js";

export const addItem = async (req, res) => {
  try {
    const { name, category, foodType, price } = req.body;
    let image;
    if (req.file) {
      image = await uploadOnCloudinary(req.file.path);
    }

    const shop = await prisma.shop.findUnique({ where: { ownerId: req.userId } });
    if (!shop) {
      return res.status(400).json({ message: "shop not found" });
    }

    await prisma.item.create({
      data: {
        name,
        category: category.replace(" ", "_").replace(" ", "_"),
        foodType: foodType.replace(" ", "_"),
        price: parseFloat(price),
        image,
        shopId: shop.id,
      },
    });

    const updatedShop = await prisma.shop.findUnique({
      where: { id: shop.id },
      include: {
        owner: true,
        items: { orderBy: { updatedAt: "desc" } },
      },
    });

    return res.status(201).json(updatedShop);
  } catch (error) {
    return res.status(500).json({ message: `add item error ${error.message}` });
  }
};

export const editItem = async (req, res) => {
  try {
    const itemId = req.params.itemId;
    const { name, category, foodType, price } = req.body;
    let image;
    if (req.file) {
      image = await uploadOnCloudinary(req.file.path);
    }

    const updateData = {
      name,
      category: category?.replace(" ", "_").replace(" ", "_"),
      foodType: foodType?.replace(" ", "_"),
      price: price ? parseFloat(price) : undefined,
    };
    if (image) updateData.image = image;

    const item = await prisma.item.update({
      where: { id: itemId },
      data: updateData,
    });

    if (!item) {
      return res.status(400).json({ message: "item not found" });
    }

    const shop = await prisma.shop.findUnique({
      where: { ownerId: req.userId },
      include: { items: { orderBy: { updatedAt: "desc" } } },
    });

    return res.status(200).json(shop);
  } catch (error) {
    return res.status(500).json({ message: `edit item error ${error.message}` });
  }
};

export const getItemById = async (req, res) => {
  try {
    const itemId = req.params.itemId;
    const item = await prisma.item.findUnique({ where: { id: itemId } });
    if (!item) {
      return res.status(400).json({ message: "item not found" });
    }
    return res.status(200).json(item);
  } catch (error) {
    return res.status(500).json({ message: `get item error ${error.message}` });
  }
};

export const deleteItem = async (req, res) => {
  try {
    const itemId = req.params.itemId;
    await prisma.item.delete({ where: { id: itemId } });

    const shop = await prisma.shop.findUnique({
      where: { ownerId: req.userId },
      include: { items: { orderBy: { updatedAt: "desc" } } },
    });

    return res.status(200).json(shop);
  } catch (error) {
    return res.status(500).json({ message: `delete item error ${error.message}` });
  }
};

export const getItemsByCity = async (req, res) => {
  try {
    const { city } = req.params;

    // Get items from all shops in the given city
    const items = await prisma.item.findMany({
      where: {
        shop: {
          city: { equals: city, mode: "insensitive" },
        },
      },
      include: { shop: true },
      orderBy: { updatedAt: "desc" },
    });

    return res.status(200).json(items);
  } catch (error) {
    return res.status(500).json({ message: `get items by city error ${error.message}` });
  }
};

export const getItemsByShop = async (req, res) => {
  try {
    const { shopId } = req.params;

    const shop = await prisma.shop.findUnique({
      where: { id: shopId },
    });

    if (!shop) {
      return res.status(404).json({ message: "shop not found" });
    }

    const items = await prisma.item.findMany({
      where: { shopId },
      include: { shop: true },
      orderBy: { updatedAt: "desc" },
    });

    return res.status(200).json({ shop, items });
  } catch (error) {
    return res.status(500).json({ message: `get items by shop error ${error.message}` });
  }
};
