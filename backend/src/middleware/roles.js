// Middleware factory that checks whether the authenticated user has one of the allowed roles.
// Returns 403 if the user's role is not in the provided list.
function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Nemate pravo pristupa' });
    }
    next();
  };
}

module.exports = authorizeRoles;
