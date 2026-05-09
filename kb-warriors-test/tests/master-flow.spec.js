const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const os = require('os'); // <-- Added OS module

const APP_URL = 'http://localhost:8080'; 
const UNIQUE_ID = Date.now();
const TEST_USER = {
  first: 'Arch',
  last: 'Linux',
  email: `warrior_${UNIQUE_ID}@test.com`,
  password: 'SecurePassword123!',
  college: 'College of Computing Sciences and Engineering'
};

test.describe('Keyboard Warriors - Master Flow', () => {

  test('Complete End-to-End Journey', async ({ page }) => {
    
    // ==========================================
    // PHASE 1: REGISTER & LOGIN
    // ==========================================
    await page.goto(APP_URL);
    
    await page.click('button:has-text("Register")');
    await expect(page.locator('#authTitle')).toHaveText('Create Profile');

    await page.fill('#regFirst', TEST_USER.first);
    await page.fill('#regLast', TEST_USER.last);
    await page.selectOption('#regCollege', TEST_USER.college);
    await page.fill('#authEmail', TEST_USER.email);
    await page.fill('#authPassword', TEST_USER.password);
    
    await page.click('button:has-text("JOIN ARENA")');
    await expect(page.locator('#toastContainer')).toContainText('Registered! Please login to continue.');

    await expect(page.locator('#authTitle')).toHaveText('Warrior Entrance');

    await page.fill('#authEmail', TEST_USER.email);
    await page.fill('#authPassword', TEST_USER.password);
    await page.click('button:has-text("ENTER ARENA")');

    await expect(page.locator('#toastContainer')).toContainText('Login successful!');
    await expect(page.locator('#playerDashboardView')).toBeVisible();
    await expect(page.locator('#userNameDisplay')).toHaveText(`${TEST_USER.first} ${TEST_USER.last}`);

    await page.waitForTimeout(500); 

    // ==========================================
    // PHASE 2: PLAY FULL MATCH
    // ==========================================
    await page.click('button:has-text("Play Global Match")');
    await expect(page.locator('#gameView')).toBeVisible();

    for (let round = 1; round <= 3; round++) {
      await page.waitForSelector('#text > span', { state: 'visible' });
      const wordElements = await page.locator('#text > span').all();
      
      for (const wordEl of wordElements) {
        const wordText = await wordEl.textContent();
        await page.keyboard.type(wordText, { delay: 10 }); 
        await page.keyboard.press('Space');
      }

      if (round < 3) {
        await expect(page.locator('#transitionOverlay')).toBeVisible();
        await page.click('button:has-text("NEXT ROUND")');
      }
    }

    await expect(page.locator('#resultsModal')).toBeVisible();
    
    const finalWpm = await page.locator('#finalWpm').textContent();
    expect(parseInt(finalWpm)).toBeGreaterThan(0); 
    
    await page.click('button:has-text("BACK TO DASHBOARD")');
    await expect(page.locator('#playerTotalMatches')).toHaveText('1');

    await page.waitForTimeout(500);

    // ==========================================
    // PHASE 3: LOGOUT & LOGIN AS ADMIN
    // ==========================================
    await page.click('button:has-text("Logout")');
    await page.click('button:has-text("Logout"):not(.border-gray-600)'); 
    await expect(page.locator('#landingView')).toBeVisible();

    await page.click('button:has-text("Login")');
    
    // NOTE: Make sure this account actually exists as an admin in your Supabase!
    await page.fill('#authEmail', 'admin@admin.com'); 
    await page.fill('#authPassword', '123123'); 
    await page.click('button:has-text("ENTER ARENA")');

    await expect(page.locator('#adminDashboardView')).toBeVisible();
    await page.waitForTimeout(500);

    // ==========================================
    // PHASE 4: ADMIN CONTROLS (EVENT & BAN)
    // ==========================================
    await page.click('#adminTabEvents');
    await page.click('button:has-text("+ Create Event")');
    
    await page.fill('#evTitle', `Automated Midterms ${UNIQUE_ID}`);
    
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const formatDt = (d) => new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString().slice(0,16);
    
    await page.fill('#evRegStart', formatDt(now));
    await page.fill('#evRegEnd', formatDt(tomorrow));
    await page.fill('#evStart', formatDt(now));
    await page.fill('#evEnd', formatDt(tomorrow));

    // THE FIX: Save the file in the OS temp directory so Live Server ignores it
    const tempFilePath = path.join(os.tmpdir(), `test_words_${UNIQUE_ID}.txt`);
    const wordBank = "keyboard, switch, keycap, mechanical, linear, tactile, clicky, keyboard, switch, keycap, artisan, layout, qwerty, pcb, firmware, stabilizers, lube, typing, test, speed";
    fs.writeFileSync(tempFilePath, wordBank);

    await page.setInputFiles('#evWordsFile', tempFilePath);
    await expect(page.locator('#evWordCount')).toContainText('unique words loaded');

    await page.click('#evSubmitBtn');
    await expect(page.locator('#toastContainer')).toContainText('Event created successfully!');
    
    fs.unlinkSync(tempFilePath); 

    await page.click('#adminTabUsers');
    
    const userRow = page.locator('tr', { hasText: `${TEST_USER.first} ${TEST_USER.last}` }).first();
    await userRow.locator('button:has-text("Ban")').click();
    
    await page.click('#banModalConfirmBtn');
    await expect(page.locator('#toastContainer')).toContainText('User banned.');

  });
});
