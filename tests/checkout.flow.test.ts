import { test, expect } from './test-setup.js';
import { LoginPage } from '../app/saucelab/pages/loginPage.js';
import { CartPage } from '../app/saucelab/pages/cartPage.js';
import { CheckoutAddrPage } from '../app/saucelab/pages/checkout/checkoutAddressPage.js';
import { CheckoutCompletePage } from '../app/saucelab/pages/checkout/checkoutCompletePage.js';
import { CheckoutOverviewPage } from '../app/saucelab/pages/checkout/checkoutOverviewPage.js';
import { ProductsPage } from '../app/saucelab/pages/productPage.js';


test.describe('Item checkout', () => {

    test('Successful checkout @flow', async ({ page }) => {
        const loginPage = new LoginPage(page);
        await loginPage.goto();
        await loginPage.login('standard_user', 'secret_sauce');
        await expect(page).toHaveURL('https://www.saucedemo.com/inventory.html');

        const prodPage = new ProductsPage(page);
        await prodPage.goto();
        await prodPage.productsList.first().locator('div.pricebar >> text=Add to cart').click();
        await prodPage.cartButton.click();

        const cartPage = new CartPage(page);
        await expect(cartPage.cartItemsList.first().locator('div.inventory_item_name')).toContainText('Sauce Labs Backpack');
        await cartPage.checkoutButton.click();

        // Checkout
        const checkoutAddr = new CheckoutAddrPage(page);
        await checkoutAddr.firstNameTextbox.fill('Tony');
        await checkoutAddr.lastNameTextbox.fill('Stark');
        await checkoutAddr.postcodeTextbox.fill('12345');
        await checkoutAddr.continueButton.click();

        const checkoutOverview = new CheckoutOverviewPage(page);
        await expect(checkoutOverview.cartItemsList.first().locator('div.inventory_item_name')).toContainText('Sauce Labs Backpack');
        await expect(checkoutOverview.cartTotalSummary).toContainText('Total: $32.39');
        await checkoutOverview.finishButton.click();

        // Confirmation order
        const checkoutConfirm = new CheckoutCompletePage(page);
        await expect(checkoutConfirm.completeTitle).toHaveText('Thank you for your order!');
        await expect(checkoutConfirm.completeMessage).toContainText('Your order has been dispatched, and will arrive just as fast as the pony can get there!');
        await checkoutConfirm.backHomeButton.click();
        await page.waitForURL('/inventory.html');

    });
});
