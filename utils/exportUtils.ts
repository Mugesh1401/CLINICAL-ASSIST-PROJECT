import jsPDF from 'jspdf';

/**
 * Triggers a browser download for the given content.
 * @param filename - The desired name of the downloaded file (e.g., "summary.txt").
 * @param content - The string content to be saved in the file.
 * @param mimeType - The MIME type of the file.
 */
export const downloadAsFile = (filename: string, content: string, mimeType: string = 'text/plain;charset=utf-8') => {
  // Create a Blob from the content
  const blob = new Blob([content], { type: mimeType });
  
  // Create a temporary URL for the Blob
  const url = URL.createObjectURL(blob);
  
  // Create a temporary anchor element
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  
  // Append to the DOM, trigger the click, and then remove
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  // Clean up by revoking the object URL
  URL.revokeObjectURL(url);
};

/**
 * Formats a Date object according to a format string.
 * @param date The Date object to format.
 * @param format The format string with tokens.
 * @returns The formatted date string.
 */
const formatDate = (date: Date, format: string): string => {
    const pad = (n: number) => n < 10 ? '0' + n : String(n);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = date.getSeconds();

    // 12-hour format logic
    let hours12 = hours % 12;
    hours12 = hours12 ? hours12 : 12; // the hour '0' should be '12'
    const ampm = hours >= 12 ? 'PM' : 'AM';

    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    return format
        .replace(/YYYY/g, String(year))
        .replace(/MMMM/g, monthNames[month - 1])
        .replace(/MM/g, pad(month))
        .replace(/DD/g, pad(day))
        .replace(/D/g, String(day)) // Non-padded day
        .replace(/HH/g, pad(hours)) // 24-hour
        .replace(/hh/g, pad(hours12)) // 12-hour
        .replace(/mm/g, pad(minutes))
        .replace(/ss/g, pad(seconds))
        .replace(/A/g, ampm);
};


/**
 * Triggers a browser download for a PDF containing the summary and prescription.
 * @param filename - The desired name of the downloaded file.
 * @param summary - The consultation summary text.
 * @param allPrescriptionText - The formatted string of all prescription details.
 * @param doctorName - The doctor's name for the letterhead.
 * @param clinicName - The clinic's name for the letterhead.
 * @param address - The clinic's address for the letterhead.
 * @param dateTimeFormat - The user-defined format for the date/time stamp.
 */
export const downloadAsPdf = (
  filename: string, 
  summary: string, 
  allPrescriptionText: string,
  doctorName: string,
  clinicName: string,
  address: string,
  dateTimeFormat: string,
) => {
  const doc = new jsPDF();
  const pageHeight = doc.internal.pageSize.height || doc.internal.pageSize.getHeight();
  const pageWidth = doc.internal.pageSize.width || doc.internal.pageSize.getWidth();
  const margin = 20;
  let yPosition = margin;

  // --- Add Letterhead ---
  const now = new Date();
  const dateTimeStamp = formatDate(now, dateTimeFormat || 'MMMM D, YYYY, hh:mm A');

  // Date and Time Stamp (Top Right)
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(dateTimeStamp, pageWidth - margin, yPosition, { align: 'right' });
  
  // Doctor and Clinic Info (Top Left)
  if (doctorName) {
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(doctorName, margin, yPosition);
    yPosition += 8;
  }
  if (clinicName) {
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(clinicName, margin, yPosition);
    yPosition += 6;
  }
  if (address) {
    doc.setFontSize(10);
    doc.text(address, margin, yPosition);
    yPosition += 6;
  }

  // Add a separator line
  yPosition += 5;
  doc.setDrawColor(180, 180, 180); // a light grey line
  doc.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 12;


  // Helper function to add text and handle page breaks
  const addText = (text: string, options: { fontSize?: number; fontStyle?: string; isTitle?: boolean } = {}) => {
    const { fontSize = 12, fontStyle = 'normal', isTitle = false } = options;
    doc.setFontSize(fontSize);
    doc.setFont('helvetica', fontStyle);

    const lines = doc.splitTextToSize(text, pageWidth - margin * 2);
    
    lines.forEach((line: string) => {
      if (yPosition + 10 > pageHeight - margin) {
        doc.addPage();
        yPosition = margin;
      }
      doc.text(line, margin, yPosition);
      yPosition += isTitle ? 10 : 7; // Adjust spacing
    });
    yPosition += 8; // Extra space after a block of text
  };

  // --- Document Content ---
  addText('Clinical Consultation Report', { fontSize: 18, fontStyle: 'bold', isTitle: true });
  
  if (summary) {
    addText('Consultation Summary', { fontSize: 14, fontStyle: 'bold', isTitle: true });
    addText(summary);
  }
  
  if (allPrescriptionText) {
    const sections = allPrescriptionText.split('\n\n---\n\n');
    sections.forEach((section, index) => {
        const [title, ...contentParts] = section.split('\n\n');
        const content = contentParts.join('\n\n');

        if (yPosition + 40 > pageHeight - margin && index > 0) {
            doc.addPage();
            yPosition = margin;
        }

        addText(title, { fontSize: 14, fontStyle: 'bold', isTitle: true });
        addText(content);
    });
  }
  
  // Save the PDF
  doc.save(filename);
};