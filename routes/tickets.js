const express = require('express');
const ticketController = require('../controllers/ticketController');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(auth);

router.post('/', requireRole('CUSTOMER'), ticketController.create);
router.get('/', ticketController.list);
router.patch('/:id', requireRole('AGENT'), ticketController.resolve);

module.exports = router;
