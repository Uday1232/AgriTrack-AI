-- Phase 10A: Government Scheme & Subsidy Eligibility Directory (Append-Only Migration)

CREATE TABLE govt_schemes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scheme_code VARCHAR(64) NOT NULL UNIQUE,
    title_en VARCHAR(200) NOT NULL,
    title_mr VARCHAR(200) NOT NULL,
    ministry_or_dept VARCHAR(160) NOT NULL,
    state_scope VARCHAR(80) NOT NULL,
    category VARCHAR(40) NOT NULL CHECK (
        category IN ('INCOME_SUPPORT', 'CROP_INSURANCE', 'IRRIGATION_EQUIPMENT', 'CREDIT_LOAN', 'INFRASTRUCTURE')
    ),
    benefit_summary_en TEXT NOT NULL,
    benefit_summary_mr TEXT NOT NULL,
    eligibility_criteria_en TEXT NOT NULL,
    eligibility_criteria_mr TEXT NOT NULL,
    max_land_acres NUMERIC(10, 2),
    crop_categories VARCHAR(200) NOT NULL,
    documents_required_en TEXT NOT NULL,
    documents_required_mr TEXT NOT NULL,
    official_portal_url VARCHAR(500) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_govt_schemes_active_state_category
    ON govt_schemes (is_active, state_scope, category);

CREATE TABLE farmer_scheme_bookmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scheme_id UUID NOT NULL REFERENCES govt_schemes(id) ON DELETE CASCADE,
    application_status VARCHAR(30) NOT NULL CHECK (
        application_status IN ('SAVED', 'DOCUMENTS_READY', 'APPLIED', 'APPROVED')
    ),
    notes VARCHAR(400),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_farmer_scheme_bookmark UNIQUE (farmer_id, scheme_id)
);

CREATE INDEX idx_farmer_scheme_bookmarks_farmer
    ON farmer_scheme_bookmarks (farmer_id, updated_at DESC);

-- Seed 8 verified Central & Maharashtra agricultural schemes (bilingual EN + MR)
INSERT INTO govt_schemes (
    scheme_code,
    title_en,
    title_mr,
    ministry_or_dept,
    state_scope,
    category,
    benefit_summary_en,
    benefit_summary_mr,
    eligibility_criteria_en,
    eligibility_criteria_mr,
    max_land_acres,
    crop_categories,
    documents_required_en,
    documents_required_mr,
    official_portal_url
) VALUES
(
    'PM_KISAN',
    'PM-KISAN Samman Nidhi',
    'पीएम-किसान सन्मान निधी योजना',
    'Ministry of Agriculture & Farmers Welfare, Govt. of India',
    'ALL_INDIA',
    'INCOME_SUPPORT',
    'Direct income support of Rs 6,000 per year in three equal four-monthly installments of Rs 2,000 directly into Aadhaar-seeded farmer bank accounts.',
    'पात्र शेतकरी कुटुंबांना दरवर्षी रु. ६,००० ची थेट आर्थिक मदत (प्रत्येकी रु. २,००० चे तीन समान हप्ते) आधार-संलग्न बँक खात्यात थेट जमा केली जाते.',
    'All landholding farmer families with cultivable land recorded in state land records; excludes institutional landholders and income-tax payers.',
    'राज्याच्या जमीन अभिलेखात शेतीयोग्य जमीन असलेली सर्व शेतकरी कुटुंबे पात्र आहेत; संस्थात्मक जमीनधारक व आयकर दाते वगळलेले आहेत.',
    NULL,
    'ALL',
    'Aadhaar Card, 7/12 Extract (Satbara) / Land Ownership Record, Aadhaar-seeded Bank Passbook, Mobile Number for e-KYC',
    'आधार कार्ड, ७/१२ उतारा / जमीन मालकी कागदपत्रे, आधार-लिंक बँक पासबुक, ई-केवायसीसाठी मोबाईल क्रमांक',
    'https://pmkisan.gov.in/'
),
(
    'PMFBY',
    'PMFBY — Pradhan Mantri Fasal Bima Yojana',
    'पंतप्रधान पीक विमा योजना (PMFBY)',
    'Department of Agriculture & Farmers Welfare, Govt. of India',
    'ALL_INDIA',
    'CROP_INSURANCE',
    'Comprehensive crop yield and localized calamity insurance at nominal farmer premium: 2% for Kharif, 1.5% for Rabi, and 5% for annual commercial/horticultural crops.',
    'अत्यल्प विमा हप्त्यावर संपूर्ण पीक संरक्षण: खरीप पिकांसाठी २%, रब्बीसाठी १.५% आणि नगदी/फळबाग पिकांसाठी कमाल ५% शेतकरी हिस्सा.',
    'All farmers including sharecroppers and tenant farmers growing notified crops in notified areas during Kharif and Rabi seasons.',
    'अधिसूचित क्षेत्रात अधिसूचित पिके घेणारे सर्व शेतकरी, कूळ व भाडेपट्टीने शेती करणारे शेतकरी खरीप व रब्बी हंगामासाठी पात्र आहेत.',
    NULL,
    'ALL',
    'Aadhaar Card, 7/12 & 8A Land Extract, Crop Sowing Certificate (Pik Pahani), Bank Passbook, Tenant Agreement (if applicable)',
    'आधार कार्ड, ७/१२ व ८अ उतारा, पीक पेरणी प्रमाणपत्र (ई-पीक पाहणी), बँक पासबुक, भाडेकरार (लागू असल्यास)',
    'https://pmfby.gov.in/'
),
(
    'PMKSY_PDMC',
    'PMKSY — Per Drop More Crop (Micro-Irrigation Subsidy)',
    'पंतप्रधान कृषी सिंचन योजना — प्रति थेंब अधिक पीक (सूक्ष्म सिंचन)',
    'Department of Agriculture & Farmers Welfare, Govt. of India',
    'ALL_INDIA',
    'IRRIGATION_EQUIPMENT',
    'Financial subsidy of 45% to 55% (with higher state top-ups up to 75–80% for small/marginal farmers) on drip and sprinkler micro-irrigation systems up to 5 hectares.',
    'ठिबक व तुषार संच बसवण्यासाठी ४५% ते ५५% (तसेच राज्य शासनाच्या पूरक अनुदानासह अल्पभूधारक शेतकऱ्यांना ७५–८०% पर्यंत) अनुदान, कमाल ५ हेक्टर क्षेत्र मर्यादेपर्यंत.',
    'Farmers with assured water source and cultivable land up to 5 hectares (approx. 12.35 acres) installing BIS-approved drip or sprinkler systems.',
    'सिंचनाची उपलब्ध सोय असलेले आणि कमाल ५ हेक्टर (सुमारे १२.३५ एकर) पर्यंत शेती असलेले शेतकरी बीआयएस प्रमाणित ठिबक/तुषार संचासाठी पात्र आहेत.',
    12.35,
    'HORTICULTURE,VEGETABLES,OILSEEDS,COTTON,SUGARCANE',
    'Aadhaar Card, 7/12 & 8A Extract, Authorized Dealer GST Quotation, Water Source Availability Note, Bank Passbook',
    'आधार कार्ड, ७/१२ व ८अ उतारा, अधिकृत विक्रेत्याचे जीएसटी कोटेशन, पाण्याच्या स्त्रोताचा दाखला, बँक पासबुक',
    'https://pmksy.gov.in/'
),
(
    'KCC_MISS',
    'Kisan Credit Card (KCC) Interest Subvention',
    'किसान क्रेडिट कार्ड (KCC) व्याज सवलत योजना',
    'Department of Financial Services & NABARD, Govt. of India',
    'ALL_INDIA',
    'CREDIT_LOAN',
    'Short-term crop and working capital credit up to Rs 3 lakh at an effective 4% annual interest rate upon prompt repayment (3% prompt repayment incentive).',
    'वेळेवर कर्ज परतफेड करणाऱ्या शेतकऱ्यांना रु. ३ लाखांपर्यंतचे अल्पमुदतीचे पीक कर्ज प्रभावी ४% वार्षिक व्याजदराने (३% व्याज सवलतीसह) उपलब्ध.',
    'Owner-cultivators, tenant farmers, oral lessees, and Self Help Groups / Joint Liability Groups engaged in agriculture or allied activities.',
    'जमीनधारक शेतकरी, कूळ, भाडेपट्टीने शेती करणारे शेतकरी तसेच शेती व पूरक व्यवसायातील बचत गट व संयुक्त दायित्व गट पात्र आहेत.',
    NULL,
    'ALL',
    'Filled KCC Application Form, Aadhaar & PAN Card, 7/12 Land Extract / Lease Proof, Passport Photos, Existing Loan Clearance (if any)',
    'KCC अर्ज, आधार व पॅन कार्ड, ७/१२ उतारा / भाडेकरार पत्र, पासपोर्ट फोटो, मागील कर्ज थकबाकी नसल्याचा दाखला',
    'https://www.myscheme.gov.in/schemes/kcc'
),
(
    'AGRI_INFRA_FUND',
    'Agriculture Infrastructure Fund (AIF)',
    'कृषी पायाभूत सुविधा निधी (AIF)',
    'Ministry of Agriculture & Farmers Welfare, Govt. of India',
    'ALL_INDIA',
    'INFRASTRUCTURE',
    '3% interest subvention and CGTMSE credit guarantee coverage on term loans up to Rs 2 crore for cold storage, packhouses, grading units, and primary processing.',
    'शेतमाल साठवणूक कोल्ड स्टोरेज, पॅकहाऊस, प्रतवारी केंद्र व प्राथमिक प्रक्रिया उद्योगासाठी रु. २ कोटींपर्यंतच्या कर्जावर ३% व्याज सवलत व क्रेडिट गॅरंटी.',
    'Individual farmers, FPOs, PACS, agri-entrepreneurs, and start-ups establishing post-harvest management or community farming assets.',
    'वैयक्तिक शेतकरी, शेतकरी उत्पादक कंपन्या (FPO), विकास सोसायट्या (PACS) व कृषी उद्योजक काढणीपश्चात पायाभूत सुविधांसाठी पात्र आहेत.',
    NULL,
    'ALL',
    'DPR (Detailed Project Report), Aadhaar & PAN, Land / Lease Document for Project Site, Bank KYC & 7/12 Extract',
    'सविस्तर प्रकल्प अहवाल (DPR), आधार व पॅन कार्ड, प्रकल्प जागेचे जमीन/भाडेकरार कागदपत्रे, बँक केवायसी व ७/१२ उतारा',
    'https://agriinfra.dac.gov.in/'
),
(
    'SMAM_MECH',
    'SMAM — Sub-Mission on Agricultural Mechanization',
    'कृषी यांत्रिकीकरण उप-अभियान (SMAM)',
    'Department of Agriculture & Farmers Welfare, Govt. of India',
    'ALL_INDIA',
    'IRRIGATION_EQUIPMENT',
    '40% to 50% subsidy (higher for small/marginal, SC/ST, and women farmers) on tractors, power tillers, rotavators, seed drills, sprayers, and threshers.',
    'ट्रॅक्टर, पॉवर टिलर, रोटाव्हेटर, पेरणी यंत्रे, फवारणी पंप व मळणी यंत्रांवर ४०% ते ५०% (अल्पभूधारक व महिला शेतकऱ्यांना प्राधान्याने अधिक) अनुदान.',
    'Individual small and marginal farmers prioritized (landholding up to 5.00 acres / 2 hectares) purchasing approved agricultural machinery.',
    'अल्प व अत्यल्प भूधारक शेतकऱ्यांना (कमाल ५.०० एकर / २ हेक्टर जमीन मर्यादा) प्रमाणित कृषी अवजारे खरेदीसाठी प्राधान्य दिले जाते.',
    5.00,
    'ALL',
    'Aadhaar Card, 7/12 & 8A Land Extract, Caste Certificate (if applicable), Tractor/Machine Test Report & Dealer Quotation, Bank Passbook',
    'आधार कार्ड, ७/१२ व ८अ उतारा, जातीचा दाखला (लागू असल्यास), यंत्र चाचणी अहवाल व कोटेशन, बँक पासबुक',
    'https://agrimachinery.nic.in/'
),
(
    'MH_POCRA',
    'Nanaji Deshmukh Krishi Sanjivani Prakalp (PoCRA)',
    'नानाजी देशमुख कृषी संजीवनी प्रकल्प (पोकरा)',
    'Department of Agriculture, Govt. of Maharashtra',
    'Maharashtra',
    'INFRASTRUCTURE',
    'Up to 75% subsidy for farm ponds, shade-net houses, polyhouses, drip irrigation, vermicompost units, and climate-resilient seed production in Maharashtra.',
    'महाराष्ट्रातील हवामान अनुकूल प्रकल्पांतर्गत शेततळे, शेडनेट हाऊस, पॉलिहाऊस, ठिबक सिंचन व गांडूळ खत प्रकल्पासाठी ७५% पर्यंत अनुदान.',
    'Small and marginal farmers (up to 12.35 acres / 5 hectares) residing in PoCRA-notified climate-vulnerable districts of Maharashtra.',
    'महाराष्ट्रातील पोकरा अधिसूचित जिल्ह्यांमधील कमाल १२.३५ एकर (५ हेक्टर) पर्यंत जमीन असलेले अल्प व मध्यम भूधारक शेतकरी पात्र आहेत.',
    12.35,
    'HORTICULTURE,VEGETABLES,PULSES,COTTON,SOYBEAN',
    'Aadhaar Card, 7/12 & 8A Extract, Bank Passbook, Consent Letter for Group Activity (if FPO/group), PoCRA Online Registration',
    'आधार कार्ड, ७/१२ व ८अ उतारा, बँक पासबुक, गट शेती संमती पत्र (लागू असल्यास), पोकरा ऑनलाइन नोंदणी',
    'https://mahapocra.gov.in/'
),
(
    'MAHADBT_HORTICULTURE',
    'MahaDBT Horticulture & Protected Cultivation Subsidy',
    'महाडीबीटी फलोत्पादन व संरक्षित शेती अनुदान योजना',
    'Department of Agriculture, Govt. of Maharashtra',
    'Maharashtra',
    'IRRIGATION_EQUIPMENT',
    '50% capital subsidy on new fruit orchards (pomegranate, grapes, mango, banana), onion storage chawls, plastic mulching, and shade-net cultivation via MahaDBT lottery.',
    'नवीन फळबाग लागवड (डाळिंब, द्राक्षे, आंबा, केळी), कांदा चाळ उभारणी, प्लास्टिक मल्चिंग व शेडनेट शेतीसाठी महाडीबीटी मार्फत ५०% पर्यंत अनुदान.',
    'Farmers in Maharashtra with cultivable land up to 10.00 acres (approx. 4 hectares) registered on the MahaDBT farmer portal.',
    'महाडीबीटी शेतकरी पोर्टलवर नोंदणीकृत असलेले आणि महाराष्ट्रात कमाल १०.०० एकर (सुमारे ४ हेक्टर) पर्यंत जमीन असलेले शेतकरी पात्र आहेत.',
    10.00,
    'HORTICULTURE,VEGETABLES,ONION,POMEGRANATE,GRAPES',
    'MahaDBT Farmer Login, Aadhaar Card, 7/12 & 8A Extract, Pre-Sanction Inspection Consent, Bank Passbook',
    'महाडीबीटी शेतकरी लॉगिन, आधार कार्ड, ७/१२ व ८अ उतारा, पूर्व-संमती तपासणी पत्र, बँक पासबुक',
    'https://mahadbt.maharashtra.gov.in/Farmer/Login/Login'
);
