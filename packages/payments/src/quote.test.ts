import { describe, expect, it } from 'vitest';
import { quoteOrder, type Coupon, type PaymentRepository } from './quote.js';

const now = new Date('2026-12-14T00:00:00Z');
const tax = { rateBasisPoints: 1800, instituteState: 'Maharashtra' };
const request = { kind: 'course' as const, productId: 'course-a', buyerState: 'Maharashtra' };
const coupon: Coupon = {
  id: 'coupon-a',
  enabled: true,
  discountType: 'percent',
  discountValue: 10,
  expiresAt: new Date('2026-12-15T00:00:00Z'),
  usageLimit: 5,
  redemptionCount: 0,
  appliesTo: [{ kind: 'course', id: 'course-a' }],
};

function repository(overrides: Partial<PaymentRepository> = {}): PaymentRepository {
  return {
    getProduct: async () => ({
      id: 'course-a',
      kind: 'course',
      pricePaise: 100_000,
      published: true,
    }),
    getCoupon: async () => coupon,
    ...overrides,
  };
}

describe('Frappe-derived server order summary', () => {
  it('derives price from the repository and splits intrastate GST', async () => {
    const quote = await quoteOrder(
      repository(),
      { ...request, couponCode: 'SAVE10', pricePaise: 1 } as typeof request & {
        pricePaise: number;
      },
      tax,
      now,
    );
    expect(quote).toMatchObject({
      basePaise: 100_000,
      discountPaise: 10_000,
      taxablePaise: 90_000,
      gstPaise: 16_200,
      cgstPaise: 8_100,
      sgstPaise: 8_100,
      igstPaise: 0,
      totalPaise: 106_200,
    });
  });

  it('uses IGST for interstate orders and accepts a configured rate', async () => {
    const quote = await quoteOrder(
      repository(),
      { ...request, buyerState: 'Karnataka' },
      { ...tax, rateBasisPoints: 1200 },
      now,
    );
    expect(quote).toMatchObject({
      gstPaise: 12_000,
      cgstPaise: 0,
      sgstPaise: 0,
      igstPaise: 12_000,
      totalPaise: 112_000,
    });
  });

  it('rejects expired, exhausted, and wrong-item coupons', async () => {
    const variants: Coupon[] = [
      { ...coupon, expiresAt: now },
      { ...coupon, redemptionCount: 5 },
      { ...coupon, appliesTo: [{ kind: 'batch', id: 'batch-b' }] },
    ];
    for (const variant of variants) {
      await expect(
        quoteOrder(
          repository({ getCoupon: async () => variant }),
          { ...request, couponCode: 'SAVE10' },
          tax,
          now,
        ),
      ).rejects.toThrow(/coupon-/);
    }
  });

  it('rejects unpublished products and clamps fixed discounts to the stored price', async () => {
    await expect(
      quoteOrder(
        repository({
          getProduct: async () => ({
            id: 'course-a',
            kind: 'course',
            pricePaise: 100_000,
            published: false,
          }),
        }),
        request,
        tax,
        now,
      ),
    ).rejects.toThrow('product-unavailable');
    const quote = await quoteOrder(
      repository({
        getCoupon: async () => ({ ...coupon, discountType: 'fixed', discountValue: 200_000 }),
      }),
      { ...request, couponCode: 'ALL' },
      tax,
      now,
    );
    expect(quote).toMatchObject({
      discountPaise: 100_000,
      taxablePaise: 0,
      gstPaise: 0,
      totalPaise: 0,
    });
  });
});
