# ShelfSense — Inventory Consistency

## Problem Statement

A multi-store reservation system faces two classic concurrency problems:
1. **Overselling:** Two users simultaneously reserve the last unit
2. **Double stock restoration:** A reservation expiring simultaneously with a manual cancellation

## Solution: Atomic MongoDB Operations

### Reservation Creation (Prevents Overselling)

```js
// ATOMIC: Check availability AND increment reserved in one operation
const product = await Product.findOneAndUpdate(
  {
    _id: productId,
    $expr: {
      $gte: [
        { $subtract: ['$stockQuantity', { $ifNull: ['$reservedQuantity', 0] }] },
        reqQty,  // requested quantity
      ],
    },
  },
  { $inc: { reservedQuantity: reqQty } },
  { new: true }
);

if (!product) {
  return res.status(400).json({ message: 'Quantity no longer available.' });
}
```

**Why this works:** MongoDB's `findOneAndUpdate` is atomic at the document level. The condition check and increment happen as a single operation — no two requests can both see `availableStock >= reqQty` and both succeed.

### Status Transitions (Prevents Double Restoration)

All status changes use a conditional update pattern:

```js
// ATOMIC: Only transition if still ACTIVE
const updated = await Reservation.findOneAndUpdate(
  { _id: id, status: 'ACTIVE' },  // ← Guard condition
  { status: 'EXPIRED' },
  { new: true }
);

if (!updated) return; // Already handled — skip restoration
```

This ensures that if the cleanup job and a manual cancellation race, only one will win the status transition. The other will get `null` and skip the stock restoration.

### Expiry Cleanup (Idempotent)

The cleanup job runs every 30 seconds:

1. Find `ACTIVE` reservations with `expiresAt < now`
2. For each: atomic status transition `ACTIVE → EXPIRED`
3. If transition succeeds: restore `reservedQuantity`
4. If transition returns null: already handled — no double restoration

**Survives restarts:** On restart, the cleanup job immediately scans for any expired-but-still-ACTIVE reservations and handles them.

## Stock Formula

```
availableStock = stockQuantity - reservedQuantity
```

- `stockQuantity`: Physical units on shelf
- `reservedQuantity`: Units held by ACTIVE reservations
- `availableStock`: What customers can actually reserve (virtual field)

On **completion**: both `stockQuantity` and `reservedQuantity` decrease (item physically left store)  
On **cancellation/expiry**: only `reservedQuantity` decreases (item back on shelf)

## Consistency Boundaries

| Operation | Atomic? | Race-safe? |
|-----------|---------|------------|
| Reserve item | ✅ Single `findOneAndUpdate` | ✅ |
| Cancel reservation | ✅ Conditional status update | ✅ |
| Complete reservation | ✅ Conditional status update | ✅ |
| Expire reservation (cleanup) | ✅ Conditional status update | ✅ |
| Update stock quantity (retailer) | ⚠️ Simple `save()` | ⚠️ Could conflict with concurrent reservations |

> **Known limitation:** Manual stock updates by retailers use `product.save()` without optimistic concurrency control. For high-traffic production use, add a `version` field and use Mongoose's `versionKey` or MongoDB's `findOneAndUpdate` with `$inc` for stock adjustments.
