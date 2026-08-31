const fs = require('fs');
const csv = require('csv-parser');

const results = [];
let missingPrice = 0;
let total = 0;
let naUpit = 0;

fs.createReadStream('data/listings.csv')
    .pipe(csv())
    .on('data', (data) => {
        total++;
        if (!data.Price || data.Price.trim() === '') {
            missingPrice++;
        }
        if (data.Price && data.Price.includes('Na upit')) {
            naUpit++;
        }
    })
    .on('end', () => {
        console.log(`Total rows: ${total}`);
        console.log(`Missing Price (empty): ${missingPrice}`);
        console.log(`'Na upit' in Price: ${naUpit}`);
    });
