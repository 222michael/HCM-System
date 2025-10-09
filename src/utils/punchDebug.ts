// Debug utility for punch operations
export const logPunchState = (operation: string, data: any) => {
  console.group(`[PUNCH DEBUG] ${operation}`);
  console.log('Timestamp:', new Date().toISOString());
  console.log('Data:', JSON.stringify(data, null, 2));
  console.groupEnd();
};

export const logFirestoreOperation = (collection: string, operation: string, docId?: string, data?: any) => {
  console.group(`[FIRESTORE] ${collection}.${operation}`);
  if (docId) console.log('Document ID:', docId);
  if (data) console.log('Data:', data);
  console.log('Timestamp:', new Date().toISOString());
  console.groupEnd();
};