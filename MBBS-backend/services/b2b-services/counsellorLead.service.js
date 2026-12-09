"use strict";

const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { AgencyMember, AGENCY_ROLES } = require("../../model/b2b-models/AgencyMember");
const { AgencyStudentLead, LEAD_STATUS } = require("../../model/b2b-models/AgencyStudentLead");
const { Agency } = require("../../model/b2b-models/Agency");

const sanitizeMember = (member) => {
    const obj = member.toObject ? member.toObject() : member;
    delete obj.password_hash;
    return obj;
};

class CounsellorLeadService {
    // ==========================================
    // 1. COUNSELLOR MANAGEMENT
    // ==========================================

    /**
     * Create a new counsellor within the agency
     */
    async createCounsellor(agencyId, { email, password, full_name, phone, designation }) {
        if (!email || !password || !full_name) {
            throw { statusCode: 400, message: "Email, password, and full name are required." };
        }

        if (password.length < 8) {
            throw { statusCode: 400, message: "Password must be at least 8 characters long." };
        }

        const normalizedEmail = String(email).toLowerCase().trim();

        // Check if email already used in this agency
        const existingMember = await AgencyMember.findOne({
            agency_id: agencyId,
            email: normalizedEmail
        });
        if (existingMember) {
            throw { statusCode: 409, message: "A team member with this email already exists in your agency." };
        }

        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        const counsellor = new AgencyMember({
            agency_id: agencyId,
            email: normalizedEmail,
            password_hash: passwordHash,
            full_name: full_name.trim(),
            phone: (phone || "").trim(),
            designation: (designation || "Education Counsellor").trim(),
            role: AGENCY_ROLES.COUNSELOR,
            permissions: ["STUDENT_READ", "STUDENT_WRITE", "APPLICATION_DRAFT"],
            is_active: true
        });

        await counsellor.save();
        return sanitizeMember(counsellor);
    }

    /**
     * List all counsellors in an agency with assigned lead counts
     */
    async listCounsellors(agencyId) {
        const counsellors = await AgencyMember.find({
            agency_id: agencyId,
            role: AGENCY_ROLES.COUNSELOR
        }).sort({ created_at: -1 });

        // Aggregate assigned lead counts
        const counsellorIds = counsellors.map(c => String(c._id));
        const leadCounts = await AgencyStudentLead.aggregate([
            {
                $match: {
                    agency_id: agencyId,
                    assigned_counsellor_id: { $in: counsellorIds }
                }
            },
            {
                $group: {
                    _id: "$assigned_counsellor_id",
                    total_leads: { $sum: 1 },
                    active_leads: {
                        $sum: {
                            $cond: [{ $ne: ["$lead_status", LEAD_STATUS.INACTIVE] }, 1, 0]
                        }
                    }
                }
            }
        ]);

        const countsMap = {};
        for (const item of leadCounts) {
            countsMap[item._id] = {
                total_leads: item.total_leads,
                active_leads: item.active_leads
            };
        }

        return counsellors.map(c => {
            const memberObj = sanitizeMember(c);
            const counts = countsMap[String(c._id)] || { total_leads: 0, active_leads: 0 };
            return {
                ...memberObj,
                workload: counts
            };
        });
    }

    /**
     * Toggle counsellor active status
     */
    async updateCounsellorStatus(agencyId, counsellorId, isActive) {
        const counsellor = await AgencyMember.findOne({
            _id: counsellorId,
            agency_id: agencyId,
            role: AGENCY_ROLES.COUNSELOR
        });

        if (!counsellor) {
            throw { statusCode: 404, message: "Counsellor not found in your agency." };
        }

        counsellor.is_active = Boolean(isActive);
        await counsellor.save();

        return sanitizeMember(counsellor);
    }

    /**
     * Reassign student leads from one counsellor to another
     */
    async reassignStudents(agencyId, { fromCounsellorId, toCounsellorId, leadIds }) {
        if (!toCounsellorId) {
            throw { statusCode: 400, message: "Destination counsellor (toCounsellorId) is required." };
        }

        // Verify target counsellor belongs to agency and is active
        const targetCounsellor = await AgencyMember.findOne({
            _id: toCounsellorId,
            agency_id: agencyId,
            role: AGENCY_ROLES.COUNSELOR,
            is_active: true
        });
        if (!targetCounsellor) {
            throw { statusCode: 404, message: "Destination counsellor not found or is inactive." };
        }

        const filter = { agency_id: agencyId };
        if (fromCounsellorId) {
            filter.assigned_counsellor_id = String(fromCounsellorId);
        }
        if (Array.isArray(leadIds) && leadIds.length > 0) {
            filter.lead_id = { $in: leadIds };
        }

        const updateResult = await AgencyStudentLead.updateMany(filter, {
            $set: { assigned_counsellor_id: String(targetCounsellor._id) }
        });

        return {
            reassigned_count: updateResult.modifiedCount,
            to_counsellor: {
                id: targetCounsellor._id,
                full_name: targetCounsellor.full_name,
                email: targetCounsellor.email
            }
        };
    }

    /**
     * Get counsellor performance and caseload breakdown
     */
    async getCounsellorPerformance(agencyId, counsellorId) {
        const counsellor = await AgencyMember.findOne({
            _id: counsellorId,
            agency_id: agencyId,
            role: AGENCY_ROLES.COUNSELOR
        });
        if (!counsellor) {
            throw { statusCode: 404, message: "Counsellor not found." };
        }

        const statusBreakdown = await AgencyStudentLead.aggregate([
            {
                $match: {
                    agency_id: agencyId,
                    assigned_counsellor_id: String(counsellor._id)
                }
            },
            {
                $group: {
                    _id: "$lead_status",
                    count: { $sum: 1 }
                }
            }
        ]);

        const metrics = {
            total_students: 0,
            new_leads: 0,
            in_counseling: 0,
            documents_pending: 0,
            shortlisted: 0,
            application_submitted: 0,
            admitted: 0
        };

        for (const item of statusBreakdown) {
            metrics.total_students += item.count;
            if (item._id === LEAD_STATUS.NEW_LEAD) metrics.new_leads = item.count;
            if (item._id === LEAD_STATUS.COUNSELING) metrics.in_counseling = item.count;
            if (item._id === LEAD_STATUS.DOCUMENTS_PENDING) metrics.documents_pending = item.count;
            if (item._id === LEAD_STATUS.SHORTLISTED) metrics.shortlisted = item.count;
            if (item._id === LEAD_STATUS.APPLICATION_SUBMITTED) metrics.application_submitted = item.count;
            if (item._id === LEAD_STATUS.ADMITTED) metrics.admitted = item.count;
        }

        return {
            counsellor: sanitizeMember(counsellor),
            performance: metrics
        };
    }

    // ==========================================
    // 2. STUDENT LEAD MANAGEMENT
    // ==========================================

    /**
     * Register a new student lead under an agency
     */
    async registerStudentLead(agencyId, leadData, authorMember) {
        const {
            first_name,
            last_name,
            email,
            phone,
            country_code,
            date_of_birth,
            gender,
            nationality,
            passport_number,
            academic_profile,
            target_preferences,
            assigned_counsellor_id
        } = leadData;

        if (!first_name || !last_name || !email || !phone) {
            throw { statusCode: 400, message: "First name, last name, email, and phone number are required." };
        }

        const normalizedEmail = String(email).toLowerCase().trim();

        // Check if student lead already registered by this agency
        const existingLead = await AgencyStudentLead.findOne({
            agency_id: agencyId,
            email: normalizedEmail
        });
        if (existingLead) {
            throw {
                statusCode: 409,
                message: `Student lead with email '${normalizedEmail}' already exists in your agency (Lead ID: ${existingLead.lead_id}).`
            };
        }

        // Determine assigned counsellor
        let targetCounsellorId = null;
        if (authorMember.role === AGENCY_ROLES.COUNSELOR) {
            targetCounsellorId = String(authorMember._id);
        } else if (assigned_counsellor_id) {
            const counsellor = await AgencyMember.findOne({
                _id: assigned_counsellor_id,
                agency_id: agencyId,
                role: AGENCY_ROLES.COUNSELOR,
                is_active: true
            });
            if (!counsellor) {
                throw { statusCode: 400, message: "Specified assigned counsellor not found or is inactive." };
            }
            targetCounsellorId = String(counsellor._id);
        }

        const leadId = `LED_${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

        const newLead = new AgencyStudentLead({
            lead_id: leadId,
            agency_id: agencyId,
            assigned_counsellor_id: targetCounsellorId,
            first_name: first_name.trim(),
            last_name: last_name.trim(),
            email: normalizedEmail,
            phone: phone.trim(),
            country_code: (country_code || "+91").trim(),
            date_of_birth: date_of_birth ? new Date(date_of_birth) : null,
            gender: gender || "male",
            nationality: (nationality || "Indian").trim(),
            passport_number: passport_number ? String(passport_number).trim().toUpperCase() : null,
            academic_profile: {
                tenth_percentage: academic_profile?.tenth_percentage ?? null,
                twelfth_pcb_percentage: academic_profile?.twelfth_pcb_percentage ?? null,
                neet_status: academic_profile?.neet_status || "QUALIFIED",
                neet_score: academic_profile?.neet_score ?? null,
                neet_year: academic_profile?.neet_year ?? 2025,
                english_test: {
                    test_type: academic_profile?.english_test?.test_type || null,
                    score: academic_profile?.english_test?.score ?? null
                }
            },
            target_preferences: {
                preferred_countries: Array.isArray(target_preferences?.preferred_countries)
                    ? target_preferences.preferred_countries
                    : ["Australia", "Georgia", "Russia"],
                preferred_intake: target_preferences?.preferred_intake || "September 2026",
                max_budget_usd: Number(target_preferences?.max_budget_usd) || 0
            },
            student_consent: {
                is_consented: leadData.student_consent?.is_consented !== undefined ? Boolean(leadData.student_consent.is_consented) : true,
                consent_type: leadData.student_consent?.consent_type || "AGENCY_REPRESENTATION",
                consented_at: new Date(),
                ip_address: leadData.ip_address || leadData.student_consent?.ip_address || "127.0.0.1",
                revoked_at: null,
                revocation_reason: null
            },
            lead_status: LEAD_STATUS.NEW_LEAD,
            counsellor_notes: []
        });

        await newLead.save();
        return newLead.toObject();
    }

    /**
     * List student leads with counsellor-level role-based isolation
     */
    async listStudentLeads(agencyId, userMember, query = {}) {
        const filter = { agency_id: agencyId };

        // Role-based data isolation:
        // A Counsellor can ONLY view leads assigned to them.
        // An Owner or Admin can view all agency leads or filter by counsellor.
        if (userMember.role === AGENCY_ROLES.COUNSELOR) {
            filter.assigned_counsellor_id = String(userMember._id);
        } else if (query.counsellor_id) {
            filter.assigned_counsellor_id = String(query.counsellor_id);
        }

        if (query.lead_status) {
            filter.lead_status = query.lead_status;
        }

        if (query.search) {
            const sRegex = new RegExp(String(query.search).trim(), "i");
            filter.$or = [
                { first_name: sRegex },
                { last_name: sRegex },
                { email: sRegex },
                { phone: sRegex },
                { lead_id: sRegex }
            ];
        }

        const page = Math.max(1, parseInt(query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
        const skip = (page - 1) * limit;

        const [leads, total] = await Promise.all([
            AgencyStudentLead.find(filter)
                .sort({ created_at: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            AgencyStudentLead.countDocuments(filter)
        ]);

        return {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit) || 1,
            leads
        };
    }

    /**
     * Get single student lead details with strict ownership verification
     */
    async getStudentLeadById(agencyId, userMember, leadId) {
        const lead = await AgencyStudentLead.findOne({
            lead_id: leadId,
            agency_id: agencyId
        });

        if (!lead) {
            throw { statusCode: 404, message: "Student lead not found in your agency." };
        }

        // If counsellor, verify assigned
        if (userMember.role === AGENCY_ROLES.COUNSELOR && lead.assigned_counsellor_id !== String(userMember._id)) {
            throw {
                statusCode: 403,
                message: "Access denied. This student lead is not assigned to your counsellor portfolio."
            };
        }

        return lead.toObject();
    }

    /**
     * Update student lead information & status
     */
    async updateStudentLead(agencyId, userMember, leadId, updateData) {
        const lead = await AgencyStudentLead.findOne({
            lead_id: leadId,
            agency_id: agencyId
        });

        if (!lead) {
            throw { statusCode: 404, message: "Student lead not found in your agency." };
        }

        if (userMember.role === AGENCY_ROLES.COUNSELOR && lead.assigned_counsellor_id !== String(userMember._id)) {
            throw { statusCode: 403, message: "Access denied. Student is not assigned to your portfolio." };
        }

        if (updateData.first_name) lead.first_name = updateData.first_name.trim();
        if (updateData.last_name) lead.last_name = updateData.last_name.trim();
        if (updateData.phone) lead.phone = updateData.phone.trim();
        if (updateData.passport_number !== undefined) {
            lead.passport_number = updateData.passport_number ? String(updateData.passport_number).trim().toUpperCase() : null;
        }
        if (updateData.lead_status && Object.values(LEAD_STATUS).includes(updateData.lead_status)) {
            lead.lead_status = updateData.lead_status;
        }
        if (updateData.academic_profile) {
            const ap = updateData.academic_profile;
            if (ap.tenth_percentage !== undefined) lead.academic_profile.tenth_percentage = ap.tenth_percentage;
            if (ap.twelfth_pcb_percentage !== undefined) lead.academic_profile.twelfth_pcb_percentage = ap.twelfth_pcb_percentage;
            if (ap.neet_status !== undefined) lead.academic_profile.neet_status = ap.neet_status;
            if (ap.neet_score !== undefined) lead.academic_profile.neet_score = ap.neet_score;
            if (ap.neet_year !== undefined) lead.academic_profile.neet_year = ap.neet_year;
            if (ap.english_test) {
                if (ap.english_test.test_type !== undefined) lead.academic_profile.english_test.test_type = ap.english_test.test_type;
                if (ap.english_test.score !== undefined) lead.academic_profile.english_test.score = ap.english_test.score;
            }
        }
        if (updateData.target_preferences) {
            const tp = updateData.target_preferences;
            if (Array.isArray(tp.preferred_countries)) lead.target_preferences.preferred_countries = tp.preferred_countries;
            if (tp.preferred_intake) lead.target_preferences.preferred_intake = tp.preferred_intake;
            if (tp.max_budget_usd !== undefined) lead.target_preferences.max_budget_usd = tp.max_budget_usd;
        }

        if (updateData.student_consent) {
            const sc = updateData.student_consent;
            if (sc.is_consented !== undefined) lead.student_consent.is_consented = Boolean(sc.is_consented);
            if (sc.consent_type) lead.student_consent.consent_type = sc.consent_type;
            if (sc.revoked_at !== undefined) lead.student_consent.revoked_at = sc.revoked_at;
            if (sc.revocation_reason !== undefined) lead.student_consent.revocation_reason = sc.revocation_reason;
        }

        await lead.save();
        return lead.toObject();
    }

    /**
     * Revoke student representation consent
     */
    async revokeStudentConsent(agencyId, userMember, leadId, revocationData = {}) {
        const lead = await AgencyStudentLead.findOne({
            lead_id: leadId,
            agency_id: agencyId
        });

        if (!lead) {
            throw { statusCode: 404, message: "Student lead not found in your agency." };
        }

        if (userMember.role === AGENCY_ROLES.COUNSELOR && lead.assigned_counsellor_id !== String(userMember._id)) {
            throw { statusCode: 403, message: "Access denied. Student is not assigned to your portfolio." };
        }

        const reason = (revocationData.reason || "Student requested representation consent revocation").trim();
        lead.student_consent = {
            is_consented: false,
            consent_type: "REVOKED",
            consented_at: lead.student_consent?.consented_at || new Date(),
            ip_address: revocationData.ip_address || "127.0.0.1",
            revoked_at: new Date(),
            revocation_reason: reason
        };

        lead.counsellor_notes.push({
            note: `[CONSENT REVOKED]: ${reason}`,
            author_id: String(userMember._id),
            author_name: userMember.full_name || "Counsellor",
            created_at: new Date()
        });

        await lead.save();
        return lead.toObject();
    }

    /**
     * Add a counseling session note
     */
    async addCounsellorNote(agencyId, userMember, leadId, noteText) {
        if (!noteText || !noteText.trim()) {
            throw { statusCode: 400, message: "Note text is required." };
        }

        const lead = await AgencyStudentLead.findOne({
            lead_id: leadId,
            agency_id: agencyId
        });

        if (!lead) {
            throw { statusCode: 404, message: "Student lead not found in your agency." };
        }

        if (userMember.role === AGENCY_ROLES.COUNSELOR && lead.assigned_counsellor_id !== String(userMember._id)) {
            throw { statusCode: 403, message: "Access denied. Student is not assigned to your portfolio." };
        }

        const newNote = {
            note: noteText.trim(),
            author_id: String(userMember._id),
            author_name: userMember.full_name || "Counsellor",
            created_at: new Date()
        };

        lead.counsellor_notes.push(newNote);
        await lead.save();

        return lead.counsellor_notes;
    }
}

module.exports = new CounsellorLeadService();

