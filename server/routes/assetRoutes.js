const router = require('express').Router();
const { protect, allowRoles } = require('../middleware/auth');
const { upload, previewUpload, chunkUpload, loadChunkUploadSession } = require('../middleware/upload');
const { createAsset, listAssets, getAsset, myAssets, deleteAsset, uploadPreview, getAssetPreview } = require('../controllers/assetController');
const { initChunkedUpload, saveChunk, completeChunkedUpload, abortChunkedUpload } = require('../controllers/chunkUploadController');

router.get('/', listAssets);
router.post('/chunks/init', protect, allowRoles('CREATOR'), initChunkedUpload);
// router.post('/chunks/:uploadId/:index', protect, allowRoles('CREATOR'), loadChunkUploadSession, chunkUpload.single('chunk'), saveChunk);
// router.post('/chunks/:uploadId/complete', protect, allowRoles('CREATOR'), completeChunkedUpload);
// ```javascript
// Complete upload — register BEFORE the generic chunk route
router.post(
  '/chunks/:uploadId/complete',
  protect,
  allowRoles('CREATOR'),
  completeChunkedUpload
);

// Upload an individual numbered chunk
router.post(
  '/chunks/:uploadId/:index',
  protect,
  allowRoles('CREATOR'),
  loadChunkUploadSession,
  chunkUpload.single('chunk'),
  saveChunk
);
router.delete('/chunks/:uploadId', protect, allowRoles('CREATOR'), abortChunkedUpload);
router.get('/mine', protect, allowRoles('CREATOR'), myAssets);
router.post('/', protect, allowRoles('CREATOR'), upload.single('file'), createAsset);
router.post('/:id/preview', protect, allowRoles('CREATOR'), previewUpload.single('preview'), uploadPreview);
router.get('/:id/preview', getAssetPreview);
router.get('/:id', getAsset);
router.delete('/:id', protect, allowRoles('CREATOR'), deleteAsset);
module.exports = router;
