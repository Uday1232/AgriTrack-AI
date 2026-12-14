-- Phase 9A: Hyper-Local Weather Coordinates & Role-Filtered Agri-News (Append-Only Migration)

CREATE TABLE district_coordinates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    state VARCHAR(80) NOT NULL,
    district VARCHAR(80) NOT NULL,
    latitude NUMERIC(9, 6) NOT NULL,
    longitude NUMERIC(9, 6) NOT NULL
);

CREATE UNIQUE INDEX uq_district_coordinates_state_district
    ON district_coordinates (LOWER(state), LOWER(district));

CREATE TABLE agri_news_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title_en VARCHAR(300) NOT NULL,
    title_mr VARCHAR(300),
    summary_en TEXT NOT NULL,
    summary_mr TEXT,
    category VARCHAR(40) NOT NULL CHECK (
        category IN ('POLICY_MSP', 'MARKET_TRADE', 'AGRONOMY_PEST', 'WEATHER_BULLETIN')
    ),
    target_role VARCHAR(20) NOT NULL CHECK (
        target_role IN ('ALL', 'FARMER', 'BUYER', 'EXPERT')
    ),
    source_name VARCHAR(120) NOT NULL,
    external_url VARCHAR(500),
    author_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    is_expert_advisory BOOLEAN NOT NULL DEFAULT FALSE,
    published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_agri_news_external_url
    ON agri_news_items (external_url)
    WHERE external_url IS NOT NULL;

CREATE INDEX idx_agri_news_role_published
    ON agri_news_items (target_role, published_at DESC);

CREATE INDEX idx_agri_news_category_published
    ON agri_news_items (category, published_at DESC);

-- Seed 44 major Indian agricultural districts
INSERT INTO district_coordinates (state, district, latitude, longitude) VALUES
    ('Maharashtra', 'Nashik', 20.005900, 73.790000),
    ('Maharashtra', 'Ahmednagar', 19.094800, 74.748000),
    ('Maharashtra', 'Pune', 18.520400, 73.856700),
    ('Maharashtra', 'Nagpur', 21.145800, 79.088200),
    ('Maharashtra', 'Solapur', 17.659900, 75.906400),
    ('Maharashtra', 'Satara', 17.680500, 74.018300),
    ('Maharashtra', 'Kolhapur', 16.705000, 74.243300),
    ('Maharashtra', 'Jalgaon', 21.007700, 75.562600),
    ('Maharashtra', 'Amravati', 20.932000, 77.752300),
    ('Maharashtra', 'Sangli', 16.852400, 74.581500),
    ('Maharashtra', 'Latur', 18.408800, 76.560400),
    ('Maharashtra', 'Nanded', 19.138300, 77.321000),
    ('Maharashtra', 'Akola', 20.700200, 77.008200),
    ('Maharashtra', 'Chhatrapati Sambhajinagar', 19.876200, 75.343300),
    ('Maharashtra', 'Parbhani', 19.260800, 76.774800),
    ('Maharashtra', 'Buldhana', 20.529200, 76.184200),
    ('Madhya Pradesh', 'Indore', 22.719600, 75.857700),
    ('Madhya Pradesh', 'Ujjain', 23.176500, 75.788500),
    ('Madhya Pradesh', 'Sehore', 23.203000, 77.084400),
    ('Madhya Pradesh', 'Bhopal', 23.259900, 77.412600),
    ('Punjab', 'Ludhiana', 30.901000, 75.857300),
    ('Punjab', 'Amritsar', 31.634000, 74.872300),
    ('Punjab', 'Patiala', 30.339800, 76.386900),
    ('Punjab', 'Bathinda', 30.211000, 74.945500),
    ('Gujarat', 'Rajkot', 22.303900, 70.802200),
    ('Gujarat', 'Surat', 21.170200, 72.831100),
    ('Gujarat', 'Anand', 22.564500, 72.928900),
    ('Gujarat', 'Banaskantha', 24.172400, 72.434600),
    ('Karnataka', 'Belagavi', 15.849700, 74.497700),
    ('Karnataka', 'Dharwad', 15.458900, 75.007800),
    ('Karnataka', 'Vijayapura', 16.830200, 75.710000),
    ('Karnataka', 'Mandya', 12.521800, 76.895100),
    ('Karnataka', 'Mysuru', 12.295800, 76.639400),
    ('Uttar Pradesh', 'Lucknow', 26.846700, 80.946200),
    ('Uttar Pradesh', 'Agra', 27.176700, 78.008100),
    ('Uttar Pradesh', 'Meerut', 28.984500, 77.706400),
    ('Uttar Pradesh', 'Varanasi', 25.317600, 82.973900),
    ('Rajasthan', 'Jaipur', 26.912400, 75.787300),
    ('Rajasthan', 'Kota', 25.213800, 75.864800),
    ('Rajasthan', 'Bikaner', 28.022900, 73.311900),
    ('Andhra Pradesh', 'Guntur', 16.306700, 80.436500),
    ('Telangana', 'Warangal', 17.968900, 79.594100),
    ('Telangana', 'Nizamabad', 18.672500, 78.094100),
    ('Tamil Nadu', 'Coimbatore', 11.016800, 76.955800),
    ('Tamil Nadu', 'Madurai', 9.925200, 78.119800);

-- Seed 8 bilingual starter advisories across roles and categories
INSERT INTO agri_news_items (
    title_en, title_mr, summary_en, summary_mr, category, target_role, source_name, is_expert_advisory, published_at
) VALUES
    (
        'MSP Procurement Guidelines Updated for Kharif & Rabi Pulses',
        'खरीप व रब्बी कडधान्यांसाठी हमीभाव (MSP) खरेदी मार्गदर्शक सूचना जाहीर',
        'Farmers selling Tur, Moong, and Soybean at MSP centers are advised to keep moisture below 12% and carry updated Aadhaar-linked 7/12 extracts for quick payment clearance.',
        'तूर, मूग व सोयाबीन हमीभाव केंद्रावर विक्री करताना मालातील ओलावा १२% पेक्षा कमी ठेवावा आणि जलद पैसे जमा होण्यासाठी आधार संलग्न ७/१२ उतारा सोबत ठेवावा.',
        'POLICY_MSP',
        'FARMER',
        'AgriTrack Policy Desk',
        FALSE,
        now() - interval '2 hours'
    ),
    (
        'Early Morning Spraying Watch for Thrips & Purple Blotch in Onion',
        'कांद्यावरील फुलकिडे व करपा नियंत्रणासाठी सकाळच्या फवारणीचा सल्ला',
        'High morning dew increases fungal risk in Nashik and Ahmednagar onion belts. Schedule foliar sprays only during dry, low-wind windows below 12 km/h and avoid spraying ahead of rain showers.',
        'नाशिक व अहमदनगर कांदा पट्ट्यात सकाळच्या दवामुळे बुरशीजन्य रोगांचा धोका वाढतो. पाऊस नसताना आणि वाऱ्याचा वेग १२ किमी/तास पेक्षा कमी असतानाच फवारणीचे नियोजन करावे.',
        'AGRONOMY_PEST',
        'FARMER',
        'Krishi Advisory Network',
        TRUE,
        now() - interval '6 hours'
    ),
    (
        'Export-Grade Pomegranate & Grape Moisture Grading Standards for Traders',
        'निर्यातक्षम डाळिंब व द्राक्ष खरेदीसाठी प्रतवारी व ओलावा मानके',
        'Buyers sourcing Bhagwa pomegranate and Thompson Seedless lots should inspect brix levels and zero-residue test logs before signing contract production agreements.',
        'भगवा डाळिंब व थॉमसन सीडलेस द्राक्षे खरेदी करणाऱ्या व्यापाऱ्यांनी करार करण्यापूर्वी साखरेचे प्रमाण (Brix) व अवशेष-मुक्त तपासणी अहवाल तपासावा.',
        'MARKET_TRADE',
        'BUYER',
        'APMC Trade Intelligence',
        FALSE,
        now() - interval '12 hours'
    ),
    (
        'Dry Post-Harvest Storage Advisory to Protect Soybean & Cotton Quality',
        'सोयाबीन व कापसाची प्रत जपण्यासाठी कापणीनंतर कोरड्या साठवणुकीचा सल्ला',
        'Rising daytime temperatures and scattered evening humidity can cause yellowing in stored cotton lint and soybean seed lots. Use raised pallets and ventilated gunny bags.',
        'दिवसाचे तापमान व संध्याकाळच्या आर्द्रतेमुळे साठवलेला कापूस व सोयाबीन खराब होऊ शकतो. साठवणुकीसाठी लाकडी पॅलेट व हवेशीर गोणपाट वापरावेत.',
        'WEATHER_BULLETIN',
        'ALL',
        'IMD Agro-Met Desk',
        FALSE,
        now() - interval '1 day'
    ),
    (
        'Pre-Season Onion Contract Demand Checklist for Wholesale Buyers',
        'घाऊक व्यापाऱ्यांसाठी हंगामी कांदा उत्पादन मागणी करार तपासणी यादी',
        'When sending PRODUCTION_DEMAND offers for late-kharif or rabi onion, align delivery timelines with curing windows so bulb shelf life remains 3+ months.',
        'लेट-खरीप किंवा रब्बी कांद्यासाठी आगाऊ उत्पादन मागणी पाठवताना कांदा सुकवण्याचा (Curing) कालावधी विचारात घ्यावा, जेणेकरून साठवणूक क्षमता ३ महिन्यांहून अधिक राहील.',
        'MARKET_TRADE',
        'BUYER',
        'AgriTrack Market Desk',
        FALSE,
        now() - interval '2 days'
    ),
    (
        'Integrated Pest Management Protocol for Pink Bollworm in Cotton',
        'कापसावरील गुलाबी बोंडअळीसाठी एकात्मिक कीड व्यवस्थापन मार्गदर्शक',
        'Agricultural experts recommending sprays should prioritize pheromone trap counts (8+ moths/night threshold) and avoid tank-mixing incompatible pyrethroids.',
        'कृषी तज्ज्ञांनी फवारणीचा सल्ला देताना कामगंध सापळ्यातील पतंगांची संख्या (प्रति रात्र ८+ पतंग) तपासूनच शिफारस करावी आणि अनावश्यक मिश्र फवारण्या टाळाव्यात.',
        'AGRONOMY_PEST',
        'EXPERT',
        'ICAR Cotton Advisory',
        TRUE,
        now() - interval '3 days'
    ),
    (
        'PMFBY Crop Insurance Loss Intimation Window Within 72 Hours',
        'पीक विमा नुकसान भरपाईसाठी ७२ तासांच्या आत पूर्वसूचना देण्याचे आवाहन',
        'In case of unseasonal hailstorm or localized flooding, farmers must submit crop loss intimation via the PMFBY helpline or portal within 72 hours with field photos.',
        'अवकाळी गारपीट किंवा अतिवृष्टीमुळे नुकसान झाल्यास शेतकऱ्यांनी ७२ तासांच्या आत पिकांच्या फोटोसह पीक विमा हेल्पलाइन किंवा पोर्टलवर पूर्वसूचना नोंदवावी.',
        'POLICY_MSP',
        'ALL',
        'Ministry of Agriculture',
        FALSE,
        now() - interval '4 days'
    ),
    (
        'Drip Fertigation Calibration Guide for High-Density Tomato & Grapes',
        'टोमॅटो व द्राक्ष बागेसाठी ठिबक खत व्यवस्थापन मार्गदर्शन',
        'Experts advising drip-irrigated horticulture plots can split potash and micronutrient doses across vegetative and flowering weeks to cut fertilizer runoff by 20%.',
        'ठिबक सिंचन असलेल्या टोमॅटो व द्राक्ष बागेसाठी पालाश व सूक्ष्म अन्नद्रव्ये विभागून दिल्यास खतांची २०% बचत होते व उत्पादनाचा दर्जा सुधारतो.',
        'AGRONOMY_PEST',
        'EXPERT',
        'Horticulture Extension Board',
        TRUE,
        now() - interval '5 days'
    );
