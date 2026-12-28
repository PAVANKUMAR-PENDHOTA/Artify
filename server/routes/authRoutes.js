const router = require('express').Router();
const { register, login, me, listCreators } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, me);
router.get('/creators', listCreators);
module.exports = router;
