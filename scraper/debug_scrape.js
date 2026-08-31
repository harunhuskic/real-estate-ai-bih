const puppeteer = require('puppeteer');
const fs = require('fs');

const TEST_URL = 'https://olx.ba/artikal/72434036'; // A URL with KNOWN price

async function debugScrape() {
    const browser = await puppeteer.launch({ headless: false });
    const page = await browser.newPage();
    try {
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
        console.log(`Navigating to ${TEST_URL}...`);
        await page.goto(TEST_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });

        await new Promise(r => setTimeout(r, 5000));

        const debugInfo = await page.evaluate(() => {
            const getTexts = (selector) => Array.from(document.querySelectorAll(selector)).map(el => el.innerText.trim());

            return {
                title: document.querySelector('h1.main-heading')?.innerText,
                kmElements: getTexts('span').filter(t => t.includes('KM')),
                poDogovoru: document.body.innerText.includes('Po dogovoru'),
                h1s: getTexts('h1'),
                h2s: getTexts('h2'),
                priceClasses: getTexts('[class*="price"]'),
                allSpans: getTexts('span').slice(0, 50) // First 50 spans
            };
        });

        const output = JSON.stringify(debugInfo, null, 2);
        fs.writeFileSync('debug_output.txt', output);
        console.log('Debug info saved to debug_output.txt');

    } catch (e) {
        fs.writeFileSync('debug_output.txt', `Error: ${e.message}`);
    } finally {
        await browser.close();
    }
}

debugScrape();
