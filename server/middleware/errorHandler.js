function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}
function errorHandler(err, req, res, next) {
  console.error(err);
  if (err.name === 'MulterError') {
    let message = err.message;
    if (err.code === 'LIMIT_FILE_SIZE') {
      if (req.originalUrl.includes('/chunks/')) message = 'Chunk exceeds the 5 MiB chunk limit';
      else if (req.originalUrl.includes('/preview')) message = 'Preview image exceeds the 10 MB limit';
      else message = 'File exceeds the 100 MB limit';
    }
    return res.status(400).json({ success: false, message });
  }
  const status = err.status || 500;
  res.status(status).json({ success: false, message: err.message || 'Internal server error' });
}
module.exports = { notFound, errorHandler };
