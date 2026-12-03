export const DocumentType = {
  // Colombia
  CC: 'CC',
  CE: 'CE',
  TI: 'TI',
  NIT: 'NIT',
  RUT: 'RUT',

  // Generic
  PPN: 'PPN',
  TAX: 'TAX',
  LIC: 'LIC',

  // USA
  SSN: 'SSN',

  // Panama
  CIP: 'CIP',

  // Brazil
  CPF: 'CPF',

  // Ecuador
  CI: 'CI',
  RUC: 'RUC',

  // Peru
  DNI: 'DNI',

  // Costa Rica
  CRCPF: 'CRCPF', // Cédula personal física
  CPJ: 'CPJ', // Cédula personal jurídica
  DIMEX: 'DIMEX', // Documento de identificación de Migración y Extranjería
  DIDI: 'DIDI', // Documento de identificación de diplomáticos

  // Chile
  CLRUT: 'CLRUT', // Rol Único Tributario
} as const;

export type DocumentType = (typeof DocumentType)[keyof typeof DocumentType];

const PATTERNS: Record<DocumentType, RegExp> = {
  CC: /^[1-9][0-9]{3,9}$/,
  CE: /^([a-zA-Z]{1,5})?[1-9][0-9]{3,7}$/,
  TI: /^[1-9][0-9]{4,11}$/,
  NIT: /^[1-9]\d{6,9}$/,
  RUT: /^[1-9]\d{6,9}$/,
  PPN: /^[a-zA-Z0-9_]{4,16}$/,
  TAX: /^[a-zA-Z0-9_]{4,16}$/,
  LIC: /^[a-zA-Z0-9_]{4,16}$/,
  SSN: /^\d{3}\d{2,3}\d{4}$/,
  CIP: /^(PE|E|N|[23456789](?:AV|PI)?|1[0123]?(?:AV|PI)?)-?(\d{1,4})-?(\d{1,6})$/,
  CPF: /^\d{10,11}$/,
  CI: /^\d{10}$/,
  RUC: /^\d{13}$/,
  DNI: /^\d{8}$/,
  CRCPF: /^[1-9][0-9]{8}$/,
  CPJ: /^[1-9][0-9]{9}$/,
  DIMEX: /^[1-9][0-9]{10,11}$/,
  DIDI: /^[1-9][0-9]{10,11}$/,
  CLRUT: /^(\d{1,2}(?:\.?\d{1,3}){2}-[\dkK])$/,
};

const BUSINESS_DOCUMENT_TYPES: readonly DocumentType[] = ['NIT', 'RUT', 'RUC', 'CLRUT'];

export function isDocumentType(value: string): value is DocumentType {
  return Object.hasOwn(PATTERNS, value);
}

/**
 * Every document type, except the excluded ones.
 */
export function documentTypes(exclude: readonly string[] = []): DocumentType[] {
  return (Object.values(DocumentType) as DocumentType[]).filter((type) => !exclude.includes(type));
}

export function documentPattern(type: DocumentType): RegExp {
  return PATTERNS[type];
}

/**
 * Whether the document matches the pattern of its type, false for an unknown type.
 */
export function isValidDocument(type: string, document: string): boolean {
  return isDocumentType(type) && PATTERNS[type].test(document);
}

export function isBusinessDocument(type: string): boolean {
  return isDocumentType(type) && BUSINESS_DOCUMENT_TYPES.includes(type);
}

export function businessDocumentTypes(): DocumentType[] {
  return [...BUSINESS_DOCUMENT_TYPES];
}
