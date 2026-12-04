// validate(schema, 'body' | 'query' | 'params') — результат кладётся в req.valid[source]
export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) return next(result.error); // ZodError -> 400 в errorHandler
  req.valid = { ...(req.valid || {}), [source]: result.data };
  next();
};
