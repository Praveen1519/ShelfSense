const getInventoryStatus = (stockQuantity = 0, lowStockThreshold = 5) => {
  const stock = Number(stockQuantity) || 0;
  const threshold = Number(lowStockThreshold) || 5;

  if (stock <= 0) return 'OUT_OF_STOCK';
  if (stock <= threshold) return 'LOW_STOCK';
  return 'IN_STOCK';
};

module.exports = {
  getInventoryStatus,
};
