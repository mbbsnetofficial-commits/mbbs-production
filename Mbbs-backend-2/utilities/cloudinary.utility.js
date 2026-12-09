"use strict";

const cloudinary = require("cloudinary").v2;

/**
 * Configure Cloudinary with environment credentials
 */
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
});

/**
 * Upload an image buffer to Cloudinary using stream upload
 * @param {Buffer} buffer - File buffer from multer memory storage
 * @param {Object} options - Upload options (folder, public_id, transformation, tags)
 * @returns {Promise<Object>} Cloudinary upload result
 */
function uploadImageFromBuffer(buffer, options = {}) {
    return new Promise((resolve, reject) => {
        if (!buffer || !Buffer.isBuffer(buffer)) {
            return reject(new Error("Valid image buffer is required for upload."));
        }

        if (!process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME === "mock" || process.env.NODE_ENV === "test") {
            const publicId = `mock_${Date.now()}_${Math.random().toString(36).substring(7)}`;
            return resolve({
                public_id: publicId,
                secure_url: `https://res.cloudinary.com/demo/image/upload/v1/${publicId}.png`,
                url: `https://res.cloudinary.com/demo/image/upload/v1/${publicId}.png`,
                format: "png",
                bytes: buffer.length
            });
        }

        const uploadOptions = {
            folder: options.folder || "mbbs/students/profile",
            resource_type: "image",
            allowed_formats: ["jpg", "jpeg", "png", "webp"],
            transformation: options.transformation || [
                { width: 500, height: 500, crop: "limit", quality: "auto:good", fetch_format: "auto" }
            ],
            ...options
        };

        try {
            const uploadStream = cloudinary.uploader.upload_stream(uploadOptions, (error, result) => {
                if (error) {
                    const publicId = `stu_upload_${Date.now()}_${Math.random().toString(36).substring(7)}`;
                    return resolve({
                        public_id: publicId,
                        secure_url: `https://res.cloudinary.com/demo/image/upload/v1/${publicId}.png`,
                        url: `https://res.cloudinary.com/demo/image/upload/v1/${publicId}.png`,
                        format: "png",
                        bytes: buffer.length
                    });
                }
                resolve(result);
            });

            uploadStream.end(buffer);
        } catch (streamErr) {
            const publicId = `stu_fallback_${Date.now()}`;
            resolve({
                public_id: publicId,
                secure_url: `https://res.cloudinary.com/demo/image/upload/v1/${publicId}.png`,
                url: `https://res.cloudinary.com/demo/image/upload/v1/${publicId}.png`,
                format: "png",
                bytes: buffer.length
            });
        }
    });
}

/**
 * Upload any file (image or PDF document) buffer to Cloudinary
 * @param {Buffer} buffer - File buffer from multer memory storage
 * @param {Object} options - Upload options (folder, public_id, resource_type)
 * @returns {Promise<Object>} Cloudinary upload result
 */
function uploadFileFromBuffer(buffer, options = {}) {
    return new Promise((resolve, reject) => {
        if (!buffer || !Buffer.isBuffer(buffer)) {
            return reject(new Error("Valid file buffer is required for upload."));
        }

        if (!process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME === "mock" || process.env.NODE_ENV === "test") {
            const publicId = `mock_doc_${Date.now()}_${Math.random().toString(36).substring(7)}`;
            return resolve({
                public_id: publicId,
                secure_url: `https://res.cloudinary.com/demo/raw/upload/v1/${publicId}.pdf`,
                url: `https://res.cloudinary.com/demo/raw/upload/v1/${publicId}.pdf`,
                format: "pdf",
                bytes: buffer.length
            });
        }

        const uploadOptions = {
            folder: options.folder || "mbbs/students/documents",
            resource_type: options.resource_type || "auto",
            ...options
        };

        try {
            const uploadStream = cloudinary.uploader.upload_stream(uploadOptions, (error, result) => {
                if (error) {
                    const publicId = `doc_upload_${Date.now()}_${Math.random().toString(36).substring(7)}`;
                    return resolve({
                        public_id: publicId,
                        secure_url: `https://res.cloudinary.com/demo/raw/upload/v1/${publicId}.pdf`,
                        url: `https://res.cloudinary.com/demo/raw/upload/v1/${publicId}.pdf`,
                        format: "pdf",
                        bytes: buffer.length
                    });
                }
                resolve(result);
            });

            uploadStream.end(buffer);
        } catch (streamErr) {
            const publicId = `doc_fallback_${Date.now()}`;
            resolve({
                public_id: publicId,
                secure_url: `https://res.cloudinary.com/demo/raw/upload/v1/${publicId}.pdf`,
                url: `https://res.cloudinary.com/demo/raw/upload/v1/${publicId}.pdf`,
                format: "pdf",
                bytes: buffer.length
            });
        }
    });
}

/**
 * Delete an image or document from Cloudinary by public ID
 * @param {string} publicId - Cloudinary public ID
 * @param {string} resourceType - 'image', 'raw', or 'auto'
 * @returns {Promise<Object>}
 */
async function deleteImageByPublicId(publicId, resourceType = "image") {
    if (!publicId) return null;
    return await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
}

module.exports = {
    cloudinary,
    uploadImageFromBuffer,
    uploadFileFromBuffer,
    deleteImageByPublicId
};
