import { test, expect } from './test-setup.js';
import { LoginPage } from '../app/saucelab/pages/loginPage.js';
import { ProductsPage } from '../app/saucelab/pages/productPage.js';


test.describe('Products Sorting', () => {

    // All sort options and expected first item after sort
    const testParams: [string, string][] = [
        ['Name (A to Z)', 'Sauce Labs Backpack'],
        ['Name (Z to A)', 'Test.allTheThings() T-Shirt (Red)'],
        ['Price (low to high)', 'Sauce Labs Onesie'],
        ['Price (high to low)', 'Sauce Labs Fleece Jacket']
    ];

    for (const params of testParams) {
        test(`Sort by ${params[0]} @feature`, async ({ page }) => {
            const loginPage = new LoginPage(page);
            await loginPage.goto();
            await loginPage.login('standard_user', 'secret_sauce');
            await expect(page).toHaveURL('https://www.saucedemo.com/inventory.html');

            const prodPage = new ProductsPage(page);
            await prodPage.goto();
            await prodPage.prodFilterDropdown.selectOption({ label: params[0] });
            await expect(prodPage.productsList.first().locator('div.inventory_item_name')).toContainText(params[1]);
        });
    };
});
