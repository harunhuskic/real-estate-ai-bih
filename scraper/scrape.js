const puppeteer = require('puppeteer');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const fs = require('fs');

const OUTPUT_FILE = 'data/listings.csv';
// Base search URL without the page parameter
const SEARCH_URL_BASE = 'https://olx.ba/pretraga?category_id=23&attr_encoded=1&attr=373031322850726f64616a61293a37343032285374616e29&canton=9&cities=';

const csvWriter = createCsvWriter({
    path: OUTPUT_FILE,
    header: [
        { id: 'title', title: 'Title' },
        { id: 'price', title: 'Price' },
        { id: 'location', title: 'Location' },
        { id: 'area', title: 'Area_m2' },
        { id: 'rooms', title: 'Rooms' },
        { id: 'floor', title: 'Floor' },
        { id: 'heating', title: 'Heating' },
        { id: 'state', title: 'State' },
        { id: 'year_built', title: 'Year_Built' },
        { id: 'bathrooms', title: 'Bathrooms' },
        { id: 'address', title: 'Address' },
        { id: 'url', title: 'URL' }
    ],
    append: true // Append to file instead of overwrite for safety
});

// Create a separate writer for the header init if file doesn't exist
const headerWriter = createCsvWriter({
    path: OUTPUT_FILE,
    header: [
        { id: 'title', title: 'Title' },
        { id: 'price', title: 'Price' },
        { id: 'location', title: 'Location' },
        { id: 'area', title: 'Area_m2' },
        { id: 'rooms', title: 'Rooms' },
        { id: 'floor', title: 'Floor' },
        { id: 'heating', title: 'Heating' },
        { id: 'state', title: 'State' },
        { id: 'year_built', title: 'Year_Built' },
        { id: 'bathrooms', title: 'Bathrooms' },
        { id: 'address', title: 'Address' },
        { id: 'url', title: 'URL' }
    ]
});

async function scrapeListing(browser, url) {
    const page = await browser.newPage();
    try {
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

        const data = await page.evaluate(() => {
            const getText = (selector) => {
                const el = document.querySelector(selector);
                return el ? el.innerText.trim() : '';
            };

            const title = getText('h1.main-title-listing') || getText('h1.main-heading');

            const allSpans = Array.from(document.querySelectorAll('span'));
            const priceEl = allSpans.find(s => s.innerText.includes('KM'));
            let price = priceEl ? priceEl.innerText.trim() : '';

            if (!price) {
                // Try specific price classes if KM span was not found
                const priceClassEl = document.querySelector('.price-heading') ||
                    document.querySelector('[class*="price-heading"]') ||
                    document.querySelector('[class*="Price"]');
                if (priceClassEl) {
                    price = priceClassEl.innerText.trim();
                }
            }

            // Fallback checking for "Na upit" or "Po dogovoru" specifically in the whole body if still empty
            if (!price) {
                if (document.body.innerText.includes('Na upit')) price = 'Na upit';
                else if (document.body.innerText.includes('Po dogovoru')) price = 'Po dogovoru';
            }

            const attributes = {};
            const labelsMap = {
                'Stanje': 'state',
                'Broj soba': 'rooms',
                'Kvadrata': 'area',
                'Sprat': 'floor',
                'Vrsta grijanja': 'heating',
                'Godina izgradnje': 'year_built',
                'Broj kupatila': 'bathrooms',
                'Adresa': 'address',
                'Lokacija': 'location'
            };

            const h4s = Array.from(document.querySelectorAll('h4'));
            h4s.forEach(h4 => {
                const labelText = h4.innerText.trim();
                const mappedKey = labelsMap[labelText];

                if (mappedKey) {
                    const parent = h4.parentElement;
                    if (parent && parent.children.length >= 2) {
                        if (parent.children[0] === h4) {
                            attributes[mappedKey] = parent.children[1].innerText.trim();
                        }
                    }
                    if (!attributes[mappedKey]) {
                        let sibling = h4.nextElementSibling;
                        if (sibling) {
                            attributes[mappedKey] = sibling.innerText.trim();
                        }
                    }
                }
            });

            return {
                title,
                price,
                ...attributes
            };
        });

        return { ...data, url };

    } catch (e) {
        console.error(`Failed to scrape ${url}: ${e.message}`);
        return null;
    } finally {
        await page.close();
    }
}

const csvParser = require('csv-parser');

async function fixMissingPrices() {
    console.log('Starting missing price fix...');
    const browser = await puppeteer.launch({ headless: false });

    // Read all records
    const records = [];
    if (fs.existsSync(OUTPUT_FILE)) {
        await new Promise((resolve, reject) => {
            fs.createReadStream(OUTPUT_FILE)
                .pipe(csvParser())
                .on('data', (data) => records.push(data))
                .on('end', resolve)
                .on('error', reject);
        });
    }

    console.log(`Loaded ${records.length} records.`);

    let updatedCount = 0;

    // Process records with missing prices
    for (let i = 0; i < records.length; i++) {
        if (updatedCount >= 5) break; // LIMIT FOR TESTING
        const record = records[i];
        if (!record.Price || record.Price.trim() === '') {
            console.log(`[${i + 1}/${records.length}] Missing price for: ${record.URL}`);

            try {
                const newData = await scrapeListing(browser, record.URL);
                if (newData) {
                    // Update the record with ALL new data (in case other things were missing)
                    // Map new data keys (lowercase) to CSV headers (Capitalized in some cases based on previous file, but wait, the writer uses lowercase IDs but titles are Capitalized. csv-parser returns keys as they are in the header line).
                    // The header line in the file: Title,Price,Location...
                    // The scrapeListing returns: title, price, location...

                    // We need to map scrape result to record keys
                    record.Title = newData.title;
                    record.Price = newData.price;
                    record.Location = newData.location;
                    record.Area_m2 = newData.area;
                    record.Rooms = newData.rooms;
                    record.Floor = newData.floor;
                    record.Heating = newData.heating;
                    record.State = newData.state;
                    record.Year_Built = newData.year_built;
                    record.Bathrooms = newData.bathrooms;
                    record.Address = newData.address;
                    // URL is same

                    console.log(`   -> Found price: ${record.Price}`);
                    updatedCount++;
                }
            } catch (err) {
                console.error(`   -> Failed to re-scrape: ${err.message}`);
            }

            // Random delay
            await new Promise(r => setTimeout(r, 1000 + Math.random() * 2000));
        }
    }

    await browser.close();

    if (updatedCount > 0) {
        // Rewrite the file
        // We need to use createObjectCsvWriter again but purely with the records
        // Keys in 'records' match the Title, Price... from the file header.
        // We need to map them back to the IDs expected by the writer IF we used the same writer.
        // Or simply use a new writer that matches the keys we have now.

        // The existing headerWriter uses IDs: title, price...
        // But csv-parser gave us keys: Title, Price...

        // Let's simply write it back manually or map it. mapping is safer.
        const mappedRecords = records.map(r => ({
            title: r.Title,
            price: r.Price,
            location: r.Location,
            area: r.Area_m2,
            rooms: r.Rooms,
            floor: r.Floor,
            heating: r.Heating,
            state: r.State,
            year_built: r.Year_Built,
            bathrooms: r.Bathrooms,
            address: r.Address,
            url: r.URL
        }));

        const writer = createCsvWriter({
            path: OUTPUT_FILE,
            header: [
                { id: 'title', title: 'Title' },
                { id: 'price', title: 'Price' },
                { id: 'location', title: 'Location' },
                { id: 'area', title: 'Area_m2' },
                { id: 'rooms', title: 'Rooms' },
                { id: 'floor', title: 'Floor' },
                { id: 'heating', title: 'Heating' },
                { id: 'state', title: 'State' },
                { id: 'year_built', title: 'Year_Built' },
                { id: 'bathrooms', title: 'Bathrooms' },
                { id: 'address', title: 'Address' },
                { id: 'url', title: 'URL' }
            ]
        });

        await writer.writeRecords(mappedRecords);
        console.log(`Updated ${updatedCount} records and saved to ${OUTPUT_FILE}`);
    } else {
        console.log('No records updated.');
    }
}

// Check for command line arg
const args = process.argv.slice(2);
if (args.includes('--fix-missing')) {
    fixMissingPrices();
} else {
    run();
}
