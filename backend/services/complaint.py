import logging
from datetime import datetime

logger = logging.getLogger(__name__)


def generate_complaint(issue_display: str, city: str, dept_name: str, user_text: str) -> dict:
    """Generate complaint letters using templates (fast, no API call)."""
    today = datetime.now().strftime("%B %d, %Y")

    english = f"""From: [Citizen Name], [Address], {city}
Date: {today}

To: The concerned officer
{dept_name}

Subject: Detailed Complaint Regarding {issue_display}

Respected Sir/Madam,

I am writing to bring to your immediate attention a serious civic issue that has been affecting our daily lives in {city}. The problem of {issue_display.lower()} has persisted for some time now and requires urgent intervention from your department.

The specific details of the complaint are as follows: {user_text}

This issue has had a significant impact on our community. Residents, particularly children and elderly individuals, are facing considerable hardship. The situation poses potential health and safety risks that cannot be ignored any longer.

I respectfully request that your department take the following actions:
1. Conduct an immediate inspection of the affected area
2. Implement a permanent solution within 7-14 days
3. Provide a timeline for resolution
4. Assign a contact person for follow-up

We trust that {dept_name} will address this matter with the urgency it deserves. The residents are willing to cooperate and provide any additional information required.

Thank you for your attention to this pressing concern. We look forward to your prompt response and action.

Yours faithfully,
[Citizen Name]
[Contact Information]"""

    urdu = f"""از: [شہری کا نام]، [پتہ]، {city}
تاریخ: {today}

بخدمت: متعلقہ افسر
{dept_name}

موضوع: {issue_display} کے حوالے سے تفصیلی شکایت

محترم جناب/مدام،

میں آپ کی توجہ {city} میں ہماری روزمرہ زندگی کو متاثر کرنے والے ایک سنگین شہری مسئلے کی طرف مبذول کرانا چاہتا/چاہتی ہوں۔ {issue_display.lower()} کا مسئلہ کافی عرصے سے جاری ہے اور آپ کے محکمے کی فوری مداخلت کا طلبگار ہے۔

شکایت کی تفصیلات درج ذیل ہیں: {user_text}

اس مسئلے نے ہماری برادری پر نمایاں اثر ڈالا ہے۔ رہائشی، خاص طور پر بچے اور بوڑھے افراد، کافی تکلیف کا سامنا کر رہے ہیں۔ یہ صورتحال صحت اور حفاظت کے ممکنہ خطرات پیدا کر رہی ہے جنہیں نظر انداز نہیں کیا جا سکتا۔

میں احترام سے درخواست کرتا/کرتی ہوں کہ آپ کا محکمہ درج ذیل اقدامات کرے:
1. متاثرہ علاقے کا فوری معائنہ کیا جائے
2. 7-14 دن کے اندر مستقل حل نافذ کیا جائے
3.Resolution کے لیے ٹائم لائن فراہم کی جائے
4. فالو اپ کے لیے ایک رابطہ شخص مقرر کی جائے

ہمیں یقین ہے کہ {dept_name} اس معاملے کو اس کی ضروری سنگینی کے ساتھ حل کرے گا۔ رہائشی تعاون اور مزید معلومات فراہم کرنے کے لیے تیار ہیں۔

اس اہم مسئلے پر آپ کی توجہ کا شکریہ۔ ہم آپ کے فوری جواب اور کارروائی کے منتظر ہیں۔

آپ کا مخلص،
[شہری کا نام]
[رابطہ معلومات]"""

    return {"urdu": urdu, "english": english}
