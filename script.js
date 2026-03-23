mapboxgl.accessToken = 'pk.eyJ1Ijoib2luZHJpemEiLCJhIjoiY21sbzllaWcxMTI2YzNkb242NTJnbng1aCJ9.771NiwRe4c4CqePpL1LdEA';

const map = new mapboxgl.Map({
    container: 'map',
    style: 'mapbox://styles/mapbox/dark-v11',
    center: [-98, 39],
    zoom: 3
});

let hcvLookup = {};

map.on('load', () => {

    // ---------------------------
    // Add census tract tileset
    // ---------------------------
    map.addSource('tracts', {
        type: 'vector',
        url: 'mapbox://oindriza.7n39jfbi'
    });

    // ---------------------------------------
    // Load Housing Voucher CSV
    // ---------------------------------------
    Papa.parse("data/hcv.csv", {
        download: true,
        header: true,
        complete: function(results) {

            results.data.forEach(row => {

                const geoid = Number(row.GEOID);
                const pct = parseFloat(row.HCV_PUBLIC_PCT);

                if (!isNaN(geoid) && !isNaN(pct)) {
                    hcvLookup[geoid] = pct;
                }
            });

            console.log("HCV records loaded:", Object.keys(hcvLookup).length);

            addHCVLayer();
        }
    });

});


function addHCVLayer() {

    // ---------------------------
    // Choropleth Fill Layer
    // ---------------------------
    map.addLayer({
        id: 'tract-fill',
        type: 'fill',
        source: 'tracts',
        'source-layer': 'tracts',
        paint: {
            'fill-color': [
                'case',
                ['has', ['get', 'GEOID'], ['literal', hcvLookup]],
                [
                    'interpolate',
                    ['linear'],
                    ['get', ['get', 'GEOID'], ['literal', hcvLookup]],
                    0,  '#e0e0e0',
                    2,  '#4575b4',
                    5,  '#91bfdb',
                    10, '#fdae61',
                    20, '#d73027'
                ],
                '#333333'
            ],
            'fill-opacity': 0.8
        }
    });

    // ---------------------------
    // Outline Layer (BLACK lines)
    // ---------------------------
    map.addLayer({
        id: 'tract-outline',
        type: 'line',
        source: 'tracts',
        'source-layer': 'tracts',
        paint: {
            'line-color': '#000000',   // <-- now black
            'line-width': 0.1          // slightly thicker for visibility
        }
    });

}


const stateNames = {
    "01": "Alabama",
    "02": "Alaska",
    "04": "Arizona",
    "05": "Arkansas",
    "06": "California",
    "08": "Colorado",
    "09": "Connecticut",
    "10": "Delaware",
    "11": "District of Columbia",
    "12": "Florida",
    "13": "Georgia",
    "15": "Hawaii",
    "16": "Idaho",
    "17": "Illinois",
    "18": "Indiana",
    "19": "Iowa",
    "20": "Kansas",
    "21": "Kentucky",
    "22": "Louisiana",
    "23": "Maine",
    "24": "Maryland",
    "25": "Massachusetts",
    "26": "Michigan",
    "27": "Minnesota",
    "28": "Mississippi",
    "29": "Missouri",
    "30": "Montana",
    "31": "Nebraska",
    "32": "Nevada",
    "33": "New Hampshire",
    "34": "New Jersey",
    "35": "New Mexico",
    "36": "New York",
    "37": "North Carolina",
    "38": "North Dakota",
    "39": "Ohio",
    "40": "Oklahoma",
    "41": "Oregon",
    "42": "Pennsylvania",
    "44": "Rhode Island",
    "45": "South Carolina",
    "46": "South Dakota",
    "47": "Tennessee",
    "48": "Texas",
    "49": "Utah",
    "50": "Vermont",
    "51": "Virginia",
    "53": "Washington",
    "54": "West Virginia",
    "55": "Wisconsin",
    "56": "Wyoming"
};


// ---------------------------
// Hover Popup
// ---------------------------
const popup = new mapboxgl.Popup({
    closeButton: false,
    closeOnClick: false
});

map.on('mousemove', 'tract-fill', (e) => {

    map.getCanvas().style.cursor = 'pointer';

    const feature = e.features[0];
    const geoid = String(feature.properties.GEOID);

    // Extract state + tract from GEOID
    const stateFIPS = geoid.substring(0, 2);
    const tract = geoid.substring(5);

    const stateName = stateNames[stateFIPS] || "Unknown";

    const pct = hcvLookup[Number(geoid)];

    popup
        .setLngLat(e.lngLat)
        .setHTML(`
            <strong>State:</strong> ${stateName}<br>
            <strong>Tract:</strong> ${tract}<br>
            <strong>GEOID:</strong> ${geoid}<br>
            <strong>HCV %:</strong> ${pct ? pct.toFixed(2) + '%' : 'No Data'}
        `)
        .addTo(map);

});

map.on('mouseleave', 'tract-fill', () => {
    map.getCanvas().style.cursor = '';
    popup.remove();
});
