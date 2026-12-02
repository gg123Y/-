export class HttpError extends Error {
  constructor(status, message, fields, code) { super(message); this.status = status; this.fields = fields; this.code = code || `HTTP_${status}`; }
}
export const fail = (status, message, fields) => { throw new HttpError(status, message, fields); };
export const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
