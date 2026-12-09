"use strict";

const expertLeadService = require("../../services/cse-services/expertLead.service");

exports.submitPublicExpertLead = async (req, res, next) => {
    try {
        const { phone, country_code, source, notes } = req.body || {};
        const lead = await expertLeadService.createLead({
            phone,
            country_code,
            source,
            notes,
            ip_address: req.ip || req.headers["x-forwarded-for"] || "",
            user_agent: req.headers["user-agent"] || ""
        });
        return res.status(201).json({
            status: "success",
            message: "Thank you! Our MBBS expert will call you back shortly.",
            data: lead
        });
    } catch (error) {
        return next(error);
    }
};

exports.getExpertLeads = async (req, res, next) => {
    try {
        const result = await expertLeadService.getLeads(req.query);
        return res.status(200).json({
            status: "success",
            ...result
        });
    } catch (error) {
        return next(error);
    }
};

exports.createExpertLead = async (req, res, next) => {
    try {
        const data = await expertLeadService.createLead(req.body);
        return res.status(201).json({
            status: "success",
            message: "Expert callback lead created successfully",
            data
        });
    } catch (error) {
        return next(error);
    }
};

exports.getExpertLeadById = async (req, res, next) => {
    try {
        const data = await expertLeadService.getLeadById(req.params.id);
        return res.status(200).json({
            status: "success",
            data
        });
    } catch (error) {
        return next(error);
    }
};

exports.updateExpertLead = async (req, res, next) => {
    try {
        const data = await expertLeadService.updateLead(req.params.id, req.body);
        return res.status(200).json({
            status: "success",
            message: "Lead updated successfully",
            data
        });
    } catch (error) {
        return next(error);
    }
};

exports.deleteExpertLead = async (req, res, next) => {
    try {
        await expertLeadService.deleteLead(req.params.id);
        return res.status(200).json({
            status: "success",
            message: "Lead deleted successfully"
        });
    } catch (error) {
        return next(error);
    }
};
