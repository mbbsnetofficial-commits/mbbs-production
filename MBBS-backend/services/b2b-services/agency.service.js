"use strict";

const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { Agency, AGENCY_VERIFICATION_STATUS, AGENCY_STATUS } = require("../../model/b2b-models/Agency");
const { AgencyMember, AGENCY_ROLES } = require("../../model/b2b-models/AgencyMember");

const getSecretKey = () => process.env.SECRET_KEY || "X7mP9qL2vN8rK4sT1yH6wJ3cF5bZ0aQ8";
const getExpiresIn = () => process.env.LOGIN_EXPIRES || "30d";

const sanitizeMember = (member) => {
    if (!member) return null;
    const obj = member.toObject ? member.toObject() : { ...member };
    delete obj.password_hash;
    delete obj.password_reset_token;
    delete obj.password_reset_expires;
    return obj;
};

const generateAgencyId = () => {
    return `AGY_${Date.now().toString(36).toUpperCase()}_${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
};

class AgencyService {
    /**
     * 1. Register Agency and Owner Account
     */
    async registerAgency(payload) {
        const {
            legal_business_name,
            brand_name,
            registration_number,
            tax_id,
            country,
            city,
            address,
            website,
            primary_contact,
            password
        } = payload;

        if (!legal_business_name || !brand_name || !country || !city) {
            const err = new Error("Legal business name, brand name, country, and city are required.");
            err.statusCode = 400;
            throw err;
        }

        if (!primary_contact || !primary_contact.name || !primary_contact.email || !primary_contact.phone) {
            const err = new Error("Primary contact name, email, and phone are required.");
            err.statusCode = 400;
            throw err;
        }

        if (!password || password.length < 8) {
            const err = new Error("Password must be at least 8 characters long.");
            err.statusCode = 400;
            throw err;
        }

        const normalizedEmail = String(primary_contact.email).toLowerCase().trim();

        // Check if registration number already registered
        if (registration_number && registration_number.trim()) {
            const existingReg = await Agency.findOne({ registration_number: registration_number.trim() });
            if (existingReg) {
                const err = new Error("An agency with this registration number already exists.");
                err.statusCode = 409;
                throw err;
            }
        }

        // Check if primary contact email already exists
        const existingMember = await AgencyMember.findOne({ email: normalizedEmail });
        if (existingMember) {
            const err = new Error("An agency account with this contact email already exists.");
            err.statusCode = 409;
            throw err;
        }

        const agencyId = generateAgencyId();

        // Create Agency
        const agency = new Agency({
            agency_id: agencyId,
            legal_business_name: legal_business_name.trim(),
            brand_name: brand_name.trim(),
            registration_number: registration_number ? registration_number.trim() : undefined,
            tax_id: tax_id ? tax_id.trim() : "",
            country: country.trim(),
            city: city.trim(),
            address: address ? address.trim() : "",
            website: website ? website.trim() : "",
            primary_contact: {
                name: primary_contact.name.trim(),
                email: normalizedEmail,
                phone: primary_contact.phone.trim(),
                designation: primary_contact.designation || "Director / Founder"
            },
            verification_status: AGENCY_VERIFICATION_STATUS.PENDING_VERIFICATION,
            status: AGENCY_STATUS.ACTIVE
        });

        await agency.save();

        // Create Owner Account
        const passwordHash = await AgencyMember.hashPassword(password);
        const ownerMember = new AgencyMember({
            agency_id: agencyId,
            email: normalizedEmail,
            password_hash: passwordHash,
            full_name: primary_contact.name.trim(),
            phone: primary_contact.phone.trim(),
            designation: primary_contact.designation || "Director / Founder",
            role: AGENCY_ROLES.OWNER,
            permissions: ["*"],
            is_active: true
        });

        await ownerMember.save();

        // Issue JWT token
        const token = jwt.sign({
            id: ownerMember._id,
            agency_id: agencyId,
            email: ownerMember.email,
            role: ownerMember.role,
            token_version: ownerMember.token_version
        }, getSecretKey(), { expiresIn: getExpiresIn() });

        return {
            agency,
            member: sanitizeMember(ownerMember),
            token
        };
    }

    /**
     * 2. Authenticate Agency Member
     */
    async loginAgencyMember({ email, password, agency_id }) {
        if (!email || !password) {
            const err = new Error("Email and password are required.");
            err.statusCode = 400;
            throw err;
        }

        const normalizedEmail = String(email).toLowerCase().trim();
        const query = { email: normalizedEmail, is_active: true };
        if (agency_id) {
            query.agency_id = agency_id.trim();
        }

        const member = await AgencyMember.findOne(query).select("+password_hash");
        if (!member) {
            const err = new Error("Invalid email or password.");
            err.statusCode = 401;
            throw err;
        }

        const isMatch = await member.comparePassword(password);
        if (!isMatch) {
            const err = new Error("Invalid email or password.");
            err.statusCode = 401;
            throw err;
        }

        const agency = await Agency.findOne({ agency_id: member.agency_id });
        if (!agency) {
            const err = new Error("Associated agency not found.");
            err.statusCode = 404;
            throw err;
        }

        if (agency.status === AGENCY_STATUS.SUSPENDED) {
            const err = new Error("Agency account is suspended. Please contact support.");
            err.statusCode = 403;
            err.code = "AGENCY_SUSPENDED";
            throw err;
        }

        // Update login timestamp
        member.last_login_at = new Date();
        await member.save();

        // Issue token
        const token = jwt.sign({
            id: member._id,
            agency_id: member.agency_id,
            email: member.email,
            role: member.role,
            token_version: member.token_version
        }, getSecretKey(), { expiresIn: getExpiresIn() });

        return {
            token,
            agency,
            member: sanitizeMember(member)
        };
    }

    /**
     * 3. Get Agency Profile
     */
    async getAgencyProfile(agencyId) {
        const agency = await Agency.findOne({ agency_id: agencyId });
        if (!agency) {
            const err = new Error("Agency not found.");
            err.statusCode = 404;
            throw err;
        }
        return agency;
    }

    /**
     * 4. Update Agency Profile
     */
    async updateAgencyProfile(agencyId, updates) {
        const agency = await Agency.findOne({ agency_id: agencyId });
        if (!agency) {
            const err = new Error("Agency not found.");
            err.statusCode = 404;
            throw err;
        }

        // Editable fields
        const allowed = ["brand_name", "website", "address", "city", "logo_url"];
        allowed.forEach(field => {
            if (updates[field] !== undefined) {
                agency[field] = updates[field];
            }
        });

        if (updates.primary_contact) {
            if (updates.primary_contact.phone) agency.primary_contact.phone = updates.primary_contact.phone;
            if (updates.primary_contact.designation) agency.primary_contact.designation = updates.primary_contact.designation;
        }

        await agency.save();
        return agency;
    }

    /**
     * 5. Upload KYC Documents
     */
    async uploadKycDocument(agencyId, docPayload) {
        const { document_type, title, file_url, file_name, file_size_bytes, mime_type } = docPayload;

        if (!document_type || !title || !file_url) {
            const err = new Error("Document type, title, and file URL are required.");
            err.statusCode = 400;
            throw err;
        }

        const agency = await Agency.findOne({ agency_id: agencyId });
        if (!agency) {
            const err = new Error("Agency not found.");
            err.statusCode = 404;
            throw err;
        }

        agency.kyc_documents.push({
            document_type,
            title,
            file_url,
            file_name: file_name || "",
            file_size_bytes: file_size_bytes || 0,
            mime_type: mime_type || "application/pdf",
            uploaded_at: new Date()
        });

        // Automatically transition status to UNDER_REVIEW if pending
        if (agency.verification_status === AGENCY_VERIFICATION_STATUS.PENDING_VERIFICATION) {
            agency.verification_status = AGENCY_VERIFICATION_STATUS.UNDER_REVIEW;
        }

        await agency.save();
        return agency;
    }

    /**
     * 6. Add Team Member
     */
    async addTeamMember(agencyId, memberPayload, requestingMember) {
        const { email, password, full_name, phone, designation, role, permissions } = memberPayload;

        if (!email || !password || !full_name) {
            const err = new Error("Email, password, and full name are required.");
            err.statusCode = 400;
            throw err;
        }

        const normalizedEmail = String(email).toLowerCase().trim();

        // Check unique within agency
        const existing = await AgencyMember.findOne({ agency_id: agencyId, email: normalizedEmail });
        if (existing) {
            const err = new Error("A team member with this email already exists in this agency.");
            err.statusCode = 409;
            throw err;
        }

        // Validate role assignment authority
        const targetRole = role || AGENCY_ROLES.COUNSELOR;
        if (targetRole === AGENCY_ROLES.OWNER && requestingMember.role !== AGENCY_ROLES.OWNER) {
            const err = new Error("Only the Agency Owner can assign another Owner.");
            err.statusCode = 403;
            throw err;
        }

        const passwordHash = await AgencyMember.hashPassword(password);
        const member = new AgencyMember({
            agency_id: agencyId,
            email: normalizedEmail,
            password_hash: passwordHash,
            full_name: full_name.trim(),
            phone: phone ? phone.trim() : "",
            designation: designation ? designation.trim() : "Counselor",
            role: targetRole,
            permissions: Array.isArray(permissions) ? permissions : [],
            is_active: true
        });

        await member.save();
        return sanitizeMember(member);
    }

    /**
     * 7. Get Team Members
     */
    async getTeamMembers(agencyId) {
        const members = await AgencyMember.find({ agency_id: agencyId, is_active: true })
            .select("-password_hash -password_reset_token -password_reset_expires")
            .sort({ created_at: 1 });
        return members;
    }

    /**
     * 8. Update Team Member Role or Active Status
     */
    async updateTeamMember(agencyId, targetMemberId, updates, requestingMember) {
        const member = await AgencyMember.findOne({ _id: targetMemberId, agency_id: agencyId });
        if (!member) {
            const err = new Error("Team member not found.");
            err.statusCode = 404;
            throw err;
        }

        // Prevent deactivating or demoting the last active owner
        if (member.role === AGENCY_ROLES.OWNER && (updates.is_active === false || (updates.role && updates.role !== AGENCY_ROLES.OWNER))) {
            const activeOwners = await AgencyMember.countDocuments({
                agency_id: agencyId,
                role: AGENCY_ROLES.OWNER,
                is_active: true
            });
            if (activeOwners <= 1) {
                const err = new Error("Cannot demote or deactivate the sole active Agency Owner.");
                err.statusCode = 400;
                throw err;
            }
        }

        if (updates.role && Object.values(AGENCY_ROLES).includes(updates.role)) {
            member.role = updates.role;
        }

        if (updates.designation) member.designation = updates.designation;
        if (updates.phone) member.phone = updates.phone;

        if (updates.is_active !== undefined) {
            member.is_active = Boolean(updates.is_active);
            if (!member.is_active) {
                member.token_version += 1; // Revoke all active sessions
            }
        }

        await member.save();
        return sanitizeMember(member);
    }

    /**
     * 9. Get Agency Dashboard Summary
     */
    async getAgencyDashboardSummary(agencyId) {
        const agency = await Agency.findOne({ agency_id: agencyId });
        if (!agency) {
            const err = new Error("Agency not found.");
            err.statusCode = 404;
            throw err;
        }

        const teamCount = await AgencyMember.countDocuments({ agency_id: agencyId, is_active: true });

        return {
            agency_id: agency.agency_id,
            brand_name: agency.brand_name,
            legal_business_name: agency.legal_business_name,
            verification_status: agency.verification_status,
            status: agency.status,
            kyc_documents_count: agency.kyc_documents.length,
            team_members_count: teamCount,
            can_collaborate: agency.verification_status === AGENCY_VERIFICATION_STATUS.VERIFIED && agency.status === AGENCY_STATUS.ACTIVE,
            created_at: agency.created_at
        };
    }
}

module.exports = new AgencyService();

