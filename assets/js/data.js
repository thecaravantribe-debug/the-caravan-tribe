/* The Caravan Tribe — demo data for the showcase app.
   Every name, price and review here is sample content for the prototype. */
window.TCT = window.TCT || {};

TCT.data = {
  caravans: [
    {
      id: 'spiti-nomad', region: 'Himachal', tags: ['Heater','Kitchen','Toilet','Solar','4x4'], booked: [5, 6, 7, 24, 25], name: 'Spiti Nomad', type: 'Motorhome', scene: 'mountain', body: 'motorhome',
      base: 'Manali, Himachal Pradesh', sleeps: 4, rate: 9500, rating: 4.9, reviews: 38,
      use: ['Self drive', 'Delivered to a park'], gearbox: 'Manual', fuel: 'Diesel', drive: '4x4',
      features: ['Diesel heater', 'Hot water', '200 Ah lithium + solar', 'Kitchenette', 'Chemical toilet', 'Snow chains'],
      host: { name: 'Tenzin Norbu', kind: 'Fleet operator', since: '2026', fleet: 6 },
      blurb: 'Built for high passes. Insulated for -10 °C nights, with a diesel heater and enough battery to stay off-grid at Chandratal for three days.'
    },
    {
      id: 'dune-drifter', region: 'Rajasthan & Gujarat', tags: ['Kitchen','Shower','Pet friendly'], booked: [1, 2, 3, 18, 19, 20], name: 'Dune Drifter', type: 'Campervan', scene: 'desert', body: 'campervan',
      base: 'Jaisalmer, Rajasthan', sleeps: 2, rate: 6200, rating: 4.8, reviews: 21,
      use: ['Self drive'], gearbox: 'Automatic', fuel: 'Diesel', drive: '2WD',
      features: ['Roof bed', 'Fridge', 'Awning', 'Outdoor shower', 'Sand boards'],
      host: { name: 'Meera Rathore', kind: 'Individual owner', since: '2026', fleet: 1 },
      blurb: 'A compact van for two, set up for long desert days: big fridge, awning shade and a roof bed for cool Thar nights.'
    },
    {
      id: 'konkan-cruiser', region: 'Goa & Konkan', tags: ['Kitchen','Pet friendly'], booked: [10, 11, 12, 13, 26, 27, 28], name: 'Konkan Cruiser', type: 'Campervan', scene: 'coast', body: 'campervan',
      base: 'Panaji, Goa', sleeps: 3, rate: 7000, rating: 4.7, reviews: 17,
      use: ['Self drive', 'Delivered to a park'], gearbox: 'Manual', fuel: 'Petrol', drive: '2WD',
      features: ['Pop-top roof', 'Two-burner stove', 'Surfboard rack', 'Bluetooth audio', 'Fan + insect mesh'],
      host: { name: 'Anton Fernandes', kind: 'Individual owner', since: '2026', fleet: 1 },
      blurb: 'Coast-road van with a pop-top and surf rack. Drive the Konkan from Goa to Gokarna and sleep a few steps from the beach.'
    },
    {
      id: 'tribe-trailer', region: 'Himachal', tags: ['Kitchen','Power hookup','Pet friendly'], booked: [8, 9, 31], name: 'Tribe Trailer T2', type: 'Trailer', scene: 'forest', body: 'trailer',
      base: 'Bir, Himachal Pradesh', sleeps: 4, rate: 4500, rating: 4.9, reviews: 12,
      use: ['Delivered to a park'], gearbox: '—', fuel: 'No engine', drive: 'Towed',
      features: ['Queen bed + bunk', 'Rear galley', 'Power hookup', 'Water tank 80 L', 'Deck chairs'],
      host: { name: 'Raw Expeditions', kind: 'Fleet operator', since: '2026', fleet: 3 },
      blurb: 'No driving needed. We tow it to your park, level it, hook up power and water, and it is ready when you arrive.'
    },
    {
      id: 'coorg-canopy', region: 'Karnataka', tags: ['AC','Kitchen','Toilet','Shower'], booked: [14, 15, 16, 17, 22, 23], name: 'Coorg Canopy', type: 'Luxury', scene: 'forest', body: 'motorhome',
      base: 'Bengaluru, Karnataka', sleeps: 6, rate: 14000, rating: 5.0, reviews: 9,
      use: ['Self drive', 'Delivered to a park'], gearbox: 'Automatic', fuel: 'Diesel', drive: '2WD',
      features: ['Separate bedroom', 'Shower + toilet', 'Air conditioning', 'Inverter + generator', 'Smart TV', 'Espresso machine'],
      host: { name: 'Kaveri Trails', kind: 'Fleet operator', since: '2026', fleet: 4 },
      blurb: 'A full motorhome with a proper bathroom and a separate bedroom. Easy weekends from Bengaluru to the coffee estates.'
    }
  ],

  parks: [
    {
      id: 'bir-meadow', region: 'Himachal', name: 'Bir Meadow Camp', kind: 'Private land', scene: 'mountain',
      place: 'Bir, Kangra, Himachal Pradesh', lat: 32.04, lng: 76.72, spots: 6, free: 4, rate: 1200, rating: 4.9, reviews: 44,
      amenities: ['Power hookup', 'Fresh water', 'Toilets', 'Showers', 'Shade', 'WiFi', 'Road access for big vehicles', 'Food nearby', 'Campfire or BBQ', 'Pet friendly', 'Level pitches'],
      host: 'Wishwas S.', blurb: 'Flat meadow below the paragliding landing site, a short walk to the Tibetan colony cafés. Level pitches and 16 A hookups.'
    },
    {
      id: 'chandratal', region: 'Himachal', name: 'Chandratal Approach Site', kind: 'Open campsite', scene: 'mountain',
      place: 'Batal, Lahaul & Spiti, Himachal Pradesh', lat: 32.48, lng: 77.62, spots: 4, free: 2, rate: 800, rating: 4.6, reviews: 15,
      amenities: ['Toilets', 'Waste disposal', 'Security', 'Campfire or BBQ', 'Level pitches'],
      host: 'Spiti Valley Co-op', blurb: 'Basic, high and wild at 4,250 m. Open June to October. Bring your own power; the stars are free.'
    },
    {
      id: 'rann-salt', region: 'Rajasthan & Gujarat', name: 'Rann Salt Flats Park', kind: 'Established caravan park', scene: 'salt',
      place: 'Dhordo, Kutch, Gujarat', lat: 23.83, lng: 69.73, spots: 12, free: 7, rate: 1800, rating: 4.8, reviews: 31,
      amenities: ['Power hookup', 'Fresh water', 'Toilets', 'Showers', 'Waste disposal', 'Security', 'WiFi', 'Road access for big vehicles', 'Food nearby', 'Level pitches', 'Laundry', 'First aid'],
      host: 'Kutch Desert Stays', blurb: 'A proper park on the edge of the White Rann, with dump station, hot showers and full-moon walks onto the salt.'
    },
    {
      id: 'sal-forest', region: 'Uttarakhand', name: 'Sal Forest Farm', kind: 'Farm', scene: 'forest',
      place: 'Near Rishikesh, Uttarakhand', lat: 30.09, lng: 78.27, spots: 5, free: 5, rate: 1000, rating: 4.7, reviews: 19,
      amenities: ['Power hookup', 'Fresh water', 'Toilets', 'Shade', 'Security', 'Food nearby', 'Campfire or BBQ', 'Pet friendly'],
      host: 'Negi Family Farm', blurb: 'Organic farm under sal trees, ten minutes from the Ganga. Farm breakfast on request.'
    },
    {
      id: 'palolem-palms', region: 'Goa & Konkan', name: 'Palolem Palms', kind: 'Resort / campsite', scene: 'coast',
      place: 'Canacona, South Goa', lat: 15.01, lng: 74.02, spots: 8, free: 3, rate: 2200, rating: 4.6, reviews: 27,
      amenities: ['Power hookup', 'Fresh water', 'Toilets', 'Showers', 'WiFi', 'Security', 'Shade', 'Food nearby', 'Laundry', 'Pet friendly'],
      host: 'Palolem Palms Resort', blurb: 'Pitches behind the dunes with the resort pool and café open to caravan guests.'
    },
    {
      id: 'coffee-halt', region: 'Karnataka', name: 'Coffee Estate Halt', kind: 'Farm', scene: 'forest',
      place: 'Madikeri, Kodagu, Karnataka', lat: 12.42, lng: 75.74, spots: 4, free: 1, rate: 1500, rating: 4.9, reviews: 11,
      amenities: ['Power hookup', 'Fresh water', 'Toilets', 'Showers', 'Shade', 'Food nearby', 'Campfire or BBQ', 'Level pitches'],
      host: 'Kaveri Trails', blurb: 'Park among coffee and pepper vines on a working estate. Estate walk and fresh-roasted beans included.'
    },
    {
      id: 'thar-dunes', region: 'Rajasthan & Gujarat', name: 'Sam Dunes Base', kind: 'Resort / campsite', scene: 'desert',
      place: 'Sam, Jaisalmer, Rajasthan', lat: 26.83, lng: 70.51, spots: 10, free: 6, rate: 1400, rating: 4.5, reviews: 23,
      amenities: ['Power hookup', 'Fresh water', 'Toilets', 'Showers', 'Security', 'Road access for big vehicles', 'Food nearby', 'Campfire or BBQ', 'First aid'],
      host: 'Thar Camps', blurb: 'Hard-standing pitches at the start of the dunes, with folk music evenings at the camp.'
    }
  ],

  routes: [
    {
      id: 'spiti-circuit', name: 'The Spiti Circuit', scene: 'mountain', days: 9, km: 1050, level: 'Challenging',
      season: 'Jun – Sep', from: 'Manali', caravan: 'spiti-nomad', parks: ['bir-meadow', 'chandratal'],
      stops: ['Bir', 'Manali', 'Atal Tunnel', 'Chandratal', 'Kaza', 'Tabo', 'Nako', 'Kalpa', 'Shimla'],
      blurb: 'High passes, river valleys and monasteries. A self-drive route planned by Raw Expeditions, with parks booked along the way.'
    },
    {
      id: 'thar-loop', name: 'The Thar Loop', scene: 'desert', days: 6, km: 780, level: 'Easy',
      season: 'Oct – Mar', from: 'Jaisalmer', caravan: 'dune-drifter', parks: ['thar-dunes', 'rann-salt'],
      stops: ['Jaisalmer', 'Sam Dunes', 'Barmer', 'Dhordo', 'White Rann', 'Bhuj'],
      blurb: 'Golden forts, open dunes and the white salt of the Rann under a full moon.'
    },
    {
      id: 'konkan-coast', name: 'The Konkan Coast', scene: 'coast', days: 5, km: 420, level: 'Easy',
      season: 'Nov – Apr', from: 'Panaji', caravan: 'konkan-cruiser', parks: ['palolem-palms', 'coffee-halt'],
      stops: ['Panaji', 'Palolem', 'Gokarna', 'Murudeshwar', 'Madikeri'],
      blurb: 'Beach to beach down the coast, then up into the coffee hills of Coorg.'
    }
  ],

  reviews: [
    { by: 'Aditi K.', from: 'Pune', text: 'Spotless, warm at night and the host walked us through everything on a video call before pickup.', stars: 5 },
    { by: 'Rohan & Sana', from: 'Delhi', text: 'Booking the park and the van in one go saved us so much hassle. Hookup worked first time.', stars: 5 },
    { by: 'Karthik M.', from: 'Chennai', text: 'Great van. The road into the park is narrow; the app warned us, which helped.', stars: 4 }
  ],

  partner: {
    name: 'Tenzin Norbu',
    requests: [
      { id: 'R-2041', guest: 'Aditi Kulkarni', guests: 2, listing: 'spiti-nomad', from: '12 Dec', to: '16 Dec', nights: 4, mode: 'Self drive', payout: 32300, status: 'pending', verified: true },
      { id: 'R-2042', guest: 'Rohan Mehta', guests: 4, listing: 'spiti-nomad', from: '20 Dec', to: '23 Dec', nights: 3, mode: 'Delivered to Bir Meadow Camp', payout: 24225, status: 'pending', verified: true },
      { id: 'R-2038', guest: 'Ishaan Verma', guests: 3, listing: 'spiti-nomad', from: '5 Dec', to: '8 Dec', nights: 3, mode: 'Self drive', payout: 24225, status: 'accepted', verified: true }
    ],
    listings: [
      { id: 'spiti-nomad', status: 'Live', occupancy: 72 },
      { id: 'tribe-trailer', status: 'Onboarding', occupancy: 0 }
    ],
    earnings: [18, 26, 22, 41, 38, 57] // ₹ thousands, Jun–Nov
  },

  plans: [
    { id: 'basic', name: 'Tribe Basic', price: 0, commission: 15, points: ['List up to 2 caravans or 1 park', 'Bookings and payouts', 'Guest ID and licence checks'] },
    { id: 'pro', name: 'Tribe Pro', price: 1499, commission: 8, points: ['Unlimited listings', 'Priority placement in search', 'Seasonal pricing tools', 'Damage cover add-on'], best: true },
    { id: 'park', name: 'Park Partner', price: 2999, commission: 5, points: ['For caravan parks and resorts', 'Pitch map and hookup manager', 'Featured on Tribe Routes', 'On-site setup visit'] }
  ],

  amenityIcon: {
    'Power hookup': 'bolt', 'Fresh water': 'drop', 'Toilets': 'wc', 'Showers': 'shower', 'Waste disposal': 'bin',
    'Shade': 'tree', 'WiFi': 'wifi', 'Security': 'shield', 'Road access for big vehicles': 'truck',
    'Level pitches': 'level', 'Food nearby': 'food', 'Campfire or BBQ': 'fire', 'Pet friendly': 'paw', 'Laundry': 'laundry', 'First aid': 'aid'
  },

  regions: ['All India', 'Himachal', 'Uttarakhand', 'Rajasthan & Gujarat', 'Goa & Konkan', 'Karnataka'],
  // Demo traveller location for "near me": Bir, Himachal Pradesh
  me: { lat: 32.04, lng: 76.72, place: 'Bir' },

  // Inside layouts for the 360° view. x/y are % of the floor plan; guide text is the touring guide.
  layouts: {
    motorhome: [
      { n: 'Cab', x: 88, y: 50, w: 20, guide: 'Swivel the two front seats round to join the dinette when parked. Handbrake on and in gear before you swivel.' },
      { n: 'Dinette', x: 66, y: 30, w: 22, guide: 'Seats four. The table drops down and the cushions make a second double bed.' },
      { n: 'Galley', x: 66, y: 76, w: 22, guide: 'Two-burner gas hob and a 12 V fridge. Turn the gas off at the bottle before driving.' },
      { n: 'Wet room', x: 40, y: 72, w: 18, guide: 'Toilet and shower. Empty the cassette only at a waste point; parks with one are marked in the app.' },
      { n: 'Bed', x: 16, y: 50, w: 26, guide: 'Fixed double across the back. Diesel heater controls are on the wall by the bed.' },
      { n: 'Hookup', x: 4, y: 88, w: 6, dot: true, guide: 'Power hookup: plug the 16 A lead into the park post first, then into the caravan. Unplug in the reverse order.' }
    ],
    campervan: [
      { n: 'Cab', x: 86, y: 50, w: 22, guide: 'Driver and passenger seats. The passenger seat swivels to face the cabin.' },
      { n: 'Seating', x: 58, y: 30, w: 24, guide: 'Bench seat that slides flat into a bed for two.' },
      { n: 'Galley', x: 58, y: 76, w: 24, guide: 'Stove, sink and fridge on the side wall. Fresh water tank fills from the outside cap.' },
      { n: 'Roof bed', x: 24, y: 50, w: 30, guide: 'Pop the roof with the two front latches, then push up. Close it before you drive.' },
      { n: 'Water', x: 6, y: 86, w: 6, dot: true, guide: 'Fresh water filler. Use only drinking water; parks marked "Fresh water" have a tap.' }
    ],
    trailer: [
      { n: 'Bed', x: 18, y: 50, w: 28, guide: 'Queen bed at the front. Reading lights run off the leisure battery.' },
      { n: 'Bunk', x: 46, y: 28, w: 18, guide: 'Bunk for two kids or one adult.' },
      { n: 'Seating', x: 46, y: 74, w: 18, guide: 'Small table and bench by the door.' },
      { n: 'Rear galley', x: 80, y: 50, w: 22, guide: 'Lift the rear hatch: stove, sink and drawers outside under the awning.' },
      { n: 'Hookup', x: 96, y: 88, w: 6, dot: true, guide: 'Our crew connects power and water when they set up. The breaker is under the bed if it trips.' }
    ]
  },

  faqs: [
    ['Do I need a special licence to drive a caravan?', 'Most campervans and motorhomes under 3.5 tonnes drive on a normal car (LMV) licence. Each listing says what it needs.'],
    ['Can I cancel?', 'Free cancellation up to 7 days before check-in for most listings. After that, the host\'s policy on the listing applies.'],
    ['What is a power hookup?', 'A park post where you plug the caravan into mains power for lights, fridge and charging. Look for the lightning icon.'],
    ['Where do I empty waste water?', 'At a dump point. Parks marked "Waste disposal" have one; the app shows the nearest on your route.'],
    ['Is my booking insured?', 'Hosts must hold valid insurance before going live. Damage cover can be added at checkout.'],
    ['Can I bring my dog?', 'Filter by "Pet friendly". Some hosts ask for a small cleaning fee.']
  ],

  community: [
    { q: 'Is the Atal Tunnel open for motorhomes in December?', by: 'Rohan M.', answers: 6, tag: 'Himachal' },
    { q: 'Best park near the White Rann for the full-moon walk?', by: 'Sana K.', answers: 4, tag: 'Gujarat' },
    { q: 'First trip in a campervan with two kids: what did you pack?', by: 'Meera R.', answers: 11, tag: 'Tips' }
  ],


  fees: { service: 0.07, gst: 0.18, delivery: 2500 },
  tiers: [['Wanderer', 0], ['Nomad', 1000], ['Pathfinder', 2500], ['Trailblazer', 5000]]
};

/* Sample photos: free under the Unsplash License (https://unsplash.com/license), hot-linked as Unsplash asks,
   credited on every image. Replace with Raw Expeditions' own photography before launch.
   If an image cannot load (offline, blocked), the illustrated scene underneath shows instead. */
TCT.data.photos = {
  welcome:          { src: 'https://images.unsplash.com/photo-1771186936798-ba204c911381', by: 'Jefferson Sees', page: 'https://unsplash.com/photos/p5XtL5hfHiI', alt: 'Two people stargazing from a car under a starry night sky' },
  'spiti-nomad':    { src: 'https://images.unsplash.com/photo-1764148508104-f3de381f7d5f', by: 'Miraxh Tereziu', page: 'https://unsplash.com/photos/B7KXcKPdkqM', alt: 'White camper van parked in front of snowy mountains' },
  'dune-drifter':   { src: 'https://images.unsplash.com/photo-1698149992307-99f79f554a65', by: 'Jack Swords', page: 'https://unsplash.com/photos/jbHObysk4XA', alt: 'A van driving down a dirt road through the desert' },
  'konkan-cruiser': { src: 'https://images.unsplash.com/photo-1789043550893-ac2142339a23', by: 'Peyman Shojaei', page: 'https://unsplash.com/photos/9teiSjD2gR8', alt: 'A motorhome parked on a narrow coastal road' },
  'tribe-trailer':  { src: 'https://images.unsplash.com/photo-1688380303965-9ea8df4670fc', by: 'Daniel J. Schwarz', page: 'https://unsplash.com/photos/IjYaRQBLSO0', alt: 'A trailer parked in the woods' },
  'coorg-canopy':   { src: 'https://images.unsplash.com/photo-1614424964060-343714d89e8e', by: 'Felix Braas', page: 'https://unsplash.com/photos/MLxNNd8mJoA', alt: 'Two motorhomes parked on grass beside a forest' },
  'bir-meadow':     { src: 'https://images.unsplash.com/photo-1625124313248-903aa145ac51', by: 'Naman Sood', page: 'https://unsplash.com/photos/2OAiXSRFxLo', alt: 'A paraglider over the green hills of Bir, Himachal Pradesh' },
  chandratal:       { src: 'https://images.unsplash.com/photo-1584160813714-746df50bf24b', by: 'Sangita Ekka', page: 'https://unsplash.com/photos/ytN7IuAf1kU', alt: 'Chandratal lake below Himalayan peaks' },
  'rann-salt':      { src: 'https://images.unsplash.com/photo-1628265512314-a9464859fe0c', by: 'Krunal Lakhatariya', page: 'https://unsplash.com/photos/_x0u6sxc704', alt: 'A camel on the white salt of the Rann of Kutch' },
  'sal-forest':     { src: 'https://images.unsplash.com/photo-1614434688212-141223a9d150', by: 'Shiven Singh Panwar', page: 'https://unsplash.com/photos/3vvURgosYhg', alt: 'A river running through forest' },
  'palolem-palms':  { src: 'https://images.unsplash.com/photo-1730203548533-5887730194d0', by: 'Aditi Bhaduri', page: 'https://unsplash.com/photos/5ce4bceZgNU', alt: 'A sandy beach with rocks and trees in Goa' },
  'coffee-halt':    { src: 'https://images.unsplash.com/photo-1560357647-62a43d9897bb', by: 'Paras Hazare', page: 'https://unsplash.com/photos/6GfRiJBkzwA', alt: 'Green hillside under clouds in Coorg' },
  'thar-dunes':     { src: 'https://images.unsplash.com/photo-1602858659965-ea6f743b7679', by: 'Ivy Aralia Nizar', page: 'https://unsplash.com/photos/bz0MRsFvAzg', alt: 'A camel ride across the dunes near Jaisalmer' },
  'spiti-circuit':  { src: 'https://images.unsplash.com/photo-1653844573020-71f77a0ccb8c', by: 'Naman Sood', page: 'https://unsplash.com/photos/PgxNcCK7tVk', alt: 'Key Monastery in the Spiti Valley' },
  'thar-loop':      { src: 'https://images.unsplash.com/photo-1697464026024-046547ebd141', by: 'Adrian Schledorn', page: 'https://unsplash.com/photos/Wr7hBqwwklc', alt: 'A camel caravan crossing the Thar desert' },
  'konkan-coast':   { src: 'https://images.unsplash.com/photo-1642245033004-6852dfc0f7d6', by: 'Jatin Basia', page: 'https://unsplash.com/photos/MJvuAXApMl8', alt: 'Water framed by palm trees on the Konkan coast' }
};
