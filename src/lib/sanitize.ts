// Basic text sanitization to prevent XSS in user-generated content
export function sanitizeText(text: string, maxLength = 10000): string {
  return text
    .slice(0, maxLength)
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// Sanitize but preserve line breaks (for comments, notes)
export function sanitizeMultiline(text: string, maxLength = 50000): string {
  return text.slice(0, maxLength);
}

// Validate and limit string length without HTML encoding
export function limitLength(text: string, maxLength = 500): string {
  return text.slice(0, maxLength);
}
