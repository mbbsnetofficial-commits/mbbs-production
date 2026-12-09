"use strict";

const express = require("express");
const knowledgeBaseController = require("../../controllers/knowledgeBase-controllers/knowledgeBase.controller");

const router = express.Router();

router.post("/chat", knowledgeBaseController.chat);
router.post("/", knowledgeBaseController.chat);
router.get("/search", knowledgeBaseController.search);
router.get("/stats", knowledgeBaseController.getStats);
router.post("/sync", knowledgeBaseController.sync);
router.get("/download/:fileId", knowledgeBaseController.downloadFile);
router.get("/export/:fileId", knowledgeBaseController.downloadFile);

module.exports = router;
