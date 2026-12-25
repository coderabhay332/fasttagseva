// Shared vehicle-number helpers so Profile and Onboarding validate identically.

// Loose Indian plate check, e.g. MH12AB1234. Spaces/hyphens are stripped first.
const VEHICLE_RE = /^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{3,4}$/;

export const normalizeVehicleNumber = (value: string): string =>
	value.toUpperCase().replace(/[\s-]/g, '');

export const isValidVehicleNumber = (value: string): boolean =>
	VEHICLE_RE.test(normalizeVehicleNumber(value));

export const VEHICLE_ERROR = 'Enter a valid vehicle number, e.g. MH12AB1234.';
