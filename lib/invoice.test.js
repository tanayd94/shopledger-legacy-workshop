'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('./invoice');
var pricing = require('./pricing');

test('invoice uses the order GST slab for an HSN order line', function () {
  // Same item shape routes/orders.js stores: HSN is retained, gstRate is absent.
  var items = [{ id: 1, sku: 'RICE-1', name: 'Rice', hsn: '1006', price: 100, qty: 2 }];
  var orderTotals = pricing.computeTotals(items, '');
  var invoiceFigures = invoice.computeInvoiceFigures({ items: items, coupon: '' });

  assert.equal(orderTotals.subtotal, 200);
  assert.equal(orderTotals.tax, 10);
  assert.equal(orderTotals.cgst, 5);
  assert.equal(orderTotals.sgst, 5);
  assert.equal(orderTotals.total, 210);

  assert.equal(invoiceFigures.rows[0].gstPercent, 5);
  assert.equal(invoiceFigures.rows[0].lineTax, 10);
  assert.equal(invoiceFigures.tax, orderTotals.tax);
  assert.equal(invoiceFigures.cgst, orderTotals.cgst);
  assert.equal(invoiceFigures.sgst, orderTotals.sgst);
  assert.equal(invoiceFigures.total, orderTotals.total);

  var html = invoice.render({ id: 1001, date: '29/11/2026', items: items, coupon: '', total: orderTotals.total });
  assert.match(html, /<td>CGST<\/td><td class="r">₹5\.00<\/td>/);
  assert.match(html, /<td>SGST<\/td><td class="r">₹5\.00<\/td>/);
});

test('invoice applies SAVE10 using the same capped discount as order pricing', function () {
  var items = [{ id: 2, sku: 'MISC-1', name: 'Miscellaneous goods', hsn: '9999', price: 1500, qty: 2 }];
  var orderTotals = pricing.computeTotals(items, 'SAVE10');
  var invoiceFigures = invoice.computeInvoiceFigures({ items: items, coupon: 'SAVE10' });

  assert.equal(orderTotals.subtotal, 3000);
  assert.equal(orderTotals.discount, 150);
  assert.equal(orderTotals.tax, 513);
  assert.equal(orderTotals.total, 3363);

  assert.equal(invoiceFigures.subtotal, 3000);
  assert.equal(invoiceFigures.tax, orderTotals.tax);
  assert.equal(invoiceFigures.discount, orderTotals.discount);
  assert.equal(invoiceFigures.total, orderTotals.total);
});
