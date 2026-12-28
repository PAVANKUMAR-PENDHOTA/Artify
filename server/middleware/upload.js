const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const UploadSession = require('../models/UploadSession');

const uploadRoot = path.resolve(__dirname, '..', 'uploads');
const originalsDir = path.join(uploadRoot, 'originals');
const previewsDir = path.join(uploadRoot, 'previews');
const chunksRoot = path.join(uploadRoot, 'chunks');
for (const dir of [originalsDir, previewsDir, chunksRoot]) fs.mkdirSync(dir, { recursive: true });

const MAX_FILE_SIZE = 100 * 1024 * 1024;
const CHUNK_SIZE = 5 * 1024 * 1024;
const allowedExtensions = new Set(['.glb', '.fbx', '.png', '.jpg', '.jpeg', '.psd']);
const imageExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp']);

function uniqueFilename(file) {
  return `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${path.extname(file.originalname).toLowerCase()}`;
}

const originalStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, originalsDir),
  filename: (_req, file, cb) => cb(null, uniqueFilename(file))
});
const upload = multer({
  storage: originalStorage,
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.has(ext)) { const err = new Error('Unsupported file type. Allowed: .glb, .fbx, .png, .jpg, .jpeg, .psd'); err.status = 400; return cb(err); }
    cb(null, true);
  }
});

const previewStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, previewsDir),
  filename: (_req, file, cb) => cb(null, uniqueFilename(file))
});
const previewUpload = multer({
  storage: previewStorage,
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!imageExtensions.has(ext)) { const err = new Error('Preview must be a PNG, JPG, JPEG, or WEBP image (max 10 MB)'); err.status = 400; return cb(err); }
    cb(null, true);
  }
});

async function loadChunkUploadSession(req, res, next) {
  try {
    if (!/^[a-f0-9]{48}$/.test(req.params.uploadId || '')) {
      return res.status(400).json({ success: false, message: 'Invalid upload ID' });
    }
    const session = await UploadSession.findOne({
      uploadId: req.params.uploadId,
      creator: req.user._id,
      status: 'UPLOADING',
      expiresAt: { $gt: new Date() }
    });
    if (!session) return res.status(404).json({ success: false, message: 'Upload session not found, expired, or no longer writable' });
    const index = Number(req.params.index);
    if (!Number.isInteger(index) || index < 0 || index >= session.totalChunks) {
      return res.status(400).json({ success: false, message: `Chunk index must be between 0 and ${session.totalChunks - 1}` });
    }
    req.uploadSession = session;
    req.chunkIndex = index;
    next();
  } catch (err) { next(err); }
}

const chunkStorage = multer.diskStorage({
  destination: (req, _file, cb) => {
    if (!req.uploadSession) return cb(new Error('Upload session was not validated'));
    const dir = path.join(chunksRoot, req.uploadSession.uploadId);
    fs.mkdir(dir, { recursive: true }, err => cb(err, dir));
  },
  filename: (req, _file, cb) => cb(null, `${String(req.chunkIndex).padStart(2, '0')}.part`)
});
const chunkUpload = multer({
  storage: chunkStorage,
  // Allow one extra byte for Multer/Busboy's limit boundary.
  // The controller still validates the exact expected chunk size.
  limits: {
    fileSize: CHUNK_SIZE + 1,
    files: 1
  }
});

module.exports = {
  upload, previewUpload, chunkUpload, loadChunkUploadSession,
  previewsDir, originalsDir, chunksRoot, MAX_FILE_SIZE, CHUNK_SIZE, allowedExtensions
};
