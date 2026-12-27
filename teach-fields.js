/* Teacher application: form sections and consent statements (used by teach.html and the teacher panel). */
(function () {
  // ---------- form definition ----------
  var YN = [["yes", "نعم", "Yes"], ["no", "لا", "No"]];
  var LV = ["A1", "A2", "B1", "B2", "C1"].map(function (x) { return [x, x, x]; });
  var CUR = [["SAR", "ريال سعودي", "SAR"], ["YER", "ريال يمني (بصرف عدن)", "YER (Aden rate)"], ["USD", "دولار أمريكي", "USD"], ["EGP", "جنيه مصري", "EGP"], ["AED", "درهم إماراتي", "AED"], ["JOD", "دينار أردني", "JOD"], ["OTHER", "أخرى", "Other"]];
  var COUNTRIES = [["Saudi Arabia", "السعودية"], ["UAE", "الإمارات"], ["Qatar", "قطر"], ["Kuwait", "الكويت"], ["Oman", "عُمان"], ["Bahrain", "البحرين"], ["Yemen", "اليمن"], ["Egypt", "مصر"], ["Jordan", "الأردن"], ["Sudan", "السودان"], ["Syria", "سوريا"], ["Iraq", "العراق"], ["Lebanon", "لبنان"], ["Palestine", "فلسطين"], ["Libya", "ليبيا"], ["Tunisia", "تونس"], ["Algeria", "الجزائر"], ["Morocco", "المغرب"], ["Mauritania", "موريتانيا"], ["Malaysia", "ماليزيا"], ["Turkey", "تركيا"], ["Other", "دولة أخرى"]].map(function (c) { return [c[0], c[1], c[0]]; });
  function f(k, type, ar, en, opts, optional) { return { k: k, type: type, ar: ar, en: en, opts: opts, optional: optional }; }
  var SECTIONS = [
    { id: "A", ar: "البيانات الشخصية", en: "Personal details", fields: [
      f("country", "select", "الدولة", "Country", COUNTRIES), f("city", "text", "المدينة", "City"),
      f("gender", "radio", "الجنس", "Gender", [["male", "ذكر", "Male"], ["female", "أنثى", "Female"]])] },
    { id: "B", ar: "الخبرة والمؤهلات", en: "Experience", fields: [
      f("years", "radio", "سنوات تدريس الإنجليزية", "Years of teaching English", [["none", "لا يوجد", "None"], ["lt1", "أقل من سنة", "Less than 1"], ["1-2", "1–2", "1–2"], ["3-5", "3–5", "3–5"], ["gt5", "أكثر من 5", "More than 5"]]),
      f("taught_at", "multi", "أين درّست؟", "Where have you taught?", [["institute", "معهد", "Institute"], ["online", "أكاديمية أونلاين", "Online academy"], ["school", "مدرسة", "School"], ["university", "جامعة", "University"], ["private", "دروس خاصة", "Private lessons"], ["multiple", "أكثر من جهة", "Multiple places"], ["none", "لم أدرّس بعد", "None yet"]]),
      f("working_now", "radio", "هل تعمل حالياً في جهة أخرى؟", "Are you working elsewhere now?", YN),
      f("conflicts", "radio", "هل لديك التزامات قد تتعارض مع الحصص؟", "Any commitments that may conflict with classes?", [["no", "لا", "No"], ["some", "نعم أحياناً", "Sometimes"], ["yes", "نعم", "Yes"]]),
      f("levels", "multi", "المستويات التي تستطيع تدريسها بثقة", "Levels you are comfortable teaching", LV),
      f("qualification", "select", "أعلى مؤهل", "Highest qualification", [["school", "ثانوية", "Secondary school"], ["diploma", "دبلوم", "Diploma"], ["bachelor_student", "طالب بكالوريوس", "Undergraduate student"], ["bachelor", "بكالوريوس", "Bachelor"], ["master", "ماجستير", "Master"], ["phd", "دكتوراه", "PhD"]]),
      f("certs", "multi", "شهادات التدريس", "Teaching certificates", [["CELTA", "CELTA", "CELTA"], ["DELTA", "DELTA", "DELTA"], ["TEFL", "TEFL", "TEFL"], ["TESOL", "TESOL", "TESOL"], ["other", "أخرى", "Other"], ["none", "لا يوجد", "None"]]),
      f("last_employer", "text", "آخر جهة عمل (إن وجدت)", "Last employer (if any)", null, true),
      f("last_salary", "number", "آخر راتب شهري كنت تتقاضاه (اتركه فارغاً إن لم تعمل)", "Last monthly salary (leave empty if never employed)", null, true),
      f("last_currency", "select", "عملة الراتب السابق", "Currency of that salary", CUR, true)] },
    { id: "C", ar: "التفضيلات", en: "Preferences", fields: [
      f("mixed", "radio", "تدريس الجنسين", "Teaching mixed groups", [["none", "لا مانع", "No restriction"], ["male", "ذكور فقط", "Male only"], ["female", "إناث فقط", "Female only"], ["depends", "حسب الحالة", "It depends"]]),
      f("face", "radio", "إظهار الوجه في الحصص أونلاين", "Showing your face online", [["yes", "نعم", "Yes"], ["no", "لا", "No"], ["some", "في بعض الحالات", "In some cases"]]),
      f("cover", "radio", "تغطية زميل عند الاتفاق المسبق", "Cover another teacher when agreed in advance", YN),
      f("trainings", "radio", "حضور التدريبات والاجتماعات", "Attend trainings and meetings", YN),
      f("materials", "radio", "استخدام مناهج الأكاديمية", "Use the academy's materials", YN)] },
    { id: "D", ar: "التجهيزات التقنية", en: "Technical setup", fields: [
      f("device", "radio", "جهازك", "Your device", [["laptop_touch", "لابتوب بشاشة لمس", "Touchscreen laptop"], ["tablet", "تابلت", "Tablet"], ["both", "الاثنان", "Both"], ["neither", "ليس أيّاً منهما", "Neither"]]),
      f("stylus", "radio", "قلم للكتابة على الشاشة", "Stylus pen", YN),
      f("internet", "radio", "استقرار الإنترنت", "Internet stability", [["very", "مستقر جداً", "Very stable"], ["usually", "مستقر غالباً", "Usually stable"], ["some", "ينقطع أحياناً", "Occasionally interrupted"], ["bad", "غير مستقر", "Unstable"]]),
      f("backup_net", "radio", "إنترنت احتياطي", "Backup internet", YN),
      f("headset", "radio", "سماعة مع ميكروفون", "Headset with microphone", YN),
      f("quiet", "radio", "مكان هادئ للحصص", "Quiet place for classes", YN),
      f("background", "radio", "خلفية مرتبة للتصوير", "Presentable background", [["ready", "جاهزة", "Ready"], ["willing", "مستعد لتجهيزها", "Willing to prepare"], ["cannot", "لا أستطيع", "Cannot"]]),
      f("meet_tools", "radio", "تعرف استخدام Zoom أو Meet؟", "Do you know Zoom or Meet?", YN)] },
    { id: "E", ar: "الأوقات المتاحة", en: "Availability", fields: [
      f("availability", "avail", "اختر كل نصف ساعة تكون متاحاً فيها (بتوقيت مكة المكرمة) من الأحد إلى الأربعاء", "Tap every half hour you are free (Makkah time), Sunday to Wednesday"),
      f("commit", "radio", "هل تلتزم بجدول ثابت متفق عليه؟", "Can you commit to an agreed fixed schedule?", YN),
      f("separate", "radio", "هل يناسبك أن تكون الحصص متفرقة في أوقات مختلفة من اليوم؟", "Are separate lessons at different times acceptable?", YN),
      f("per_lesson", "radio", "هل تقبل الأجر بالحصة بدل الراتب الثابت؟", "Do you accept pay per lesson instead of a fixed salary?", YN)] },
    { id: "F", ar: "الأجر المتوقع", en: "Expected pay", fields: [
      f("expected_pay", "number", "الأجر الذي تتوقعه عن الحصة الواحدة (90 دقيقة). لا يوجد راتب ثابت.", "Pay you expect for ONE 90-minute lesson. There is no fixed salary."),
      f("pay_currency", "select", "العملة", "Currency", CUR),
      f("month_end", "radio", "هل تقبل الدفع نهاية كل شهر؟", "Do you accept payment at the end of the month?", [["yes", "نعم", "Yes"], ["no", "لا", "No"], ["discuss", "نناقشه", "Let us discuss"]])] },
    { id: "G", ar: "المستندات", en: "Documents", fields: [f("cv", "files", "السيرة الذاتية والشهادات (ليست إجبارية، ويُفضّل إرفاقها إن وُجدت)", "CV and certificates (not required, but please attach them if you have any)", null, true)] }
  ];
  var CONSENT = [
    ["confidential", "بيانات الطلاب سرية، وأحافظ عليها.", "Student data is confidential and I will protect it."],
    ["no_contacts", "لا أجمع أرقام الطلاب أو وسائل تواصلهم ولا أستخدمها بشكل خاص.", "I will not collect or privately use students' contacts."],
    ["official_only", "لا أتواصل مع الطلاب خارج القنوات الرسمية.", "No contact with students outside official channels."],
    ["whatsapp_admin", "أي تواصل عبر واتساب مع الطلاب يكون عن طريق الإدارة.", "Any WhatsApp contact with students goes through the administration."],
    ["no_sharing", "لا أشارك بيانات الطلاب ولا مواد الأكاديمية مع أي أحد.", "I will not share student data or academy materials."],
    ["conduct", "ألتزم بالسلوك المهني وسياسات الأكاديمية.", "I will follow professional conduct and academy policies."],
    ["no_guarantee", "أفهم أن النجاح في التقييم لا يضمن التوظيف.", "I understand that passing the assessment does not guarantee hiring."],
    ["separate_agreement", "أفهم أن الأجر والجدول وعدد الحصص تُحدَّد باتفاق منفصل.", "I understand that pay, schedule and workload are agreed separately."]];
  window.KZ_TEACH = { sections: SECTIONS, consent: CONSENT };
})();
