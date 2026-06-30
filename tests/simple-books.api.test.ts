import fs from 'fs';
import path from 'path';
import { test, expect, type TestInfo } from '@playwright/test';

const API_BASE = 'https://simple-books-api.click';
const apiResultsDir = path.resolve(process.cwd(), 'api-results');

const randomClient = () => {
  const now = Date.now();
  return {
    clientName: `playwright-client-${now}`,
    clientEmail: `playwright-${now}@example.com`,
  };
};

const saveApiResult = async (testInfo: TestInfo, key: string, data: unknown) => {
  await fs.promises.mkdir(apiResultsDir, { recursive: true });
  const fileName = `${testInfo.project?.name ?? 'api'}_${testInfo.title.replace(/[^a-zA-Z0-9-_]/g, '_')}_${key}.json`;
  const filePath = path.join(apiResultsDir, fileName);
  await fs.promises.writeFile(filePath, JSON.stringify(data, null, 2));
};

test.describe('Simple Books API @api', () => {
  test('GET /status returns API health', async ({ request }, testInfo) => {
    const response = await request.get(`${API_BASE}/status`);
    expect(response.status()).toBe(200);
    const body = await response.json();
    await saveApiResult(testInfo, 'status', body);
    expect(body).toMatchObject({ status: 'OK' });
  });

  test('GET /books returns book list and supports query params', async ({ request }, testInfo) => {
    const response = await request.get(`${API_BASE}/books?limit=5&type=fiction`);
    expect(response.status()).toBe(200);
    const books = await response.json();
    await saveApiResult(testInfo, 'books_list', books);
    expect(Array.isArray(books)).toBe(true);
    expect(books.length).toBeGreaterThan(0);
    expect(books.length).toBeLessThanOrEqual(5);
    expect(books[0]).toHaveProperty('id');
    expect(books[0]).toHaveProperty('name');
    expect(books[0]).toHaveProperty('type', 'fiction');
  });

  test('GET /books/:bookId returns single book details', async ({ request }, testInfo) => {
    const listResponse = await request.get(`${API_BASE}/books`);
    expect(listResponse.status()).toBe(200);
    const books = await listResponse.json();
    await saveApiResult(testInfo, 'books_list', books);
    expect(books.length).toBeGreaterThan(0);

    const firstBookId = books[0].id;
    const singleResponse = await request.get(`${API_BASE}/books/${firstBookId}`);
    expect(singleResponse.status()).toBe(200);
    const book = await singleResponse.json();
    await saveApiResult(testInfo, 'single_book', book);
    expect(book).toHaveProperty('id', firstBookId);
    expect(book).toHaveProperty('name');
  });

  test('Authenticated order lifecycle: create, patch, delete', async ({ request }, testInfo) => {
    const client = randomClient();
    const authResponse = await request.post(`${API_BASE}/api-clients/`, {
      data: client,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    expect(authResponse.status()).toBe(201);
    const authBody = await authResponse.json();
    await saveApiResult(testInfo, 'auth', authBody);
    expect(authBody).toHaveProperty('accessToken');
    const token = authBody.accessToken;

    const booksResponse = await request.get(`${API_BASE}/books?limit=1`);
    expect(booksResponse.status()).toBe(200);
    const books = await booksResponse.json();
    await saveApiResult(testInfo, 'books_for_order', books);
    const bookId = books[0].id || books[0].bookId || books[0].isbn;

    const createOrder = await request.post(`${API_BASE}/orders`, {
      data: {
        bookId,
        customerName: 'Playwright API User',
      },
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    expect(createOrder.status()).toBe(201);
    const orderBody = await createOrder.json();
    await saveApiResult(testInfo, 'order_created', orderBody);
    expect(orderBody).toHaveProperty('orderId');
    const orderId = orderBody.orderId;

    const getOrder = await request.get(`${API_BASE}/orders/${orderId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    expect(getOrder.status()).toBe(200);
    const retrievedOrder = await getOrder.json();
    await saveApiResult(testInfo, 'order_retrieved', retrievedOrder);
    expect(retrievedOrder).toHaveProperty('customerName', 'Playwright API User');

    const patchOrder = await request.patch(`${API_BASE}/orders/${orderId}`, {
      data: { customerName: 'Playwright API User Updated' },
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    expect(patchOrder.status()).toBe(204);

    const getUpdatedOrder = await request.get(`${API_BASE}/orders/${orderId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    expect(getUpdatedOrder.status()).toBe(200);
    const updatedOrder = await getUpdatedOrder.json();
    await saveApiResult(testInfo, 'order_updated', updatedOrder);
    expect(updatedOrder).toHaveProperty('customerName', 'Playwright API User Updated');

    const deleteOrder = await request.delete(`${API_BASE}/orders/${orderId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    expect(deleteOrder.status()).toBe(204);

    const getDeleted = await request.get(`${API_BASE}/orders/${orderId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    await saveApiResult(testInfo, 'order_deleted_status', { status: getDeleted.status(), body: await getDeleted.text() });
    expect(getDeleted.status()).toBe(404);
  });

  test('POST /orders without auth fails with 401', async ({ request }, testInfo) => {
    const response = await request.post(`${API_BASE}/orders`, {
      data: {
        bookId: 1,
        customerName: 'Unauthorized User',
      },
      headers: {
        'Content-Type': 'application/json',
      },
    });
    const responseBody = await response.text();
    await saveApiResult(testInfo, 'unauthorized_order', { status: response.status(), body: responseBody });
    expect(response.status()).toBe(401);
  });
});
