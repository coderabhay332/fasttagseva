import { Router } from "express";
import * as deliveryController from "./delivery.controller";
import * as deliveryValidation from "./delivery.validation";
import { catchError } from "../common/middleware/catch-error";
import { roleAuth } from "../common/middleware/role-auth.middleware";

const router = Router();

router
  .post("/create", roleAuth(["USER"]), deliveryValidation.deliveryValidation, catchError, deliveryController.createDelivery)
  .get("/get-delivery", roleAuth(["USER"]), deliveryController.getDelivery)
  .put("/update-delivery", roleAuth(["USER"]), deliveryValidation.deliveryValidation, catchError, deliveryController.updateDelivery);

export default router;