/**
 * Checks whether an error is a MongoDB duplicate-key error (E11000).
 */
export const isDuplicateKeyError = (error) => {
  return Boolean(error && (error.code === 11000 || error.code === 11001));
};

/**
 * Formats a MongoDB duplicate-key error into a clean API-ready error payload.
 */
export const formatDuplicateKeyError = (error) => {
  const fields = error?.keyPattern ? Object.keys(error.keyPattern) : [];
  return {
    statusCode: 409,
    error: 'Duplicate record',
    message:
      fields.length > 0
        ? `A record with the same ${fields.join(', ')} already exists.`
        : 'A duplicate record already exists.',
    fields,
  };
};
