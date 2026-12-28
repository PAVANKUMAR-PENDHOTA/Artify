const router = require('express').Router();
const { protect, allowRoles } = require('../middleware/auth');
const { purchaseAsset, myPurchases, creatorEarnings } = require('../controllers/purchaseController');
router.post('/:assetId', protect, allowRoles('BUYER'), purchaseAsset);
router.get('/mine', protect, allowRoles('BUYER'), myPurchases);
router.get('/creator/earnings', protect, allowRoles('CREATOR'), creatorEarnings);
module.exports = router;
