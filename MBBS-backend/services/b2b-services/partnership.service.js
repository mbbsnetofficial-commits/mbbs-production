"use strict";

const crypto = require("crypto");
const mongoose = require("mongoose");
const { cseConnection } = require("../../config/database");
const { Agency } = require("../../model/b2b-models/Agency");
const {
    AgencyUniversityPartnership,
    PARTNERSHIP_STATUS,
    PARTNERSHIP_VERIFICATION_STATUS,
    PARTNERSHIP_TYPE
} = require("../../model/b2b-models/AgencyUniversityPartnership");

class PartnershipService {
    /**
     * Resolve university details from CSE.universities collection
     */
    async resolveUniversity(universityIdentifier) {
        if (!universityIdentifier) {
            throw { statusCode: 400, message: "university_id is required." };
        }

        const univCollection = cseConnection.collection("universities");
        let query = {};

        if (mongoose.Types.ObjectId.isValid(universityIdentifier)) {
            query = {
                $or: [
                    { _id: new mongoose.Types.ObjectId(universityIdentifier) },
                    { _id: universityIdentifier },
                    { slug: universityIdentifier }
                ]
            };
        } else {
            query = {
                $or: [
                    { _id: universityIdentifier },
                    { slug: universityIdentifier }
                ]
            };
        }

        const university = await univCollection.findOne(query);
        if (!university) {
            throw { statusCode: 404, message: `University not found with ID or slug '${universityIdentifier}'.` };
        }

        let countryName = "International";
        if (university.country_id) {
            const countryDoc = await cseConnection.collection("countries").findOne({
                $or: [
                    { _id: university.country_id },
                    { _id: String(university.country_id) }
                ]
            });
            if (countryDoc && countryDoc.name) {
                countryName = countryDoc.name;
            }
        } else if (university.locations && university.locations.length > 0) {
            const loc = university.locations[0];
            countryName = loc.state || loc.city || "International";
        }

        return {
            university_id: String(university._id),
            university_name: university.name || university.title || "University",
            university_slug: university.slug || "",
            country: countryName
        };
    }

    /**
     * Register a new university partnership for an agency
     */
    async registerPartnership(agencyId, partnershipData) {
        if (!agencyId) {
            throw { statusCode: 400, message: "Agency ID is required." };
        }

        // 1. Verify agency exists and is active
        const agency = await Agency.findOne({ agency_id: agencyId });
        if (!agency) {
            throw { statusCode: 404, message: "Agency not found." };
        }
        if (agency.status === "suspended") {
            throw { statusCode: 403, message: "Agency is suspended and cannot register partnerships." };
        }

        // 2. Validate dates
        const startDate = new Date(partnershipData.validity_start_date);
        const endDate = new Date(partnershipData.validity_end_date);

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            throw { statusCode: 400, message: "Valid validity_start_date and validity_end_date are required." };
        }
        if (endDate <= startDate) {
            throw { statusCode: 400, message: "validity_end_date must be strictly after validity_start_date." };
        }

        // 3. Resolve University from CSE.universities
        const university = await this.resolveUniversity(partnershipData.university_id);

        // 4. Check for duplicate registration by same agency for this university
        const existing = await AgencyUniversityPartnership.findOne({
            agency_id: agencyId,
            university_id: university.university_id
        });
        if (existing) {
            throw {
                statusCode: 409,
                message: `Agency has already registered a partnership for ${university.university_name} (Partnership ID: ${existing.partnership_id}).`
            };
        }

        // 5. Generate unique partnership ID
        const partnershipId = `PRT_${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

        // 6. Build document
        const newPartnership = new AgencyUniversityPartnership({
            partnership_id: partnershipId,
            agency_id: agencyId,
            university_id: university.university_id,
            university_name: university.university_name,
            university_slug: university.university_slug,
            country: university.country,
            campus: (partnershipData.campus || "Main Campus").trim(),
            course_id: partnershipData.course_id || null,
            course_name: partnershipData.course_name || "MBBS / General Medicine (MD)",
            degree_type: partnershipData.degree_type || "MBBS",
            partnership_type: partnershipData.partnership_type || PARTNERSHIP_TYPE.AUTHORIZED_PARTNER,
            verification_status: PARTNERSHIP_VERIFICATION_STATUS.PENDING_VERIFICATION,
            status: PARTNERSHIP_STATUS.ACTIVE,
            validity_start_date: startDate,
            validity_end_date: endDate,
            supported_intakes: Array.isArray(partnershipData.supported_intakes) && partnershipData.supported_intakes.length > 0
                ? partnershipData.supported_intakes
                : ["September 2026"],
            application_availability: {
                is_available: partnershipData.application_availability?.is_available !== false,
                turnaround_days: Number(partnershipData.application_availability?.turnaround_days) || 7,
                processing_fee_usd: Number(partnershipData.application_availability?.processing_fee_usd) || 0,
                service_notes: (partnershipData.application_availability?.service_notes || "").trim()
            },
            proof_documents: []
        });

        await newPartnership.save();
        return newPartnership.toObject();
    }

    /**
     * List all partnerships for an agency with dynamic validity evaluation
     */
    async getAgencyPartnerships(agencyId, filters = {}) {
        const query = { agency_id: agencyId };

        if (filters.status) {
            query.status = filters.status;
        }
        if (filters.verification_status) {
            query.verification_status = filters.verification_status;
        }

        const partnerships = await AgencyUniversityPartnership.find(query).sort({ created_at: -1 });

        return partnerships.map(p => {
            const obj = p.toObject();
            obj.validity_check = p.checkValidity();
            return obj;
        });
    }

    /**
     * Get single partnership details with access control
     */
    async getPartnershipById(partnershipId, agencyId = null, isAdmin = false) {
        const query = { partnership_id: partnershipId };
        if (!isAdmin && agencyId) {
            query.agency_id = agencyId;
        }

        const partnership = await AgencyUniversityPartnership.findOne(query);
        if (!partnership) {
            throw { statusCode: 404, message: "Partnership not found." };
        }

        const obj = partnership.toObject();
        obj.validity_check = partnership.checkValidity();
        return obj;
    }

    /**
     * Update operational fields of a partnership
     */
    async updatePartnership(partnershipId, agencyId, updateData) {
        const partnership = await AgencyUniversityPartnership.findOne({
            partnership_id: partnershipId,
            agency_id: agencyId
        });

        if (!partnership) {
            throw { statusCode: 404, message: "Partnership not found." };
        }

        if (updateData.campus !== undefined) {
            partnership.campus = String(updateData.campus).trim();
        }
        if (updateData.course_name !== undefined) {
            partnership.course_name = String(updateData.course_name).trim();
        }
        if (Array.isArray(updateData.supported_intakes)) {
            partnership.supported_intakes = updateData.supported_intakes.map(s => String(s).trim()).filter(Boolean);
        }
        if (updateData.application_availability) {
            const avail = updateData.application_availability;
            if (avail.is_available !== undefined) {
                partnership.application_availability.is_available = Boolean(avail.is_available);
            }
            if (avail.turnaround_days !== undefined) {
                partnership.application_availability.turnaround_days = Number(avail.turnaround_days) || 7;
            }
            if (avail.processing_fee_usd !== undefined) {
                partnership.application_availability.processing_fee_usd = Number(avail.processing_fee_usd) || 0;
            }
            if (avail.service_notes !== undefined) {
                partnership.application_availability.service_notes = String(avail.service_notes).trim();
            }
        }

        await partnership.save();
        const obj = partnership.toObject();
        obj.validity_check = partnership.checkValidity();
        return obj;
    }

    /**
     * Upload representation proof document
     */
    async uploadProofDocument(partnershipId, agencyId, documentData) {
        const partnership = await AgencyUniversityPartnership.findOne({
            partnership_id: partnershipId,
            agency_id: agencyId
        });

        if (!partnership) {
            throw { statusCode: 404, message: "Partnership not found." };
        }

        if (!documentData.title || !documentData.file_url) {
            throw { statusCode: 400, message: "Document title and file_url are required." };
        }

        const newDoc = {
            title: documentData.title.trim(),
            document_type: documentData.document_type || "AUTHORIZATION_LETTER",
            file_url: documentData.file_url.trim(),
            file_name: documentData.file_name ? documentData.file_name.trim() : "",
            uploaded_at: new Date()
        };

        partnership.proof_documents.push(newDoc);
        await partnership.save();

        return partnership.proof_documents;
    }

    /**
     * Admin: List all pending partnership claims
     */
    async listPendingPartnerships() {
        const pending = await AgencyUniversityPartnership.find({
            verification_status: PARTNERSHIP_VERIFICATION_STATUS.PENDING_VERIFICATION
        }).sort({ created_at: 1 });

        return pending.map(p => {
            const obj = p.toObject();
            obj.validity_check = p.checkValidity();
            return obj;
        });
    }

    /**
     * Admin: Approve & verify partnership
     */
    async verifyPartnership(partnershipId, adminUser) {
        const partnership = await AgencyUniversityPartnership.findOne({ partnership_id: partnershipId });
        if (!partnership) {
            throw { statusCode: 404, message: "Partnership not found." };
        }

        partnership.verification_status = PARTNERSHIP_VERIFICATION_STATUS.VERIFIED;
        partnership.status = PARTNERSHIP_STATUS.ACTIVE;
        partnership.verified_by = adminUser.username || adminUser.id || "platform_admin";
        partnership.verified_at = new Date();
        partnership.rejection_reason = null;

        await partnership.save();
        const obj = partnership.toObject();
        obj.validity_check = partnership.checkValidity();
        return obj;
    }

    /**
     * Admin: Reject fraudulent or unverified partnership
     */
    async rejectPartnership(partnershipId, adminUser, reason) {
        if (!reason || !reason.trim()) {
            throw { statusCode: 400, message: "Rejection reason is required." };
        }

        const partnership = await AgencyUniversityPartnership.findOne({ partnership_id: partnershipId });
        if (!partnership) {
            throw { statusCode: 404, message: "Partnership not found." };
        }

        partnership.verification_status = PARTNERSHIP_VERIFICATION_STATUS.REJECTED;
        partnership.rejection_reason = reason.trim();
        partnership.verified_by = adminUser.username || adminUser.id || "platform_admin";
        partnership.verified_at = new Date();

        await partnership.save();
        const obj = partnership.toObject();
        obj.validity_check = partnership.checkValidity();
        return obj;
    }

    /**
     * Admin: Suspend active partnership
     */
    async suspendPartnership(partnershipId, adminUser, reason) {
        if (!reason || !reason.trim()) {
            throw { statusCode: 400, message: "Suspension reason is required." };
        }

        const partnership = await AgencyUniversityPartnership.findOne({ partnership_id: partnershipId });
        if (!partnership) {
            throw { statusCode: 404, message: "Partnership not found." };
        }

        partnership.verification_status = PARTNERSHIP_VERIFICATION_STATUS.SUSPENDED;
        partnership.status = PARTNERSHIP_STATUS.SUSPENDED;
        partnership.suspension_reason = reason.trim();

        await partnership.save();
        const obj = partnership.toObject();
        obj.validity_check = partnership.checkValidity();
        return obj;
    }

    /**
     * Auto-expiry handler: Marks verified partnerships with passed end dates as expired
     */
    async expireOutdatedPartnerships() {
        const now = new Date();
        const result = await AgencyUniversityPartnership.updateMany(
            {
                verification_status: PARTNERSHIP_VERIFICATION_STATUS.VERIFIED,
                validity_end_date: { $lt: now }
            },
            {
                $set: { verification_status: PARTNERSHIP_VERIFICATION_STATUS.EXPIRED }
            }
        );
        return result.modifiedCount;
    }

    /**
     * MODULE 3: UNIVERSITY PARTNER DISCOVERY
     * Allows Agency A to search for eligible verified Agency B partners.
     * Enforces that only active, verified agencies with active, verified, non-expired partnerships
     * appear. Excludes the requesting agency itself. Excludes confidential agency info and documents.
     */
    async discoverPartners(requestingAgencyId, filters = {}) {
        const now = new Date();

        const andConditions = [
            { verification_status: PARTNERSHIP_VERIFICATION_STATUS.VERIFIED },
            { status: PARTNERSHIP_STATUS.ACTIVE },
            { validity_start_date: { $lte: now } },
            { validity_end_date: { $gte: now } }
        ];

        // Exclude requesting agency itself (Agency A cannot partner with itself)
        if (requestingAgencyId) {
            andConditions.push({ agency_id: { $ne: requestingAgencyId } });
        }

        // Application availability filter (default: true)
        if (filters.available_only !== false && filters.available_only !== "false") {
            andConditions.push({ "application_availability.is_available": true });
        }

        // University filter (ID, name regex, or slug)
        if (filters.university) {
            const uRegex = new RegExp(String(filters.university).trim(), "i");
            andConditions.push({
                $or: [
                    { university_id: String(filters.university).trim() },
                    { university_name: uRegex },
                    { university_slug: uRegex }
                ]
            });
        }

        // Country filter
        if (filters.country) {
            andConditions.push({ country: new RegExp(String(filters.country).trim(), "i") });
        }

        // Campus filter
        if (filters.campus) {
            andConditions.push({ campus: new RegExp(String(filters.campus).trim(), "i") });
        }

        // Programme / Course filter
        if (filters.programme || filters.course) {
            const pRegex = new RegExp(String(filters.programme || filters.course).trim(), "i");
            andConditions.push({
                $or: [
                    { course_name: pRegex },
                    { degree_type: pRegex }
                ]
            });
        }

        // Intake filter
        if (filters.intake) {
            const iRegex = new RegExp(String(filters.intake).trim(), "i");
            andConditions.push({ supported_intakes: { $elemMatch: { $regex: iRegex } } });
        }

        // Pagination
        const page = Math.max(1, parseInt(filters.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(filters.limit, 10) || 20));
        const skip = (page - 1) * limit;

        const pipeline = [
            { $match: { $and: andConditions } },
            {
                $lookup: {
                    from: "agencies",
                    localField: "agency_id",
                    foreignField: "agency_id",
                    as: "agency"
                }
            },
            { $unwind: "$agency" },
            {
                $match: {
                    "agency.verification_status": "verified",
                    "agency.status": "active"
                }
            },
            {
                $facet: {
                    metadata: [{ $count: "total" }],
                    data: [
                        { $sort: { "application_availability.turnaround_days": 1, created_at: -1 } },
                        { $skip: skip },
                        { $limit: limit },
                        {
                            $project: {
                                _id: 0,
                                partnership_id: 1,
                                agency: {
                                    agency_id: "$agency.agency_id",
                                    brand_name: "$agency.brand_name",
                                    country: "$agency.country",
                                    city: "$agency.city",
                                    verification_status: "$agency.verification_status"
                                },
                                university: {
                                    university_id: "$university_id",
                                    university_name: "$university_name",
                                    university_slug: "$university_slug",
                                    country: "$country",
                                    campus: "$campus",
                                    course_name: "$course_name",
                                    degree_type: "$degree_type"
                                },
                                partnership_type: 1,
                                supported_intakes: 1,
                                application_availability: {
                                    is_available: "$application_availability.is_available",
                                    turnaround_days: "$application_availability.turnaround_days",
                                    processing_fee_usd: "$application_availability.processing_fee_usd",
                                    service_notes: "$application_availability.service_notes"
                                },
                                validity: {
                                    start_date: "$validity_start_date",
                                    end_date: "$validity_end_date"
                                }
                            }
                        }
                    ]
                }
            }
        ];

        const [result] = await AgencyUniversityPartnership.aggregate(pipeline);
        const total = result && result.metadata && result.metadata[0] ? result.metadata[0].total : 0;
        const partners = result && result.data ? result.data : [];

        return {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit) || 1,
            partners
        };
    }
}

module.exports = new PartnershipService();

