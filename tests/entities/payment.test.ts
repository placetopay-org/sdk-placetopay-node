import { describe, expect, it } from 'vitest';
import { DispersionPayment, Item, NameValuePair, Payment, PaymentModifier } from '../../src/index.js';

const MODIFIER = { type: PaymentModifier.TYPE_FEDERAL_GOVERNMENT, code: '12983', additional: { invoice: '123456' } };

describe('Payment', () => {
  it('adds fields', () => {
    let payment = new Payment();
    expect(payment.fields).toEqual([]);
    expect(payment.fieldsToKeyValue()).toEqual({});

    payment
      .addField({ keyword: 'testing', value: 'value' })
      .addField(new NameValuePair({ keyword: 'testing2', value: 'v2' }));
    expect(payment.fields).toHaveLength(2);
    expect(payment.fieldsToKeyValue()).toEqual({ testing: 'value', testing2: 'v2' });

    const data = {
      reference: 'required',
      amount: { total: 10000, currency: 'COP' },
      fields: [{ keyword: 'no_empty', value: 'no_empty_value', displayOn: 'none' }],
      items: [
        { sku: '1234', name: 'Testing1' },
        { sku: '1111', name: 'Testing2' },
      ],
      allowPartial: true,
    };
    payment = Payment.fromJSON(data);
    expect(payment.fields).toHaveLength(1);
    expect(payment.toJSON()).toEqual(data);

    payment.addField({ keyword: 'testing', value: 'value' });
    expect(payment.toJSON().fields).toEqual([
      { displayOn: 'none', keyword: 'no_empty', value: 'no_empty_value' },
      { displayOn: 'none', keyword: 'testing', value: 'value' },
    ]);
    expect(payment.items).toHaveLength(2);
  });

  it('parses correctly the items', () => {
    const payment = new Payment({
      reference: 'required',
      items: [{ sku: '1234', name: 'Testing1' }, new Item({ sku: '1111', name: 'Testing2' })],
    });

    expect(payment.items).toHaveLength(2);
    payment.items.forEach((item) => {
      expect(item).toBeInstanceOf(Item);
    });
  });

  it('accepts no items', () => {
    expect(Payment.fromJSON({ reference: 'required', amount: { total: 10000 }, subscribe: false }).items).toEqual([]);
  });

  it('parses the data correctly', () => {
    const data = {
      reference: 'required',
      amount: { total: 10000, currency: 'COP' },
      fields: [{ keyword: 'no_empty', value: 'no_empty_value', displayOn: 'none' }],
      items: [
        { sku: '1234', name: 'Testing1' },
        { sku: '1111', name: 'Testing2' },
      ],
      recurring: {
        periodicity: 'M',
        interval: 1,
        notificationUrl: 'https://dnetix.co/ping/recurring',
        dueDate: '2030-06-01',
      },
      shipping: { name: 'Diego', surname: 'Calle', email: 'dnetix@gmail.com' },
      discount: { code: '1231', type: 'MERCHANT', amount: 100, base: 10, percent: 0 },
      subscribe: true,
    };
    const payment = Payment.fromJSON(data);

    expect(payment.fields).toHaveLength(1);
    expect(payment.toJSON()).toEqual(data);
  });

  it('normalizes the values sent with other types', () => {
    const payment = Payment.fromJSON({
      reference: 23232,
      amount: { total: '10000', currency: 'COP' },
      discount: { code: 18910, type: 'FEDERAL_GOVERNMENT', amount: '500.0', base: '10' },
      allowPartial: 'true',
      agreement: '30',
    });

    expect(payment.reference).toBe('23232');
    expect(payment.amount?.total).toBe(10000);
    expect(payment.discount?.toJSON()).toEqual({ code: '18910', type: 'FEDERAL_GOVERNMENT', amount: 500, base: 10 });
    expect(payment.allowPartial).toBe(true);
    expect(payment.agreement).toBe(30);
  });

  it('ignores a shipping that is not a person', () => {
    class NotAPerson {
      name = 'Diego';
    }

    expect(Payment.fromJSON({ reference: 'required', shipping: new NotAPerson() }).shipping).toBeUndefined();
  });

  it('finds a modifier by type and code', () => {
    const payment = Payment.fromJSON({
      modifiers: [{ type: PaymentModifier.TYPE_FEDERAL_GOVERNMENT, code: '122233' }, MODIFIER, 'ignored'],
    });

    expect(payment.modifiers).toHaveLength(2);
    expect(payment.modifier(PaymentModifier.TYPE_FEDERAL_GOVERNMENT)?.code).toBe('122233');
    expect(payment.modifier(PaymentModifier.TYPE_FEDERAL_GOVERNMENT, '12983')?.toJSON()).toEqual(MODIFIER);
    expect(payment.modifier(PaymentModifier.TYPE_FEDERAL_GOVERNMENT, 'unknown_code')).toBeUndefined();
    expect(payment.modifier('unknown_class')).toBeUndefined();
  });

  it('parses a discount without percent', () => {
    const data = {
      reference: '23232',
      amount: { total: 10000, currency: 'COP' },
      discount: { code: '18910', type: PaymentModifier.TYPE_FEDERAL_GOVERNMENT, amount: 500, base: 10 },
    };
    const payment = Payment.fromJSON(data);

    expect(payment.discount?.toJSON()).not.toHaveProperty('percent');
    expect(payment.toJSON()).toEqual(data);
  });
});

describe('PaymentModifier', () => {
  it('reads and writes its data', () => {
    const modifier = PaymentModifier.fromJSON(MODIFIER);

    expect(modifier.toJSON()).toEqual(MODIFIER);
    expect(modifier.additional.invoice).toBe('123456');

    const other = new PaymentModifier();
    other.type = MODIFIER.type;
    other.code = MODIFIER.code;
    other.additional = MODIFIER.additional;
    expect(other.toJSON()).toEqual(MODIFIER);
  });

  it('merges the additional data', () => {
    const modifier = PaymentModifier.fromJSON(MODIFIER).mergeAdditional({ law: '18999' });

    expect(modifier.additional).toEqual({ invoice: '123456', law: '18999' });
  });
});

describe('DispersionPayment', () => {
  it('gives each dispersion the reference and description of the parent', () => {
    const payment = DispersionPayment.fromJSON({
      reference: 'TEST_3',
      description: 'Testing Payment',
      amount: { currency: 'COP', total: 243590 },
      dispersion: [
        { agreement: 29, agreementType: 'AIRLINE', amount: { currency: 'COP', total: 207890 } },
        { agreement: null, agreementType: 'MERCHANT', amount: { currency: 'COP', total: 35700 } },
        'ignored',
      ],
    });

    expect(payment.dispersion).toHaveLength(2);
    expect(payment.toJSON().dispersion).toEqual([
      {
        reference: 'TEST_3',
        description: 'Testing Payment',
        agreement: 29,
        agreementType: 'AIRLINE',
        amount: { currency: 'COP', total: 207890 },
      },
      {
        reference: 'TEST_3',
        description: 'Testing Payment',
        agreementType: 'MERCHANT',
        amount: { currency: 'COP', total: 35700 },
      },
    ]);
  });

  it('accepts the dispersion on its constructor', () => {
    const payment = new DispersionPayment({
      reference: 'ORDER_1',
      dispersion: [{ agreement: 30, amount: { currency: 'CLP', total: 100 } }],
    });

    expect(payment.dispersion[0]).toBeInstanceOf(Payment);
    expect(payment.dispersion[0].reference).toBe('ORDER_1');
  });
});
