/**
 * CSV Export Utility
 * Provides functionality to export data to CSV format with automatic download
 */

export interface CSVColumn {
  key: string;
  label: string;
  transform?: (value: any, row: any) => string;
}

export interface CSVExportOptions {
  filename?: string;
  columns?: CSVColumn[];
  includeHeaders?: boolean;
  dateFormat?: 'ISO' | 'US' | 'EU';
  delimiter?: ',' | ';' | '\t';
}

/**
 * Escapes CSV values to handle commas, quotes, and newlines
 */
const escapeCSVValue = (value: any): string => {
  if (value === null || value === undefined) {
    return '';
  }
  
  const str = String(value);
  
  // If the value contains comma, quote, or newline, wrap in quotes and escape existing quotes
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  
  return str;
};

/**
 * Formats date values based on the specified format
 */
const formatDate = (date: Date | string, format: 'ISO' | 'US' | 'EU' = 'ISO'): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (!(dateObj instanceof Date) || isNaN(dateObj.getTime())) {
    return String(date);
  }
  
  switch (format) {
    case 'US':
      return dateObj.toLocaleDateString('en-US');
    case 'EU':
      return dateObj.toLocaleDateString('en-GB');
    case 'ISO':
    default:
      return dateObj.toISOString().split('T')[0];
  }
};

/**
 * Converts array of objects to CSV string
 */
export const convertToCSV = <T extends Record<string, any>>(
  data: T[],
  options: CSVExportOptions = {}
): string => {
  const {
    columns,
    includeHeaders = true,
    dateFormat = 'ISO',
    delimiter = ','
  } = options;

  if (data.length === 0) {
    return '';
  }

  // Determine columns to export
  const csvColumns: CSVColumn[] = columns || Object.keys(data[0]).map(key => ({
    key,
    label: key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1').trim()
  }));

  const rows: string[] = [];

  // Add headers if requested
  if (includeHeaders) {
    const headerRow = csvColumns
      .map(col => escapeCSVValue(col.label))
      .join(delimiter);
    rows.push(headerRow);
  }

  // Add data rows
  data.forEach(row => {
    const csvRow = csvColumns.map(col => {
      let value = row[col.key];
      
      // Apply custom transform if provided
      if (col.transform) {
        value = col.transform(value, row);
      }
      // Auto-format dates
      else if (value instanceof Date) {
        value = formatDate(value, dateFormat);
      }
      // Handle nested objects
      else if (typeof value === 'object' && value !== null) {
        value = JSON.stringify(value);
      }
      
      return escapeCSVValue(value);
    }).join(delimiter);
    
    rows.push(csvRow);
  });

  return rows.join('\n');
};

/**
 * Downloads CSV data as a file
 */
export const downloadCSV = (csvContent: string, filename: string = 'export.csv'): void => {
  // Add BOM for Excel compatibility with UTF-8
  const BOM = '\uFEFF';
  const content = BOM + csvContent;
  
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up the object URL
    setTimeout(() => URL.revokeObjectURL(url), 100);
  }
};

/**
 * Exports data to CSV and automatically downloads it
 */
export const exportToCSV = <T extends Record<string, any>>(
  data: T[],
  options: CSVExportOptions = {}
): void => {
  const {
    filename = `export-${new Date().toISOString().split('T')[0]}.csv`
  } = options;

  try {
    const csvContent = convertToCSV(data, options);
    downloadCSV(csvContent, filename);
  } catch (error) {
    console.error('Error exporting to CSV:', error);
    throw new Error('Failed to export data to CSV');
  }
};

/**
 * Predefined export configurations for common data types
 */
export const CSVPresets = {
  employees: {
    columns: [
      { key: 'name', label: 'Full Name' },
      { key: 'email', label: 'Email Address' },

      { key: 'position', label: 'Position' },
      { key: 'status', label: 'Status', transform: (value: string) => value.toUpperCase() },
      { key: 'regularHours', label: 'Regular Hours' },
      { key: 'overtime', label: 'Overtime Hours' },
      { key: 'totalHours', label: 'Total Hours' },
      { key: 'lastLogin', label: 'Last Login', transform: (value: Date) => formatDate(value, 'US') }
    ] as CSVColumn[],
    filename: `employee-report-${new Date().toISOString().split('T')[0]}.csv`
  },
  
  attendance: {
    columns: [
      { key: 'employeeId', label: 'Employee ID' },
      { key: 'date', label: 'Date' },
      { key: 'punchIn', label: 'Punch In', transform: (value: Date) => value ? formatDate(value, 'US') + ' ' + value.toLocaleTimeString() : '' },
      { key: 'punchOut', label: 'Punch Out', transform: (value: Date) => value ? formatDate(value, 'US') + ' ' + value.toLocaleTimeString() : '' },
      { key: 'regularHours', label: 'Regular Hours' },
      { key: 'overtime', label: 'Overtime Hours' },
      { key: 'nightDiff', label: 'Night Differential Hours' },
      { key: 'late', label: 'Late (minutes)' },
      { key: 'undertime', label: 'Undertime (minutes)' },
      { key: 'status', label: 'Status' }
    ] as CSVColumn[],
    filename: `attendance-report-${new Date().toISOString().split('T')[0]}.csv`
  },
  
  punchRecords: {
    columns: [
      { key: 'id', label: 'Record ID' },
      { key: 'type', label: 'Punch Type', transform: (value: string) => value.toUpperCase() },
      { key: 'timestamp', label: 'Timestamp', transform: (value: Date) => formatDate(value, 'US') + ' ' + value.toLocaleTimeString() },
      { key: 'location', label: 'Location' }
    ] as CSVColumn[],
    filename: `punch-records-${new Date().toISOString().split('T')[0]}.csv`
  },
  

};

/**
 * Quick export functions for common use cases
 */
export const quickExports = {
  employees: (data: any[]) => exportToCSV(data, CSVPresets.employees),
  attendance: (data: any[]) => exportToCSV(data, CSVPresets.attendance),
  punchRecords: (data: any[]) => exportToCSV(data, CSVPresets.punchRecords)
};