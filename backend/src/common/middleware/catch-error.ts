import { type Response, type Request, type NextFunction } from "express";
import expressAsyncHandler from "express-async-handler";

import createHttpError from "http-errors";
const { validationResult } = require("express-validator");
export const catchError = expressAsyncHandler(
  (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    const isError = errors.isEmpty();
    // eslint-disable-next-line @typescript-eslint/strict-boolean-expressions
    if (!isError) {
      const data = { errors: errors.array() };
      console.log(data)
      throw createHttpError(400, {
        // Surface the first specific problem (e.g. "Mobile number must be
        // 10 digits") so clients can show something actionable.
        message: errors.array()[0]?.msg || "Validation error!",
        data,
      });
    } else {
      next();
    }
  }
);
