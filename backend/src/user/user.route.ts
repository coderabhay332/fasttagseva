import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as userController from "./user.controller";
import * as userValidation from "./user.validaton";
import passport from "passport";
import multer from "multer";

import { roleAuth } from "../common/middleware/role-auth.middleware";
import { catchError } from "../common/middleware/catch-error";
const router = Router();
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  }
});

router.
  post("/create", userValidation.createUser, catchError, userController.createUser)
  .post("/login", userValidation.login, catchError, passport.authenticate('login', { session: false }), userController.login)
  .post("/refresh", userValidation.refreshToken, userController.refreshToken)
  .post("/forgot-password", userValidation.forgotPassword, catchError, userController.forgotPassword)
  .post("/reset-password", userValidation.resetPassword, catchError, userController.resetPassword)
  .post("/upload-image", roleAuth(["USER", "ADMIN"]), upload.single("file"), userController.uploadImage)
  .get("/me", roleAuth(["USER", "ADMIN"]), userController.me);


export default router;
