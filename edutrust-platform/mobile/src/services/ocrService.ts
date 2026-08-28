import { DocumentType } from '../types';

export interface OCRResult {
  extractedText: string;
  confidence: number; // 0-1
  detectedType?: DocumentType;
  fields?: Record<string, string>;
}

// Behind this interface today sits a mock; tomorrow it can be a real
// OCR/vision API (e.g. AWS Textract, Google Document AI, or a custom
// Llama-vision pipeline) without touching DocumentUploadScreen.
export interface OCRProvider {
  extract(params: { uri: string; fileName: string; type: DocumentType }): Promise<OCRResult>;
}

export class MockOCRProvider implements OCRProvider {
  async extract(params: { uri: string; fileName: string; type: DocumentType }): Promise<OCRResult> {
    // simulate processing latency
    await new Promise((res) => setTimeout(res, 900));

    const mockFieldsByType: Record<DocumentType, Record<string, string>> = {
      passport: { documentNumber: 'X1234567', expiryDate: '2031-04-12', nationality: 'Indian' },
      transcript: { institution: 'Detected University', cgpa: '8.2/10' },
      english_test_score: { testType: 'IELTS', overallScore: '7.0' },
      resume: { yearsExperience: '1.5' },
      financial_statement: { balance: '12,00,000 INR' },
      other: {},
    };

    return {
      extractedText: `[Mock OCR] Parsed "${params.fileName}" as ${params.type}. Replace MockOCRProvider with a real OCR/vision service to extract live text.`,
      confidence: 0.86,
      detectedType: params.type,
      fields: mockFieldsByType[params.type],
    };
  }
}

let activeProvider: OCRProvider = new MockOCRProvider();

export function getOCRProvider(): OCRProvider {
  return activeProvider;
}

export function setOCRProvider(provider: OCRProvider): void {
  activeProvider = provider;
}
