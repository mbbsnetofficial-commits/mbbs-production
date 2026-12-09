"use strict";

const GamsatPlatformTest = require("../../models/gamsat-models/GamsatPlatformTest");

class GamsatPlatformTestRepository {
    /**
     * Get all active platform tests
     */
    async findAllPlatformTests() {
        return await GamsatPlatformTest.find({ is_active: true }).lean();
    }

    /**
     * Find platform test by id
     */
    async findById(testId) {
        if (!testId) return null;
        let test = await GamsatPlatformTest.findOne({ id: String(testId), is_active: true }).lean();
        if (!test && String(testId).match(/^[0-9a-fA-F]{24}$/)) {
            test = await GamsatPlatformTest.findById(testId).lean();
        }
        return test;
    }
}

module.exports = new GamsatPlatformTestRepository();
