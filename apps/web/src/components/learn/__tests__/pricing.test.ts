import { describe, expect, it } from 'vitest';
import type { CouponItemsRow, CouponsRow } from '../contracts';
import {
  applyCouponToAmount,
  calculateCheckoutBreakdown,
  canonicalIndianState,
  formatInrFromPaise,
  formatInvoiceNumber,
  validateGstin,
} from '../pricing';

describe('INR and GST paise formatting & checkout calculation', () => {
  it('formats paise into Indian Rupee currency strings', () => {
    expect(formatInrFromPaise(0, { zeroLabel: 'Free' })).toBe('Free');
    expect(formatInrFromPaise(1499900)).toBe('₹14,999');
    expect(formatInrFromPaise(12500000)).toBe('₹1,25,000');
    expect(formatInrFromPaise(1234567800)).toBe('₹1,23,45,678');
    expect(formatInrFromPaise(-50000)).toBe('-₹500');
    expect(formatInrFromPaise(19950)).toBe('₹199.50');
    expect(formatInrFromPaise(10000, { showDecimals: true })).toBe('₹100.00');
  });

  it('formats sequential financial-year invoice numbers', () => {
    expect(formatInvoiceNumber('2026-27', 42)).toBe('INV/2026-27/0042');
    expect(formatInvoiceNumber('2026-27', 1205)).toBe('INV/2026-27/1205');
  });

  it('normalizes Indian states and validates 15-character GSTINs', () => {
    expect(canonicalIndianState('  maharashtra ')).toBe('Maharashtra');
    expect(canonicalIndianState('TAMIL NADU')).toBe('Tamil Nadu');
    expect(canonicalIndianState('Atlantis')).toBeNull();

    expect(validateGstin('')).toBe(true);
    expect(validateGstin('27AABCU9603R1ZM')).toBe(true);
    expect(validateGstin('27AABCU9603R1')).toBe(false);
    expect(validateGstin('99INVALIDGSTIN1')).toBe(false);
  });

  it('applies valid percent and fixed coupons and rejects expired or mismatched coupons', () => {
    const percentCoupon: CouponsRow = {
      id: 'c1',
      code: 'CA10',
      discount_type: 'percent',
      discount_value: 10,
      expires_at: '2027-01-31T23:59:59Z',
      usage_limit: 100,
      enabled: true,
    };
    const fixedCoupon: CouponsRow = {
      id: 'c2',
      code: 'CAFLAT1000',
      discount_type: 'fixed',
      discount_value: 100000,
      expires_at: null,
      usage_limit: null,
      enabled: true,
    };
    const expiredCoupon: CouponsRow = {
      id: 'c3',
      code: 'OLD20',
      discount_type: 'percent',
      discount_value: 20,
      expires_at: '2025-01-01T00:00:00Z',
      usage_limit: null,
      enabled: true,
    };
    const scopedItems: readonly CouponItemsRow[] = [
      { id: 'ci1', coupon_id: 'c1', course_id: 'course-1', batch_id: null },
    ];

    const now = '2026-12-14T06:00:00Z';
    expect(
      applyCouponToAmount(1500000, percentCoupon, now, { courseId: 'course-1' }, scopedItems),
    ).toEqual({
      valid: true,
      discountPaise: 150000,
    });

    expect(
      applyCouponToAmount(1500000, percentCoupon, now, { courseId: 'course-2' }, scopedItems).valid,
    ).toBe(false);

    expect(applyCouponToAmount(50000, fixedCoupon, now)).toEqual({
      valid: true,
      discountPaise: 50000,
    });

    expect(applyCouponToAmount(1500000, expiredCoupon, now).valid).toBe(false);
  });

  it('computes CGST + SGST (9% + 9%) for intra-state supply and IGST (18%) for inter-state supply in integer paise', () => {
    const intra = calculateCheckoutBreakdown({
      basePaise: 1000000,
      coupon: {
        id: 'c1',
        code: 'CA10',
        discount_type: 'percent',
        discount_value: 10,
        expires_at: null,
        usage_limit: null,
        enabled: true,
      },
      billingState: 'Maharashtra',
      instituteState: 'Maharashtra',
      nowIso: '2026-12-14T06:00:00Z',
    });

    expect(intra.taxMode).toBe('cgst_sgst');
    expect(intra.discountPaise).toBe(100000);
    expect(intra.taxablePaise).toBe(900000);
    expect(intra.gstPaise).toBe(162000);
    expect(intra.cgstPaise).toBe(81000);
    expect(intra.sgstPaise).toBe(81000);
    expect(intra.igstPaise).toBe(0);
    expect(intra.totalPaise).toBe(1062000);

    const oddGstIntra = calculateCheckoutBreakdown({
      basePaise: 10005, // 18% of 10005 = 1800.9 -> rounds to 1801 paise
      coupon: null,
      billingState: 'Maharashtra',
      instituteState: 'Maharashtra',
    });
    expect(oddGstIntra.gstPaise).toBe(1801);
    expect(oddGstIntra.cgstPaise + oddGstIntra.sgstPaise).toBe(oddGstIntra.gstPaise);

    const inter = calculateCheckoutBreakdown({
      basePaise: 1000000,
      coupon: null,
      billingState: 'Delhi',
      instituteState: 'Maharashtra',
    });

    expect(inter.taxMode).toBe('igst');
    expect(inter.taxablePaise).toBe(1000000);
    expect(inter.gstPaise).toBe(180000);
    expect(inter.cgstPaise).toBe(0);
    expect(inter.sgstPaise).toBe(0);
    expect(inter.igstPaise).toBe(180000);
    expect(inter.totalPaise).toBe(1180000);
  });
});
