/**
 * Export utilities for Reports
 */

// Export to CSV
export function exportToCSV(data: any[], filename: string) {
  if (data.length === 0) {
    alert('Không có dữ liệu để xuất');
    return;
  }

  // Get headers from first object
  const headers = Object.keys(data[0]);
  
  // Create CSV content
  const csvContent = [
    headers.join(','), // Header row
    ...data.map(row => headers.map(header => {
      const value = row[header];
      // Escape commas and quotes
      if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    }).join(','))
  ].join('\n');

  // Add BOM for UTF-8 Excel compatibility
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  
  // Create download link
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}.csv`;
  link.click();
  
  URL.revokeObjectURL(link.href);
}

// Export to Excel (using HTML table method)
export function exportToExcel(data: any[], filename: string) {
  if (data.length === 0) {
    alert('Không có dữ liệu để xuất');
    return;
  }

  const headers = Object.keys(data[0]);
  
  // Create HTML table
  const htmlTable = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
    <head>
      <meta charset="UTF-8">
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>Sheet1</x:Name>
              <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
    </head>
    <body>
      <table border="1">
        <thead>
          <tr>
            ${headers.map(h => `<th>${h}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${data.map(row => `
            <tr>
              ${headers.map(h => `<td>${row[h] || ''}</td>`).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob([htmlTable], { type: 'application/vnd.ms-excel' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}.xls`;
  link.click();
  
  URL.revokeObjectURL(link.href);
}

// Export to PDF (using jsPDF - install if needed: npm install jspdf jspdf-autotable)
export function exportToPDF(_data: any[], _filename: string, _title: string = 'Report') {
  // For now, show alert - implement with jsPDF library if needed
  alert('Tính năng xuất PDF sẽ được cập nhật trong phiên bản tiếp theo.\nVui lòng sử dụng CSV hoặc Excel.');
  
  // TODO: Implement with jsPDF
  // import jsPDF from 'jspdf';
  // import 'jspdf-autotable';
  // const doc = new jsPDF();
  // doc.text(title, 14, 15);
  // (doc as any).autoTable({
  //   head: [Object.keys(data[0])],
  //   body: data.map(row => Object.values(row)),
  // });
  // doc.save(`${filename}.pdf`);
}

// Format date for export
export function formatDateForExport(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('vi-VN');
}

// Format number for export
export function formatNumberForExport(num: number): string {
  return num.toLocaleString('vi-VN');
}

