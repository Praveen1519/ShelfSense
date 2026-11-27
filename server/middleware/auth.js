const { protect, authorize, authorizeRoles } = require('./authMiddleware');

module.exports = {
  protect,
  authorize,
  authorizeRoles,
};
