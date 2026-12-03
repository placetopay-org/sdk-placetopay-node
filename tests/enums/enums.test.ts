import { describe, expect, it } from 'vitest';
import {
  DocumentType,
  Status,
  StatusType,
  businessDocumentTypes,
  documentTypes,
  isBusinessDocument,
  isDocumentType,
  isTransactionAction,
  isValidDocument,
  toStatusType,
} from '../../src/index.js';

describe('StatusType', () => {
  it('resolves unknown statuses from the service', () => {
    expect(toStatusType('APPROVED')).toBe(StatusType.APPROVED);
    expect(toStatusType('SOMETHING_NEW')).toBe(StatusType.UNKNOWN);
    expect(toStatusType('PENDING_CONFIRMATION')).toBe(StatusType.PENDING_CONFIRMATION);
    expect(toStatusType('PARTIAL_EXPIRED')).toBe(StatusType.PARTIAL_EXPIRED);
  });

  it('is exposed by the status entity', () => {
    const status = Status.quick(StatusType.REJECTED, '05');

    expect(status.type).toBe(StatusType.REJECTED);
    expect(status.type).toBe('REJECTED');
    expect(status.status).toBe('REJECTED');
    expect(status.isRejected()).toBe(true);
    expect(status.date).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/);
    expect(Status.fromJSON({}).type).toBe(StatusType.ERROR);
  });
});

describe('DocumentType', () => {
  it('excludes the given document types', () => {
    expect(documentTypes()).toHaveLength(19);
    expect(documentTypes()).toEqual(expect.arrayContaining([DocumentType.CI, DocumentType.CC, DocumentType.NIT]));

    const types = documentTypes([DocumentType.CI, 'CC']);
    expect(types).not.toContain(DocumentType.CI);
    expect(types).not.toContain(DocumentType.CC);
    expect(types).toContain(DocumentType.NIT);
  });

  it('knows the business documents', () => {
    expect(businessDocumentTypes()).toEqual(['NIT', 'RUT', 'RUC', 'CLRUT']);
    expect(isBusinessDocument(DocumentType.NIT)).toBe(true);
    expect(isBusinessDocument('CC')).toBe(false);
    expect(isBusinessDocument('NOT_EXISTS')).toBe(false);
  });

  it('recognizes the document types', () => {
    expect(isDocumentType('CLRUT')).toBe(true);
    expect(isDocumentType('NOT_EXISTS')).toBe(false);
    expect(isDocumentType('toString')).toBe(false);
  });

  it.each([
    ['CC', '1040035000', true],
    ['CC', '0123', false],
    ['CI', '1002606430', true],
    ['RUC', '1798288377001', true],
    ['RUC', '1798288377', false],
    ['NIT', '860000038', true],
    ['NIT', '86000003', true],
    ['NIT', '8600000384', true],
    ['NIT', '8600000384-42', false],
    ['DNI', '12345678', true],
    ['DNI', '1234859', false],
    ['CRCPF', '123485989', true],
    ['CRCPF', '12348598', false],
    ['CRCPF', '02348598', false],
    ['CPJ', '1234567894', true],
    ['CPJ', '123456789', false],
    ['DIMEX', '12345678949', true],
    ['DIMEX', '123456789491', true],
    ['DIMEX', '1234567894911', false],
    ['DIMEX', '1234567894', false],
    ['DIDI', '12345678949', true],
    ['DIDI', '123456789491', true],
    ['DIDI', '1234567894911', false],
    ['DIDI', '1234567894', false],
    ['CLRUT', '12.345.678-5', true],
    ['CLRUT', '30.686.957-4', true],
    ['CLRUT', '13.342.430-K', true],
    ['CLRUT', '13.342.430-L', false],
    ['CLRUT', '15127983-k', true],
    ['CLRUT', '14096336-4', true],
    ['CLRUT', '1798288377', false],
    ['CLRUT', 'Gdsdfgdfghfg', false],
    ['NOT_EXISTS', '1234', false],
  ])('validates %s %s as %s', (type, document, valid) => {
    expect(isValidDocument(type, document)).toBe(valid);
  });
});

describe('TransactionAction', () => {
  it('recognizes the actions', () => {
    expect(isTransactionAction('checkout')).toBe(true);
    expect(isTransactionAction('refund')).toBe(false);
  });
});
