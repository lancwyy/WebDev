import path from 'node:path';

const TAX = 0.05;

export function withTax(price) { return Math.round(price * (1 + TAX)); }

export default class Cart {
  constructor() { this.items = []; }
  add(name, price) { this.items.push({ name, price }); return this; }
  total() { return this.items.reduce((s, i) => s + withTax(i.price), 0); }
}

export const dataDir = path.join(import.meta.dirname, 'data');
