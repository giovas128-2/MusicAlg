// Centralized, presentation-only role routing.
// The backend remains responsible for authorizing every admin API endpoint.
export const STAFF_ROLES=['empleado','administrador','superadmin'];
export function isStaffRole(role){return STAFF_ROLES.includes(role);}
export function startRouteForRole(role){return isStaffRole(role)?'/admin':'/(tabs)';}
