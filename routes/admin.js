const express = require('express');
const mongoose = require('mongoose');
const Furniture = require('../models/Furniture');

const router = express.Router();

const getFurnitureFormData = (body) => ({
  name: String(body.name || '').trim(),
  description: String(body.description || '').trim(),
  price: String(body.price || '').trim(),
  category: String(body.category || '').trim(),
  image: String(body.image || '').trim(),
});

const validateFurniture = (formData) => {
  if (
    !formData.name ||
    !formData.description ||
    !formData.price ||
    !formData.category ||
    !formData.image
  ) {
    return 'All fields are required.';
  }

  const price = Number(formData.price);

  if (!Number.isFinite(price) || price < 0) {
    return 'Price must be a valid non-negative number.';
  }

  return null;
};

router.get('/', async (req, res) => {
  try {
    const [total, available, reserved] = await Promise.all([
      Furniture.countDocuments(),
      Furniture.countDocuments({ isReserved: false }),
      Furniture.countDocuments({ isReserved: true }),
    ]);

    res.render('admin/dashboard', {
      stats: { total, available, reserved },
    });
  } catch (error) {
    console.error(`Admin dashboard error: ${error.message}`);
    res.status(500).send('The admin dashboard could not be loaded.');
  }
});

router.get('/furnitures', async (req, res) => {
  try {
    const furnitures = await Furniture.find().sort({ createdAt: -1 });
    res.render('admin/furnitures', { furnitures });
  } catch (error) {
    console.error(`Admin furniture list error: ${error.message}`);
    res.status(500).send('Furniture records could not be loaded.');
  }
});

router.get('/furnitures/new', (req, res) => {
  res.render('admin/new-furniture', {
    error: null,
    formData: {
      name: '',
      description: '',
      price: '',
      category: '',
      image: '',
    },
  });
});

router.post('/furnitures', async (req, res) => {
  const formData = getFurnitureFormData(req.body);
  const validationError = validateFurniture(formData);

  if (validationError) {
    return res.status(400).render('admin/new-furniture', {
      error: validationError,
      formData,
    });
  }

  try {
    await Furniture.create({
      ...formData,
      price: Number(formData.price),
    });

    res.redirect('/admin/furnitures');
  } catch (error) {
    console.error(`Admin furniture create error: ${error.message}`);
    res.status(500).render('admin/new-furniture', {
      error: 'Furniture could not be created. Please try again.',
      formData,
    });
  }
});

router.get('/furnitures/:id/edit', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.redirect('/admin/furnitures');
  }

  try {
    const furniture = await Furniture.findById(req.params.id);

    if (!furniture) {
      return res.redirect('/admin/furnitures');
    }

    res.render('admin/edit-furniture', {
      error: null,
      furniture,
      formData: {
        name: furniture.name,
        description: furniture.description,
        price: furniture.price,
        category: furniture.category,
        image: furniture.image,
      },
    });
  } catch (error) {
    console.error(`Admin furniture edit form error: ${error.message}`);
    res.redirect('/admin/furnitures');
  }
});

router.post('/furnitures/:id/update', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.redirect('/admin/furnitures');
  }

  const formData = getFurnitureFormData(req.body);
  const validationError = validateFurniture(formData);

  if (validationError) {
    return res.status(400).render('admin/edit-furniture', {
      error: validationError,
      furniture: { _id: req.params.id },
      formData,
    });
  }

  try {
    const furniture = await Furniture.findByIdAndUpdate(
      req.params.id,
      {
        ...formData,
        price: Number(formData.price),
      },
      {
        returnDocument: 'after',
        runValidators: true,
      }
    );

    if (!furniture) {
      return res.redirect('/admin/furnitures');
    }

    res.redirect('/admin/furnitures');
  } catch (error) {
    console.error(`Admin furniture update error: ${error.message}`);
    res.status(500).render('admin/edit-furniture', {
      error: 'Furniture could not be updated. Please try again.',
      furniture: { _id: req.params.id },
      formData,
    });
  }
});

router.post('/furnitures/:id/delete', async (req, res) => {
  if (mongoose.isValidObjectId(req.params.id)) {
    try {
      await Furniture.findByIdAndDelete(req.params.id);
    } catch (error) {
      console.error(`Admin furniture delete error: ${error.message}`);
    }
  }

  res.redirect('/admin/furnitures');
});

module.exports = router;
