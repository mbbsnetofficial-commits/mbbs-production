"use strict";

const IsatPlatformTest = require("../../models/isat-models/IsatPlatformTest");

class IsatPlatformTestRepository {
    async findAllBuiltInTests({ testType = null, isActive = true } = {}) {
        const query = {};
        if (isActive !== null && isActive !== undefined) query.is_active = isActive;
        if (testType) query.test_type = testType;

        return await IsatPlatformTest.find(query).sort({ id: 1 }).lean();
    }

    async findTestById(testId) {
        if (!testId) return null;
        let test = null;
        if (typeof testId === "string" && testId.match(/^[0-9a-fA-F]{24}$/)) {
            test = await IsatPlatformTest.findById(testId).lean();
        }
        if (!test && !isNaN(Number(testId))) {
            test = await IsatPlatformTest.findOne({ id: Number(testId) }).lean();
        }
        return test;
    }

    async createPlatformTest(data) {
        return await IsatPlatformTest.create(data);
    }
}

module.exports = new IsatPlatformTestRepository();
