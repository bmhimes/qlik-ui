define([], function() {
    'use strict';

    // Line style options
    var lineStyleOptions = [
        { value: 'solid', label: 'Solid' },
        { value: 'dashed', label: 'Dashed' },
        { value: 'dotted', label: 'Dotted' },
        { value: 'dashdot', label: 'Dash-Dot' },
        { value: 'dashdotdot', label: 'Dash-Dot-Dot' },
        { value: 'longdash', label: 'Long Dash' },
        { value: 'shortdash', label: 'Short Dash' },
        { value: 'shortdot', label: 'Short Dot' }
    ];

    // Line interpolation options
    var interpolationOptions = [
        { value: 'linear', label: 'Straight (Linear)' },
        { value: 'step', label: 'Step (Centered)' },
        { value: 'stepBefore', label: 'Step Before' },
        { value: 'stepAfter', label: 'Step After' },
        { value: 'basis', label: 'Smooth (Basis)' },
        { value: 'cardinal', label: 'Smooth (Cardinal)' },
        { value: 'monotone', label: 'Smooth (Monotone)' },
        { value: 'catmullRom', label: 'Smooth (Catmull-Rom)' }
    ];

    // Data point shape options
    var pointShapeOptions = [
        { value: 'none', label: 'None' },
        { value: 'circle', label: 'Circle (Filled)' },
        { value: 'circleOpen', label: 'Circle (Open)' },
        { value: 'square', label: 'Square (Filled)' },
        { value: 'squareOpen', label: 'Square (Open)' },
        { value: 'triangle', label: 'Triangle (Filled)' },
        { value: 'triangleOpen', label: 'Triangle (Open)' },
        { value: 'triangleDown', label: 'Triangle Down (Filled)' },
        { value: 'triangleDownOpen', label: 'Triangle Down (Open)' },
        { value: 'diamond', label: 'Diamond (Filled)' },
        { value: 'diamondOpen', label: 'Diamond (Open)' },
        { value: 'cross', label: 'Cross' },
        { value: 'plus', label: 'Plus' },
        { value: 'star', label: 'Star' },
        { value: 'hexagon', label: 'Hexagon (Filled)' },
        { value: 'hexagonOpen', label: 'Hexagon (Open)' }
    ];

    // Default colors for lines
    var defaultColors = [
        '#4477AA', '#EE6677', '#228833', '#CCBB44', '#66CCEE',
        '#AA3377', '#BBBBBB', '#000000', '#FF6600', '#9933FF'
    ];

    // Line settings definition for property panel
    var lineSettingsDefinition = {
        type: 'items',
        label: 'Line Settings',
        items: {
            lineColor: {
                type: 'string',
                label: 'Line Color (HTML color, e.g. #4477AA, red, rgb(0,128,255))',
                ref: 'qDef.lineColor',
                defaultValue: '#4477AA',
                expression: 'optional'
            },
            lineWidth: {
                type: 'number',
                component: 'slider',
                label: 'Line Width',
                ref: 'qDef.lineWidth',
                min: 0.5,
                max: 10,
                step: 0.5,
                defaultValue: 2
            },
            lineStyle: {
                type: 'string',
                component: 'dropdown',
                label: 'Line Style',
                ref: 'qDef.lineStyle',
                options: lineStyleOptions,
                defaultValue: 'solid'
            },
            lineInterpolation: {
                type: 'string',
                component: 'dropdown',
                label: 'Line Interpolation',
                ref: 'qDef.lineInterpolation',
                options: interpolationOptions,
                defaultValue: 'linear'
            },
            pointShape: {
                type: 'string',
                component: 'dropdown',
                label: 'Data Point Shape',
                ref: 'qDef.pointShape',
                options: pointShapeOptions,
                defaultValue: 'circle'
            },
            pointSize: {
                type: 'number',
                component: 'slider',
                label: 'Point Size',
                ref: 'qDef.pointSize',
                min: 2,
                max: 20,
                step: 1,
                defaultValue: 6,
                show: function(data) {
                    return data.qDef && data.qDef.pointShape !== 'none';
                }
            },
            pointColor: {
                type: 'string',
                label: 'Point Color (HTML color, leave empty to use line color)',
                ref: 'qDef.pointColor',
                defaultValue: '',
                expression: 'optional',
                show: function(data) {
                    return data.qDef && data.qDef.pointShape !== 'none';
                }
            },
            useLineColorForPoint: {
                type: 'boolean',
                component: 'switch',
                label: 'Use Line Color for Points',
                ref: 'qDef.useLineColorForPoint',
                defaultValue: true,
                options: [
                    { value: true, label: 'Yes' },
                    { value: false, label: 'No' }
                ],
                show: function(data) {
                    return data.qDef && data.qDef.pointShape !== 'none';
                }
            }
        }
    };

    // Appearance settings
    var appearanceSection = {
        uses: 'settings',
        items: {
            chartTitle: {
                type: 'items',
                label: 'Chart Title',
                items: {
                    showTitle: {
                        type: 'boolean',
                        component: 'switch',
                        label: 'Show Title',
                        ref: 'props.showTitle',
                        defaultValue: true,
                        options: [
                            { value: true, label: 'On' },
                            { value: false, label: 'Off' }
                        ]
                    },
                    titleText: {
                        type: 'string',
                        label: 'Title Text',
                        ref: 'props.titleText',
                        defaultValue: 'Line Chart',
                        show: function(data) {
                            return data.props && data.props.showTitle;
                        }
                    }
                }
            },
            gridLines: {
                type: 'items',
                label: 'Grid Lines',
                items: {
                    showXGrid: {
                        type: 'boolean',
                        component: 'switch',
                        label: 'Show X Grid Lines',
                        ref: 'props.showXGrid',
                        defaultValue: false,
                        options: [
                            { value: true, label: 'On' },
                            { value: false, label: 'Off' }
                        ]
                    },
                    showYGrid: {
                        type: 'boolean',
                        component: 'switch',
                        label: 'Show Y Grid Lines',
                        ref: 'props.showYGrid',
                        defaultValue: true,
                        options: [
                            { value: true, label: 'On' },
                            { value: false, label: 'Off' }
                        ]
                    },
                    gridColor: {
                        type: 'string',
                        label: 'Grid Color (HTML color)',
                        ref: 'props.gridColor',
                        defaultValue: '#E0E0E0'
                    }
                }
            },
            legend: {
                type: 'items',
                label: 'Legend',
                items: {
                    showLegend: {
                        type: 'boolean',
                        component: 'switch',
                        label: 'Show Legend',
                        ref: 'props.showLegend',
                        defaultValue: true,
                        options: [
                            { value: true, label: 'On' },
                            { value: false, label: 'Off' }
                        ]
                    },
                    legendPosition: {
                        type: 'string',
                        component: 'dropdown',
                        label: 'Legend Position',
                        ref: 'props.legendPosition',
                        options: [
                            { value: 'top', label: 'Top' },
                            { value: 'bottom', label: 'Bottom' },
                            { value: 'left', label: 'Left' },
                            { value: 'right', label: 'Right' }
                        ],
                        defaultValue: 'top',
                        show: function(data) {
                            return data.props && data.props.showLegend;
                        }
                    }
                }
            },
            axes: {
                type: 'items',
                label: 'Axes',
                items: {
                    xAxisLabel: {
                        type: 'string',
                        label: 'X-Axis Label',
                        ref: 'props.xAxisLabel',
                        defaultValue: ''
                    },
                    yAxisLabel: {
                        type: 'string',
                        label: 'Y-Axis Label',
                        ref: 'props.yAxisLabel',
                        defaultValue: ''
                    },
                    yAxisMin: {
                        type: 'number',
                        label: 'Y-Axis Minimum (leave empty for auto)',
                        ref: 'props.yAxisMin',
                        defaultValue: null
                    },
                    yAxisMax: {
                        type: 'number',
                        label: 'Y-Axis Maximum (leave empty for auto)',
                        ref: 'props.yAxisMax',
                        defaultValue: null
                    }
                }
            },
            animation: {
                type: 'items',
                label: 'Animation',
                items: {
                    enableAnimation: {
                        type: 'boolean',
                        component: 'switch',
                        label: 'Enable Animation',
                        ref: 'props.enableAnimation',
                        defaultValue: true,
                        options: [
                            { value: true, label: 'On' },
                            { value: false, label: 'Off' }
                        ]
                    },
                    animationDuration: {
                        type: 'number',
                        component: 'slider',
                        label: 'Animation Duration (ms)',
                        ref: 'props.animationDuration',
                        min: 100,
                        max: 3000,
                        step: 100,
                        defaultValue: 750,
                        show: function(data) {
                            return data.props && data.props.enableAnimation;
                        }
                    }
                }
            },
            tooltip: {
                type: 'items',
                label: 'Tooltip',
                items: {
                    showTooltip: {
                        type: 'boolean',
                        component: 'switch',
                        label: 'Show Tooltip',
                        ref: 'props.showTooltip',
                        defaultValue: true,
                        options: [
                            { value: true, label: 'On' },
                            { value: false, label: 'Off' }
                        ]
                    }
                }
            }
        }
    };

    // Dimension definition
    var dimensionsSection = {
        uses: 'dimensions',
        min: 1,
        max: 1
    };

    // Measures definition with line settings
    var measuresSection = {
        uses: 'measures',
        min: 1,
        max: 10,
        items: lineSettingsDefinition
    };

    // Sorting section
    var sortingSection = {
        uses: 'sorting'
    };

    // Export the properties
    return {
        type: 'items',
        component: 'accordion',
        items: {
            dimensions: dimensionsSection,
            measures: measuresSection,
            sorting: sortingSection,
            appearance: appearanceSection
        },

        // Export constants for use elsewhere
        lineStyleOptions: lineStyleOptions,
        interpolationOptions: interpolationOptions,
        pointShapeOptions: pointShapeOptions,
        defaultColors: defaultColors
    };
});
