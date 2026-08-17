const express = require('express');
const mongoose = require('mongoose');
const Furniture = require('../models/Furniture');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/furnitures/:id/reserve', requireAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.redirect('/furnitures');
  }

  try {
    await Furniture.findOneAndUpdate(
      { _id: req.params.id, isReserved: false },
      {
        $set: {
          isReserved: true,
          reservedBy: req.session.userId,
        },
      },
      { returnDocument: 'after', runValidators: true }
    );
  } catch (error) {
    console.error(`Furniture reservation error: ${error.message}`);
  }

  res.redirect('/furnitures');
});

router.post(
  '/furnitures/:id/cancel-reservation',
  requireAuth,
  async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.redirect('/furnitures');
    }

    try {
      await Furniture.findOneAndUpdate(
        {
          _id: req.params.id,
          isReserved: true,
          reservedBy: req.session.userId,
        },
        {
          $set: {
            isReserved: false,
            reservedBy: null,
          },
        },
        { returnDocument: 'after', runValidators: true }
      );
    } catch (error) {
      console.error(`Furniture cancellation error: ${error.message}`);
    }

    res.redirect('/furnitures');
  }
);

router.get('/my-reservations', requireAuth, async (req, res) => {
  try {
    const furnitures = await Furniture.find({
      isReserved: true,
      reservedBy: req.session.userId,
    }).sort({ updatedAt: -1 });

    res.render('my-reservations', { furnitures });
  } catch (error) {
    console.error(`User reservations query error: ${error.message}`);
    res.status(500).render('my-reservations', { furnitures: [] });
  }
});

module.exports = router;
