import multer from "multer";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    if (!allowedTypes.has(file.mimetype)) {
      callback(new Error("Choose a JPEG, PNG, or WebP image."));
      return;
    }
    callback(null, true);
  }
});

export const receiveProductImage = (req, res, next) => {
  upload.single("productImage")(req, res, (error) => {
    if (!error) return next();

    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      req.flash("error_msg", "Product images must be 5 MB or smaller.");
      return res.redirect("/products");
    }
    if (error.message === "Choose a JPEG, PNG, or WebP image.") {
      req.flash("error_msg", error.message);
      return res.redirect("/products");
    }
    return next(error);
  });
};
