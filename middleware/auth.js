const requireAuth = (req, res, next) => {
  if (!req.session || !req.session.userId) {
    return res.redirect('/login');
  }

  next();
};

const requireAdmin = (req, res, next) => {
  if (!req.session || !req.session.userId) {
    return res.redirect('/login');
  }

  if (!req.session.user || req.session.user.role !== 'admin') {
    return res.redirect('/');
  }

  next();
};

module.exports = {
  requireAuth,
  requireAdmin,
};
