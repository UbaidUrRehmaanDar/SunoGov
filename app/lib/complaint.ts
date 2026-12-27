export function generateComplaint(
  issueDisplay: string,
  city: string,
  deptName: string,
  userText: number
): { urdu: string; english: string } {
  const today = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const english = `From: [Citizen Name], [Address], ${city}
Date: ${today}

To: The concerned officer
${deptName}

Subject: Detailed Complaint Regarding ${issueDisplay}

Respected Sir/Madam,

I am writing to bring to your immediate attention a serious civic issue that has been affecting our daily lives in ${city}. The problem of ${issueDisplay.toLowerCase()} has persisted for some time now and requires urgent intervention from your department.

The specific details of the complaint are as follows: ${userText}

This issue has had a significant impact on our community. Residents, particularly children and elderly individuals, are facing considerable hardship. The situation poses potential health and safety risks that cannot be ignored any longer.

I respectfully request that your department take the following actions:
1. Conduct an immediate inspection of the affected area
2. Implement a permanent solution within 7-14 days
3. Provide a timeline for resolution
4. Assign a contact person for follow-up

We trust that ${deptName} will address this matter with the urgency it deserves. The residents are willing to cooperate and provide any additional information required.

Thank you for your attention to this pressing concern. We look forward to your prompt response and action.

Yours faithfully,
[Citizen Name]
[Contact Information]`;

  const urdu = `از: [شہری کا نام]، [پتہ]، ${city}
تاریخ: ${today}

بخدمت: متعلقہ افسر
${deptName}

موضوع: ${issueDisplay} کے حوالے سے تفصیلی شکایت

محترم جناب/مدام،

میں آپ کی توجہ ${city} میں ہماری روزمرہ زندگی کو متاثر کرنے والے ایک سنگین شہری مسئلے کی طرف مبذول کرانا چاہتا/چاہتی ہوں۔ ${issueDisplay.toLowerCase()} کا مسئلہ کافی عرصے سے جاری ہے اور آپ کے محکمے کی فوری مداخلت کا طلبگار ہے۔

شکایت کی تفصیلات درج ذیل ہیں: ${userText}

اس مسئلے نے ہماری برادری پر نمایاں اثر ڈالا ہے۔ رہائشی، خاص طور پر بچے اور بوڑھے افراد، کافی تکلیف کا سامنا کر رہے ہیں۔ یہ صورتحال صحت اور حفاظت کے ممکنہ خطرات پیدا کر رہی ہے جنہیں نظر انداز نہیں کیا جا سکتا۔

میں احترام سے درخواست کرتا/کرتی ہوں کہ آپ کا محکمہ درج ذیل اقدامات کرے:
1. متاثرہ علاقے کا فوری معائنہ کیا جائے
2. 7-14 دن کے اندر مستقل حل نافذ کیا جائے
3. Resolution کے لیے ٹائم لائن فراہم کی جائے
4. فالو اپ کے لیے ایک رابطہ شخص مقرر کی جائے

ہمیں یقین ہے کہ ${deptName} اس معاملے کو اس کی ضروری سنگینی کے ساتھ حل کرے گا۔ رہائشی تعاون اور مزید معلومات فراہم کرنے کے لیے تیار ہیں۔

اس اہم مسئلے پر آپ کی توجہ کا شکریہ۔ ہم آپ کے فوری جواب اور کارروائی کے منتظر ہیں۔

آپ کا مخلص،
[شہری کا نام]
[رابطہ معلومات]`;

  return { urdu, english };
}
