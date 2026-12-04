const express = require("express");
const multer = require("multer");

const authMiddleware = require("../middlewares/auth.middleware");
const interviewController = require("../controllers/interview.controller");

const interviewRouter = express.Router();

const storage = multer.memoryStorage();

const upload = multer({
  storage,
});

interviewRouter.post(
  "/",
  authMiddleware.authUser,
  upload.single("resume"),
  interviewController.generateInterViewReportController
);

interviewRouter.get("/report/:interviewId", authMiddleware.authUser, interviewController.getInterviewReportByIdController);


interviewRouter.get("/", authMiddleware.authUser, interviewController.getAllInterviewReportsController);


interviewRouter.post("/resume/pdf/:interviewReportId", authMiddleware.authUser, interviewController.generateResumePdfController);


module.exports = interviewRouter;