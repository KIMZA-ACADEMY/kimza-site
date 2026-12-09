/* KIMZA practice content, level A1. Each training = a worked example (full text + explanation + rules + words), then a task on the SAME theme with a full ideal answer.
   writing[week] = { theme, ex:{q,qAr,s:[[sentence,part,rule?]],parts:[[title,note]],words:[[en,ar]]}, rules:[[id,title,body,[examples]]], task:{q,qAr,tips,must:[[phrase,why]],min,ideal:[[sentence,note]]} }
   speaking[week] = { theme, ex:{scene,q,s:[[sentence,part]],parts,words}, rules, task:{scene,q,use:[[phrase,ar]],ideal:[[sentence,note]]} } */
window.KZ_PRAC = window.KZ_PRAC || {};
window.KZ_PRAC.A1 = {
  writing: {
    1: {
      theme: "Introducing myself",
      ex: {
        q: "Write about yourself: your name, age, country, city and job.", qAr: "اكتب عن نفسك: الاسم والعمر والبلد والمدينة والعمل.",
        s: [["Hello! My name is Sara.", "intro", "be"], ["I am 24 years old.", "detail", "be"], ["I am from Jordan, but I live in Dubai now.", "detail", "conn"], ["I am a nurse, and I work in a big hospital.", "detail", "conn"], ["I like my job because I help people.", "reason", "conn"], ["In my free time, I read books and walk in the park.", "detail", "cap"], ["Nice to meet you!", "end", "cap"]],
        parts: [["🟢 المقدمة", "بدأتُ بتحية Hello! ثم قدّمتُ اسمي بـ My name is. هذه أسهل طريقة لبدء أي تعريف بالنفس."], ["🔹 التفاصيل", "ذكرتُ العمر بـ I am … years old، والبلد بـ I am from. وربطتُ فكرتين بكلمة but لأنهما متعاكستان (من الأردن لكن أسكن في دبي)، وبكلمة and لأضيف معلومة (ممرضة وأعمل في مستشفى)."], ["💡 السبب", "استخدمتُ because لأذكر سبب حبي لعملي. بعد because نكتب جملة كاملة: I help people."], ["🔴 الخاتمة", "ختمتُ بجملة قصيرة مهذبة Nice to meet you! لتبدو الفقرة مكتملة."]],
        words: [["nurse", "ممرضة"], ["hospital", "مستشفى"], ["free time", "وقت الفراغ"], ["help", "يساعد"], ["park", "حديقة"], ["Nice to meet you", "تشرفت بمعرفتك"]]
      },
      rules: [["cap", "الحرف الكبير والنقطة", "كل جملة تبدأ بحرف كبير (Capital letter) وتنتهي بنقطة. وكلمة I دائماً كبيرة. أسماء الأشخاص والبلدان والمدن بحرف كبير.", ["Sara", "Jordan", "Dubai", "I read books."]], ["be", "I am / My name is", "للتعريف بالنفس: My name is + الاسم، وللعمر والمهنة والبلد: I am + المعلومة.", ["My name is Sara.", "I am 24 years old.", "I am a nurse."]], ["conn", "كلمات الربط: and / but / because", "and لإضافة معلومة، but للتعاكس، because للسبب. بعدها نكتب جملة كاملة.", ["I am a nurse, and I work in a hospital.", "I am from Jordan, but I live in Dubai.", "I like it because I help people."]]],
      task: {
        q: "Now introduce your friend Omar: he is 30, from Egypt, lives in Cairo and is a teacher.", qAr: "الآن عرّف بصديقك عمر: عمره 30، من مصر، يسكن في القاهرة، ومعلّم. (نفس الأسلوب، بصيغة الغائب)",
        tips: ["ابدأ بـ This is my friend Omar.", "استخدم He is بدل I am", "اربط بـ and / but / because مرة واحدة على الأقل", "أنهِ بجملة ختام قصيرة"],
        must: [["This is", "جملة التعريف في المقدمة"], ["He is", "ضمير المفرد الغائب بدل I am"], ["and", "لإضافة معلومة"], ["because", "لذكر سبب"]], min: 40,
        ideal: [["This is my friend Omar.", "مقدمة: This is لتعريف شخص آخر."], ["He is 30 years old.", "He is بدل I am."], ["He is from Egypt, but he lives in Cairo now.", "but لأن فكرتين متعاكستين، وبعدها he + فعل."], ["He is a teacher, and he works in a big school.", "and لإضافة معلومة عن العمل."], ["He likes his job because he loves students.", "because لذكر السبب، وبعدها جملة كاملة."], ["In his free time, he plays football and watches films.", "عبارة وقت الفراغ + الفعل مع he (plays, watches) تأخذ s."], ["Omar is a very kind man.", "جملة وصف قصيرة تُنهي الفكرة."], ["I am happy to know him!", "ختام قصير بحرف كبير ونقطة."]]
      }
    },
    2: {
      theme: "My family",
      ex: {
        q: "Write about your family: who is in it, and what do they do?", qAr: "اكتب عن عائلتك: من فيها وماذا يعملون؟",
        s: [["I have a small family.", "intro", "have"], ["My father is a doctor, and my mother is a teacher.", "detail", "conn"], ["I have one brother and two sisters.", "detail", "have"], ["My brother is 15 years old. He is a student.", "detail", "pron"], ["My sisters are younger. They are in primary school.", "detail", "pron"], ["I love my family because they are kind to me.", "reason", "conn"], ["We eat dinner together every evening.", "end", "cap"]],
        parts: [["🟢 المقدمة", "جملة تعرّف بالموضوع: I have a small family. تخبر القارئ ما سنتحدث عنه."], ["🔹 التفاصيل", "وصفتُ كل شخص بجملة قصيرة. استخدمتُ My قبل الاسم (My father, My brother). وبعد ذكر الأخ استخدمتُ He بدل تكرار الاسم، وللأخوات استخدمتُ They."], ["💡 السبب", "ذكرتُ سبب حبي لعائلتي بـ because."], ["🔴 الخاتمة", "ختمتُ بعادة جميلة تجمعنا: We eat dinner together، لتكتمل الصورة."]],
        words: [["family", "عائلة"], ["brother", "أخ"], ["sister", "أخت"], ["younger", "أصغر"], ["kind", "طيّب"], ["together", "معاً"]]
      },
      rules: [["have", "I have / He has", "للامتلاك والعدد: I have one brother. ومع he/she نقول has: He has two sons.", ["I have a small family.", "I have two sisters."]], ["pron", "he / she / they", "بدل تكرار الاسم نستخدم he للمذكر، she للمؤنث، they للجمع.", ["My brother is 15. He is a student.", "My sisters are younger. They are in school."]], ["conn", "and / because", "and لإضافة جملة، because للسبب.", ["My father is a doctor, and my mother is a teacher.", "I love my family because they are kind."]], ["cap", "الحرف الكبير والنقطة", "كل جملة بحرف كبير ونقطة.", ["We eat dinner together."]]],
      task: {
        q: "Now write about your friend Huda's family: her father is an engineer, her mother is a nurse, and she has two brothers.", qAr: "الآن اكتب عن عائلة صديقتك هدى: أبوها مهندس، أمها ممرضة، ولها أخوان. (نفس الأسلوب)",
        tips: ["ابدأ بجملة مقدمة مثل Huda has a small family.", "استخدم Her بدل My", "بدل تكرار الاسم استخدم She / They", "اذكر سبباً بـ because"],
        must: [["has", "has مع she/he"], ["Her", "Her بدل My"], ["She", "ضمير بدل الاسم"], ["because", "لذكر السبب"]], min: 40,
        ideal: [["Huda has a small family.", "مقدمة تعرّف بالموضوع، وhas مع she."], ["Her father is an engineer, and her mother is a nurse.", "Her بدل My، و and لجمع المعلومتين."], ["She has two brothers.", "She بدل تكرار الاسم، و has."], ["Her brothers are 12 and 17 years old.", "الأعداد مع years old."], ["They are both students.", "They للجمع."], ["Huda loves her family because they help her.", "because + جملة كاملة."], ["They have breakfast together on Fridays.", "جملة ختام عن عادة جميلة."]]
      }
    },
    3: {
      theme: "My daily routine",
      ex: {
        q: "Describe your day from morning to night.", qAr: "صف يومك من الصباح إلى الليل.",
        s: [["I have a busy day.", "intro", "cap"], ["First, I wake up at six o'clock and pray.", "detail", "order"], ["Then I have breakfast with my family.", "detail", "order"], ["At eight, I go to work by bus.", "detail", "time"], ["I work in a shop until four in the afternoon.", "detail", "time"], ["After that, I go home and study English.", "detail", "order"], ["Finally, I sleep at ten because I get up early.", "end", "order"]],
        parts: [["🟢 المقدمة", "جملة قصيرة تعطي فكرة عامة: I have a busy day."], ["🔹 ترتيب الأحداث", "استخدمتُ كلمات الترتيب First ثم Then ثم After that ثم Finally لأرتّب الأحداث زمنياً، وبعد كل واحدة جملة كاملة."], ["⏰ الأوقات", "at + الساعة (at eight)، وuntil + وقت النهاية، وin the afternoon لجزء اليوم."], ["🔴 الخاتمة", "Finally لتدل على آخر حدث، مع because لسبب النوم المبكر."]],
        words: [["wake up", "يستيقظ"], ["breakfast", "فطور"], ["by bus", "بالحافلة"], ["until", "حتى"], ["busy", "مشغول"], ["early", "مبكراً"]]
      },
      rules: [["order", "كلمات الترتيب", "First ثم Then ثم After that ثم Finally. نضع بعدها فاصلة، ثم جملة كاملة.", ["First, I wake up.", "Then I have breakfast.", "Finally, I sleep."]], ["time", "الوقت والمضارع البسيط", "at + الساعة، in the morning/afternoon/evening، at night. والفعل مع I بدون s.", ["At eight, I go to work.", "I work until four."]], ["cap", "الحرف الكبير والنقطة", "كل جملة بحرف كبير ونقطة.", ["I have a busy day."]]],
      task: {
        q: "Now describe your friend Ali's day: he wakes up at five, works in a bank, and plays football in the evening.", qAr: "الآن صف يوم صديقك علي: يستيقظ في الخامسة، يعمل في بنك، ويلعب كرة القدم مساءً. (انتبه: s مع he)",
        tips: ["افتتح بجملة عامة مثل Ali has a busy day.", "مع he أضف s للفعل: wakes, works, plays", "رتّب بـ First / Then / After that / Finally", "اذكر ساعتين على الأقل بـ at"],
        must: [["First", "بداية الترتيب"], ["Then", "الانتقال"], ["Finally", "نهاية الترتيب"], ["at ", "الوقت بـ at"]], min: 45,
        ideal: [["Ali has a busy day.", "افتتاح عام."], ["First, he wakes up at five o'clock and drinks tea.", "First + he wakes (s مع he) + at للوقت."], ["Then he goes to the bank by car.", "Then للانتقال، وgoes مع he."], ["He works there from eight until three.", "from … until لفترة العمل."], ["After that, he eats lunch with his friends.", "After that لترتيب الحدث التالي."], ["In the evening, he plays football in the park.", "in the evening لجزء اليوم + plays."], ["Finally, he sleeps at ten because he is tired.", "Finally للنهاية + because للسبب."]]
      }
    },
    4: {
      theme: "My home and my neighbourhood",
      ex: {
        q: "Describe your house and the places near it.", qAr: "صف بيتك والأماكن القريبة منه.",
        s: [["I live in a small, clean house.", "intro", "adj"], ["There are three rooms and a kitchen.", "detail", "there"], ["There is a big window in the living room.", "detail", "there"], ["The bed is next to the window.", "detail", "prep"], ["There is a garden in front of the house.", "detail", "prep"], ["The mosque is near my house, and the market is behind it.", "detail", "prep"], ["I love my home because it is quiet.", "end", "adj"]],
        parts: [["🟢 المقدمة", "عرّفتُ بالبيت وصفته بصفتين: small, clean. الصفة تأتي قبل الاسم."], ["🔹 التفاصيل", "استخدمتُ There is للمفرد وThere are للجمع لأقول ماذا يوجد. وحروف المكان next to وin front of وnear وbehind لأقول أين."], ["🔴 الخاتمة", "ختمتُ برأيي بـ because it is quiet."]],
        words: [["living room", "غرفة المعيشة"], ["window", "نافذة"], ["garden", "حديقة"], ["market", "سوق"], ["quiet", "هادئ"], ["behind", "خلف"]]
      },
      rules: [["there", "There is / There are", "There is + مفرد، There are + جمع، لنقول ماذا يوجد.", ["There is a big window.", "There are three rooms."]], ["prep", "حروف المكان", "next to بجانب، in front of أمام، behind خلف، near قرب، in داخل، on فوق.", ["The bed is next to the window.", "The garden is in front of the house."]], ["adj", "الصفات قبل الاسم", "نقول a small house وليس a house small.", ["a small, clean house"]]],
      task: {
        q: "Now describe your friend Mona's school and the places around it.", qAr: "الآن صف مدرسة صديقتك منى وما حولها. (استخدم There is / There are وحروف المكان)",
        tips: ["ابدأ بـ Mona's school is big and new.", "استخدم There is وThere are", "استخدم next to / in front of / near", "اختم برأيك بـ because"],
        must: [["There is", "للمفرد"], ["There are", "للجمع"], ["next to", "حرف مكان"], ["because", "سبب"]], min: 40,
        ideal: [["Mona's school is big and new.", "افتتاح بصفتين بعد is."], ["There are twenty classrooms and a library.", "There are + جمع."], ["There is a large playground in front of the school.", "There is + مفرد + in front of."], ["The library is next to the teachers' room.", "next to لتحديد مكان."], ["There is a small shop near the gate.", "near + There is."], ["A bus stop is behind the school.", "behind حرف مكان."], ["Mona likes her school because it is clean and friendly.", "because للسبب بجملة كاملة."]]
      }
    },
    5: {
      theme: "What I like and don't like",
      ex: {
        q: "Write about things you like and don't like, and why.", qAr: "اكتب عمّا تحب وما لا تحب ولماذا.",
        s: [["I like many things, but I don't like some things.", "intro", "but"], ["I like tea because it is hot and sweet.", "detail", "because"], ["I love football, and I play it on Fridays.", "detail", "love"], ["I enjoy reading books in the evening.", "detail", "love"], ["I don't like the noise because it makes me tired.", "detail", "dont"], ["I don't like cold weather, but I like warm days.", "detail", "dont"], ["These are my favourite things!", "end", ""]],
        parts: [["🟢 المقدمة", "جملة تعرّف بالموضوع وتجمع النقيضين بـ but: أحب أشياء ولا أحب أخرى."], ["🔹 ما أحب", "like وlove وenjoy بعدها اسم (tea, football) أو فعل + ing (reading). وذكرتُ السبب بـ because."], ["❌ ما لا أحب", "don't like للنفي مع I. بعد because جملة كاملة."], ["🔴 الخاتمة", "جملة ختام تُلخّص."]],
        words: [["noise", "ضجيج"], ["tired", "متعب"], ["cold", "بارد"], ["warm", "دافئ"], ["favourite", "مفضّل"], ["enjoy", "يستمتع"]]
      },
      rules: [["love", "like / love / enjoy", "بعدها اسم أو فعل + ing: I like tea. I enjoy reading.", ["I love football.", "I enjoy reading books."]], ["dont", "don't like", "للنفي مع I/you/we/they: I don't like noise. ومع he/she: doesn't like.", ["I don't like cold weather.", "She doesn't like noise."]], ["because", "because للسبب", "بعد because جملة كاملة: because it is hot.", ["I like tea because it is sweet."]], ["but", "but للتعاكس", "نربط فكرتين متعاكستين.", ["I don't like cold weather, but I like warm days."]]],
      task: {
        q: "Now write about what your sister Layla likes and doesn't like: she likes pizza and swimming, and she doesn't like homework.", qAr: "الآن اكتب عمّا تحبه أختك ليلى وما لا تحبه: تحب البيتزا والسباحة ولا تحب الواجب. (انتبه: likes وdoesn't like مع she)",
        tips: ["مع she: likes (بـ s) وdoesn't like", "اذكر سبباً بـ because", "استخدم but مرة واحدة", "ابدأ بجملة مقدمة"],
        must: [["likes", "like مع she تأخذ s"], ["doesn't like", "نفي مع she"], ["because", "السبب"], ["but", "التعاكس"]], min: 40,
        ideal: [["My sister Layla likes some things, but she doesn't like other things.", "مقدمة بـ but."], ["She likes pizza because it is delicious.", "likes (s) + because."], ["She loves swimming, and she swims every Saturday.", "loves + and + swims (s)."], ["She enjoys listening to music in the evening.", "enjoys + ing."], ["She doesn't like homework because it is boring.", "doesn't like مع she + because."], ["She doesn't like early mornings, but she likes weekends.", "but للتعاكس."], ["Layla is happy when she swims!", "جملة ختام."]]
      }
    },
    6: {
      theme: "Short polite messages",
      ex: {
        q: "Write a short message to invite your friend to dinner.", qAr: "اكتب رسالة قصيرة تدعو فيها صديقك إلى العشاء.",
        s: [["Hi Ahmed,", "intro", "greet"], ["How are you? I hope you are well.", "intro", "greet"], ["I would like to invite you to dinner on Friday at seven.", "detail", "polite"], ["My mother will cook your favourite food.", "detail", "polite"], ["Can you come with your brother?", "detail", "polite"], ["Please tell me soon. Thank you!", "end", "polite"], ["Best wishes, Sami", "end", "greet"]],
        parts: [["🟢 البداية", "الرسالة تبدأ بتحية وفاصلة: Hi Ahmed, ثم سؤال لطيف عن الحال."], ["🔹 المضمون", "I would like to بمعنى (أودّ أن) أكثر أدباً من I want. وذكرتُ اليوم والوقت. وسألتُ بـ Can you لطلب لطيف."], ["🔴 النهاية", "Please وThank you لأدب الطلب، ثم عبارة ختام Best wishes واسمي."]],
        words: [["invite", "يدعو"], ["dinner", "عشاء"], ["I hope", "آمل"], ["soon", "قريباً"], ["Best wishes", "مع أطيب التمنيات"], ["cook", "يطبخ"]]
      },
      rules: [["greet", "بداية الرسالة ونهايتها", "نبدأ بـ Hi/Dear + الاسم + فاصلة، ونختم بـ Best wishes / Thank you + اسمنا.", ["Hi Ahmed,", "Best wishes, Sami"]], ["polite", "عبارات مهذبة", "I would like to … أودّ أن، Can you … ؟ هل تستطيع، Please … من فضلك، Thank you شكراً.", ["I would like to invite you.", "Can you come?", "Please tell me soon."]]],
      task: {
        q: "Now write a short message to thank your teacher for a lesson and ask for extra homework.", qAr: "الآن اكتب رسالة قصيرة تشكر فيها معلمك على الدرس وتطلب واجباً إضافياً. (نفس أسلوب الرسالة المهذبة)",
        tips: ["ابدأ بـ Dear Teacher,", "استخدم Thank you وI would like to", "اطلب بـ Can you / Please", "اختم باسمك"],
        must: [["Dear", "بداية رسمية"], ["Thank you", "شكر"], ["I would like", "طلب مهذب"], ["Please", "من فضلك"]], min: 35,
        ideal: [["Dear Teacher,", "بداية الرسالة بتحية وفاصلة."], ["Thank you for the lesson today.", "Thank you for + اسم."], ["I enjoyed the story and the new words.", "جملة تفصيل عن سبب الشكر."], ["I would like to practise more at home.", "I would like to طلب مهذب."], ["Can you give me some extra homework, please?", "Can you + please."], ["I will do it carefully.", "وعد قصير."], ["Best wishes, Nora", "ختام واسم."]]
      }
    },
    7: {
      theme: "Describing a picture",
      ex: {
        q: "Describe this picture: a family in a park on a sunny day.", qAr: "صف هذه الصورة: عائلة في حديقة في يوم مشمس.",
        s: [["This picture shows a family in a park.", "intro", "this"], ["It is a sunny day, and the sky is blue.", "detail", "adj"], ["The father is sitting under a big tree.", "detail", "ing"], ["The mother is reading a book next to him.", "detail", "ing"], ["Two children are playing with a red ball.", "detail", "ing"], ["There is a small dog, and it is running.", "detail", "ing"], ["I think they are happy.", "end", "think"]],
        parts: [["🟢 المقدمة", "This picture shows … لأعرّف بما في الصورة، ثم وصفتُ الجو."], ["🔹 ماذا يفعلون", "استخدمتُ is/are + فعل + ing لما يحدث الآن في الصورة: is sitting, are playing."], ["🔴 الخاتمة", "I think … لأعطي انطباعي."]],
        words: [["picture", "صورة"], ["sunny", "مشمس"], ["tree", "شجرة"], ["ball", "كرة"], ["running", "يركض"], ["sky", "سماء"]]
      },
      rules: [["ing", "المضارع المستمر", "is/are + فعل + ing لما يحدث الآن: The father is sitting. The children are playing.", ["The mother is reading.", "Two children are playing."]], ["this", "This picture shows", "نبدأ وصف الصورة بـ This picture shows + ما فيها.", ["This picture shows a family."]], ["adj", "الأعداد والألوان والصفات", "الصفة قبل الاسم: a red ball، a big tree.", ["a red ball", "a big tree"]], ["think", "I think", "نعطي انطباعنا بـ I think + جملة.", ["I think they are happy."]]],
      task: {
        q: "Now describe this picture: a busy market, a man selling fruit, a woman buying bread, and children eating ice cream.", qAr: "الآن صف هذه الصورة: سوق مزدحم، رجل يبيع الفاكهة، امرأة تشتري الخبز، وأطفال يأكلون البوظة. (استخدم is/are + ing)",
        tips: ["ابدأ بـ This picture shows …", "استخدم is/are + ing لكل شخص", "اذكر لوناً أو عدداً", "اختم بـ I think …"],
        must: [["This picture shows", "مقدمة الوصف"], [" is ", "is + ing للمفرد"], [" are ", "are + ing للجمع"], ["I think", "الانطباع"]], min: 40,
        ideal: [["This picture shows a busy market.", "مقدمة."], ["It is a sunny day, and many people are shopping.", "وصف الجو + are shopping."], ["A man is selling red apples and yellow bananas.", "is selling + ألوان."], ["A woman is buying fresh bread.", "is buying."], ["Three children are eating ice cream.", "are eating + عدد."], ["There is a small cat under a table.", "There is + مكان."], ["I think everybody is happy.", "I think للانطباع."]]
      }
    },
    8: {
      theme: "My first paragraph",
      ex: {
        q: "Write one organised paragraph about your best friend.", qAr: "اكتب فقرة واحدة منظمة عن أعز أصدقائك.",
        s: [["My best friend is Khaled.", "intro", "topic"], ["He is 26 years old, and he is from Morocco.", "detail", "support"], ["First, he is very kind because he always helps me.", "detail", "support"], ["Second, he is funny, and we laugh together.", "detail", "support"], ["For example, last week he cooked dinner for me.", "detail", "support"], ["We play football on Saturdays and talk about our dreams.", "detail", "support"], ["In conclusion, Khaled is a great friend, and I am lucky.", "end", "end"]],
        parts: [["🟢 الجملة الرئيسية (Topic sentence)", "الجملة الأولى تقول الفكرة كلها: My best friend is Khaled. كل ما بعدها يشرحها."], ["🔹 الدعم", "قدّمتُ سببين مرتبين بـ First وSecond، وأضفتُ مثالاً حقيقياً بـ For example ليصبح الكلام مقنعاً."], ["🔗 الربط", "and وbecause يربطان الأفكار، وFirst/Second ترتب الأسباب."], ["🔴 الخاتمة", "In conclusion تُنهي الفقرة وتعيد الفكرة الرئيسية بكلمات أخرى."]],
        words: [["best friend", "أعز صديق"], ["funny", "مضحك"], ["lucky", "محظوظ"], ["dream", "حلم"], ["laugh", "يضحك"], ["great", "رائع"]]
      },
      rules: [["topic", "الجملة الرئيسية", "أول جملة تقول الفكرة الأساسية للفقرة كلها.", ["My best friend is Khaled."]], ["support", "الدعم والمثال", "نذكر أسباباً مرتبة (First, Second) ثم مثالاً بـ For example.", ["First, he is kind.", "For example, he cooked dinner."]], ["end", "الخاتمة", "In conclusion + جملة تُلخّص الفكرة.", ["In conclusion, Khaled is a great friend."]]],
      task: {
        q: "Now write one organised paragraph about your favourite place (for example, your city).", qAr: "الآن اكتب فقرة منظمة عن مكانك المفضل (مثلاً مدينتك). استخدم الجملة الرئيسية، سببين، مثالاً، وخاتمة.",
        tips: ["ابدأ بجملة رئيسية: My favourite place is …", "سببان: First … Second …", "مثال واحد بـ For example", "اختم بـ In conclusion"],
        must: [["My favourite place", "الجملة الرئيسية"], ["First", "السبب الأول"], ["Second", "السبب الثاني"], ["For example", "المثال"], ["In conclusion", "الخاتمة"]], min: 60,
        ideal: [["My favourite place is my city, Amman.", "جملة رئيسية تحدد الفكرة."], ["It is a beautiful city with friendly people.", "وصف عام بصفات قبل الاسم."], ["First, the weather is nice because it is not very hot.", "First + because."], ["Second, there are many good restaurants and parks.", "Second + There are."], ["For example, I go to the big park near my house every Friday.", "For example + مثال حقيقي."], ["I walk there with my family, and we have a picnic.", "and لإضافة معلومة."], ["In conclusion, Amman is a wonderful place, and I love living here.", "In conclusion تُنهي الفقرة."]]
      }
    }
  },
  speaking: {
    1: {
      theme: "Meeting someone for the first time",
      ex: {
        scene: "📍 أنت في أول يوم في دورة إنجليزية. المعلمة تقول لك: «Please introduce yourself.» ماذا تقول؟", q: "Introduce yourself in about 20 seconds.",
        s: [["Hello! My name is Omar.", "intro"], ["I am from Egypt, and I live in Cairo.", "detail"], ["I am twenty-five years old.", "detail"], ["I am a student, and I study engineering.", "detail"], ["I want to learn English because I love travelling.", "reason"], ["Nice to meet you!", "end"]],
        parts: [["🟢 تحية واسم", "بدأتُ بـ Hello! ثم My name is لأعرّف باسمي بوضوح."], ["🔹 معلومات", "ذكرتُ البلد والمدينة والعمر والدراسة بجمل قصيرة وكاملة، وربطتُ بـ and."], ["💡 السبب", "قلتُ لماذا أتعلم بـ because، وهذا يجعل كلامي أطول وأقوى."], ["🔴 ختام", "Nice to meet you! ختام مهذب."]],
        words: [["introduce yourself", "عرّف بنفسك"], ["engineering", "هندسة"], ["travelling", "السفر"], ["I live in", "أسكن في"], ["I study", "أدرس"], ["Nice to meet you", "تشرفت بمعرفتك"]]
      },
      rules: [["be", "I am / My name is", "للتعريف: My name is + اسم. I am + عمر أو مهنة.", ["My name is Omar.", "I am a student."]], ["conn", "and / because", "and للإضافة، because للسبب.", ["I live in Cairo, and I study engineering.", "I want to learn English because I love travelling."]]],
      task: {
        scene: "📍 أنت في حفلة وقابلتَ شخصاً جديداً اسمه Daniel. يقول لك: «Tell me about yourself.» (نفس الموضوع: التعريف بالنفس، في موقف مختلف)", q: "Talk for about 20 seconds.",
        use: [["My name is …", "اسمي"], ["I am from …", "أنا من"], ["I live in …", "أسكن في"], ["I work as … / I study …", "أعمل / أدرس"], ["because", "لأن"], ["Nice to meet you", "تشرفت بك"]],
        ideal: [["Hi, Daniel! My name is Layla.", "تحية مناسبة للحفلة + My name is."], ["I am from Jordan, but I live in Dubai now.", "but لتعاكس البلد والمدينة."], ["I work as a nurse in a big hospital.", "I work as لذكر المهنة."], ["I love my job because I help people.", "because للسبب."], ["In my free time, I like reading and walking.", "وقت الفراغ."], ["And you? What about you?", "سؤال يُبقي الحديث مفتوحاً."], ["Nice to meet you, Daniel!", "ختام مهذب."]]
      }
    },
    2: {
      theme: "At the reception: numbers, time and spelling",
      ex: {
        scene: "📍 أنت عند مكتب الاستقبال في عيادة، والموظفة تقول: «Can I have your name and phone number, please?» وتسأل عن موعدك.", q: "Spell your name, give your phone number, and say the time of your appointment.",
        s: [["My name is Hassan. That's H-A-S-S-A-N.", "intro"], ["My phone number is zero, seven, seven, three, five, nine, one, four.", "detail"], ["My appointment is at half past three.", "detail"], ["It is on Monday, the fifth of May.", "detail"], ["Is that correct?", "end"], ["Thank you very much!", "end"]],
        parts: [["🟢 الاسم والتهجئة", "قلتُ الاسم ثم تهجّيتُه حرفاً حرفاً بـ That's … لأتجنب الخطأ."], ["🔹 الأرقام", "نقرأ رقم الهاتف رقماً رقماً، ونقول zero للصفر."], ["⏰ الوقت", "half past three = الثالثة والنصف، وat قبل الساعة، وon قبل اليوم."], ["🔴 التأكد", "سألتُ Is that correct? لأتأكد، ثم شكرتُ."]],
        words: [["appointment", "موعد"], ["spell", "يتهجّى"], ["half past", "والنصف"], ["phone number", "رقم الهاتف"], ["correct", "صحيح"], ["reception", "استقبال"]]
      },
      rules: [["time", "الساعة", "at + الساعة: at three o'clock. half past = والنصف. quarter past = والربع.", ["at half past three", "at a quarter past nine"]], ["num", "الأرقام والتهجئة", "نقرأ رقم الهاتف رقماً رقماً. ونتهجى الاسم بحروفه.", ["zero, seven, seven …", "H-A-S-S-A-N"]]],
      task: {
        scene: "📍 أنت في فندق عند الاستقبال: تحجز غرفة وتعطي اسمك ورقم هاتفك ووقت وصولك. الموظف يقول: «Can I have your details, please?» (نفس الموضوع: اسم + رقم + وقت)", q: "Give your details clearly.",
        use: [["My name is … That's …", "اسمي … وتهجئته"], ["My phone number is …", "رقم هاتفي"], ["at … o'clock / half past …", "الوقت"], ["Is that correct?", "هل هذا صحيح؟"], ["Thank you", "شكراً"]],
        ideal: [["Good evening. My name is Samir. That's S-A-M-I-R.", "تحية + اسم + تهجئة."], ["My phone number is zero, six, five, two, four, four, one, eight.", "الأرقام واحداً واحداً."], ["I will arrive at half past eight tonight.", "will arrive + at + الوقت."], ["I need a room for two nights.", "الطلب المباشر."], ["Is that correct?", "التأكد."], ["Thank you very much for your help!", "شكر مهذب."]]
      }
    },
    3: {
      theme: "Talking about my family and friends",
      ex: {
        scene: "📍 زميلتك الجديدة في العمل تسألك: «Tell me about your family.» ماذا تقول؟", q: "Talk about three or four people in your family.",
        s: [["I have a big family.", "intro"], ["My father is fifty-five, and he works in a bank.", "detail"], ["My mother is a teacher. She loves her students.", "detail"], ["I have a brother. He is twenty, and he studies medicine.", "detail"], ["My sister is younger. She is in high school.", "detail"], ["I love my family because they are very kind.", "reason"]],
        parts: [["🟢 جملة عامة", "I have a big family. تعطي الفكرة العامة ثم أفصّل."], ["🔹 الأشخاص", "جملة لكل شخص. وبعد ذكر الاسم استخدمتُ He/She بدل التكرار. ومع he/she الفعل يأخذ s: works, studies, loves."], ["💡 السبب", "because لأن عائلتي طيّبة."]],
        words: [["bank", "بنك"], ["medicine", "الطب"], ["high school", "مدرسة ثانوية"], ["younger", "أصغر"], ["kind", "طيّب"], ["students", "طلاب"]]
      },
      rules: [["s", "s مع he / she", "في المضارع البسيط: He works, She loves. مع I/we/they بدون s.", ["He works in a bank.", "She loves her students."]], ["pron", "he / she بدل الاسم", "لا نكرر الاسم، نستخدم He/She.", ["My brother is twenty. He studies medicine."]]],
      task: {
        scene: "📍 صديقك الجديد يسألك: «Who is your best friend? Tell me about him.» (نفس الموضوع: وصف أشخاص تعرفهم)", q: "Talk about your best friend for about 25 seconds.",
        use: [["My best friend is …", "أعز صديق لي"], ["He / She is … years old", "عمره"], ["He works / studies …", "يعمل / يدرس (مع s)"], ["because", "لأن"], ["We often …", "نحن غالباً"]],
        ideal: [["My best friend is Yousef.", "جملة رئيسية."], ["He is twenty-eight years old, and he is from Lebanon.", "He is + and."], ["He works in a restaurant, and he cooks very well.", "works / cooks مع s."], ["I like him because he is funny and honest.", "because + صفتان."], ["We often play football on Fridays.", "often + نحن."], ["He is like a brother to me.", "جملة ختام."]]
      }
    },
    4: {
      theme: "My daily routine",
      ex: {
        scene: "📍 صديق أجنبي يسألك: «What do you do every day?»", q: "Describe your day in about 25 seconds, in order.",
        s: [["I wake up at six every morning.", "intro"], ["First, I pray and have breakfast.", "detail"], ["Then I go to work by bus.", "detail"], ["I work from eight to four.", "detail"], ["After that, I go home and rest.", "detail"], ["In the evening, I study English for one hour.", "detail"], ["Finally, I sleep at ten.", "end"]],
        parts: [["🟢 البداية", "ذكرتُ وقت الاستيقاظ بـ at."], ["🔹 الترتيب", "First ثم Then ثم After that ثم Finally لأرتب كلامي ولا أتوقف."], ["⏰ الأوقات", "from … to … لفترة العمل، وin the evening لجزء اليوم."]],
        words: [["every morning", "كل صباح"], ["rest", "يرتاح"], ["by bus", "بالحافلة"], ["for one hour", "لمدة ساعة"], ["wake up", "يستيقظ"], ["pray", "يصلي"]]
      },
      rules: [["order", "كلمات الترتيب", "First, Then, After that, Finally تساعدك أن تتكلم بترتيب.", ["First, I pray.", "Finally, I sleep."]], ["time", "الأوقات", "at + ساعة، from … to …، in the evening.", ["at six", "from eight to four"]]],
      task: {
        scene: "📍 زميل يسألك: «What do you usually do on Fridays?» (نفس الموضوع: الروتين، لكن يوم الجمعة)", q: "Describe your Friday in about 25 seconds.",
        use: [["On Fridays, I …", "في أيام الجمعة أنا"], ["First, / Then / After that / Finally,", "كلمات الترتيب"], ["at … / in the afternoon", "الوقت"], ["with my family", "مع عائلتي"]],
        ideal: [["On Fridays, I wake up late, at eight.", "On Fridays + at."], ["First, I go to the mosque with my father.", "First + with."], ["Then I have a big lunch with my family.", "Then للانتقال."], ["After that, I rest for an hour.", "After that."], ["In the afternoon, I play football with my friends.", "in the afternoon."], ["Finally, in the evening, I watch a film at home.", "Finally لنهاية اليوم."]]
      }
    },
    5: {
      theme: "Ordering food politely",
      ex: {
        scene: "📍 أنت في مطعم والنادل يقول: «Hello! Are you ready to order?»", q: "Order a meal, ask about the price, and be polite.",
        s: [["Hello! Yes, I'd like a chicken sandwich, please.", "intro"], ["Can I have some water too?", "detail"], ["How much is the sandwich?", "detail"], ["Oh, that's fine. I'll take it.", "detail"], ["Could I have the bill, please?", "end"], ["Thank you. It was delicious!", "end"]],
        parts: [["🟢 الطلب", "I'd like … please أكثر أدباً من I want. وفي النهاية please."], ["🔹 أسئلة", "Can I have …؟ لطلب شيء. How much is …؟ لسؤال السعر."], ["🔴 الختام", "Could I have the bill, please؟ لطلب الحساب بأدب، ثم شكر."]],
        words: [["order", "يطلب"], ["bill", "الفاتورة"], ["delicious", "لذيذ"], ["How much", "بكم"], ["chicken", "دجاج"], ["I'll take it", "سآخذه"]]
      },
      rules: [["polite", "الطلب المهذب", "I'd like … please / Can I have …؟ / Could I have …؟ بدل I want.", ["I'd like a sandwich, please.", "Could I have the bill?"]], ["count", "عدّ ولا عدّ", "some water (لا يُعدّ)، a sandwich (يُعدّ).", ["some water", "a sandwich"]]],
      task: {
        scene: "📍 أنت في مقهى والنادلة تقول: «What would you like to drink?» (نفس الموضوع: طلب مهذب في مكان آخر)", q: "Order a drink and a snack and ask the price.",
        use: [["I'd like …, please", "أودّ… من فضلك"], ["Can I have …?", "هل أستطيع…؟"], ["How much is …?", "بكم…؟"], ["Could I have the bill?", "الفاتورة من فضلك"], ["Thank you", "شكراً"]],
        ideal: [["Good morning! I'd like a cup of tea with milk, please.", "I'd like + please."], ["Can I have a slice of cake too?", "Can I have."], ["How much is the cake?", "سؤال السعر."], ["That's fine, thank you.", "قبول مهذب."], ["Could I have the bill, please?", "Could I have."], ["Everything was lovely. Thank you!", "ختام شكر."]]
      }
    },
    6: {
      theme: "I'm lost: asking for help and directions",
      ex: {
        scene: "📍 أنت تمشي في شارع غريب ولا تعرف الطريق إلى المحطة. تريد أن تطلب المساعدة من رجل واقف (أنت في موقف تحتاج فيه مساعدة)", q: "Ask for help politely and understand the answer.",
        s: [["Excuse me, I'm lost. Can you help me, please?", "intro"], ["Where is the train station?", "detail"], ["Is it far from here?", "detail"], ["Go straight, then turn left at the bank.", "answer"], ["Sorry, could you say that again, please?", "detail"], ["Thank you so much for your help!", "end"]],
        parts: [["🟢 طلب المساعدة", "Excuse me لجذب الانتباه بأدب، ثم I'm lost لأشرح مشكلتي، ثم Can you help me?"], ["🔹 السؤال", "Where is …؟ وIs it far؟ أسئلة بسيطة وواضحة."], ["🔄 إن لم أفهم", "Could you say that again؟ جملة تنقذك دائماً."], ["🔴 الشكر", "Thank you so much for your help!"]],
        words: [["lost", "تائه"], ["far", "بعيد"], ["go straight", "امش مباشرة"], ["turn left", "انعطف يساراً"], ["say that again", "أعد ما قلت"], ["train station", "محطة القطار"]]
      },
      rules: [["ask", "طلب المساعدة", "Excuse me, … / Can you help me, please؟ / Could you say that again؟", ["Excuse me, can you help me?"]], ["dir", "الاتجاهات", "go straight امش، turn left/right انعطف، next to بجانب، near قرب.", ["Go straight.", "Turn left at the bank."]]],
      task: {
        scene: "📍 أنت في سوق مزدحم وفقدتَ صديقك، وتريد أن تطلب المساعدة من بائع: كيف تشرح له؟ (نفس الموضوع: طلب مساعدة في موقف صعب)", q: "Explain your problem and ask for help in about 20 seconds.",
        use: [["Excuse me, I need help", "أحتاج مساعدة"], ["I can't find …", "لا أجد"], ["Can you help me, please?", "هل تساعدني؟"], ["Could you say that again?", "أعد من فضلك"], ["Thank you so much", "شكراً جزيلاً"]],
        ideal: [["Excuse me, I need help, please.", "جذب الانتباه بأدب + شرح الحاجة."], ["I can't find my friend. We are lost in the market.", "شرح المشكلة بجملتين."], ["He is tall, and he wears a blue shirt.", "وصف يساعد الآخرين."], ["Can you help me, please?", "طلب مباشر ومهذب."], ["Sorry, could you say that again?", "جملة إنقاذ."], ["Thank you so much for your help!", "شكر."]]
      }
    },
    7: {
      theme: "Shopping and prices",
      ex: {
        scene: "📍 أنت في محل ملابس، والبائع يقول: «Can I help you?»", q: "Ask about a shirt: size, colour, price. Then decide.",
        s: [["Yes, please. I'm looking for a blue shirt.", "intro"], ["Do you have it in a medium?", "detail"], ["How much is this one?", "detail"], ["It's thirty dollars. That's a little expensive.", "answer"], ["Can you give me a discount, please?", "detail"], ["OK, I'll take it. Thank you!", "end"]],
        parts: [["🟢 ماذا أريد", "I'm looking for + الشيء واللون."], ["🔹 المقاس والسعر", "Do you have it in …؟ للمقاس، How much …؟ للسعر."], ["💬 التفاوض", "That's a little expensive ثم Can you give me a discount؟ بأدب."], ["🔴 القرار", "I'll take it أو I'll think about it."]],
        words: [["I'm looking for", "أبحث عن"], ["medium", "وسط (مقاس)"], ["expensive", "غالٍ"], ["discount", "تخفيض"], ["cheap", "رخيص"], ["I'll take it", "سآخذه"]]
      },
      rules: [["shop", "عبارات التسوق", "I'm looking for … / Do you have …؟ / How much is …؟", ["How much is this?"]], ["price", "الأسعار", "It's thirty dollars. a little expensive. Can you give me a discount؟", ["It's thirty dollars."]]],
      task: {
        scene: "📍 أنت في سوق شعبي وتريد شراء حذاء أسود. ابدأ الحديث مع البائع وفاوضه على السعر. (نفس الموضوع: التسوق)", q: "Buy a pair of black shoes in about 25 seconds.",
        use: [["I'm looking for …", "أبحث عن"], ["Do you have it in size …?", "هل عندك مقاس"], ["How much is …?", "بكم"], ["That's too expensive", "غالٍ جداً"], ["Can you give me a discount?", "تخفيض؟"], ["I'll take it", "سآخذه"]],
        ideal: [["Good afternoon! I'm looking for black shoes.", "I'm looking for."], ["Do you have them in size forty-two?", "Do you have + المقاس."], ["How much are they?", "are مع الجمع (shoes)."], ["Fifty dollars? That's too expensive for me.", "تعبير الرفض اللطيف."], ["Can you give me a discount, please?", "طلب التخفيض بأدب."], ["OK, forty dollars is good. I'll take them. Thank you!", "القرار والشكر."]]
      }
    },
    8: {
      theme: "Short interview",
      ex: {
        scene: "📍 في مقابلة قصيرة لكورس إنجليزي، تسألك المعلمة: «Tell me about yourself and why you are learning English.»", q: "Answer confidently in 30 seconds.",
        s: [["Good morning! My name is Nada, and I am twenty-three.", "intro"], ["I live in Amman with my family.", "detail"], ["I work in a pharmacy, and I like my job.", "detail"], ["I am learning English because I want a better job.", "reason"], ["Every day, I study for thirty minutes.", "detail"], ["Thank you for listening!", "end"]],
        parts: [["🟢 البداية", "تحية واسم وعمر."], ["🔹 معلومات", "المكان والعمل بجمل قصيرة."], ["💡 السبب", "because I want … يعطي إجابتك عمقاً."], ["🔴 النهاية", "Every day … عادتك، ثم شكر."]],
        words: [["pharmacy", "صيدلية"], ["better job", "عمل أفضل"], ["every day", "كل يوم"], ["thirty minutes", "ثلاثون دقيقة"], ["confident", "واثق"], ["listening", "الاستماع"]]
      },
      rules: [["ans", "كيف أجيب بثقة", "ابدأ بتحية، ثم جمل قصيرة كاملة، وأعطِ سبباً بـ because.", ["I am learning English because I want a better job."]]],
      task: {
        scene: "📍 مقابلة أخرى: «What do you like to do in your free time, and why?» (نفس الموضوع: التعريف بنفسك بثقة)", q: "Answer in about 30 seconds.",
        use: [["In my free time, I …", "في وقت فراغي"], ["I like … because …", "أحب … لأن"], ["Every week, I …", "كل أسبوع"], ["I am happy when …", "أكون سعيداً عندما"]],
        ideal: [["Good morning! In my free time, I like reading and playing football.", "In my free time + like."], ["I like reading because it helps me learn new words.", "because + جملة كاملة."], ["I play football with my friends every Saturday.", "every + الوقت."], ["I am very happy when we win!", "I am happy when."], ["These activities are important for me.", "ختام قصير."], ["Thank you!", "شكر."]]
      }
    }
  }
};

/* extra practice pairs [Arabic, English]: writing = typed translation, speaking = say it in English aloud */
(function () {
  var A = window.KZ_PRAC.A1;
  var W = {
    1: [["اسمي سارة.", "My name is Sara."], ["عمري أربعة وعشرون عاماً.", "I am 24 years old."], ["أنا من الأردن.", "I am from Jordan."], ["أنا ممرضة.", "I am a nurse."], ["أعمل في مستشفى كبير.", "I work in a big hospital."], ["تشرفت بمعرفتك.", "Nice to meet you."]],
    2: [["هذا أخي.", "This is my brother."], ["أمي معلمة.", "My mother is a teacher."], ["لدي أختان.", "I have two sisters."], ["هو طالب.", "He is a student."], ["هي في المدرسة.", "She is at school."], ["أحب عائلتي لأنهم طيبون.", "I love my family because they are kind."]],
    3: [["أستيقظ في السادسة.", "I wake up at six."], ["ثم أتناول الفطور.", "Then I have breakfast."], ["أذهب إلى العمل بالحافلة.", "I go to work by bus."], ["هو يعمل في بنك.", "He works in a bank."], ["أخيراً أنام في العاشرة.", "Finally, I sleep at ten."], ["بعد ذلك أدرس الإنجليزية.", "After that, I study English."]],
    4: [["يوجد مطبخ كبير.", "There is a big kitchen."], ["توجد ثلاث غرف.", "There are three rooms."], ["السرير بجانب النافذة.", "The bed is next to the window."], ["الحديقة أمام البيت.", "The garden is in front of the house."], ["السوق قريب من بيتي.", "The market is near my house."], ["بيتي هادئ ونظيف.", "My house is quiet and clean."]],
    5: [["أحب الشاي.", "I like tea."], ["لا أحب الضجيج.", "I don't like noise."], ["هي تحب السباحة.", "She likes swimming."], ["أستمتع بقراءة الكتب.", "I enjoy reading books."], ["أحب الصيف لكن لا أحب الشتاء.", "I like summer, but I don't like winter."], ["أحب كرة القدم لأنها ممتعة.", "I love football because it is fun."]],
    6: [["عزيزي أحمد،", "Dear Ahmed,"], ["شكراً على الدعوة.", "Thank you for the invitation."], ["أودّ أن أدعوك إلى العشاء.", "I would like to invite you to dinner."], ["هل تستطيع أن تأتي؟", "Can you come?"], ["من فضلك أخبرني قريباً.", "Please tell me soon."], ["مع أطيب التمنيات.", "Best wishes."]],
    7: [["الأطفال يلعبون بالكرة.", "The children are playing with a ball."], ["الأم تقرأ كتاباً.", "The mother is reading a book."], ["الجو مشمس.", "It is sunny."], ["الكلب يركض في الحديقة.", "The dog is running in the park."], ["أعتقد أنهم سعداء.", "I think they are happy."], ["هذه الصورة تُظهر سوقاً مزدحماً.", "This picture shows a busy market."]],
    8: [["صديقي المفضل اسمه خالد.", "My best friend is Khaled."], ["أولاً، هو طيب.", "First, he is kind."], ["ثانياً، هو مضحك.", "Second, he is funny."], ["على سبيل المثال، طبخ لي العشاء.", "For example, he cooked dinner for me."], ["في الختام، هو صديق رائع.", "In conclusion, he is a great friend."], ["أنا محظوظ بمعرفته.", "I am lucky to know him."]]
  };
  var S = {
    1: [["مرحباً! اسمي عمر.", "Hello! My name is Omar."], ["أنا من مصر.", "I am from Egypt."], ["عمري خمسة وعشرون عاماً.", "I am twenty-five years old."], ["أنا طالب.", "I am a student."], ["أريد أن أتعلم الإنجليزية.", "I want to learn English."], ["تشرفت بمعرفتك.", "Nice to meet you."]],
    2: [["كيف تتهجى اسمك؟", "How do you spell your name?"], ["رقم هاتفي صفر سبعة سبعة.", "My phone number is zero, seven, seven."], ["موعدي في الثالثة والنصف.", "My appointment is at half past three."], ["هل هذا صحيح؟", "Is that correct?"], ["يوم الاثنين.", "On Monday."], ["شكراً جزيلاً.", "Thank you very much."]],
    3: [["لدي عائلة كبيرة.", "I have a big family."], ["أبي طبيب.", "My father is a doctor."], ["أخي يدرس الطب.", "My brother studies medicine."], ["أختي في المدرسة.", "My sister is at school."], ["أحب عائلتي لأنهم طيبون.", "I love my family because they are kind."], ["صديقي المفضل اسمه يوسف.", "My best friend is Yousef."]],
    4: [["أستيقظ في السادسة كل صباح.", "I wake up at six every morning."], ["أولاً، أتناول الفطور.", "First, I have breakfast."], ["ثم أذهب إلى العمل.", "Then I go to work."], ["بعد ذلك أرتاح قليلاً.", "After that, I rest a little."], ["في المساء أدرس الإنجليزية.", "In the evening, I study English."], ["أخيراً أنام في العاشرة.", "Finally, I sleep at ten."]],
    5: [["أودّ شطيرة دجاج من فضلك.", "I'd like a chicken sandwich, please."], ["هل أستطيع الحصول على ماء؟", "Can I have some water?"], ["بكم هذه؟", "How much is this?"], ["هل يمكنني الحصول على الفاتورة؟", "Could I have the bill, please?"], ["كان الطعام لذيذاً.", "The food was delicious."], ["شكراً لك.", "Thank you."]],
    6: [["عفواً، أنا تائه.", "Excuse me, I'm lost."], ["هل تستطيع مساعدتي؟", "Can you help me, please?"], ["أين محطة القطار؟", "Where is the train station?"], ["هل هي بعيدة من هنا؟", "Is it far from here?"], ["امشِ مباشرة ثم انعطف يساراً.", "Go straight, then turn left."], ["هل تستطيع أن تعيد ذلك؟", "Could you say that again, please?"]],
    7: [["أبحث عن قميص أزرق.", "I'm looking for a blue shirt."], ["هل عندك مقاس وسط؟", "Do you have it in a medium?"], ["بكم هذا؟", "How much is this one?"], ["هذا غالٍ قليلاً.", "That's a little expensive."], ["هل تعطيني تخفيضاً؟", "Can you give me a discount?"], ["سآخذه.", "I'll take it."]],
    8: [["صباح الخير! اسمي ندى.", "Good morning! My name is Nada."], ["أسكن في عمّان مع عائلتي.", "I live in Amman with my family."], ["أعمل في صيدلية.", "I work in a pharmacy."], ["أتعلم الإنجليزية لأني أريد عملاً أفضل.", "I am learning English because I want a better job."], ["أدرس كل يوم نصف ساعة.", "I study for thirty minutes every day."], ["شكراً لاستماعكم.", "Thank you for listening."]]
  };
  Object.keys(W).forEach(function (k) { A.writing[k].tr = W[k]; });
  Object.keys(S).forEach(function (k) { A.speaking[k].tr = S[k]; });
})();
