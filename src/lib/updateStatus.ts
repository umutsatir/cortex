export type UpdateStatus = 'idle' | 'available' | 'downloading' | 'done';

/**
 * Whether a background check may run, or its result be used. Only while nothing has been found
 * yet: once an update is on offer or being installed, a check (every focus fires one) must not
 * replace it, or a download in progress turns back into "Update available".
 */
export const canCheck = (status: UpdateStatus) => status === 'idle';

/** Install starts only from the offer, so a second tap on "Install" can't start a second download. */
export const canInstall = (status: UpdateStatus) => status === 'available';
