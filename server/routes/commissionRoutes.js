const router = require('express').Router();
const { protect, allowRoles } = require('../middleware/auth');
const { createCommission, myCommissions, updateCommissionStatus } = require('../controllers/commissionController');
router.post('/', protect, allowRoles('BUYER'), createCommission);
router.get('/mine', protect, myCommissions);
router.patch('/:id/status', protect, allowRoles('CREATOR'), updateCommissionStatus);
module.exports = router;
