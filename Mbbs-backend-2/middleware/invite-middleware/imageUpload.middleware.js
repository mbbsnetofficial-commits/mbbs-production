"use strict";

const multer = require("multer");

// Use in-memory storage so buffers can be streamed straight to Cloudinary
const storage = multer.memoryStorage();

// Allowed image MIME types and extensions
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const fileFilter = (req, file, cb) => {
    if (file && ALLOWED_MIME_TYPES.includes(file.mimetype.toLowerCase())) {
        cb(null, true);
    } else {
        const error = new Error("Invalid file type. Only image files (JPEG, JPG, PNG, WEBP) are allowed.");
        error.code = "INVALID_FILE_TYPE";
        error.statusCode = 400;
        cb(error, false);
    }
};

const upload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5 MB maximum
    },
    fileFilter
});

/**
 * Middleware handling single profile photo upload
 * Supports field names: 'photo', 'image', 'file', 'avatar'
 */
const handleProfilePhotoUpload = (req, res, next) => {
    // Check multiple potential field names
    const uploadHandler = upload.fields([
        { name: "photo", maxCount: 1 },
        { name: "image", maxCount: 1 },
        { name: "file", maxCount: 1 },
        { name: "avatar", maxCount: 1 }
    ]);

    uploadHandler(req, res, (err) => {
        if (err) {
            if (err instanceof multer.MulterError) {
                if (err.code === "LIMIT_FILE_SIZE") {
                    return res.status(400).json({
                        success: false,
                        error: {
                            code: "FILE_TOO_LARGE",
                            message: "Image file size exceeds the 5MB limit."
                        }
                    });
                }
                return res.status(400).json({
                    success: false,
                    error: {
                        code: err.code || "UPLOAD_ERROR",
                        message: err.message
                    }
                });
            }

            return res.status(err.statusCode || 400).json({
                success: false,
                error: {
                    code: err.code || "INVALID_FILE",
                    message: err.message
                }
            });
        }

        // Attach single file to req.file for easy controller access
        if (req.files) {
            const foundFile = (
                (req.files.photo && req.files.photo[0]) ||
                (req.files.image && req.files.image[0]) ||
                (req.files.file && req.files.file[0]) ||
                (req.files.avatar && req.files.avatar[0])
            );
            if (foundFile) {
                req.file = foundFile;
            }
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                error: {
                    code: "MISSING_FILE",
                    message: "Please select an image file to upload (field name: 'photo', 'image', 'file', or 'avatar')."
                }
            });
        }

        next();
    });
};

// Document MIME types (images + PDF)
const ALLOWED_DOC_MIME_TYPES = [
    "image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"
];

const docFileFilter = (req, file, cb) => {
    if (file && ALLOWED_DOC_MIME_TYPES.includes(file.mimetype.toLowerCase())) {
        cb(null, true);
    } else {
        const error = new Error("Invalid file type. Only PDF documents and image files (JPEG, JPG, PNG, WEBP) are allowed.");
        error.code = "INVALID_FILE_TYPE";
        error.statusCode = 400;
        cb(error, false);
    }
};

const docUpload = multer({
    storage,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10 MB maximum for documents
    },
    fileFilter: docFileFilter
});

/**
 * Middleware handling document uploads (PDF or Images)
 * Supports field names: 'document', 'file', 'passport', 'tenthCertificate', 'twelfthMarksheet', 'neetScorecard'
 */
const handleDocumentUpload = (req, res, next) => {
    const uploadHandler = docUpload.fields([
        { name: "document", maxCount: 1 },
        { name: "file", maxCount: 1 },
        { name: "passport", maxCount: 1 },
        { name: "tenthCertificate", maxCount: 1 },
        { name: "twelfthMarksheet", maxCount: 1 },
        { name: "neetScorecard", maxCount: 1 }
    ]);

    uploadHandler(req, res, (err) => {
        if (err) {
            if (err instanceof multer.MulterError) {
                if (err.code === "LIMIT_FILE_SIZE") {
                    return res.status(400).json({
                        success: false,
                        error: {
                            code: "FILE_TOO_LARGE",
                            message: "Document file size exceeds the 10MB limit."
                        }
                    });
                }
                return res.status(400).json({
                    success: false,
                    error: {
                        code: err.code || "UPLOAD_ERROR",
                        message: err.message
                    }
                });
            }

            return res.status(err.statusCode || 400).json({
                success: false,
                error: {
                    code: err.code || "INVALID_FILE",
                    message: err.message
                }
            });
        }

        if (req.files) {
            const foundFile = (
                (req.files.document && req.files.document[0]) ||
                (req.files.file && req.files.file[0]) ||
                (req.files.passport && req.files.passport[0]) ||
                (req.files.tenthCertificate && req.files.tenthCertificate[0]) ||
                (req.files.twelfthMarksheet && req.files.twelfthMarksheet[0]) ||
                (req.files.neetScorecard && req.files.neetScorecard[0])
            );
            if (foundFile) {
                req.file = foundFile;
            }
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                error: {
                    code: "MISSING_FILE",
                    message: "Please select a document file to upload (PDF, JPEG, or PNG)."
                }
            });
        }

        next();
    });
};

module.exports = {
    handleProfilePhotoUpload,
    handleDocumentUpload
};
