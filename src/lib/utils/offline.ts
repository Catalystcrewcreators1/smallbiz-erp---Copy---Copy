import localforage from 'localforage';
import { supabase } from '@/lib/api/supabase';

// Configure localforage
localforage.config({
  name: 'SmallBizERP',
  storeName: 'offline_cache',
  description: 'Offline cache for SmallBiz ERP',
});
 
// Cached entry type for localforage values used by cache helpers
type CachedEntry = { data: any; timestamp: number };
const isCachedEntry = (val: unknown): val is CachedEntry => {
  return (
    typeof val === 'object' &&
    val !== null &&
    'timestamp' in (val as any) &&
    typeof (val as any).timestamp === 'number'
  );
};

// Queue for failed operations
const retryQueue: Array<{
  id: string;
  operation: string;
  data: any;
  timestamp: number;
  retries: number;
}> = [];

// Maximum retry attempts
const MAX_RETRIES = 3;

/**
 * Check if the app is online
 */
export const isOnline = (): boolean => {
  return navigator.onLine;
};

/**
 * Add operation to retry queue
 */
export const addToRetryQueue = (operation: string, data: any): string => {
  const id = `${operation}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  retryQueue.push({
    id,
    operation,
    data,
    timestamp: Date.now(),
    retries: 0,
  });
  
  // Save queue to local storage
  saveRetryQueue();
  
  return id;
};

/**
 * Remove operation from retry queue
 */
export const removeFromRetryQueue = (id: string): void => {
  const index = retryQueue.findIndex(item => item.id === id);
  if (index > -1) {
    retryQueue.splice(index, 1);
    saveRetryQueue();
  }
};

/**
 * Save retry queue to local storage
 */
const saveRetryQueue = async (): Promise<void> => {
  try {
    await localforage.setItem('retry_queue', retryQueue);
  } catch (error) {
    console.error('Error saving retry queue:', error);
  }
};

/**
 * Load retry queue from local storage
 */
export const loadRetryQueue = async (): Promise<void> => {
  try {
    const savedQueue = await localforage.getItem('retry_queue');
    if (savedQueue && Array.isArray(savedQueue)) {
      retryQueue.push(...savedQueue);
    }
  } catch (error) {
    console.error('Error loading retry queue:', error);
  }
};

/**
 * Process retry queue when online
 */
export const processRetryQueue = async (): Promise<void> => {
  if (!isOnline() || retryQueue.length === 0) return;
  
  const operationsToRetry = [...retryQueue];
  
  for (const item of operationsToRetry) {
    try {
      const success = await retryOperation(item);
      if (success) {
        removeFromRetryQueue(item.id);
      } else {
        item.retries++;
        if (item.retries >= MAX_RETRIES) {
          removeFromRetryQueue(item.id);
          console.error(`Max retries reached for operation ${item.id}`);
        }
      }
    } catch (error) {
      console.error(`Error retrying operation ${item.id}:`, error);
      item.retries++;
      if (item.retries >= MAX_RETRIES) {
        removeFromRetryQueue(item.id);
      }
    }
  }
  
  saveRetryQueue();
};

/**
 * Retry a specific operation
 */
const retryOperation = async (item: any): Promise<boolean> => {
  try {
    switch (item.operation) {
      case 'create_product':
        return await retryCreateProduct(item.data);
      case 'update_product':
        return await retryUpdateProduct(item.data);
      case 'create_invoice':
        return await retryCreateInvoice(item.data);
      case 'create_purchase':
        return await retryCreatePurchase(item.data);
      case 'update_stock':
        return await retryUpdateStock(item.data);
      default:
        console.warn(`Unknown operation: ${item.operation}`);
        return false;
    }
  } catch (error) {
    console.error(`Error retrying operation ${item.operation}:`, error);
    return false;
  }
};

/**
 * Retry create product operation
 */
const retryCreateProduct = async (data: any): Promise<boolean> => {
  const { error } = await supabase
    .from('products')
    .insert(data)
    .select()
    .single();
    
  if (error) {
    console.error('Error creating product:', error);
    return false;
  }
  
  return true;
};

/**
 * Retry update product operation
 */
const retryUpdateProduct = async (data: any): Promise<boolean> => {
  const { id, ...updateData } = data;
  const { error } = await supabase
    .from('products')
    .update(updateData)
    .eq('id', id);
    
  if (error) {
    console.error('Error updating product:', error);
    return false;
  }
  
  return true;
};

/**
 * Retry create invoice operation
 */
const retryCreateInvoice = async (data: any): Promise<boolean> => {
  const { invoice, items } = data;
  
  // Create invoice
  const { data: invoiceResult, error: invoiceError } = await supabase
    .from('invoices')
    .insert(invoice)
    .select()
    .single();
    
  if (invoiceError) {
    console.error('Error creating invoice:', invoiceError);
    return false;
  }
  
  // Create invoice items
  const itemsWithInvoiceId = items.map((item: any) => ({
    ...item,
    invoice_id: invoiceResult.id,
  }));
  
  const { error: itemsError } = await supabase
    .from('invoice_items')
    .insert(itemsWithInvoiceId);
    
  if (itemsError) {
    console.error('Error creating invoice items:', itemsError);
    return false;
  }
  
  return true;
};

/**
 * Retry create purchase operation
 */
const retryCreatePurchase = async (data: any): Promise<boolean> => {
  const { purchase, items } = data;
  
  // Create purchase
  const { data: purchaseResult, error: purchaseError } = await supabase
    .from('purchases')
    .insert(purchase)
    .select()
    .single();
    
  if (purchaseError) {
    console.error('Error creating purchase:', purchaseError);
    return false;
  }
  
  // Create purchase items
  const itemsWithPurchaseId = items.map((item: any) => ({
    ...item,
    purchase_id: purchaseResult.id,
  }));
  
  const { error: itemsError } = await supabase
    .from('purchase_items')
    .insert(itemsWithPurchaseId);
    
  if (itemsError) {
    console.error('Error creating purchase items:', itemsError);
    return false;
  }
  
  return true;
};

/**
 * Retry update stock operation
 */
const retryUpdateStock = async (data: any): Promise<boolean> => {
  const { error } = await supabase
    .from('stock_ledger')
    .insert(data);
    
  if (error) {
    console.error('Error updating stock:', error);
    return false;
  }
  
  return true;
};

/**
 * Cache data locally
 */
export const cacheData = async (key: string, data: any): Promise<void> => {
  try {
    await localforage.setItem(key, {
      data,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error('Error caching data:', error);
  }
};

/**
 * Get cached data
 */
export const getCachedData = async (key: string): Promise<any> => {
  try {
    const cached = await localforage.getItem(key);
    if (isCachedEntry(cached)) {
      return cached.data;
    }
    return null;
  } catch (error) {
    console.error('Error getting cached data:', error);
    return null;
  }
};

/**
 * Clear expired cache (older than 24 hours)
 */
export const clearExpiredCache = async (): Promise<void> => {
  try {
    const keys = await localforage.keys();
    const now = Date.now();
    const maxAge = 24 * 60 * 60 * 1000; // 24 hours
    
    for (const key of keys) {
      const cached = await localforage.getItem(key);
      if (isCachedEntry(cached)) {
        if (now - cached.timestamp > maxAge) {
          await localforage.removeItem(key);
        }
      }
    }
  } catch (error) {
    console.error('Error clearing expired cache:', error);
  }
};

/**
 * Get sync status for an entity
 */
export const getSyncStatus = (entityId: string): 'synced' | 'pending' | 'error' => {
  const pendingItem = retryQueue.find(item => 
    item.data.id === entityId || 
    item.data.product_id === entityId ||
    item.data.invoice_id === entityId
  );
  
  if (pendingItem) {
    return pendingItem.retries >= MAX_RETRIES ? 'error' : 'pending';
  }
  
  return 'synced';
};

/**
 * Initialize offline support
 */
export const initializeOfflineSupport = async (): Promise<void> => {
  // Load retry queue
  await loadRetryQueue();
  
  // Clear expired cache
  await clearExpiredCache();
  
  // Set up online/offline event listeners
  window.addEventListener('online', () => {
    console.log('App is online, processing retry queue...');
    processRetryQueue();
  });
  
  window.addEventListener('offline', () => {
    console.log('App is offline');
  });
  
  // Process retry queue on startup if online
  if (isOnline()) {
    await processRetryQueue();
  }
};

/**
 * Execute operation with offline support
 */
export const executeWithOfflineSupport = async <T>(
  operation: () => Promise<T>,
  operationName: string,
  data: any,
  fallback?: () => T
): Promise<T> => {
  try {
    if (isOnline()) {
      const result = await operation();
      return result;
    } else {
      // Add to retry queue
      addToRetryQueue(operationName, data);
      
      if (fallback) {
        return fallback();
      }
      
      throw new Error('Operation queued for retry when online');
    }
  } catch (error) {
    if (isOnline()) {
      // Add to retry queue if operation failed
      addToRetryQueue(operationName, data);
    }
    
    if (fallback) {
      return fallback();
    }
    
    throw error;
  }
};
