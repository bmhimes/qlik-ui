define([
    'qlik',
    'jquery',
    'd3',
    './properties',
    'css!./line-chart.css'
], function(qlik, $, d3, properties) {
    'use strict';

    // Default colors for lines
    var defaultColors = [
        '#4477AA', '#EE6677', '#228833', '#CCBB44', '#66CCEE',
        '#AA3377', '#BBBBBB', '#000000', '#FF6600', '#9933FF'
    ];

    // Line dash patterns
    var dashPatterns = {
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
        var curveMap = {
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
        var r = size / 2;
        var paths = {
            circle: function() {
                return d3.symbol().type(d3.symbolCircle).size(size * size)();
            },
            circleOpen: function() {
                return d3.symbol().type(d3.symbolCircle).size(size * size)();
            },
            square: function() {
                return d3.symbol().type(d3.symbolSquare).size(size * size)();
            },
            squareOpen: function() {
                return d3.symbol().type(d3.symbolSquare).size(size * size)();
            },
            triangle: function() {
                return d3.symbol().type(d3.symbolTriangle).size(size * size)();
            },
            triangleOpen: function() {
                return d3.symbol().type(d3.symbolTriangle).size(size * size)();
            },
            triangleDown: function() {
                return d3.symbol().type(d3.symbolTriangle).size(size * size)();
            },
            triangleDownOpen: function() {
                return d3.symbol().type(d3.symbolTriangle).size(size * size)();
            },
            diamond: function() {
                return d3.symbol().type(d3.symbolDiamond).size(size * size)();
            },
            diamondOpen: function() {
                return d3.symbol().type(d3.symbolDiamond).size(size * size)();
            },
            cross: function() {
                return d3.symbol().type(d3.symbolCross).size(size * size)();
            },
            plus: function() {
                var s = r;
                return 'M' + (-s) + ',0 L' + s + ',0 M0,' + (-s) + ' L0,' + s;
            },
            star: function() {
                return d3.symbol().type(d3.symbolStar).size(size * size)();
            },
            hexagon: function() {
                var points = [];
                for (var i = 0; i < 6; i++) {
                    var angle = (Math.PI / 3) * i - Math.PI / 2;
                    points.push([r * Math.cos(angle), r * Math.sin(angle)]);
                }
                return 'M' + points.map(function(p) { return p.join(','); }).join('L') + 'Z';
            },
            hexagonOpen: function() {
                var points = [];
                for (var i = 0; i < 6; i++) {
                    var angle = (Math.PI / 3) * i - Math.PI / 2;
                    points.push([r * Math.cos(angle), r * Math.sin(angle)]);
                }
                return 'M' + points.map(function(p) { return p.join(','); }).join('L') + 'Z';
            }
        };
        return paths[shape] ? paths[shape]() : paths.circle();
    }

    // Check if shape should be filled or stroked
    function isOpenShape(shape) {
        return shape && shape.toLowerCase().indexOf('open') !== -1;
    }

    // Check if shape needs rotation (for triangleDown)
    function getShapeRotation(shape) {
        return (shape === 'triangleDown' || shape === 'triangleDownOpen') ? 180 : 0;
    }

    return {
        definition: properties,
        initialProperties: {
            qHyperCubeDef: {
                qDimensions: [],
                qMeasures: [],
                qInitialDataFetch: [{
                    qWidth: 11,
                    qHeight: 1000
                }]
            },
            props: {
                showTitle: true,
                titleText: 'Line Chart',
                showXGrid: false,
                showYGrid: true,
                gridColor: '#E0E0E0',
                showLegend: true,
                legendPosition: 'top',
                xAxisLabel: '',
                yAxisLabel: '',
                yAxisMin: null,
                yAxisMax: null,
                enableAnimation: true,
                animationDuration: 750,
                showTooltip: true
            }
        },
        support: {
            snapshot: true,
            export: true,
            exportData: true
        },
        paint: function($element, layout) {
            var self = this;
            var hypercube = layout.qHyperCube;
            var props = layout.props || {};

            // Clear previous content
            $element.empty();

            // Create container
            var $container = $('<div class="qlik-line-chart"></div>');
            $element.append($container);

            // Get dimensions
            var width = $element.width();
            var height = $element.height();

            // Margins
            var margin = {
                top: props.showTitle ? 50 : 20,
                right: props.showLegend && props.legendPosition === 'right' ? 150 : 30,
                bottom: props.showLegend && props.legendPosition === 'bottom' ? 80 : 50,
                left: props.showLegend && props.legendPosition === 'left' ? 150 : 60
            };

            if (props.showLegend && props.legendPosition === 'top') {
                margin.top += 30;
            }

            var chartWidth = width - margin.left - margin.right;
            var chartHeight = height - margin.top - margin.bottom;

            if (chartWidth <= 0 || chartHeight <= 0) {
                return;
            }

            // Create SVG
            var svg = d3.select($container[0])
                .append('svg')
                .attr('width', width)
                .attr('height', height)
                .attr('class', 'line-chart-svg');

            // Add title
            if (props.showTitle && props.titleText) {
                svg.append('text')
                    .attr('class', 'chart-title')
                    .attr('x', width / 2)
                    .attr('y', 25)
                    .attr('text-anchor', 'middle')
                    .text(props.titleText);
            }

            // Create chart group
            var chartGroup = svg.append('g')
                .attr('class', 'chart-area')
                .attr('transform', 'translate(' + margin.left + ',' + margin.top + ')');

            // Extract data
            var dataMatrix = hypercube.qDataPages[0] ? hypercube.qDataPages[0].qMatrix : [];
            var dimensionInfo = hypercube.qDimensionInfo[0];
            var measureInfos = hypercube.qMeasureInfo;

            if (!dataMatrix.length || !measureInfos.length) {
                chartGroup.append('text')
                    .attr('x', chartWidth / 2)
                    .attr('y', chartHeight / 2)
                    .attr('text-anchor', 'middle')
                    .attr('class', 'no-data-message')
                    .text('No data available');
                return;
            }

            // Prepare data for each measure (line)
            var linesData = measureInfos.map(function(measureInfo, measureIndex) {
                var measureDef = hypercube.qMeasureInfo[measureIndex];
                return {
                    name: measureInfo.qFallbackTitle,
                    color: measureDef.lineColor || defaultColors[measureIndex % defaultColors.length],
                    width: measureDef.lineWidth || 2,
                    style: measureDef.lineStyle || 'solid',
                    interpolation: measureDef.lineInterpolation || 'linear',
                    pointShape: measureDef.pointShape || 'circle',
                    pointSize: measureDef.pointSize || 6,
                    pointColor: measureDef.useLineColorForPoint !== false ?
                        (measureDef.lineColor || defaultColors[measureIndex % defaultColors.length]) :
                        (measureDef.pointColor || measureDef.lineColor || defaultColors[measureIndex % defaultColors.length]),
                    values: dataMatrix.map(function(row, i) {
                        return {
                            x: row[0].qText,
                            xNum: row[0].qNum,
                            y: row[measureIndex + 1].qNum,
                            yText: row[measureIndex + 1].qText
                        };
                    }).filter(function(d) {
                        return !isNaN(d.y);
                    })
                };
            });

            // Create scales
            var xLabels = dataMatrix.map(function(row) { return row[0].qText; });
            var xScale = d3.scalePoint()
                .domain(xLabels)
                .range([0, chartWidth])
                .padding(0.5);

            var allValues = [];
            linesData.forEach(function(line) {
                line.values.forEach(function(d) {
                    allValues.push(d.y);
                });
            });

            var yMin = props.yAxisMin !== null && props.yAxisMin !== undefined ?
                props.yAxisMin : d3.min(allValues);
            var yMax = props.yAxisMax !== null && props.yAxisMax !== undefined ?
                props.yAxisMax : d3.max(allValues);

            // Add some padding to y-axis
            var yPadding = (yMax - yMin) * 0.1;
            if (props.yAxisMin === null || props.yAxisMin === undefined) {
                yMin = yMin - yPadding;
            }
            if (props.yAxisMax === null || props.yAxisMax === undefined) {
                yMax = yMax + yPadding;
            }

            var yScale = d3.scaleLinear()
                .domain([yMin, yMax])
                .range([chartHeight, 0])
                .nice();

            // Create axes
            var xAxis = d3.axisBottom(xScale);
            var yAxis = d3.axisLeft(yScale);

            // Add grid lines
            if (props.showYGrid) {
                chartGroup.append('g')
                    .attr('class', 'grid y-grid')
                    .call(d3.axisLeft(yScale)
                        .tickSize(-chartWidth)
                        .tickFormat('')
                    )
                    .selectAll('line')
                    .style('stroke', props.gridColor || '#E0E0E0');
            }

            if (props.showXGrid) {
                chartGroup.append('g')
                    .attr('class', 'grid x-grid')
                    .attr('transform', 'translate(0,' + chartHeight + ')')
                    .call(d3.axisBottom(xScale)
                        .tickSize(-chartHeight)
                        .tickFormat('')
                    )
                    .selectAll('line')
                    .style('stroke', props.gridColor || '#E0E0E0');
            }

            // Add X axis
            var xAxisGroup = chartGroup.append('g')
                .attr('class', 'x-axis')
                .attr('transform', 'translate(0,' + chartHeight + ')')
                .call(xAxis);

            // Rotate x-axis labels if needed
            if (xLabels.length > 10) {
                xAxisGroup.selectAll('text')
                    .attr('transform', 'rotate(-45)')
                    .style('text-anchor', 'end')
                    .attr('dx', '-0.5em')
                    .attr('dy', '0.5em');
            }

            // Add Y axis
            chartGroup.append('g')
                .attr('class', 'y-axis')
                .call(yAxis);

            // Add axis labels
            if (props.xAxisLabel) {
                svg.append('text')
                    .attr('class', 'axis-label x-axis-label')
                    .attr('x', margin.left + chartWidth / 2)
                    .attr('y', height - 10)
                    .attr('text-anchor', 'middle')
                    .text(props.xAxisLabel);
            }

            if (props.yAxisLabel) {
                svg.append('text')
                    .attr('class', 'axis-label y-axis-label')
                    .attr('transform', 'rotate(-90)')
                    .attr('x', -(margin.top + chartHeight / 2))
                    .attr('y', 15)
                    .attr('text-anchor', 'middle')
                    .text(props.yAxisLabel);
            }

            // Create tooltip
            var tooltip = d3.select('body').select('.line-chart-tooltip');
            if (tooltip.empty()) {
                tooltip = d3.select('body')
                    .append('div')
                    .attr('class', 'line-chart-tooltip')
                    .style('opacity', 0);
            }

            // Draw lines
            var linesGroup = chartGroup.append('g').attr('class', 'lines-group');

            linesData.forEach(function(lineData, lineIndex) {
                var lineGenerator = d3.line()
                    .x(function(d) { return xScale(d.x); })
                    .y(function(d) { return yScale(d.y); })
                    .curve(getCurveFunction(lineData.interpolation));

                var linePath = linesGroup.append('path')
                    .datum(lineData.values)
                    .attr('class', 'line line-' + lineIndex)
                    .attr('fill', 'none')
                    .attr('stroke', lineData.color)
                    .attr('stroke-width', lineData.width)
                    .attr('stroke-dasharray', dashPatterns[lineData.style] || '')
                    .attr('d', lineGenerator);

                // Animate line drawing
                if (props.enableAnimation) {
                    var totalLength = linePath.node().getTotalLength();
                    linePath
                        .attr('stroke-dasharray', totalLength + ' ' + totalLength)
                        .attr('stroke-dashoffset', totalLength)
                        .transition()
                        .duration(props.animationDuration || 750)
                        .ease(d3.easeLinear)
                        .attr('stroke-dashoffset', 0)
                        .on('end', function() {
                            d3.select(this).attr('stroke-dasharray', dashPatterns[lineData.style] || '');
                        });
                }

                // Draw data points
                if (lineData.pointShape && lineData.pointShape !== 'none') {
                    var pointsGroup = linesGroup.append('g')
                        .attr('class', 'points points-' + lineIndex);

                    var points = pointsGroup.selectAll('.point')
                        .data(lineData.values)
                        .enter()
                        .append('path')
                        .attr('class', 'point')
                        .attr('d', getPointPath(lineData.pointShape, lineData.pointSize))
                        .attr('transform', function(d) {
                            var rotation = getShapeRotation(lineData.pointShape);
                            return 'translate(' + xScale(d.x) + ',' + yScale(d.y) + ')' +
                                (rotation ? ' rotate(' + rotation + ')' : '');
                        })
                        .attr('fill', isOpenShape(lineData.pointShape) ? 'white' : lineData.pointColor)
                        .attr('stroke', lineData.pointColor)
                        .attr('stroke-width', isOpenShape(lineData.pointShape) ? 2 : 0);

                    // Animate points
                    if (props.enableAnimation) {
                        points
                            .style('opacity', 0)
                            .transition()
                            .delay(props.animationDuration || 750)
                            .duration(300)
                            .style('opacity', 1);
                    }

                    // Add tooltip interactions
                    if (props.showTooltip) {
                        points
                            .on('mouseover', function(event, d) {
                                tooltip.transition()
                                    .duration(200)
                                    .style('opacity', 0.9);
                                tooltip.html(
                                    '<strong>' + lineData.name + '</strong><br/>' +
                                    dimensionInfo.qFallbackTitle + ': ' + d.x + '<br/>' +
                                    'Value: ' + d.yText
                                )
                                .style('left', (event.pageX + 10) + 'px')
                                .style('top', (event.pageY - 28) + 'px');
                            })
                            .on('mouseout', function() {
                                tooltip.transition()
                                    .duration(500)
                                    .style('opacity', 0);
                            });
                    }
                }
            });

            // Draw legend
            if (props.showLegend && linesData.length > 0) {
                var legendGroup = svg.append('g').attr('class', 'legend');
                var legendItemWidth = 120;
                var legendItemHeight = 20;

                if (props.legendPosition === 'top') {
                    var legendX = margin.left;
                    var legendY = props.showTitle ? 45 : 10;

                    linesData.forEach(function(line, i) {
                        var itemX = legendX + (i * legendItemWidth);
                        var itemGroup = legendGroup.append('g')
                            .attr('transform', 'translate(' + itemX + ',' + legendY + ')');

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
                                .attr('transform', 'translate(10,10)' +
                                    (getShapeRotation(line.pointShape) ? ' rotate(' + getShapeRotation(line.pointShape) + ')' : ''))
                                .attr('fill', isOpenShape(line.pointShape) ? 'white' : line.pointColor)
                                .attr('stroke', line.pointColor)
                                .attr('stroke-width', isOpenShape(line.pointShape) ? 1.5 : 0);
                        }

                        itemGroup.append('text')
                            .attr('x', 25)
                            .attr('y', 14)
                            .attr('class', 'legend-text')
                            .text(line.name);
                    });
                } else if (props.legendPosition === 'bottom') {
                    var legendX = margin.left;
                    var legendY = height - 25;

                    linesData.forEach(function(line, i) {
                        var itemX = legendX + (i * legendItemWidth);
                        var itemGroup = legendGroup.append('g')
                            .attr('transform', 'translate(' + itemX + ',' + legendY + ')');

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
                                .attr('transform', 'translate(10,10)' +
                                    (getShapeRotation(line.pointShape) ? ' rotate(' + getShapeRotation(line.pointShape) + ')' : ''))
                                .attr('fill', isOpenShape(line.pointShape) ? 'white' : line.pointColor)
                                .attr('stroke', line.pointColor)
                                .attr('stroke-width', isOpenShape(line.pointShape) ? 1.5 : 0);
                        }

                        itemGroup.append('text')
                            .attr('x', 25)
                            .attr('y', 14)
                            .attr('class', 'legend-text')
                            .text(line.name);
                    });
                } else if (props.legendPosition === 'right') {
                    var legendX = width - 140;
                    var legendY = margin.top;

                    linesData.forEach(function(line, i) {
                        var itemY = legendY + (i * legendItemHeight);
                        var itemGroup = legendGroup.append('g')
                            .attr('transform', 'translate(' + legendX + ',' + itemY + ')');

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
                                .attr('transform', 'translate(10,10)' +
                                    (getShapeRotation(line.pointShape) ? ' rotate(' + getShapeRotation(line.pointShape) + ')' : ''))
                                .attr('fill', isOpenShape(line.pointShape) ? 'white' : line.pointColor)
                                .attr('stroke', line.pointColor)
                                .attr('stroke-width', isOpenShape(line.pointShape) ? 1.5 : 0);
                        }

                        itemGroup.append('text')
                            .attr('x', 25)
                            .attr('y', 14)
                            .attr('class', 'legend-text')
                            .text(line.name);
                    });
                } else if (props.legendPosition === 'left') {
                    var legendX = 10;
                    var legendY = margin.top;

                    linesData.forEach(function(line, i) {
                        var itemY = legendY + (i * legendItemHeight);
                        var itemGroup = legendGroup.append('g')
                            .attr('transform', 'translate(' + legendX + ',' + itemY + ')');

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
                                .attr('transform', 'translate(10,10)' +
                                    (getShapeRotation(line.pointShape) ? ' rotate(' + getShapeRotation(line.pointShape) + ')' : ''))
                                .attr('fill', isOpenShape(line.pointShape) ? 'white' : line.pointColor)
                                .attr('stroke', line.pointColor)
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

            return qlik.Promise.resolve();
        }
    };
});
