import { LanguageCode } from "@/types/sevalive";

export const UI_COPY: Record<
  LanguageCode,
  {
    appTagline: string;
    citizenTab: string;
    officeTab: string;
    privacyBadge: string;
    seniorMode: string;
    demoBanner: string;
    liveBanner: string;
    step1Title: string;
    step2Title: string;
    step3Title: string;
    askPlaceholder: string;
    sendBtn: string;
    recordStart: string;
    recordStop: string;
    speakBtn: string;
    cameraStart: string;
    cameraSnap: string;
    uploadBtn: string;
    runPrecheckBtn: string;
    downloadPdfBtn: string;
    officeHeading: string;
    officeSub: string;
    ingestBtn: string;
  }
> = {
  en: {
    appTagline: "Real-Time Voice & Camera Public-Service Copilot for Sri Lanka",
    citizenTab: "Citizen Assistant",
    officeTab: "Public Office Mode (Circulars)",
    privacyBadge: "Zero Storage • PII Masked",
    seniorMode: "Large Text",
    demoBanner: "Demo Mode Active — Add GEMINI_API_KEY in .env.local for live Gemini 2.5 Flash",
    liveBanner: "Live Gemini AI Connected",
    step1Title: "1. Tell Us What You Need (Voice or Text)",
    step2Title: "2. Pre-Check Your Documents Before Leaving Home",
    step3Title: "3. Auto-Filled Form & Office Checklist PDF",
    askPlaceholder:
      'Type or speak in English, Sinhala, Tamil, or Singlish (e.g., "Mata daruwage uppanna sahathike kopiyak ganna one")...',
    sendBtn: "Ask SevaLive",
    recordStart: "Speak (Mic)",
    recordStop: "Stop & Send Audio",
    speakBtn: "Listen",
    cameraStart: "Use Camera",
    cameraSnap: "Capture Document",
    uploadBtn: "Upload Document Photo",
    runPrecheckBtn: "Run AI Document Pre-Check",
    downloadPdfBtn: "Download Pre-Filled Form & Checklist PDF",
    officeHeading: "Public Office Adoption Mode — Live Circular Updater",
    officeSub:
      "Divisional Secretariat & department officers can paste a new official circular below. Gemini extracts structured rules, fees, and checklists immediately — zero code changes required.",
    ingestBtn: "Parse Circular & Publish Live Service",
  },
  si: {
    appTagline: "ශ්‍රී ලංකාවේ රාජ්‍ය සේවා සඳහා හඬ සහ කැමරා AI සහායකයා",
    citizenTab: "පුරවැසි සහායකයා",
    officeTab: "රාජ්‍ය කාර්යාල මාදිලිය (චක්‍රලේඛ)",
    privacyBadge: "දත්ත ගබඩා නොවේ • පුද්ගලිකත්වය සුරැකේ",
    seniorMode: "විශාල අකුරු",
    demoBanner: "Demo මාදිලිය සක්‍රීයයි — සජීවී Gemini සඳහා .env.local හි GEMINI_API_KEY එක් කරන්න",
    liveBanner: "සජීවී Gemini AI සම්බන්ධයි",
    step1Title: "1. ඔබට අවශ්‍ය සේවාව කියන්න (හඬින් හෝ අකුරින්)",
    step2Title: "2. නිවසින් පිටවීමට පෙර ලේඛන පරීක්ෂා කරන්න",
    step3Title: "3. ස්වයංක්‍රීයව පිරවූ පෝරමය සහ කාර්යාල පිරික්සුම් ලැයිස්තුව",
    askPlaceholder:
      'සිංහල, දෙමළ, ඉංග්‍රීසි හෝ Singlish වලින් අසන්න (උදා: "මගේ දරුවගේ උප්පැන්න සහතිකේ කොපියක් ගන්න ඕනේ")...',
    sendBtn: "විමසන්න",
    recordStart: "කතා කරන්න",
    recordStop: "නවත්වා යවන්න",
    speakBtn: "අසන්න",
    cameraStart: "කැමරාව භාවිතා කරන්න",
    cameraSnap: "ඡායාරූපය ගන්න",
    uploadBtn: "ලේඛන ඡායාරූපයක් එක් කරන්න",
    runPrecheckBtn: "AI ලේඛන පරීක්ෂාව ආරම්භ කරන්න",
    downloadPdfBtn: "පිරවූ පෝරමය සහ ලැයිස්තුව (PDF) බාගන්න",
    officeHeading: "රාජ්‍ය කාර්යාල මාදිලිය — නව චක්‍රලේඛ එක් කිරීම",
    officeSub:
      "ප්‍රාදේශීය ලේකම් කාර්යාල නිලධාරීන්ට නව චක්‍රලේඛ මෙහි ඇතුළත් කළ හැක. Gemini AI එය ස්වයංක්‍රීයව පුරවැසි සේවා නීති බවට පත් කරයි.",
    ingestBtn: "චක්‍රලේඛය විශ්ලේෂණය කර ප්‍රකාශයට පත් කරන්න",
  },
  ta: {
    appTagline: "இலங்கை அரச சேவைகளுக்கான குரல் மற்றும் கேமரா AI உதவியாளர்",
    citizenTab: "குடிமக்கள் உதவியாளர்",
    officeTab: "அரச அலுவலக முறை (சுற்றறிக்கைகள்)",
    privacyBadge: "தரவு சேமிப்பு இல்லை • தனியுரிமை பாதுகாப்பு",
    seniorMode: "பெரிய எழுத்து",
    demoBanner: "Demo முறை செயலில் உள்ளது — நேரடி Gemini AI-க்கு .env.local-ல் GEMINI_API_KEY சேர்க்கவும்",
    liveBanner: "நேரடி Gemini AI இணைக்கப்பட்டது",
    step1Title: "1. உங்களுக்குத் தேவையான சேவையைக் கூறவும் (குரல் / உரை)",
    step2Title: "2. வீட்டை விட்டுப் புறப்படும் முன் ஆவணங்களைச் சரிபார்க்கவும்",
    step3Title: "3. நிரப்பப்பட்ட படிவம் & அலுவலக சரிபார்ப்புப் பட்டியல் PDF",
    askPlaceholder:
      'தமிழ், சிங்களம், ஆங்கிலம் அல்லது Tanglish-ல் கேளுங்கள் (எ.கா: "Enakku pirappu sandrithal copy venum")...',
    sendBtn: "கேளுங்கள்",
    recordStart: "பேசுங்கள்",
    recordStop: "நிறுத்தி அனுப்பு",
    speakBtn: "கேளுங்கள்",
    cameraStart: "கேமரா பயன்படுத்து",
    cameraSnap: "புகைப்படம் எடு",
    uploadBtn: "ஆவணப் புகைப்படம் பதிவேற்று",
    runPrecheckBtn: "AI ஆவண முன்-சரிபார்ப்பு",
    downloadPdfBtn: "நிரப்பப்பட்ட படிவம் & பட்டியல் PDF பதிவிறக்கு",
    officeHeading: "அரச அலுவலக முறை — புதிய சுற்றறிக்கை புதுப்பிப்பு",
    officeSub:
      "அரச அதிகாரிகள் புதிய சுற்றறிக்கையை கீழே இட்டால், Gemini AI அதனை உடனடியாக குடிமக்களுக்கான வழிகாட்டியாக மாற்றும்.",
    ingestBtn: "சுற்றறிக்கையை பகுப்பாய்வு செய்து வெளியிடு",
  },
};

export const QUICK_PROMPTS: { label: string; lang: string; text: string }[] = [
  {
    label: "Sinhala / Singlish (Birth Cert)",
    lang: "si",
    text: "Mata mage daruwage uppanna sahathike copy ekak ganna one. Mona documents da geniyanna one?",
  },
  {
    label: "Sinhala Script (Lost NIC)",
    lang: "si",
    text: "මගේ ජාතික හැඳුනුම්පත නැතිවෙලා. අලුත් එකක් හදාගන්නේ කොහොමද?",
  },
  {
    label: "Tamil / Tanglish (Passport)",
    lang: "ta",
    text: "Enakku Sri Lankan passport one-day service la edukkanum. Enna documents thevai?",
  },
  {
    label: "English (GN Residence Cert)",
    lang: "en",
    text: "I need a Grama Niladhari residence and character certificate for my university bursary.",
  },
];
