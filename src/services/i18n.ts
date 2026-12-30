import { useEffect, useState } from 'react';

export type LangCode = 'en' | 'mr';

const LANG_KEY = 'client_web_language';

const MR_DICT: Record<string, string> = {
  // Common & Navigation
  'Namo Matrimony': 'नमो मॅट्रिमोनी',
  'Hello': 'नमस्कार',
  'Dashboard': 'डॅशबोर्ड',
  'Your Profile': 'तुमची प्रोफाइल',
  'My Profile': 'माझी प्रोफाइल',
  'Payment': 'पेमेंट',
  'Payments': 'पेमेंट्स',
  'Info': 'माहिती',
  'Language': 'भाषा',
  'Change Language?': 'भाषा बदलायची का?',
  'Are you sure you want to change the app language to':
    'तुम्हाला खरोखर अॅपची भाषा यावर बदलायची आहे का:',
  'Select Language': 'भाषा निवडा',
  'Choose App Language': 'अॅपची भाषा निवडा',
  'English': 'English',
  'Marathi': 'मराठी',
  'Logout': 'लॉगआउट',
  'Cancel': 'रद्द करा',
  'Save': 'जतन करा',
  'Close': 'बंद करा',
  'Confirm': 'पुष्टी करा',
  'OK': 'ठीक आहे',
  'Retry': 'पुन्हा प्रयत्न करा',
  'Back': 'मागे',
  'Refresh': 'रिफ्रेश करा',
  'Load More': 'अधिक पहा',
  'Loading...': 'लोड होत आहे...',
  'Page': 'पान',
  'of': 'पैकी',
  'Prev': 'मागील',
  'Next': 'पुढील',
  'Active': 'सक्रिय',
  'Expired': 'कालबाह्य',
  'Expiring Soon': 'लवकरच संपत आहे',
  'Pending': 'प्रलंबित',
  'Accepted': 'स्वीकृत',
  'Rejected': 'नाकारलेले',
  'Paid': 'पूर्ण भरलेले',
  'Partial': 'अंशतः भरलेले',
  'Unpaid': 'न भरलेले',
  'Refunded': 'परत केलेले',
  'Bride': 'वधू',
  'Groom': 'वर',
  'Brides': 'वधू',
  'Grooms': 'वर',
  'Total Profiles': 'एकूण प्रोफाइल्स',

  // Login & Consent
  'Username': 'युजरनेम',
  'Phone Number': 'फोन नंबर',
  'Password': 'पासवर्ड',
  'DD-MM-YYYY': 'दिनांक-महिना-वर्ष',
  'Continue': 'पुढे जा',
  'Need access? Contact support.': 'मदतीसाठी संपर्क साधा.',
  'Please enter both username and password.':
    'कृपया युजरनेम आणि पासवर्ड दोन्ही टाका.',
  'Please enter both mobile number and password.':
    'कृपया मोबाईल नंबर आणि पासवर्ड दोन्ही टाका.',
  'Are you a Visitor?': 'तुम्ही व्हिजिटर आहात का?',
  'Back to Bride / Groom Login': 'वधू / वर लॉगिनवर परत जा',
  'Unique ID': 'युनिक आयडी',
  'Please enter both birth date and unique ID.':
    'कृपया जन्मतारीख आणि युनिक आयडी दोन्ही टाका.',
  'Unable to reach server. Check your network or server URL.':
    'सर्व्हरशी संपर्क होऊ शकला नाही. नेटवर्क किंवा सर्व्हर URL तपासा.',
  'Accept & Continue': 'स्वीकारा आणि पुढे जा',
  'Decline & Logout': 'नाकारा आणि लॉगआउट करा',

  // Logout Confirmation
  'Confirm Logout': 'लॉगआउटची पुष्टी करा',
  'Are you sure you want to logout from your account?':
    'तुम्हाला खरोखर तुमच्या खात्यातून लॉगआउट करायचे आहे का?',

  // Dashboard & Requests
  "Admin suggested Bride's": 'ऍडमिनने सुचवलेल्या वधू',
  'Your connected with': 'तुमचे जोडलेले संबंध',
  'No pending bride requests.': 'कोणत्याही प्रलंबित वधू विनंत्या नाहीत.',
  'No groom profiles added yet.': 'अजून कोणतीही वर प्रोफाइल जोडलेली नाही.',
  'No pending requests sent.': 'पाठवलेल्या कोणत्याही प्रलंबित विनंत्या नाहीत.',
  'No accepted requests yet.': 'अजून कोणत्याही स्वीकृत विनंत्या नाहीत.',
  'No pending requests yet.': 'अजून कोणत्याही प्रलंबित विनंत्या नाहीत.',
  'Added': 'जोडलेले',
  'All Profiles': 'सर्व प्रोफाइल्स',
  'No profiles match your search.': 'तुमच्या शोधाशी जुळणारी कोणतीही प्रोफाइल नाही.',
  'Available Grooms': 'उपलब्ध वर',
  'Available Brides': 'उपलब्ध वधू',
  'Load More Brides': 'अधिक वधू पहा',
  'Contact Admin': 'ऍडमिनशी संपर्क साधा',
  'If your subscription ends, contact admin and pay the amount to renew your subscription.':
    'तुमची सबस्क्रिप्शन संपल्यास, कृपया ऍडमिनशी संपर्क साधा आणि सबस्क्रिप्शन नूतनीकरणासाठी रक्कम भरा.',
  'Admin Shared': 'ऍडमिनने शेअर केलेले',
  'No profiles shared by admin yet.': 'ऍडमिनने अद्याप कोणतीही प्रोफाइल शेअर केलेली नाही.',
  'No profiles shared yet': 'अद्याप कोणतीही प्रोफाइल शेअर केलेली नाही',
  'Profiles shared by our team will appear here.': 'आमच्या टीमने शेअर केलेली प्रोफाइल्स येथे दिसतील.',
  'This member expressed interest in your profile and asked our team to share their details with you.':
    'या सदस्याने तुमच्या प्रोफाइलमध्ये रस दाखवला आहे आणि आमच्या टीमला त्यांची माहिती तुमच्याशी शेअर करण्याची विनंती केली आहे.',
  'Keep your profile details correct and updated so others see the right information about you.':
    'तुमची प्रोफाइल माहिती बरोबर आणि अपडेटेड ठेवा जेणेकरून इतरांना तुमच्याबद्दल योग्य माहिती दिसेल.',
  'Kundli': 'कुंडली',
  'Kundli Image': 'कुंडली फोटो',
  'Optional': 'पर्यायी',
  'Optional — Upload your kundli image': 'पर्यायी — तुमचा कुंडली फोटो अपलोड करा',
  'Requested Grooms': 'विनंती केलेले वर',
  'Pending Requests': 'प्रलंबित विनंत्या',
  'Accepted Connections': 'स्वीकृत संबंध',
  'No accepted connections yet.': 'अजून कोणतेही स्वीकृत संबंध नाहीत.',
  'No accepted profiles yet.': 'अजून कोणतीही स्वीकृत प्रोफाइल नाही.',
  'No pending requests.': 'कोणत्याही प्रलंबित विनंत्या नाहीत.',
  'No profiles available right now.': 'सध्या कोणतीही प्रोफाइल उपलब्ध नाही.',
  'Waiting for admin approval': 'अॅडमिनच्या मंजुरीची प्रतीक्षा आहे',
  'Search by name, city, occupation...': 'नाव, शहर, व्यवसायानुसार शोधा...',
  'Send Request': 'विनंती पाठवा',
  'Send Match Request': 'लग्नाची विनंती पाठवा',
  'Send Match Request?': 'लग्नाची विनंती पाठवायची का?',
  'Request Sent': 'विनंती पाठवली',
  'Sending...': 'पाठवत आहे...',
  'Accept': 'स्वीकारा',
  'Reject': 'नाकारा',
  'Accept Request?': 'विनंती स्वीकारायची का?',
  'Reject Request?': 'विनंती नाकारायची का?',
  'View Profile': 'प्रोफाइल पहा',
  'View': 'पहा',
  'Unable to load data': 'डेटा लोड होऊ शकला नाही',
  'Your Subscription is Expired': 'तुमची सदस्यता कालबाह्य झाली आहे',
  'Please renew your subscription to view full details and send requests.':
    'संपूर्ण माहिती पाहण्यासाठी आणि विनंती पाठवण्यासाठी कृपया सदस्यता नूतनीकरण करा.',

  // Notifications
  'Notifications': 'सूचना',
  'Mark all read': 'सर्व वाचलेले करा',
  'No notifications yet.': 'अजून कोणत्याही सूचना नाहीत.',

  // Profile, Edit Profile & Detail Sections
  'Locked Details': 'लॉक केलेली माहिती',
  'Basic Details': 'मूलभूत माहिती',
  'Community Details': 'समुदाय माहिती',
  'Horoscope & Astro': 'कुंडली आणि ज्योतिष',
  'Education & Career': 'शिक्षण आणि करिअर',
  'Family Details': 'कुटुंबाची माहिती',
  'Lifestyle & Location': 'जीवनशैली आणि पत्ता',
  'Contact & Address': 'संपर्क आणि पत्ता',
  '1. Basic Details': '१. मूलभूत माहिती',
  '2. Community': '२. समुदाय माहिती',
  '3. Horoscope': '३. कुंडली आणि ज्योतिष',
  '4. Education & Career': '४. शिक्षण आणि करिअर',
  '5. Family': '५. कुटुंबाची माहिती',
  '6. Contact & Address': '६. संपर्क आणि पत्ता',
  '7. Social Profiles': '७. सोशल मीडिया',
  'Connection Status': 'संबंध स्थिती',
  'Name': 'नाव',
  'Full Name': 'पूर्ण नाव',
  'Gender': 'लिंग',
  'Date of Birth': 'जन्मतारीख',
  'Age': 'वय',
  'Height': 'उंची',
  'Height (Feet)': 'उंची (फूट)',
  'Height (Inches)': 'उंची (इंच)',
  'Weight': 'वजन',
  'Marital Status': 'वैवाहिक स्थिती',
  'Never Married': 'अविवाहित',
  'Divorced': 'घटस्फोटित',
  'Widowed': 'विधवा / विधुर',
  'Awaiting divorce': 'घटस्फोटाची प्रतीक्षा',
  'Mother Tongue': 'मातृभाषा',
  'Enter Mother Tongue': 'मातृभाषा प्रविष्ट करा',
  'Known Languages': 'अवगत भाषा',
  'Religion': 'धर्म',
  'Caste': 'जात',
  'Gotra': 'गोत्र',
  'Time of Birth': 'जन्म वेळ',
  'Place of Birth': 'जन्म ठिकाण',
  'Rashi': 'राशी',
  'Nakshatra': 'नक्षत्र',
  'Pada': 'चरण',
  'Manglik': 'मांगलिक',
  'Graha Details': 'ग्रह माहिती',
  'Qualification': 'शिक्षण',
  'Institution': 'संस्था / महाविद्यालय',
  'Occupation': 'व्यवसाय',
  'Company': 'कंपनी / व्यवसाय',
  'Work Location': 'कामाचे ठिकाण',
  'Income': 'उत्पन्न',
  'Father': 'वडील',
  'Mother': 'आई',
  'Brothers': 'भाऊ',
  'Brother Details': 'भावाची माहिती',
  'Sisters': 'बहिणी',
  'Sister Details': 'बहिणीची माहिती',
  'City': 'शहर',
  'State': 'राज्य',
  'Country': 'देश',
  'Mobile Number': 'मोबाईल नंबर',
  'WhatsApp Number': 'व्हॉट्सअॅप नंबर',
  'Phone 1': 'फोन १',
  'Phone 2': 'फोन २',
  'Phone 3': 'फोन ३',
  'Email': 'ईमेल',
  'Address': 'पत्ता',
  'Instagram Profile Link': 'इंस्टाग्राम प्रोफाइल लिंक',
  'Facebook Profile Link': 'फेसबुक प्रोफाइल लिंक',
  'No social profiles added.': 'कोणतेही सोशल प्रोफाइल जोडलेले नाही.',
  'Biodata': 'बायोडाटा',
  'Biodata Document': 'बायोडाटा दस्तऐवज',
  'Tap to view full screen': 'पूर्ण स्क्रीनवर पाहण्यासाठी टॅप करा',
  'Upload your biodata card image': 'तुमच्या बायोडाटा कार्डचा फोटो अपलोड करा',
  'Photos': 'फोटो',
  'My Photo Gallery': 'माझी फोटो गॅलरी',
  'Profile Image': 'प्रोफाइल फोटो',
  'Personal Image': 'वैयक्तिक फोटो',
  'Add Photo': 'फोटो जोडा',
  'Upload Photo': 'फोटो अपलोड करा',
  'Crop Photo': 'फोटो क्रॉप करा',
  'Crop Image': 'फोटो क्रॉप करा',
  'Replace': 'बदला',
  'Upload': 'अपलोड करा',
  'Set Primary': 'मुख्य करा',
  'Primary': 'मुख्य',
  'Delete': 'हटवा',
  'Delete Photo?': 'फोटो हटवायचा का?',
  'Are you sure you want to delete this photo?':
    'तुम्हाला हा फोटो कायमचा हटवायचा आहे का?',
  'Edit': 'संपादित करा',
  'Edit Profile': 'प्रोफाइल संपादित करा',
  'Save Changes': 'बदल जतन करा',
  'Saving...': 'जतन होत आहे...',
  'Save Biodata Changes?': 'बायोडाटा बदल जतन करायचे का?',
  'yrs': 'वर्षे',

  // Payment & Digital Bill
  'Subscription': 'सदस्यता',
  'Membership Plan': 'सदस्यत्व योजना',
  '6-Month Standard': '६-महिन्यांची मानक योजना',
  'days remaining': 'दिवस शिल्लक',
  'Subscription Summary': 'सदस्यता सारांश',
  'Subscription Status': 'सदस्यता स्थिती',
  'Start Date': 'सुरुवात तारीख',
  'Expiry Date': 'समाप्ती तारीख',
  'Days Remaining': 'उरलेले दिवस',
  'Payment History': 'पेमेंट इतिहास',
  'Payment history': 'पेमेंट इतिहास',
  'Download Digital Bill': 'डिजिटल बिल डाउनलोड करा',
  'Download PDF': 'PDF डाउनलोड करा',
  'Downloading...': 'डाउनलोड होत आहे...',
  'View Bill': 'बिल पहा',
  'View & Download Digital Bill': 'डिजिटल बिल पहा आणि डाउनलोड करा',
  'No payments recorded yet.': 'अद्याप कोणतेही पेमेंट नोंदवलेले नाही.',
  'Payment is completed. Digital bill is available.':
    'पेमेंट पूर्ण झाले आहे. डिजिटल बिल उपलब्ध आहे.',
  'Payment is completed. Digital bill is not available.':
    'पेमेंट पूर्ण झाले आहे. डिजिटल बिल उपलब्ध नाही.',
  'Payment is completed, digital bill is pending':
    'पेमेंट पूर्ण झाले आहे, डिजिटल बिल प्रलंबित आहे',
  'Payments are recorded offline by Admin. Digital bills are available above.':
    'पेमेंट प्रशासकाद्वारे ऑफलाइन नोंदवले जातात. डिजिटल बिले वर उपलब्ध आहेत.',

  // Info & Privacy
  'About Namo Matrimony': 'नमो मॅट्रिमोनीबद्दल',
  'Contact & Support': 'संपर्क आणि मदत',
  'Phone': 'फोन',
  'Made with': 'निर्मिती',
  'Privacy Policy': 'गोपनीयता धोरण',
  'Terms & Conditions': 'अटी व शर्ती',
  'Open in Browser': 'ब्राउझरमध्ये उघडा',
  'Accounts are created and verified by Namo Matrimony Admin. Subscriptions grant matchmaking access for the agreed period. Profile photos and family details are strictly confidential.':
    'खाती नमो मॅट्रिमोनी ऍडमिनद्वारे तयार आणि पडताळली जातात. सदस्यता ठरलेल्या कालावधीसाठी विवाह जुळवणी प्रवेश देते. प्रोफाइल फोटो आणि कौटुंबिक तपशील पूर्णपणे गोपनीय असतात.',
  'Upon mutual acceptance between the Bride and Groom, the Groom is required to pay ₹11,000 and the Bride is required to pay ₹5,000 to the Admin as a matchmaking facilitation fee.':
    'वधू आणि वर यांच्यात परस्पर संमती झाल्यानंतर, वराला ₹११,००० आणि वधूला ₹५,००० विवाह जुळवणी शुल्क म्हणून ऍडमिनकडे भरावे लागेल.',
  'View Privacy Policy for': 'यांच्यासाठी गोपनीयता धोरण पहा:',
  'Member': 'सदस्य',
};

let currentLang: LangCode =
  (typeof localStorage !== 'undefined' &&
    localStorage.getItem(LANG_KEY) === 'mr'
    ? 'mr'
    : 'en');

const listeners = new Set<() => void>();

export function getLanguage(): LangCode {
  return currentLang;
}

export function setLanguage(code: LangCode): void {
  if (code === currentLang) return;
  currentLang = code;
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(LANG_KEY, code);
  }
  listeners.forEach((fn) => fn());
}

export function tr(text: string): string {
  if (currentLang !== 'mr') return text;
  return MR_DICT[text] ?? text;
}

export function useLanguage(): {
  lang: LangCode;
  setLang: (code: LangCode) => void;
  tr: (text: string) => string;
} {
  const [lang, setLangState] = useState<LangCode>(currentLang);

  useEffect(() => {
    const onUpdate = () => setLangState(currentLang);
    listeners.add(onUpdate);
    return () => {
      listeners.delete(onUpdate);
    };
  }, []);

  return {
    lang,
    setLang: setLanguage,
    tr,
  };
}
