const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const Asset = require('../models/Asset');
const UploadSession = require('../models/UploadSession');
const { originalsDir, chunksRoot, CHUNK_SIZE, allowedExtensions, MAX_FILE_SIZE } = require('../middleware/upload');

exports.initChunkedUpload = async (req, res, next) => {
  try {
    const { title, description, price, category, royaltyPercent, originalName, fileSize } = req.body;
    const numericPrice = Number(price);
    const royalty = royaltyPercent === undefined || royaltyPercent === '' ? 85 : Number(royaltyPercent);
    const size = Number(fileSize);
    const safeName = path.basename(String(originalName || ''));
    const ext = path.extname(safeName).toLowerCase();

    if (!title || !description || price === undefined || !category || !safeName || fileSize === undefined) {
      return res.status(400).json({ success: false, message: 'title, description, price, category, originalName, and fileSize are required' });
    }
    if (!['3D Model', 'Digital Painting'].includes(category)) return res.status(400).json({ success: false, message: 'Invalid category' });
    if (!Number.isFinite(numericPrice) || numericPrice < 0 || !Number.isFinite(royalty) || royalty < 0 || royalty > 100) {
      return res.status(400).json({ success: false, message: 'Invalid price or royaltyPercent' });
    }
    if (!Number.isInteger(size) || size < 1 || size > MAX_FILE_SIZE) return res.status(400).json({ success: false, message: 'fileSize must be between 1 byte and 100 MB' });
    if (!allowedExtensions.has(ext)) return res.status(400).json({ success: false, message: 'Unsupported file extension' });

    const totalChunks = Math.ceil(size / CHUNK_SIZE);
    const uploadId = crypto.randomBytes(24).toString('hex');
    const session = await UploadSession.create({
      uploadId, creator: req.user._id, title: String(title).trim(), description: String(description).trim(),
      price: numericPrice, category, royaltyPercent: royalty, originalName: safeName,
      expectedFileSize: size, totalChunks, expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000)
    });
    await fsp.mkdir(path.join(chunksRoot, uploadId), { recursive: true });
    res.status(201).json({ success: true, message: 'Chunked upload initialized', uploadId, chunkSize: CHUNK_SIZE, totalChunks, expiresAt: session.expiresAt });
  } catch (err) { next(err); }
};

exports.saveChunk = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'Chunk file is required using multipart field name "chunk"' });
    const expectedChunkSize = req.chunkIndex < req.uploadSession.totalChunks - 1
      ? CHUNK_SIZE
      : req.uploadSession.expectedFileSize - CHUNK_SIZE * (req.uploadSession.totalChunks - 1);
    if (req.file.size !== expectedChunkSize) {
      await fsp.unlink(req.file.path).catch(() => {});
      return res.status(400).json({ success: false, message: `Chunk ${req.chunkIndex} must be exactly ${expectedChunkSize} bytes` });
    }
    res.json({ success: true, message: 'Chunk received', uploadId: req.uploadSession.uploadId, index: req.chunkIndex, size: req.file.size });
  } catch (err) { next(err); }
};

exports.completeChunkedUpload = async (req, res, next) => {
  let assembledPath;
  let lockedSession;
  try {
    const session = await UploadSession.findOne({ uploadId: req.params.uploadId, creator: req.user._id, expiresAt: { $gt: new Date() } });
    if (!session) return res.status(404).json({ success: false, message: 'Upload session not found or expired' });
    if (session.status === 'COMPLETED') return res.status(409).json({ success: false, message: 'This upload was already completed' });
    if (session.status !== 'UPLOADING') return res.status(409).json({ success: false, message: 'Upload is already being completed or was aborted' });

    const partsDir = path.join(chunksRoot, session.uploadId);
    let totalBytes = 0;
    for (let i = 0; i < session.totalChunks; i++) {
      const partPath = path.join(partsDir, `${String(i).padStart(2, '0')}.part`);
      let stat;
      try { stat = await fsp.stat(partPath); } catch { return res.status(400).json({ success: false, message: `Missing chunk ${i}` }); }
      const expected = i < session.totalChunks - 1 ? CHUNK_SIZE : session.expectedFileSize - CHUNK_SIZE * (session.totalChunks - 1);
      if (!stat.isFile() || stat.size !== expected) return res.status(400).json({ success: false, message: `Chunk ${i} is incomplete or has an invalid size` });
      totalBytes += stat.size;
    }
    if (totalBytes !== session.expectedFileSize) return res.status(400).json({ success: false, message: 'Uploaded chunks do not match the original file size' });

    lockedSession = await UploadSession.findOneAndUpdate(
      { _id: session._id, status: 'UPLOADING' }, { $set: { status: 'COMPLETING' } }, { new: true }
    );
    if (!lockedSession) return res.status(409).json({ success: false, message: 'Upload is already being completed' });

    const ext = path.extname(session.originalName).toLowerCase();
    assembledPath = path.join(originalsDir, `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`);
    await fsp.writeFile(assembledPath, Buffer.alloc(0), { flag: 'wx' });
    for (let i = 0; i < session.totalChunks; i++) {
      const partPath = path.join(partsDir, `${String(i).padStart(2, '0')}.part`);
      const data = await fsp.readFile(partPath);
      await fsp.appendFile(assembledPath, data);
    }
    const stat = await fsp.stat(assembledPath);
    if (stat.size !== session.expectedFileSize) throw new Error('Assembled file size mismatch');

    const asset = await Asset.create({
      title: session.title, description: session.description, price: session.price, creator: session.creator,
      filePath: path.relative(path.resolve(__dirname, '..'), assembledPath).replace(/\\/g, '/'),
      thumbnailPath: '', category: session.category, royaltyPercent: session.royaltyPercent,
      originalName: session.originalName, mimeType: ({ '.glb': 'model/gltf-binary', '.fbx': 'application/octet-stream', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.psd': 'image/vnd.adobe.photoshop' })[ext] || 'application/octet-stream', fileSize: stat.size
    });
    await UploadSession.updateOne({ _id: session._id, status: 'COMPLETING' }, { $set: { status: 'COMPLETED' } });
    await fsp.rm(partsDir, { recursive: true, force: true }).catch(() => {});
    const obj = asset.toObject(); delete obj.filePath;
    res.status(201).json({ success: true, message: 'Chunked asset uploaded successfully', asset: obj });
  } catch (err) {
    if (assembledPath) await fsp.unlink(assembledPath).catch(() => {});
    if (lockedSession) await UploadSession.updateOne({ _id: lockedSession._id, status: 'COMPLETING' }, { $set: { status: 'UPLOADING' } }).catch(() => {});
    next(err);
  }
};

exports.abortChunkedUpload = async (req, res, next) => {
  try {
    const session = await UploadSession.findOne({ uploadId: req.params.uploadId, creator: req.user._id });
    if (!session) return res.status(404).json({ success: false, message: 'Upload session not found' });
    if (session.status === 'COMPLETED') return res.status(409).json({ success: false, message: 'Completed uploads cannot be aborted' });
    session.status = 'ABORTED';
    await session.save();
    await fsp.rm(path.join(chunksRoot, session.uploadId), { recursive: true, force: true });
    res.json({ success: true, message: 'Upload aborted and temporary chunks removed' });
  } catch (err) { next(err); }
};
