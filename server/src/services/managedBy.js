/** Database filter for the facilities a person looks after. A super admin sees all. */
export const managedBy = (user) => (user.role === 'superadmin' ? {} : { managers: user.id });
