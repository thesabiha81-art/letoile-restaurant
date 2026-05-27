const fs = require('fs');
const path = require('path');

const menuFilePath = path.join(__dirname, '../data/menu.json');

const readMenuFile = () => {
  try {
    const data = fs.readFileSync(menuFilePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading menu file:', error);
    return [];
  }
};

const writeMenuFile = (data) => {
  try {
    fs.writeFileSync(menuFilePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Error writing menu file:', error);
    return false;
  }
};

// GET /api/menu
exports.getMenu = (req, res) => {
  const menu = readMenuFile();
  res.json({ success: true, count: menu.length, data: menu });
};

// POST /api/menu (Admin Protected)
exports.createMenuItem = (req, res) => {
  const { name, description, price, category, dietary, image, featured } = req.body;

  if (!name || !description || price === undefined || !category) {
    return res.status(400).json({ success: false, error: 'Please provide name, description, price, and category.' });
  }

  const menu = readMenuFile();
  const newItem = {
    id: `${category.substring(0, 4)}-${Date.now()}`,
    name,
    description,
    price: Number(price),
    category,
    dietary: Array.isArray(dietary) ? dietary : [],
    image: image || '/assets/images/default.jpg',
    featured: !!featured
  };

  menu.push(newItem);
  const success = writeMenuFile(menu);

  if (success) {
    res.status(201).json({ success: true, message: 'Menu item created successfully.', data: newItem });
  } else {
    res.status(500).json({ success: false, error: 'Failed to write to menu database.' });
  }
};

// PUT /api/menu/:id (Admin Protected)
exports.updateMenuItem = (req, res) => {
  const { id } = req.params;
  const { name, description, price, category, dietary, image, featured } = req.body;

  const menu = readMenuFile();
  const itemIndex = menu.findIndex((item) => item.id === id);

  if (itemIndex === -1) {
    return res.status(404).json({ success: false, error: `Menu item with id ${id} not found.` });
  }

  const updatedItem = {
    ...menu[itemIndex],
    name: name !== undefined ? name : menu[itemIndex].name,
    description: description !== undefined ? description : menu[itemIndex].description,
    price: price !== undefined ? Number(price) : menu[itemIndex].price,
    category: category !== undefined ? category : menu[itemIndex].category,
    dietary: dietary !== undefined ? (Array.isArray(dietary) ? dietary : []) : menu[itemIndex].dietary,
    image: image !== undefined ? image : menu[itemIndex].image,
    featured: featured !== undefined ? !!featured : menu[itemIndex].featured
  };

  menu[itemIndex] = updatedItem;
  const success = writeMenuFile(menu);

  if (success) {
    res.json({ success: true, message: 'Menu item updated successfully.', data: updatedItem });
  } else {
    res.status(500).json({ success: false, error: 'Failed to write to menu database.' });
  }
};

// DELETE /api/menu/:id (Admin Protected)
exports.deleteMenuItem = (req, res) => {
  const { id } = req.params;

  const menu = readMenuFile();
  const itemIndex = menu.findIndex((item) => item.id === id);

  if (itemIndex === -1) {
    return res.status(404).json({ success: false, error: `Menu item with id ${id} not found.` });
  }

  menu.splice(itemIndex, 1);
  const success = writeMenuFile(menu);

  if (success) {
    res.json({ success: true, message: 'Menu item deleted successfully.' });
  } else {
    res.status(500).json({ success: false, error: 'Failed to write to menu database.' });
  }
};
