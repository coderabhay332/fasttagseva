const { body, checkExact } = require('express-validator');

// Every field is optional so callers (e.g. the onboarding form) can update just
// the part they own, such as only the phone or only the vehicle number.
export const updateProfile = checkExact([
    body('phone').optional().isString().withMessage('Phone must be a string'),
    body('pancardNumber').optional().isString().withMessage('Pancard Number must be a string'),
    body('dateOfBirth').optional().isString().withMessage('Date of Birth must be a string'),
    body('vehicleNumber')
        .optional({ values: 'falsy' })
        .isString().withMessage('Vehicle number must be a string')
        .customSanitizer((v: string) => v.replace(/[\s-]/g, '').toUpperCase())
        .matches(/^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{3,4}$/).withMessage('Enter a valid vehicle number, e.g. MH12AB1234'),
]);
