import { Request, Response } from "express";
import * as deliveryService from "./delivery.services";
import asyncHandler from "express-async-handler";
import createHttpError from "http-errors";
import { createResponse } from "../common/helper/response.helper";

export const createDelivery = asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?._id) throw createHttpError(401, "Unauthorized");
    const { orderId, deliveryAddress, trackingNumber } = req.body;
    const delivery = await deliveryService.createDelivery(
        req.user._id as string,
        orderId,
        deliveryAddress,
        trackingNumber
    );
    res.status(201).json(createResponse(delivery, "Delivery location saved successfully"));
});

export const getDelivery = asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?._id) throw createHttpError(401, "Unauthorized");
    const delivery = await deliveryService.getDelivery(req.user._id as string);
    res.status(200).json(createResponse(delivery, "Deliveries fetched successfully"));
});

export const updateDelivery = asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?._id) throw createHttpError(401, "Unauthorized");
    const { orderId, deliveryAddress, trackingNumber } = req.body;
    const delivery = await deliveryService.updateDelivery(
        req.user._id as string,
        orderId,
        deliveryAddress,
        trackingNumber
    );
    if (!delivery) throw createHttpError(404, "Delivery not found for this order");
    res.status(200).json(createResponse(delivery, "Delivery location updated successfully"));
});
