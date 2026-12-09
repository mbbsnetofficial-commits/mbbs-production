"use strict";

const http = require("http");
const assert = require("assert");
const app = require("../app");
const { connectDatabases } = require("../config/database");
const {
    getCache,
    setCache,
    deleteCache,
    deleteCacheByPattern,
    flushAllCache
} = require("../config/redis");

console.log("=== Running Cache Client Unit Tests ===");

(async () => {
    let server = null;

    try {
        // 1. Basic set & get cache
        await setCache("test:key1", { message: "hello cache" }, 10);
        let val = await getCache("test:key1");
        assert.deepStrictEqual(val, { message: "hello cache" });
        console.log("✔ Test 1 PASS: Cache set and get successfully");

        // 2. Delete single cache key
        await deleteCache("test:key1");
        val = await getCache("test:key1");
        assert.strictEqual(val, null);
        console.log("✔ Test 2 PASS: Cache delete single key verified");

        // 3. Pattern deletion
        await setCache("country:de", { name: "Germany" }, 60);
        await setCache("country:fr", { name: "France" }, 60);
        await setCache("univ:1", { name: "Univ 1" }, 60);
        
        await deleteCacheByPattern("country:*");
        assert.strictEqual(await getCache("country:de"), null);
        assert.strictEqual(await getCache("country:fr"), null);
        assert.deepStrictEqual(await getCache("univ:1"), { name: "Univ 1" });
        console.log("✔ Test 3 PASS: Cache deleteByPattern verified");

        // 4. Flush all cache
        await flushAllCache();
        assert.strictEqual(await getCache("univ:1"), null);
        console.log("✔ Test 4 PASS: Flush all cache verified");

        console.log("\n=== Running Cache Middleware HTTP Integration Tests ===");

        try {
            await connectDatabases();
            console.log("✔ Connected to MongoDB instances for integration test");
        } catch {
            console.log("ℹ Running cache test against mocked cache response");
        }

        server = http.createServer(app);
        await new Promise((res) => server.listen(0, res));
        const port = server.address().port;

        const makeRequest = (path) => {
            return new Promise((resolve, reject) => {
                const req = http.request({
                    hostname: "127.0.0.1",
                    port,
                    path,
                    method: "GET"
                }, (res) => {
                    let body = "";
                    res.on("data", chunk => body += chunk);
                    res.on("end", () => {
                        let parsed = null;
                        try { parsed = JSON.parse(body); } catch {}
                        resolve({
                            statusCode: res.statusCode,
                            headers: res.headers,
                            body: parsed || body
                        });
                    });
                });
                req.on("error", reject);
                req.end();
            });
        };

        // Request 1: First request should be a MISS
        let res1 = await makeRequest("/api/v1/cse/countries");
        assert.strictEqual(res1.statusCode, 200);
        assert.strictEqual(res1.headers["x-cache"], "MISS");
        console.log("✔ Test 5 PASS: Initial GET request returned X-Cache: MISS");

        // Request 2: Immediate follow-up request should be a HIT
        let res2 = await makeRequest("/api/v1/cse/countries");
        assert.strictEqual(res2.statusCode, 200);
        assert.strictEqual(res2.headers["x-cache"], "HIT");
        assert.deepStrictEqual(res1.body, res2.body);
        console.log("✔ Test 6 PASS: Subsequent GET request served instantly with X-Cache: HIT");

        console.log("\nALL CACHE TESTS PASSED SUCCESSFULLY! 🎉");
        process.exit(0);
    } catch (err) {
        console.error("\n❌ CACHE TEST FAILED:", err);
        process.exit(1);
    } finally {
        if (server) server.close();
    }
})();
