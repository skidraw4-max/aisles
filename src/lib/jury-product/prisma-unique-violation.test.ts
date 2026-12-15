import assert from 'node:assert/strict';
import test from 'node:test';
import { isPrismaUniqueViolation } from './prisma-unique-violation';

test('recognizes Prisma and Postgres unique codes', () => {
  assert.equal(isPrismaUniqueViolation({ code: 'P2002' }), true);
  assert.equal(isPrismaUniqueViolation({ code: '23505' }), true);
  assert.equal(isPrismaUniqueViolation({ code: 'P2028' }), false);
});

test('recognizes driver-adapter unique failures wrapped as P2010', () => {
  assert.equal(
    isPrismaUniqueViolation({
      code: 'P2010',
      meta: {
        driverAdapterError: {
          cause: { originalCode: '23505', kind: 'UniqueConstraintViolation' },
        },
      },
    }),
    true,
  );
  assert.equal(
    isPrismaUniqueViolation({
      code: 'P2010',
      meta: { driverAdapterError: { cause: { originalCode: '42703', kind: 'ColumnNotFound' } } },
    }),
    false,
  );
});
