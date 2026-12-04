const pdfParse = require("pdf-parse");

const {
  generateInterviewReport,
  generateResumePdf,
} = require("../services/ai.service");

const interviewReportModel = require("../models/interviewReport.model");

/**
 * Generate Interview Report
 */
async function generateInterViewReportController(req, res) {
  try {
    const {
      selfDescription = "",
      jobDescription = "",
      title = "",
    } = req.body;

    let resumeText = "";

    // Resume is optional
    if (req.file) {
      const data = await pdfParse(req.file.buffer);
      resumeText = data.text || "";
    }

    if (!resumeText && !selfDescription.trim()) {
      return res.status(400).json({
        message: "Please provide either a Resume PDF or a Self Description.",
      });
    }

    const finalTitle =
      title?.trim() ||
      jobDescription?.split("\n")[0] ||
      "Interview Report";

    const interviewReportByAi = await generateInterviewReport({
      resume: resumeText,
      selfDescription,
      jobDescription,
    });

    /**
     * 🔥 SAFE GUARD (MAIN FIX)
     * Convert string → object if AI breaks format
     */

    const safeTechnicalQuestions = Array.isArray(interviewReportByAi.technicalQuestions)
      ? interviewReportByAi.technicalQuestions.map((q) =>
          typeof q === "string"
            ? {
                question: q,
                intention: "unknown",
                answer: "",
              }
            : q
        )
      : [];

    const safeBehavioralQuestions = Array.isArray(interviewReportByAi.behavioralQuestions)
      ? interviewReportByAi.behavioralQuestions.map((q) =>
          typeof q === "string"
            ? {
                question: q,
                intention: "unknown",
                answer: "",
              }
            : q
        )
      : [];

    const interviewReport = await interviewReportModel.create({
      user: req.user.id,
      resume: resumeText,
      selfDescription,
      jobDescription,
      title: finalTitle,

      matchScore: interviewReportByAi.matchScore || 0,
      skillGaps: interviewReportByAi.skillGaps || [],
      preparationPlan: interviewReportByAi.preparationPlan || [],

      technicalQuestions: safeTechnicalQuestions,
      behavioralQuestions: safeBehavioralQuestions,
    });

    return res.status(201).json({
      message: "Interview report generated successfully.",
      interviewReport,
    });

  } catch (err) {
    console.error("FULL ERROR:", err);

    return res.status(500).json({
      message: "Failed to generate interview report.",
      error: err.message,
    });
  }
}

/**
 * Get Interview Report by Id
 */
async function getInterviewReportByIdController(req, res) {
  try {
    const { interviewId } = req.params;

    const interviewReport = await interviewReportModel.findOne({
      _id: interviewId,
      user: req.user.id,
    });

    if (!interviewReport) {
      return res.status(404).json({
        message: "Interview report not found.",
      });
    }

    return res.status(200).json({
      message: "Interview report fetched successfully.",
      interviewReport,
    });

  } catch (err) {
    return res.status(500).json({
      message: "Error fetching interview report.",
      error: err.message,
    });
  }
}

/**
 * Get All Interview Reports
 */
async function getAllInterviewReportsController(req, res) {
  try {
    const interviewReports = await interviewReportModel
      .find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .select(
        "-resume -selfDescription -jobDescription -__v -technicalQuestions -behavioralQuestions -skillGaps -preparationPlan"
      );

    return res.status(200).json({
      message: "Interview reports fetched successfully.",
      interviewReports,
    });

  } catch (err) {
    return res.status(500).json({
      message: "Error fetching reports.",
      error: err.message,
    });
  }
}

/**
 * Generate Resume PDF
 */
async function generateResumePdfController(req, res) {
  try {
    const { interviewReportId } = req.params;

    const interviewReport = await interviewReportModel.findById(interviewReportId);

    if (!interviewReport) {
      return res.status(404).json({
        message: "Interview report not found.",
      });
    }

    const { resume, jobDescription, selfDescription } = interviewReport;

    const pdfBuffer = await generateResumePdf({
      resume,
      jobDescription,
      selfDescription,
    });

    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`,
    });

    return res.send(pdfBuffer);

  } catch (err) {
    return res.status(500).json({
      message: "Error generating PDF.",
      error: err.message,
    });
  }
}

module.exports = {
  generateInterViewReportController,
  getInterviewReportByIdController,
  getAllInterviewReportsController,
  generateResumePdfController,
};