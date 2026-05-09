const express = require('express');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const response = await fetch('http://127.0.0.1:5000/forecast');
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Flask API nije dostupan' });
  }
});

module.exports = router;