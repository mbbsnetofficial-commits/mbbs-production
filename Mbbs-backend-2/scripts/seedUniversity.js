"use strict";

const mongoose = require("mongoose");
const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, "..", "config", "config.env") });
dotenv.config();

const { connectDatabases, disconnectDatabases } = require("../config/database");
const OrganizationProfile = require("../models/invite-models/OrganizationProfile");
const UniversityCredential = require("../models/invite-models/UniversityCredential");
const Auth = require("../models/Auth");
const { hashPassword } = require("../utilities/password.utility");

async function seedUniversity() {
    try {
        await connectDatabases();
        console.log("Connected to MongoDB cluster.");

        const universityData = {
            organizationId: "ORG_TSMU_001",
            name: "Tbilisi State Medical University",
            code: "TSMU",
            loginEmail: "admissions@tsmu.edu",
            contactEmail: "admissions@tsmu.edu",
            contactPhone: "+995 32 254 24 88",
            plaintextPassword: "Tsmu@Medical2026!",
            role: "UNIVERSITY_ADMIN",
            status: "ACTIVE",
            isPortalAccessEnabled: true,
            country: "Georgia",
            city: "Tbilisi",
            website: "https://tsmu.edu",
            description: "Leading state medical university in Georgia offering European-standard English MD/MBBS degree programs recognized worldwide.",
            logo: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=200&auto=format&fit=crop&q=80",
            bannerImage: "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
            address: "33 Vazha-Pshavela Ave, Tbilisi 0186, Georgia",
            accreditations: ["WHO", "WFME", "NMC", "FAIMER", "ECFMG", "AMSE"],
            worldRanking: 450,
            tuitionFeeMinUsd: 6000,
            tuitionFeeMaxUsd: 8000
        };

        const passwordHash = hashPassword(universityData.plaintextPassword);

        // Upsert in OrganizationProfile (Invites DB)
        const updatedOrg = await OrganizationProfile.findOneAndUpdate(
            { organizationId: universityData.organizationId },
            {
                $set: {
                    organizationId: universityData.organizationId,
                    name: universityData.name,
                    code: universityData.code,
                    loginEmail: universityData.loginEmail,
                    contactEmail: universityData.contactEmail,
                    contactPhone: universityData.contactPhone,
                    passwordHash: passwordHash,
                    role: universityData.role,
                    status: universityData.status,
                    isPortalAccessEnabled: universityData.isPortalAccessEnabled,
                    country: universityData.country,
                    city: universityData.city,
                    website: universityData.website,
                    description: universityData.description,
                    logo: universityData.logo,
                    bannerImage: universityData.bannerImage,
                    address: universityData.address,
                    accreditations: universityData.accreditations,
                    worldRanking: universityData.worldRanking,
                    tuitionFeeMinUsd: universityData.tuitionFeeMinUsd,
                    tuitionFeeMaxUsd: universityData.tuitionFeeMaxUsd,
                    token_version: 0
                }
            },
            { upsert: true, returnDocument: "after", runValidators: true }
        );

        // Upsert corresponding Auth record in neet-auth (mbbs-neet DB)
        await Auth.findOneAndUpdate(
            { student_id: universityData.organizationId },
            {
                $set: {
                    student_id: universityData.organizationId,
                    fullName: universityData.name,
                    email: universityData.loginEmail,
                    token_version: 0,
                    is_active: true
                }
            },
            { upsert: true, returnDocument: "after" }
        );

        // Upsert UniversityCredential in inviteConnection
        await UniversityCredential.findOneAndUpdate(
            { organizationId: universityData.organizationId },
            {
                $set: {
                    organizationId: universityData.organizationId,
                    name: universityData.name,
                    code: universityData.code,
                    loginEmail: universityData.loginEmail,
                    contactEmail: universityData.contactEmail,
                    passwordHash: passwordHash,
                    role: universityData.role,
                    status: universityData.status,
                    isPortalAccessEnabled: universityData.isPortalAccessEnabled,
                    token_version: 0
                }
            },
            { upsert: true, returnDocument: "after" }
        );

        console.log("=================================================");
        console.log("✔ University account seeded successfully!");
        console.log(`- Name: ${updatedOrg.name}`);
        console.log(`- Org ID: ${updatedOrg.organizationId}`);
        console.log(`- Email: ${updatedOrg.loginEmail}`);
        console.log(`- Plaintext Password: ${universityData.plaintextPassword}`);
        console.log(`- Stored Password Hash: ${passwordHash}`);
        console.log(`- Status: ${updatedOrg.status}`);
        console.log(`- Portal Access: ${updatedOrg.isPortalAccessEnabled}`);
        console.log("=================================================");

    } catch (err) {
        console.error("Error seeding university:", err);
    } finally {
        await disconnectDatabases();
    }
}

seedUniversity();
