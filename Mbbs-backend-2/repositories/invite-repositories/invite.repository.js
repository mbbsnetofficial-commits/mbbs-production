"use strict";

const mongoose = require("mongoose");
const Invite = require("../../models/invite-models/Invite");
const InviteHistory = require("../../models/invite-models/InviteHistory");
const OrganizationProfile = require("../../models/invite-models/OrganizationProfile");

// High performance in-memory cache for OrganizationProfiles (60s TTL)
const orgProfileCache = new Map();
const CACHE_TTL_MS = 60 * 1000;

function getCachedProfile(orgId) {
    const entry = orgProfileCache.get(String(orgId));
    if (entry && (Date.now() - entry.timestamp < CACHE_TTL_MS)) {
        return entry.data;
    }
    return null;
}

function setCachedProfile(orgId, data) {
    if (orgProfileCache.size > 1000) {
        const firstKey = orgProfileCache.keys().next().value;
        orgProfileCache.delete(firstKey);
    }
    orgProfileCache.set(String(orgId), { data, timestamp: Date.now() });
}

/**
 * Optimize image URLs for mobile rendering speed with fast CDN transformation
 */
function optimizeImageUrl(url, type = "logo") {
    if (!url || typeof url !== "string" || !url.trim()) {
        if (type === "logo") {
            return "https://images.unsplash.com/photo-1594824813586-7b24329245bb?w=250&auto=format&fit=crop&q=80";
        }
        return "https://images.unsplash.com/photo-1562774053-701939374585?w=1000&auto=format&fit=crop&q=80";
    }

    const trimmed = url.trim();

    // If Cloudinary URL, inject automatic format & quality parameters to reduce payload size by 90%
    if (trimmed.includes("cloudinary.com") && trimmed.includes("/upload/")) {
        const transform = type === "logo" ? "f_auto,q_auto,w_250,h_250,c_limit" : "f_auto,q_auto,w_1000,c_limit";
        if (!trimmed.includes("f_auto") && !trimmed.includes("q_auto")) {
            return trimmed.replace("/upload/", `/upload/${transform}/`);
        }
    }

    return trimmed;
}

class InviteRepository {
    /**
     * Clear profile cache for a specific organization or all
     */
    invalidateProfileCache(orgId = null) {
        if (orgId) {
            orgProfileCache.delete(String(orgId));
        } else {
            orgProfileCache.clear();
        }
    }

    /**
     * Builds standard student ownership query condition
     */
    _buildStudentCondition(studentId) {
        return {
            $or: [
                { studentId: String(studentId) },
                { student_id: String(studentId) }
            ]
        };
    }

    /**
     * Complete dual-level image, branding, and financial normalization for mobile & web
     */
    _enrichAndOptimizeInvite(item, orgProfile = null) {
        if (!item) return item;

        const rawOrgInfo = item.organizationInfo || {};
        const orgName = orgProfile?.name || rawOrgInfo.name || item.organizationName || "Medical University";

        const rawLogo = (orgProfile?.logo !== undefined && orgProfile?.logo !== null && orgProfile?.logo !== "")
            ? orgProfile.logo
            : (rawOrgInfo.logo || "");
        const optimizedLogo = optimizeImageUrl(rawLogo, "logo");

        const rawBanner = (orgProfile?.bannerImage !== undefined && orgProfile?.bannerImage !== null && orgProfile?.bannerImage !== "")
            ? orgProfile.bannerImage
            : (rawOrgInfo.banner || rawOrgInfo.coverImage || rawOrgInfo.bannerImage || "");
        const optimizedBanner = optimizeImageUrl(rawBanner, "banner");

        const country = orgProfile?.country || rawOrgInfo.country || "";
        const city = orgProfile?.city || rawOrgInfo.city || "";
        const website = orgProfile?.website || rawOrgInfo.website || "";
        const worldRanking = orgProfile?.worldRanking ?? rawOrgInfo.world_ranking ?? rawOrgInfo.worldRanking ?? null;
        const tuitionMin = orgProfile?.tuitionFeeMinUsd ?? rawOrgInfo.tuitionFeeMinUsd ?? rawOrgInfo.tuition_fee_per_year_usd ?? 0;
        const tuitionMax = orgProfile?.tuitionFeeMaxUsd ?? rawOrgInfo.tuitionFeeMaxUsd ?? null;
        const accreditations = (orgProfile?.accreditations && orgProfile.accreditations.length > 0)
            ? orgProfile.accreditations
            : (rawOrgInfo.accreditations || []);
        const scholarshipAmt = orgProfile?.scholarshipAmount !== undefined && orgProfile?.scholarshipAmount !== null
            ? orgProfile.scholarshipAmount
            : (rawOrgInfo.scholarshipAmount || item.financials?.scholarshipAmount || 0);
        const otherFeesAmt = orgProfile?.otherFees !== undefined && orgProfile?.otherFees !== null
            ? orgProfile.otherFees
            : (rawOrgInfo.otherFees || item.financials?.estimatedHostelAnnual || 0);

        const programName = rawOrgInfo.program_name || item.program_name || item.course || "Doctor of Medicine (MD / MBBS)";
        const intake = rawOrgInfo.intake || item.intake || "Fall 2026";

        // Enrich nested organizationInfo
        item.organizationInfo = {
            ...rawOrgInfo,
            name: orgName,
            country,
            city,
            logo: optimizedLogo,
            logoUrl: optimizedLogo,
            banner: optimizedBanner,
            bannerImage: optimizedBanner,
            coverImage: optimizedBanner,
            website,
            world_ranking: worldRanking,
            worldRanking,
            tuitionFeeMinUsd: tuitionMin,
            tuitionFeeMaxUsd: tuitionMax,
            tuition_fee_per_year_usd: tuitionMin,
            accreditations,
            scholarshipAmount: scholarshipAmt,
            otherFees: otherFeesAmt,
            program_name: programName,
            intake
        };

        // Flatten direct root-level bindings for instant mobile & web UI binding
        item.organizationName = orgName;
        item.universityName = orgName;
        item.logo = optimizedLogo;
        item.organizationLogo = optimizedLogo;
        item.banner = optimizedBanner;
        item.bannerImage = optimizedBanner;
        item.coverImage = optimizedBanner;
        item.program_name = programName;
        item.course = programName;
        item.intake = intake;
        item.country = country;
        item.city = city;
        item.tuition_fee_per_year_usd = tuitionMin;

        // Enrich financials
        if (!item.financials) {
            item.financials = {
                tuitionAnnual: tuitionMin,
                tuitionFeeMinUsd: tuitionMin,
                tuitionFeeMaxUsd: tuitionMax,
                currency: "USD",
                scholarshipPercentage: 0,
                scholarshipAmount: scholarshipAmt,
                netTuitionAnnual: Math.max(0, tuitionMin - scholarshipAmt),
                applicationFee: 0,
                estimatedHostelAnnual: otherFeesAmt,
                estimatedLivingAnnual: 0
            };
        } else {
            if (tuitionMin != null) {
                item.financials.tuitionFeeMinUsd = tuitionMin;
                if (!item.financials.tuitionAnnual || item.financials.tuitionAnnual === 0) {
                    item.financials.tuitionAnnual = tuitionMin;
                }
            }
            if (tuitionMax != null) {
                item.financials.tuitionFeeMaxUsd = tuitionMax;
            }
            item.financials.scholarshipAmount = scholarshipAmt;
            item.financials.netTuitionAnnual = Math.max(0, (item.financials.tuitionAnnual || tuitionMin || 0) - scholarshipAmt);
            item.financials.estimatedHostelAnnual = otherFeesAmt;
        }

        return item;
    }

    /**
     * Find paginated invites for a student with optional status filtering
     */
    async findByStudent(studentId, { status = null, page = 1, limit = 20 } = {}) {
        const query = {
            ...this._buildStudentCondition(studentId)
        };

        if (status) {
            query.status = String(status).toUpperCase();
        }

        const skip = (page - 1) * limit;

        const [items, total] = await Promise.all([
            Invite.find(query)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Invite.countDocuments(query)
        ]);

        try {
            const orgIds = [...new Set(items.map(i => i.organizationId).filter(Boolean).map(String))];
            if (orgIds.length > 0) {
                const profileMap = new Map();
                const missingOrgIds = [];

                for (const orgId of orgIds) {
                    const cached = getCachedProfile(orgId);
                    if (cached) {
                        profileMap.set(orgId, cached);
                    } else {
                        missingOrgIds.push(orgId);
                    }
                }

                if (missingOrgIds.length > 0) {
                    const validObjectIds = missingOrgIds.filter(id => mongoose.Types.ObjectId.isValid(id)).map(id => new mongoose.Types.ObjectId(id));
                    const matchIds = [...new Set([...missingOrgIds, ...validObjectIds])];

                    const orgProfiles = await OrganizationProfile.find({
                        organizationId: { $in: matchIds }
                    })
                    .select("organizationId name country city logo bannerImage website worldRanking tuitionFeeMinUsd tuitionFeeMaxUsd accreditations scholarshipAmount otherFees")
                    .lean();

                    for (const p of orgProfiles) {
                        const sOrgId = String(p.organizationId);
                        profileMap.set(sOrgId, p);
                        setCachedProfile(sOrgId, p);
                    }
                }

                for (const item of items) {
                    const orgProfile = profileMap.get(String(item.organizationId));
                    this._enrichAndOptimizeInvite(item, orgProfile);
                }
            } else {
                for (const item of items) {
                    this._enrichAndOptimizeInvite(item, null);
                }
            }
        } catch (overlayErr) {
            for (const item of items) {
                this._enrichAndOptimizeInvite(item, null);
            }
        }

        return { items, total };
    }

    /**
     * Find single invite strictly belonging to the student
     */
    async findByIdAndStudent(inviteId, studentId) {
        if (!mongoose.Types.ObjectId.isValid(inviteId)) {
            return null;
        }

        const query = {
            _id: new mongoose.Types.ObjectId(inviteId),
            ...this._buildStudentCondition(studentId)
        };

        const invite = await Invite.findOne(query).lean();
        if (!invite) return null;

        try {
            if (invite.organizationId) {
                const sOrgId = String(invite.organizationId);
                let orgProfile = getCachedProfile(sOrgId);
                if (!orgProfile) {
                    const validObjectIds = mongoose.Types.ObjectId.isValid(sOrgId) ? [new mongoose.Types.ObjectId(sOrgId)] : [];
                    orgProfile = await OrganizationProfile.findOne({
                        organizationId: { $in: [sOrgId, ...validObjectIds] }
                    })
                    .select("organizationId name country city logo bannerImage website worldRanking tuitionFeeMinUsd tuitionFeeMaxUsd accreditations scholarshipAmount otherFees")
                    .lean();

                    if (orgProfile) {
                        setCachedProfile(sOrgId, orgProfile);
                    }
                }

                this._enrichAndOptimizeInvite(invite, orgProfile);
            } else {
                this._enrichAndOptimizeInvite(invite, null);
            }
        } catch (overlayErr) {
            this._enrichAndOptimizeInvite(invite, null);
        }

        return invite;
    }

    /**
     * Update invite status and associated timestamp/audit fields
     */
    async updateInviteStatus(inviteId, studentId, newStatus, additionalFields = {}) {
        if (!mongoose.Types.ObjectId.isValid(inviteId)) {
            return null;
        }

        const query = {
            _id: new mongoose.Types.ObjectId(inviteId),
            ...this._buildStudentCondition(studentId)
        };

        const updatePayload = {
            $set: {
                status: newStatus,
                ...additionalFields
            }
        };

        return await Invite.findOneAndUpdate(query, updatePayload, {
            returnDocument: "after",
            runValidators: true
        }).lean();
    }

    /**
     * Count invites by status for a student summary
     */
    async countByStatusForStudent(studentId) {
        const studentCondition = this._buildStudentCondition(studentId);

        const results = await Invite.aggregate([
            { $match: studentCondition },
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 }
                }
            }
        ]);

        const summary = {
            total: 0,
            pending: 0,
            viewed: 0,
            accepted: 0,
            declined: 0,
            expired: 0,
            cancelled: 0
        };

        for (const item of results) {
            const key = (item._id || "").toLowerCase();
            if (Object.prototype.hasOwnProperty.call(summary, key)) {
                summary[key] = item.count;
            }
            summary.total += item.count;
        }

        return summary;
    }

    /**
     * Log history event
     */
    async createHistory(historyData) {
        return await InviteHistory.create(historyData);
    }

    /**
     * Retrieve history records for an invite
     */
    async getHistoryByInvite(inviteId, studentId) {
        if (!mongoose.Types.ObjectId.isValid(inviteId)) {
            return [];
        }

        const query = {
            inviteId: new mongoose.Types.ObjectId(inviteId),
            ...this._buildStudentCondition(studentId)
        };

        return await InviteHistory.find(query)
            .sort({ createdAt: -1 })
            .lean();
    }
}

module.exports = new InviteRepository();
