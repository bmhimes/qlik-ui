// Script to generate synthetic 3-year daily sales data
const fs = require('fs');
const path = require('path');

// Seed for reproducible results
function seededRandom(seed) {
    let x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
}

let seed = 12345;
function random() {
    seed++;
    return seededRandom(seed);
}

function randomInRange(min, max) {
    return min + random() * (max - min);
}

// Generate dates from Jan 1, 2021 to Dec 31, 2023
function generateDates(startYear, endYear) {
    const dates = [];
    for (let year = startYear; year <= endYear; year++) {
        for (let month = 0; month < 12; month++) {
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            for (let day = 1; day <= daysInMonth; day++) {
                dates.push(new Date(year, month, day));
            }
        }
    }
    return dates;
}

// Generate sales data with realistic patterns
function generateSalesData(dates) {
    const data = [];

    // Base values
    const baseSales = 10000;
    const baseOrders = 150;
    const baseUnits = 500;

    // Growth rate per year
    const yearlyGrowth = 0.15;

    dates.forEach((date, index) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const dayOfWeek = date.getDay();
        const dayOfYear = Math.floor((date - new Date(year, 0, 0)) / (1000 * 60 * 60 * 24));

        // Year factor (growth over time)
        const yearFactor = 1 + (year - 2021) * yearlyGrowth;

        // Seasonal factor (higher in Q4, lower in Q1)
        const seasonalFactor = 1 + 0.3 * Math.sin((dayOfYear / 365) * 2 * Math.PI - Math.PI / 2);

        // Weekly pattern (weekends are lower)
        const weekendFactor = (dayOfWeek === 0 || dayOfWeek === 6) ? 0.7 : 1.0;

        // Monthly variation
        const monthlyFactor = 1 + 0.1 * Math.sin(month * Math.PI / 6);

        // Holiday bumps
        let holidayFactor = 1;
        if (month === 11 && date.getDate() >= 20) holidayFactor = 1.5; // Christmas
        if (month === 10 && date.getDate() >= 24 && date.getDate() <= 28) holidayFactor = 1.8; // Black Friday
        if (month === 1 && date.getDate() === 14) holidayFactor = 1.3; // Valentine's

        // Random noise
        const noise = 0.85 + random() * 0.3;

        // Calculate values
        const combinedFactor = yearFactor * seasonalFactor * weekendFactor * monthlyFactor * holidayFactor * noise;

        const sales = Math.round(baseSales * combinedFactor);
        const orders = Math.round(baseOrders * combinedFactor * (0.9 + random() * 0.2));
        const units = Math.round(baseUnits * combinedFactor * (0.85 + random() * 0.3));
        const avgOrderValue = Math.round((sales / orders) * 100) / 100;
        const returnsRate = Math.round((2 + random() * 4) * 100) / 100;

        data.push({
            date: date.toISOString().split('T')[0],
            sales: sales,
            orders: orders,
            units: units,
            avgOrderValue: avgOrderValue,
            returnsRate: returnsRate
        });
    });

    return data;
}

// Format as CSV
function toCSV(data) {
    const headers = ['Date', 'Sales', 'Orders', 'Units', 'AvgOrderValue', 'ReturnsRate'];
    const rows = data.map(row => [
        row.date,
        row.sales,
        row.orders,
        row.units,
        row.avgOrderValue,
        row.returnsRate
    ].join(','));

    return [headers.join(','), ...rows].join('\n');
}

// Generate and save
const dates = generateDates(2021, 2023);
const salesData = generateSalesData(dates);
const csv = toCSV(salesData);

const outputPath = path.join(__dirname, 'daily_sales_2021_2023.csv');
fs.writeFileSync(outputPath, csv, 'utf8');

console.log(`Generated ${salesData.length} rows of data`);
console.log(`Saved to: ${outputPath}`);

// Also output some stats
const totalSales = salesData.reduce((sum, row) => sum + row.sales, 0);
const avgSales = Math.round(totalSales / salesData.length);
console.log(`\nData Statistics:`);
console.log(`- Total records: ${salesData.length}`);
console.log(`- Date range: ${salesData[0].date} to ${salesData[salesData.length - 1].date}`);
console.log(`- Total sales: $${totalSales.toLocaleString()}`);
console.log(`- Average daily sales: $${avgSales.toLocaleString()}`);
