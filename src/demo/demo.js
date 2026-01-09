// Demo page JavaScript for Custom Line Chart Extension

(function() {
    'use strict';

    // Global data storage
    let rawData = [];
    let processedData = [];

    // Line dash patterns
    const dashPatterns = {
        solid: '',
        dashed: '8,4',
        dotted: '2,4',
        dashdot: '8,4,2,4',
        dashdotdot: '8,4,2,4,2,4',
        longdash: '16,8',
        shortdash: '4,4',
        shortdot: '2,2'
    };

    // Get D3 curve function based on interpolation type
    function getCurveFunction(interpolation) {
        const curveMap = {
            linear: d3.curveLinear,
            step: d3.curveStep,
            stepBefore: d3.curveStepBefore,
            stepAfter: d3.curveStepAfter,
            basis: d3.curveBasis,
            cardinal: d3.curveCardinal,
            monotone: d3.curveMonotoneX,
            catmullRom: d3.curveCatmullRom
        };
        return curveMap[interpolation] || d3.curveLinear;
    }

    // Generate SVG path for data point shapes
    function getPointPath(shape, size) {
        const r = size / 2;
        const symbolSize = size * size;

        switch (shape) {
            case 'circle':
            case 'circleOpen':
                return d3.symbol().type(d3.symbolCircle).size(symbolSize)();
            case 'square':
            case 'squareOpen':
                return d3.symbol().type(d3.symbolSquare).size(symbolSize)();
            case 'triangle':
            case 'triangleOpen':
                return d3.symbol().type(d3.symbolTriangle).size(symbolSize)();
            case 'triangleDown':
            case 'triangleDownOpen':
                return d3.symbol().type(d3.symbolTriangle).size(symbolSize)();
            case 'diamond':
            case 'diamondOpen':
                return d3.symbol().type(d3.symbolDiamond).size(symbolSize)();
            case 'cross':
                return d3.symbol().type(d3.symbolCross).size(symbolSize)();
            case 'plus':
                const s = r;
                return `M${-s},0 L${s},0 M0,${-s} L0,${s}`;
            case 'star':
                return d3.symbol().type(d3.symbolStar).size(symbolSize)();
            case 'hexagon':
            case 'hexagonOpen':
                const points = [];
                for (let i = 0; i < 6; i++) {
                    const angle = (Math.PI / 3) * i - Math.PI / 2;
                    points.push([r * Math.cos(angle), r * Math.sin(angle)]);
                }
                return 'M' + points.map(p => p.join(',')).join('L') + 'Z';
            default:
                return d3.symbol().type(d3.symbolCircle).size(symbolSize)();
        }
    }

    // Check if shape should be filled or stroked
    function isOpenShape(shape) {
        return shape && shape.toLowerCase().includes('open');
    }

    // Check if shape needs rotation (for triangleDown)
    function getShapeRotation(shape) {
        return (shape === 'triangleDown' || shape === 'triangleDownOpen') ? 180 : 0;
    }

    // Load CSV data
    async function loadData() {
        try {
            const response = await fetch('../../data/daily_sales_2021_2023.csv');
            const text = await response.text();
            const lines = text.trim().split('\n');
            const headers = lines[0].split(',');

            rawData = lines.slice(1).map(line => {
                const values = line.split(',');
                return {
                    date: values[0],
                    sales: parseFloat(values[1]),
                    orders: parseFloat(values[2]),
                    units: parseFloat(values[3]),
                    avgOrderValue: parseFloat(values[4]),
                    returnsRate: parseFloat(values[5])
                };
            });

            console.log(`Loaded ${rawData.length} data rows`);
            processData();
            renderChart();
        } catch (error) {
            console.error('Error loading data:', error);
            document.getElementById('chartWrapper').innerHTML =
                '<div class="loading" style="color: red;">Error loading data. Make sure the CSV file exists.</div>';
        }
    }

    // Process data based on selected date range
    function processData() {
        const dateRange = document.getElementById('dateRange').value;

        if (dateRange === 'monthly') {
            // Aggregate by month
            const monthlyData = {};
            rawData.forEach(row => {
                const monthKey = row.date.substring(0, 7); // YYYY-MM
                if (!monthlyData[monthKey]) {
                    monthlyData[monthKey] = {
                        date: monthKey,
                        sales: 0,
                        orders: 0,
                        units: 0,
                        count: 0
                    };
                }
                monthlyData[monthKey].sales += row.sales;
                monthlyData[monthKey].orders += row.orders;
                monthlyData[monthKey].units += row.units;
                monthlyData[monthKey].count++;
            });

            processedData = Object.values(monthlyData).sort((a, b) => a.date.localeCompare(b.date));
        } else {
            // Filter by number of days from end of 2023
            const days = parseInt(dateRange);
            const endDate = new Date('2023-12-31');
            const startDate = new Date(endDate);
            startDate.setDate(startDate.getDate() - days);

            processedData = rawData.filter(row => {
                const rowDate = new Date(row.date);
                return rowDate >= startDate && rowDate <= endDate;
            });
        }
    }

    // Get settings from controls
    function getLineSettings(lineNum) {
        return {
            color: document.getElementById(`line${lineNum}Color`).value || '#4477AA',
            width: parseFloat(document.getElementById(`line${lineNum}Width`).value) || 2,
            style: document.getElementById(`line${lineNum}Style`).value || 'solid',
            interpolation: document.getElementById(`line${lineNum}Interpolation`).value || 'linear',
            pointShape: document.getElementById(`line${lineNum}PointShape`).value || 'circle',
            pointSize: parseFloat(document.getElementById(`line${lineNum}PointSize`).value) || 6
        };
    }

    function getChartSettings() {
        return {
            title: document.getElementById('chartTitle').value || 'Line Chart',
            showLegend: document.getElementById('showLegend').checked,
            legendPosition: document.getElementById('legendPosition').value,
            showXGrid: document.getElementById('showXGrid').checked,
            showYGrid: document.getElementById('showYGrid').checked,
            gridColor: document.getElementById('gridColor').value || '#E0E0E0',
            enableAnimation: document.getElementById('enableAnimation').checked,
            animationDuration: parseInt(document.getElementById('animationDuration').value) || 750
        };
    }

    // Render the chart
    function renderChart() {
        const container = document.getElementById('chartWrapper');
        container.innerHTML = '';

        if (processedData.length === 0) {
            container.innerHTML = '<div class="loading">No data available</div>';
            return;
        }

        const chartSettings = getChartSettings();
        const showSales = document.getElementById('showSales').checked;
        const showOrders = document.getElementById('showOrders').checked;
        const showUnits = document.getElementById('showUnits').checked;

        // Build lines configuration
        const lines = [];
        if (showSales) {
            const settings = getLineSettings(1);
            lines.push({
                name: 'Sales ($)',
                field: 'sales',
                ...settings
            });
        }
        if (showOrders) {
            const settings = getLineSettings(2);
            lines.push({
                name: 'Orders',
                field: 'orders',
                ...settings
            });
        }
        if (showUnits) {
            const settings = getLineSettings(3);
            lines.push({
                name: 'Units',
                field: 'units',
                ...settings
            });
        }

        if (lines.length === 0) {
            container.innerHTML = '<div class="loading">Select at least one measure to display</div>';
            return;
        }

        // Get container dimensions
        const width = container.clientWidth;
        const height = container.clientHeight;

        // Margins
        const margin = {
            top: chartSettings.title ? 50 : 20,
            right: chartSettings.showLegend && chartSettings.legendPosition === 'right' ? 150 : 30,
            bottom: chartSettings.showLegend && chartSettings.legendPosition === 'bottom' ? 80 : 60,
            left: chartSettings.showLegend && chartSettings.legendPosition === 'left' ? 150 : 70
        };

        if (chartSettings.showLegend && chartSettings.legendPosition === 'top') {
            margin.top += 30;
        }

        const chartWidth = width - margin.left - margin.right;
        const chartHeight = height - margin.top - margin.bottom;

        if (chartWidth <= 0 || chartHeight <= 0) return;

        // Create SVG
        const svg = d3.select(container)
            .append('svg')
            .attr('width', width)
            .attr('height', height);

        // Add title
        if (chartSettings.title) {
            svg.append('text')
                .attr('class', 'chart-title')
                .attr('x', width / 2)
                .attr('y', 25)
                .attr('text-anchor', 'middle')
                .text(chartSettings.title);
        }

        // Create chart group
        const chartGroup = svg.append('g')
            .attr('class', 'chart-area')
            .attr('transform', `translate(${margin.left},${margin.top})`);

        // Create scales
        const xLabels = processedData.map(d => d.date);

        // Sample labels if too many
        let displayLabels = xLabels;
        if (xLabels.length > 30) {
            const step = Math.ceil(xLabels.length / 15);
            displayLabels = xLabels.filter((_, i) => i % step === 0);
        }

        const xScale = d3.scalePoint()
            .domain(xLabels)
            .range([0, chartWidth])
            .padding(0.1);

        // Find y extent across all visible lines
        let allValues = [];
        lines.forEach(line => {
            processedData.forEach(d => {
                if (!isNaN(d[line.field])) {
                    allValues.push(d[line.field]);
                }
            });
        });

        let yMin = d3.min(allValues);
        let yMax = d3.max(allValues);
        const yPadding = (yMax - yMin) * 0.1;
        yMin = yMin - yPadding;
        yMax = yMax + yPadding;

        const yScale = d3.scaleLinear()
            .domain([yMin, yMax])
            .range([chartHeight, 0])
            .nice();

        // Grid lines
        if (chartSettings.showYGrid) {
            chartGroup.append('g')
                .attr('class', 'grid y-grid')
                .call(d3.axisLeft(yScale)
                    .tickSize(-chartWidth)
                    .tickFormat('')
                )
                .selectAll('line')
                .style('stroke', chartSettings.gridColor);
        }

        if (chartSettings.showXGrid) {
            chartGroup.append('g')
                .attr('class', 'grid x-grid')
                .attr('transform', `translate(0,${chartHeight})`)
                .call(d3.axisBottom(xScale)
                    .tickValues(displayLabels)
                    .tickSize(-chartHeight)
                    .tickFormat('')
                )
                .selectAll('line')
                .style('stroke', chartSettings.gridColor);
        }

        // X axis
        const xAxis = d3.axisBottom(xScale)
            .tickValues(displayLabels);

        const xAxisGroup = chartGroup.append('g')
            .attr('class', 'x-axis')
            .attr('transform', `translate(0,${chartHeight})`)
            .call(xAxis);

        // Rotate labels if needed
        if (displayLabels.length > 10) {
            xAxisGroup.selectAll('text')
                .attr('transform', 'rotate(-45)')
                .style('text-anchor', 'end')
                .attr('dx', '-0.5em')
                .attr('dy', '0.5em');
        }

        // Y axis
        chartGroup.append('g')
            .attr('class', 'y-axis')
            .call(d3.axisLeft(yScale).tickFormat(d => {
                if (d >= 1000000) return (d / 1000000).toFixed(1) + 'M';
                if (d >= 1000) return (d / 1000).toFixed(0) + 'K';
                return d;
            }));

        // Tooltip
        const tooltip = d3.select('#tooltip');

        // Draw lines
        const linesGroup = chartGroup.append('g').attr('class', 'lines-group');

        lines.forEach((lineConfig, lineIndex) => {
            const lineData = processedData.filter(d => !isNaN(d[lineConfig.field]));

            const lineGenerator = d3.line()
                .x(d => xScale(d.date))
                .y(d => yScale(d[lineConfig.field]))
                .curve(getCurveFunction(lineConfig.interpolation));

            const linePath = linesGroup.append('path')
                .datum(lineData)
                .attr('class', `line line-${lineIndex}`)
                .attr('fill', 'none')
                .attr('stroke', lineConfig.color)
                .attr('stroke-width', lineConfig.width)
                .attr('stroke-dasharray', dashPatterns[lineConfig.style] || '')
                .attr('d', lineGenerator);

            // Animation
            if (chartSettings.enableAnimation) {
                const totalLength = linePath.node().getTotalLength();
                linePath
                    .attr('stroke-dasharray', `${totalLength} ${totalLength}`)
                    .attr('stroke-dashoffset', totalLength)
                    .transition()
                    .duration(chartSettings.animationDuration)
                    .ease(d3.easeLinear)
                    .attr('stroke-dashoffset', 0)
                    .on('end', function() {
                        d3.select(this).attr('stroke-dasharray', dashPatterns[lineConfig.style] || '');
                    });
            }

            // Data points
            if (lineConfig.pointShape && lineConfig.pointShape !== 'none') {
                const pointsGroup = linesGroup.append('g')
                    .attr('class', `points points-${lineIndex}`);

                const points = pointsGroup.selectAll('.point')
                    .data(lineData)
                    .enter()
                    .append('path')
                    .attr('class', 'point')
                    .attr('d', getPointPath(lineConfig.pointShape, lineConfig.pointSize))
                    .attr('transform', d => {
                        const rotation = getShapeRotation(lineConfig.pointShape);
                        return `translate(${xScale(d.date)},${yScale(d[lineConfig.field])})` +
                            (rotation ? ` rotate(${rotation})` : '');
                    })
                    .attr('fill', isOpenShape(lineConfig.pointShape) ? 'white' : lineConfig.color)
                    .attr('stroke', lineConfig.color)
                    .attr('stroke-width', isOpenShape(lineConfig.pointShape) ? 2 : 0);

                // Animation
                if (chartSettings.enableAnimation) {
                    points
                        .style('opacity', 0)
                        .transition()
                        .delay(chartSettings.animationDuration)
                        .duration(300)
                        .style('opacity', 1);
                }

                // Tooltip interactions
                points
                    .on('mouseover', function(event, d) {
                        tooltip
                            .style('opacity', 1)
                            .html(`
                                <strong>${lineConfig.name}</strong><br/>
                                Date: ${d.date}<br/>
                                Value: ${d[lineConfig.field].toLocaleString()}
                            `)
                            .style('left', (event.pageX + 10) + 'px')
                            .style('top', (event.pageY - 28) + 'px');

                        d3.select(this)
                            .transition()
                            .duration(150)
                            .attr('transform', function() {
                                const x = xScale(d.date);
                                const y = yScale(d[lineConfig.field]);
                                const rotation = getShapeRotation(lineConfig.pointShape);
                                return `translate(${x},${y}) scale(1.3)` +
                                    (rotation ? ` rotate(${rotation})` : '');
                            });
                    })
                    .on('mouseout', function(event, d) {
                        tooltip.style('opacity', 0);

                        d3.select(this)
                            .transition()
                            .duration(150)
                            .attr('transform', function() {
                                const x = xScale(d.date);
                                const y = yScale(d[lineConfig.field]);
                                const rotation = getShapeRotation(lineConfig.pointShape);
                                return `translate(${x},${y})` +
                                    (rotation ? ` rotate(${rotation})` : '');
                            });
                    });
            }
        });

        // Legend
        if (chartSettings.showLegend && lines.length > 0) {
            const legendGroup = svg.append('g').attr('class', 'legend');
            const legendItemWidth = 120;
            const legendItemHeight = 22;

            let legendX, legendY;

            if (chartSettings.legendPosition === 'top') {
                legendX = margin.left;
                legendY = chartSettings.title ? 45 : 10;

                lines.forEach((line, i) => {
                    const itemX = legendX + (i * legendItemWidth);
                    const itemGroup = legendGroup.append('g')
                        .attr('transform', `translate(${itemX},${legendY})`);

                    itemGroup.append('line')
                        .attr('x1', 0)
                        .attr('y1', 10)
                        .attr('x2', 20)
                        .attr('y2', 10)
                        .attr('stroke', line.color)
                        .attr('stroke-width', line.width)
                        .attr('stroke-dasharray', dashPatterns[line.style] || '');

                    if (line.pointShape && line.pointShape !== 'none') {
                        itemGroup.append('path')
                            .attr('d', getPointPath(line.pointShape, Math.min(line.pointSize, 8)))
                            .attr('transform', `translate(10,10)${getShapeRotation(line.pointShape) ? ` rotate(${getShapeRotation(line.pointShape)})` : ''}`)
                            .attr('fill', isOpenShape(line.pointShape) ? 'white' : line.color)
                            .attr('stroke', line.color)
                            .attr('stroke-width', isOpenShape(line.pointShape) ? 1.5 : 0);
                    }

                    itemGroup.append('text')
                        .attr('x', 25)
                        .attr('y', 14)
                        .attr('class', 'legend-text')
                        .text(line.name);
                });
            } else if (chartSettings.legendPosition === 'bottom') {
                legendX = margin.left;
                legendY = height - 25;

                lines.forEach((line, i) => {
                    const itemX = legendX + (i * legendItemWidth);
                    const itemGroup = legendGroup.append('g')
                        .attr('transform', `translate(${itemX},${legendY})`);

                    itemGroup.append('line')
                        .attr('x1', 0)
                        .attr('y1', 10)
                        .attr('x2', 20)
                        .attr('y2', 10)
                        .attr('stroke', line.color)
                        .attr('stroke-width', line.width)
                        .attr('stroke-dasharray', dashPatterns[line.style] || '');

                    if (line.pointShape && line.pointShape !== 'none') {
                        itemGroup.append('path')
                            .attr('d', getPointPath(line.pointShape, Math.min(line.pointSize, 8)))
                            .attr('transform', `translate(10,10)${getShapeRotation(line.pointShape) ? ` rotate(${getShapeRotation(line.pointShape)})` : ''}`)
                            .attr('fill', isOpenShape(line.pointShape) ? 'white' : line.color)
                            .attr('stroke', line.color)
                            .attr('stroke-width', isOpenShape(line.pointShape) ? 1.5 : 0);
                    }

                    itemGroup.append('text')
                        .attr('x', 25)
                        .attr('y', 14)
                        .attr('class', 'legend-text')
                        .text(line.name);
                });
            } else if (chartSettings.legendPosition === 'right') {
                legendX = width - 140;
                legendY = margin.top;

                lines.forEach((line, i) => {
                    const itemY = legendY + (i * legendItemHeight);
                    const itemGroup = legendGroup.append('g')
                        .attr('transform', `translate(${legendX},${itemY})`);

                    itemGroup.append('line')
                        .attr('x1', 0)
                        .attr('y1', 10)
                        .attr('x2', 20)
                        .attr('y2', 10)
                        .attr('stroke', line.color)
                        .attr('stroke-width', line.width)
                        .attr('stroke-dasharray', dashPatterns[line.style] || '');

                    if (line.pointShape && line.pointShape !== 'none') {
                        itemGroup.append('path')
                            .attr('d', getPointPath(line.pointShape, Math.min(line.pointSize, 8)))
                            .attr('transform', `translate(10,10)${getShapeRotation(line.pointShape) ? ` rotate(${getShapeRotation(line.pointShape)})` : ''}`)
                            .attr('fill', isOpenShape(line.pointShape) ? 'white' : line.color)
                            .attr('stroke', line.color)
                            .attr('stroke-width', isOpenShape(line.pointShape) ? 1.5 : 0);
                    }

                    itemGroup.append('text')
                        .attr('x', 25)
                        .attr('y', 14)
                        .attr('class', 'legend-text')
                        .text(line.name);
                });
            } else if (chartSettings.legendPosition === 'left') {
                legendX = 10;
                legendY = margin.top;

                lines.forEach((line, i) => {
                    const itemY = legendY + (i * legendItemHeight);
                    const itemGroup = legendGroup.append('g')
                        .attr('transform', `translate(${legendX},${itemY})`);

                    itemGroup.append('line')
                        .attr('x1', 0)
                        .attr('y1', 10)
                        .attr('x2', 20)
                        .attr('y2', 10)
                        .attr('stroke', line.color)
                        .attr('stroke-width', line.width)
                        .attr('stroke-dasharray', dashPatterns[line.style] || '');

                    if (line.pointShape && line.pointShape !== 'none') {
                        itemGroup.append('path')
                            .attr('d', getPointPath(line.pointShape, Math.min(line.pointSize, 8)))
                            .attr('transform', `translate(10,10)${getShapeRotation(line.pointShape) ? ` rotate(${getShapeRotation(line.pointShape)})` : ''}`)
                            .attr('fill', isOpenShape(line.pointShape) ? 'white' : line.color)
                            .attr('stroke', line.color)
                            .attr('stroke-width', isOpenShape(line.pointShape) ? 1.5 : 0);
                    }

                    itemGroup.append('text')
                        .attr('x', 25)
                        .attr('y', 14)
                        .attr('class', 'legend-text')
                        .text(line.name);
                });
            }
        }
    }

    // Setup event listeners
    function setupEventListeners() {
        // Refresh button
        document.getElementById('refreshChart').addEventListener('click', () => {
            processData();
            renderChart();
        });

        // Date range change
        document.getElementById('dateRange').addEventListener('change', () => {
            processData();
            renderChart();
        });

        // Measure checkboxes
        ['showSales', 'showOrders', 'showUnits'].forEach(id => {
            document.getElementById(id).addEventListener('change', function() {
                // Show/hide line controls
                document.getElementById('line2Controls').style.display =
                    document.getElementById('showOrders').checked ? 'block' : 'none';
                document.getElementById('line3Controls').style.display =
                    document.getElementById('showUnits').checked ? 'block' : 'none';
                renderChart();
            });
        });

        // Update slider value displays
        const sliders = [
            { slider: 'line1Width', display: 'line1WidthVal' },
            { slider: 'line1PointSize', display: 'line1PointSizeVal' },
            { slider: 'line2Width', display: 'line2WidthVal' },
            { slider: 'line2PointSize', display: 'line2PointSizeVal' },
            { slider: 'line3Width', display: 'line3WidthVal' },
            { slider: 'line3PointSize', display: 'line3PointSizeVal' },
            { slider: 'animationDuration', display: 'animationDurationVal' }
        ];

        sliders.forEach(({ slider, display }) => {
            const sliderEl = document.getElementById(slider);
            const displayEl = document.getElementById(display);
            if (sliderEl && displayEl) {
                sliderEl.addEventListener('input', () => {
                    displayEl.textContent = sliderEl.value;
                });
            }
        });

        // Auto-refresh on control changes (with debounce)
        let refreshTimeout;
        const autoRefreshInputs = [
            'line1Color', 'line1Width', 'line1Style', 'line1Interpolation', 'line1PointShape', 'line1PointSize',
            'line2Color', 'line2Width', 'line2Style', 'line2Interpolation', 'line2PointShape', 'line2PointSize',
            'line3Color', 'line3Width', 'line3Style', 'line3Interpolation', 'line3PointShape', 'line3PointSize',
            'chartTitle', 'showLegend', 'legendPosition', 'showXGrid', 'showYGrid', 'gridColor',
            'enableAnimation', 'animationDuration'
        ];

        autoRefreshInputs.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('input', () => {
                    clearTimeout(refreshTimeout);
                    refreshTimeout = setTimeout(renderChart, 300);
                });
                el.addEventListener('change', () => {
                    clearTimeout(refreshTimeout);
                    renderChart();
                });
            }
        });

        // Window resize
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(renderChart, 250);
        });
    }

    // Initialize
    document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('chartWrapper').innerHTML = '<div class="loading">Loading data...</div>';
        setupEventListeners();
        loadData();
    });

})();
