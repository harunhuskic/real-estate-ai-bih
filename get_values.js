const fs = require('fs');
const csv = require('csv-parser');

const heating = new Set();
const state = new Set();

fs.createReadStream('data/listings.csv')
    .pipe(csv())
    .on('data', (row) => {
        if (row.Heating) heating.add(row.Heating.trim());
        if (row.State) state.add(row.State.trim());
    })
    .on('end', () => {
        const output = `
HEATING_VALUES:
${JSON.stringify([...heating].sort(), null, 2)}

STATE_VALUES:
${JSON.stringify([...state].sort(), null, 2)}
`;
        fs.writeFileSync('values.txt', output);
        console.log('Done');
    });
