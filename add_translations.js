const fs = require('fs');
let content = fs.readFileSync('frontend/src/context/LangContext.jsx', 'utf8');

const newKeys = {
  theVision: { en: 'The Vision', te: 'దృష్టి', hi: 'दृष्टिकोण', kn: 'ದೃಷ್ಟಿಕೋನ', ta: 'பார்வை' },
  farmersBridge: { en: "The Farmer's Bridge", te: 'రైతు వారధి', hi: 'किसान का पुल', kn: 'ರೈತರ ಸೇತುವೆ', ta: 'விவசாயியின் பாலம்' },
  visionDesc: { en: 'Just as the ancient Ram Setu was built stone by stone to connect two lands, Rythu Sethu is built block by block—technology, logistics, and trust—to bridge the gap between hard-working farmers and conscious consumers.', te: 'ప్రాచీన రామసేతువును రాతితో నిర్మించినట్లుగా, రైతు సేతువును సాంకేతికత, లాజిస్టిక్స్ మరియు నమ్మకంతో నిర్మించారు.', hi: 'जैसे प्राचीन राम सेतु को दो भूमियों को जोड़ने के लिए पत्थर-दर-पत्थर बनाया गया था, वैसे ही रैतु सेतु को तकनीक, रसद और विश्वास से बनाया गया है।', kn: 'ಪ್ರಾಚೀನ ರಾಮ ಸೇತುವೆಯಂತೆ, ರೈತು ಸೇತುವನ್ನು ತಂತ್ರಜ್ಞಾನ, ಲಾಜಿಸ್ಟಿಕ್ಸ್ ಮತ್ತು ನಂಬಿಕೆಯಿಂದ ನಿರ್ಮಿಸಲಾಗಿದೆ.', ta: 'பழங்கால ராமர் பாலத்தைப் போல, ரைத்து சேது தொழில்நுட்பம், தளவாடங்கள் மற்றும் நம்பிக்கையால் உருவாக்கப்பட்டுள்ளது.' },
  forFarmers: { en: 'For the Farmers', te: 'రైతుల కోసం', hi: 'किसानों के लिए', kn: 'ರೈತರಿಗಾಗಿ', ta: 'விவசாயிகளுக்காக' },
  growMoreEarnMore: { en: 'Grow More. Earn More.', te: 'ఎక్కువ పండించండి. ఎక్కువ సంపాదించండి.', hi: 'अधिक उगाएं। अधिक कमाएं।', kn: 'ಹೆಚ್ಚು ಬೆಳೆಯಿರಿ. ಹೆಚ್ಚು ಗಳಿಸಿ.', ta: 'அதிகம் வளருங்கள். அதிகம் சம்பாதியுங்கள்.' },
  farmerDesc: { en: 'We eliminate middlemen to ensure that the people who grow our food get the respect and price they deserve. By leveraging AI, we help farmers forecast demand and grow what sells.', te: 'మధ్యవర్తులను తొలగిస్తాము.', hi: 'हम बिचौलियों को खत्म करते हैं।', kn: 'ನಾವು ಮಧ್ಯವರ್ತಿಗಳನ್ನು ತೆಗೆದುಹಾಕುತ್ತೇವೆ.', ta: 'இடைத்தரகர்களை நாங்கள் அகற்றுகிறோம்.' },
  predictiveAI: { en: 'Predictive AI', te: 'ప్రిడిక్టివ్ AI', hi: 'अनुमानित AI', kn: 'ಪೂರ್ವಸೂಚಕ AI', ta: 'முன்கணிப்பு AI' },
  predictiveAIDesc: { en: 'Know exactly what to plant for the upcoming season to maximize profits.', te: 'ఏమి పండించాలో తెలుసుకోండి.', hi: 'जानें कि क्या रोपना है।', kn: 'ಏನು ನೆಡಬೇಕು ಎಂದು ತಿಳಿಯಿರಿ.', ta: 'என்ன நட வேண்டும் என்பதை தெரிந்து கொள்ளுங்கள்.' },
  directAccess: { en: 'Direct Access', te: 'ప్రత్యక్ష ప్రాప్యత', hi: 'सीधी पहुँच', kn: 'ನೇರ ಪ್ರವೇಶ', ta: 'நேரடி அணுகல்' },
  directAccessDesc: { en: 'Sell directly to households, restaurants, and local businesses.', te: 'ఇళ్లకు నేరుగా అమ్మండి.', hi: 'सीधे घरों में बेचें।', kn: 'ಮನೆಗಳಿಗೆ ನೇರವಾಗಿ ಮಾರಾಟ ಮಾಡಿ.', ta: 'நேரடியாக வீடுகளுக்கு விற்கவும்.' },
  fairPricing: { en: 'Fair Pricing', te: 'సరసమైన ధర', hi: 'उचित मूल्य', kn: 'ನ್ಯಾಯಯುತ ಬೆಲೆ', ta: 'நியாயமான விலை' },
  fairPricingDesc: { en: 'Set your own prices and keep 100% of the profits.', te: 'మీ సొంత ధరలను నిర్ణయించండి.', hi: 'अपनी खुद की कीमतें तय करें।', kn: 'ನಿಮ್ಮ ಸ್ವಂತ ಬೆಲೆಗಳನ್ನು ನಿಗದಿಪಡಿಸಿ.', ta: 'உங்கள் சொந்த விலைகளை நிர்ணயிக்கவும்.' },

  forCustomers: { en: 'For the Customers', te: 'వినియోగదారుల కోసం', hi: 'ग्राहकों के लिए', kn: 'ಗ್ರಾಹಕರಿಗಾಗಿ', ta: 'வாடிக்கையாளர்களுக்காக' },
  freshHealthy: { en: 'Fresh, Healthy, Affordable.', te: 'తాజా, ఆరోగ్యకరమైన, చౌకైన.', hi: 'ताजा, स्वस्थ, किफायती।', kn: 'ತಾಜಾ, ಆರೋಗ್ಯಕರ, ಕೈಗೆಟಕುವ.', ta: 'புதிய, ஆரோக்கியமான, மலிவான.' },
  customerDesc: { en: 'Bring the farm directly to your dining table. By buying straight from the source, you ensure your family gets the freshest organic produce while supporting local agriculture.', te: 'పొలాన్ని మీ డైనింగ్ టేబుల్‌కి తీసుకురండి.', hi: 'खेत को सीधे अपने डाइनिंग टेबल पर लाएं।', kn: 'ಹೊಲವನ್ನು ನಿಮ್ಮ ಡೈನಿಂಗ್ ಟೇಬಲ್‌ಗೆ ತರಲು.', ta: 'பண்ணையை உங்கள் சாப்பாட்டு மேசைக்கு கொண்டு வாருங்கள்.' },
  harvestedToday: { en: 'Harvested Today', te: 'ఈ రోజు పండించినవి', hi: 'आज कटा हुआ', kn: 'ಇಂದು ಕಟಾವು ಮಾಡಿದ', ta: 'இன்று அறுவடை செய்யப்பட்டது' },
  harvestedTodayDesc: { en: 'Get vegetables and fruits picked just hours before delivery.', te: 'డెలివరీకి కొద్ది గంటల ముందు కోసినవి.', hi: 'डिलीवरी से कुछ घंटे पहले चुना गया।', kn: 'ವಿತರಣೆಗೆ ಕೆಲವೇ ಗಂಟೆಗಳ ಮೊದಲು ಆರಿಸಲಾಗಿದೆ.', ta: 'டெலிவரிக்கு சில மணிநேரங்களுக்கு முன்பு எடுக்கப்பட்டது.' },
  lowerPrices: { en: 'Lower Prices', te: 'తక్కువ ధరలు', hi: 'कम कीमतें', kn: 'ಕಡಿಮೆ ಬೆಲೆಗಳು', ta: 'குறைந்த விலைகள்' },
  lowerPricesDesc: { en: 'Without middlemen margins, fresh food becomes affordable for everyone.', te: 'అందరికీ అందుబాటులో.', hi: 'सभी के लिए किफायती।', kn: 'ಎಲ್ಲರಿಗೂ ಕೈಗೆಟಕುವಂತಿದೆ.', ta: 'அனைவருக்கும் மலிவானது.' },
  fullTransparency: { en: 'Full Transparency', te: 'పూర్తి పారదర్శకత', hi: 'पूर्ण पारदर्शिता', kn: 'ಸಂಪೂರ್ಣ ಪಾರದರ್ಶಕತೆ', ta: 'முழு வெளிப்படைத்தன்மை' },
  fullTransparencyDesc: { en: 'Know exactly who grew your food and the soil it came from.', te: 'మీ ఆహారాన్ని ఎవరు పండించారో తెలుసుకోండి.', hi: 'जानें कि आपका भोजन किसने उगाया है।', kn: 'ನಿಮ್ಮ ಆಹಾರವನ್ನು ಯಾರು ಬೆಳೆದಿದ್ದಾರೆಂದು ತಿಳಿಯಿರಿ.', ta: 'உங்கள் உணவை யார் வளர்த்தார்கள் என்பதை தெரிந்து கொள்ளுங்கள்.' },

  theConnection: { en: 'The Connection', te: 'కనెక్షన్', hi: 'कनेक्शन', kn: 'ಸಂಪರ್ಕ', ta: 'இணைப்பு' },
  symbioticRel: { en: 'A Symbiotic Relationship.', te: 'సహజీవన సంబంధం.', hi: 'एक सहजीवी संबंध।', kn: 'ಸಹಜೀವನದ ಸಂಬಂಧ.', ta: 'ஒரு கூட்டுறவு உறவு.' },
  connectionDesc: { en: "Rythu Sethu isn't just an app; it's a movement to bring back the lost connection between the grower and the consumer. We build trust, sustainability, and community.", te: 'రైతు సేతు కేవలం యాప్ కాదు; అదొక ఉద్యమం.', hi: 'रैतु सेतु सिर्फ एक ऐप नहीं है; यह एक आंदोलन है।', kn: 'ರೈತು ಸೇತು ಕೇವಲ ಅಪ್ಲಿಕೇಶನ್ ಅಲ್ಲ; ಅದೊಂದು ಚಳುವಳಿ.', ta: 'ரைத்து சேது ஒரு பயன்பாடு அல்ல; அது ஒரு இயக்கம்.' },
  smartLogistics: { en: 'Smart Logistics', te: 'స్మార్ట్ లాజిస్టిక్స్', hi: 'स्मार्ट रसद', kn: 'ಸ್ಮಾರ್ಟ್ ಲಾಜಿಸ್ಟಿక్స్', ta: 'ஸ்மார்ட் லாஜிஸ்டிக்ஸ்' },
  smartLogisticsDesc: { en: 'Our local delivery agents ensure fast, eco-friendly transport.', te: 'వేగవంతమైన, పర్యావరణ అనుకూల రవాణా.', hi: 'तेज, पर्यावरण के अनुकूल परिवहन।', kn: 'ವೇಗದ, ಪರಿಸರ ಸ್ನೇಹಿ ಸಾರಿಗೆ.', ta: 'வேகமான, சுற்றுச்சூழல் நட்பு போக்குவரத்து.' },
  sustainableFuture: { en: 'Sustainable Future', te: 'స్థిరమైన భవిష్యత్తు', hi: 'टिकाऊ भविष्य', kn: 'ಸುಸ್ಥಿರ ಭವಿಷ್ಯ', ta: 'நிலையான எதிர்காலம்' },
  sustainableFutureDesc: { en: 'Less transportation waste, better soil health, happier families.', te: 'తక్కువ వ్యర్థాలు, మెరుగైన నేల.', hi: 'कम अपशिष्ट, बेहतर मिट्टी।', kn: 'ಕಡಿಮೆ ತ್ಯಾಜ್ಯ, ಉತ್ತಮ ಮಣ್ಣು.', ta: 'குறைந்த கழிவுகள், சிறந்த மண்.' },

  chooseRole: { en: 'Choose Your Role', te: 'మీ పాత్రను ఎంచుకోండి', hi: 'अपनी भूमिका चुनें', kn: 'ನಿಮ್ಮ ಪಾತ್ರವನ್ನು ಆರಿಸಿ', ta: 'உங்கள் பங்கைத் தேர்வுசெய்க' },
  customerPortalDesc: { en: 'Browse fresh produce, track orders, get nutritional info', te: 'తాజా ఉత్పత్తులను బ్రౌజ్ చేయండి', hi: 'ताजा उपज ब्राउज़ करें', kn: 'ತಾಜಾ ಉತ್ಪನ್ನಗಳನ್ನು ಬ್ರೌಸ್ ಮಾಡಿ', ta: 'புதிய பொருட்களை உலாவவும்' },
  farmerPortalDesc: { en: 'List crops, get AI suggestions, manage inventory', te: 'పంటలను జాబితా చేయండి, AI సూచనలను పొందండి', hi: 'फसलें सूचीबद्ध करें, AI सुझाव प्राप्त करें', kn: 'ಬೆಳೆಗಳನ್ನು ಪಟ್ಟಿ ಮಾಡಿ, AI ಸಲಹೆಗಳನ್ನು ಪಡೆಯಿರಿ', ta: 'பயிர்களை பட்டியலிடுங்கள், AI ஆலோசனைகளைப் பெறுங்கள்' },
  agentPortalDesc: { en: 'Manage deliveries, update status, view routes', te: 'డెలివరీలను నిర్వహించండి', hi: 'डिलीवरी प्रबंधित करें', kn: 'ವಿತರಣೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ', ta: 'டெலிவரிகளை நிர்வகிக்கவும்' },
  adminPortalDesc: { en: 'Oversee the entire platform, users & analytics', te: 'ప్లాట్‌ఫారమ్‌ను పర్యవేక్షించండి', hi: 'मंच की निगरानी करें', kn: 'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಅನ್ನು ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಿ', ta: 'தளத்தை கண்காணிக்கவும்' },

  whyRythuSethu: { en: 'Why Rythu Sethu?', te: 'రైతు సేతు ఎందుకు?', hi: 'रैतु सेतु क्यों?', kn: 'ರೈತು ಸೇತು ಏಕೆ?', ta: 'ரைத்து சேது ஏன்?' },
  aiCropSuggest: { en: 'AI Crop Suggestions', te: 'AI పంట సూచనలు', hi: 'AI फसल सुझाव', kn: 'AI ಬೆಳೆ ಸಲಹೆಗಳು', ta: 'AI பயிர் ஆலோசனைகள்' },
  aiCropSuggestDesc: { en: 'ML-powered recommendations based on weather & soil', te: 'ML-ఆధారిత సిఫార్సులు', hi: 'एमएल-संचालित सिफारिशें', kn: 'ಎಂಎಲ್-ಚಾಲಿತ ಶಿಫಾರಸುಗಳು', ta: 'எம்எல் அடிப்படையிலான பரிந்துரைகள்' },
  liveMapTracking: { en: 'Live Map Tracking', te: 'లైవ్ మ్యాప్ ట్రాకింగ్', hi: 'लाइव मैप ट्रैकिंग', kn: 'ಲೈವ್ ಮ್ಯಾಪ್ ಟ್ರ್ಯಾಕಿಂಗ್', ta: 'நேரடி வரைபடக் கண்காணிப்பு' },
  liveMapTrackingDesc: { en: 'See farm locations & track your delivery in real-time', te: 'మీ డెలివరీని రియల్ టైమ్‌లో ట్రాక్ చేయండి', hi: 'रीयल-टाइम में अपनी डिलीवरी ट्रैक करें', kn: 'ನಿಮ್ಮ ವಿತರಣೆಯನ್ನು ನೈಜ ಸಮಯದಲ್ಲಿ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ', ta: 'உங்கள் டெலிவரியை நிகழ்நேரத்தில் கண்காணிக்கவும்' },
  voiceInput: { en: 'Voice Input', te: 'వాయిస్ ఇన్‌పుట్', hi: 'आवाज इनपुट', kn: 'ಧ್ವನಿ ಇನ್ಪುಟ್', ta: 'குரல் உள்ளீடு' },
  voiceInputDesc: { en: 'Speak in Telugu, Hindi or English — we understand you', te: 'స్థానిక భాషలో మాట్లాడండి', hi: 'स्थानीय भाषा में बात करें', kn: 'ಸ್ಥಳೀಯ ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಿ', ta: 'உள்ளூர் மொழியில் பேசுங்கள்' },
  demandForecastDescLanding: { en: 'Know which crops will sell best this season', te: 'ఏ పంటలు బాగా అమ్ముడవుతాయో తెలుసుకోండి', hi: 'जानें कि कौन सी फसलें सबसे अच्छी बिकेंगी', kn: 'ಯಾವ ಬೆಳೆಗಳು ಉತ್ತಮವಾಗಿ ಮಾರಾಟವಾಗುತ್ತವೆ ಎಂಬುದನ್ನು ತಿಳಿಯಿರಿ', ta: 'எந்தப் பயிர்கள் சிறப்பாக விற்கப்படும் என்பதைத் தெரிந்துகொள்ளுங்கள்' },
  organicCertified: { en: 'Organic Certified', te: 'ఆర్గానిక్ సర్టిఫైడ్', hi: 'जैविक प्रमाणित', kn: 'ಸಾವಯವ ಪ್ರಮಾಣೀಕೃತ', ta: 'ஆர்கானிக் சான்றிதழ்' },
  organicCertifiedDesc: { en: 'Verified organic produce from trusted farmers', te: 'ధృవీకరించబడిన సేంద్రీయ ఉత్పత్తులు', hi: 'सत्यापित जैविक उपज', kn: 'ಪರಿಶೀಲಿಸಿದ ಸಾವಯವ ಉತ್ಪನ್ನ', ta: 'சரிபார்க்கப்பட்ட ஆர்கானிக் தயாரிப்புகள்' },
  instantPayments: { en: 'Instant Payments', te: 'తక్షణ చెల్లింపులు', hi: 'त्वरित भुगतान', kn: 'ತ್ವರಿತ ಪಾವತಿಗಳು', ta: 'உடனடி பணம் செலுத்துதல்' },
  instantPaymentsDesc: { en: 'UPI, card, and COD — pay the way you prefer', te: 'UPI, కార్డ్ మరియు COD', hi: 'यूपीआई, कार्ड और सीओडी', kn: 'ಯುಪಿಐ, कार्ड और सीओडी', ta: 'யுபிஐ, அட்டை மற்றும் சிஓடி' },
};

let lines = content.split('\n');
let res = [];
for (let i = 0; i < lines.length; i++) {
    res.push(lines[i]);
    if (lines[i].includes('printBill:')) {
        let langCode = 'en';
        for (let j = i; j >= 0; j--) {
            if (lines[j].includes('en: {')) { langCode = 'en'; break; }
            if (lines[j].includes('te: {')) { langCode = 'te'; break; }
            if (lines[j].includes('hi: {')) { langCode = 'hi'; break; }
            if (lines[j].includes('kn: {')) { langCode = 'kn'; break; }
            if (lines[j].includes('ta: {')) { langCode = 'ta'; break; }
        }
        for (let key in newKeys) {
            res.push('    ' + key + ': \"' + newKeys[key][langCode] + '\",');
        }
    }
}
fs.writeFileSync('frontend/src/context/LangContext.jsx', res.join('\n'));
console.log('LangContext updated!');
