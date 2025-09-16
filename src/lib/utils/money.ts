// Money calculation utilities - all amounts in paise (smallest currency unit)

export const PAISE_TO_RUPEE = 100;

/**
 * Convert rupees to paise
 */
export const rupeesToPaise = (rupees: number): number => {
  return Math.round(rupees * PAISE_TO_RUPEE);
};

/**
 * Convert paise to rupees
 */
export const paiseToRupees = (paise: number): number => {
  return paise / PAISE_TO_RUPEE;
};

/**
 * Format paise as currency string
 */
export const formatCurrency = (paise: number, showSymbol = true): string => {
  const rupees = paiseToRupees(paise);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
  
  return showSymbol ? `₹${formatted}` : formatted;
};

/**
 * Calculate GST amount
 */
export const calculateGST = (amount: number, gstRate: number): number => {
  return Math.round((amount * gstRate) / 100);
};

/**
 * Calculate amount with GST
 */
export const calculateAmountWithGST = (amount: number, gstRate: number): number => {
  return amount + calculateGST(amount, gstRate);
};

/**
 * Calculate discount amount
 */
export const calculateDiscountAmount = (amount: number, discountPercentage: number): number => {
  return Math.round((amount * discountPercentage) / 100);
};

/**
 * Calculate amount after discount
 */
export const calculateAmountAfterDiscount = (amount: number, discountPercentage: number): number => {
  return amount - calculateDiscountAmount(amount, discountPercentage);
};

/**
 * Calculate line item total with discount and GST
 */
export const calculateLineItemTotal = (
  quantity: number,
  unitPrice: number,
  discountPercentage: number,
  gstRate: number
): {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  total: number;
} => {
  const subtotal = quantity * unitPrice;
  const discountAmount = calculateDiscountAmount(subtotal, discountPercentage);
  const taxableAmount = subtotal - discountAmount;
  const taxAmount = calculateGST(taxableAmount, gstRate);
  const total = taxableAmount + taxAmount;
  
  return {
    subtotal,
    discountAmount,
    taxableAmount,
    total,
    taxAmount,
  };
};

/**
 * Calculate invoice totals
 */
export const calculateInvoiceTotals = (lineItems: Array<{
  quantity: number;
  unitPrice: number;
  discountPercentage: number;
  gstRate: number;
}>): {
  subtotal: number;
  totalDiscount: number;
  totalTax: number;
  total: number;
} => {
  let subtotal = 0;
  let totalDiscount = 0;
  let totalTax = 0;
  
  lineItems.forEach(item => {
    const lineTotal = calculateLineItemTotal(
      item.quantity,
      item.unitPrice,
      item.discountPercentage,
      item.gstRate
    );
    
    subtotal += lineTotal.subtotal;
    totalDiscount += lineTotal.discountAmount;
    totalTax += lineTotal.taxAmount;
  });
  
  const total = subtotal - totalDiscount + totalTax;
  
  return {
    subtotal,
    totalDiscount,
    totalTax,
    total,
  };
};

/**
 * Parse currency input (handles various formats)
 */
export const parseCurrencyInput = (input: string): number => {
  // Remove all non-numeric characters except decimal point
  const cleaned = input.replace(/[^\d.]/g, '');
  
  // Handle empty input
  if (!cleaned) return 0;
  
  // Parse as float and convert to paise
  const rupees = parseFloat(cleaned);
  return isNaN(rupees) ? 0 : rupeesToPaise(rupees);
};

/**
 * Format currency for input (shows rupees with decimal)
 */
export const formatCurrencyInput = (paise: number): string => {
  const rupees = paiseToRupees(paise);
  return rupees.toFixed(2);
};

/**
 * Round to nearest paise
 */
export const roundToPaise = (amount: number): number => {
  return Math.round(amount);
};

/**
 * Calculate average cost (for inventory valuation)
 */
export const calculateAverageCost = (
  currentStock: number,
  currentAvgCost: number,
  newQuantity: number,
  newCost: number
): number => {
  if (currentStock + newQuantity === 0) return 0;
  
  const totalValue = (currentStock * currentAvgCost) + (newQuantity * newCost);
  const totalQuantity = currentStock + newQuantity;
  
  return Math.round(totalValue / totalQuantity);
};

/**
 * Calculate stock valuation (Average Cost method)
 */
export const calculateStockValuation = (
  products: Array<{
    current_stock: number;
    cost_price: number;
  }>
): number => {
  return products.reduce((total, product) => {
    return total + (product.current_stock * product.cost_price);
  }, 0);
};

/**
 * Check if amount is valid (positive and within reasonable limits)
 */
export const isValidAmount = (amount: number): boolean => {
  return amount >= 0 && amount <= 1000000000; // Max 1 crore rupees
};

/**
 * Check if quantity is valid
 */
export const isValidQuantity = (quantity: number): boolean => {
  return quantity > 0 && quantity <= 1000000; // Max 1 million units
};

/**
 * Calculate percentage
 */
export const calculatePercentage = (part: number, whole: number): number => {
  if (whole === 0) return 0;
  return Math.round((part / whole) * 100 * 100) / 100; // Round to 2 decimal places
};

/**
 * Parse percentage input
 */
export const parsePercentageInput = (input: string): number => {
  const cleaned = input.replace(/[^\d.]/g, '');
  const percentage = parseFloat(cleaned);
  return isNaN(percentage) ? 0 : Math.min(100, Math.max(0, percentage));
};

/**
 * Format percentage for display
 */
export const formatPercentage = (percentage: number): string => {
  return `${percentage.toFixed(2)}%`;
};
