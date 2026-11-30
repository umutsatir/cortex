/**
 * `migrate` for stores first saved without a `version` (zustand reads that as 0): that data
 * already has the v1 shape, so it loads unchanged. Fields missing from old saves still come
 * from the defaults through persist's shallow merge.
 */
export const sameShapeSinceV0 = <T>(persisted: unknown) => persisted as T;
