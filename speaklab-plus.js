/* Speaking Lab extras: speaking games, the guided two-person dialogue, session plans, assessment criteria, and their screens. */
window.KZ_PLUS = (function () {
  var BAND = { A1: 0, A2: 0, B1: 1, B2: 1, C1: 2 };
  var PLANS = [
    { k: "full", n: "كاملة", sub: "60 دقيقة · 7 مراحل", stages: [0, 1, 2, 3, 4, 5, 6], f: 1 },
    { k: "mid", n: "متوسطة", sub: "40 دقيقة", stages: [0, 1, 2, 3, 4, 6], f: 0.8 },
    { k: "quick", n: "سريعة", sub: "20 دقيقة", stages: [0, 1, 3, 4, 6], f: 0.45 }
  ];
  var CRIT = [["flu", "الطلاقة", "يتكلم بدون توقف طويل"], ["voc", "المفردات", "استخدم كلمات وتعابير الدرس"], ["acc", "الدقة", "جمل صحيحة ونطق واضح"], ["int", "التفاعل", "يسأل ويرد ويسمع زميله"]];
  var GRADE = ["", "يحتاج تدريب", "جيد", "ممتاز"];

  function sp(s) { return s.split("|"); }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  (function merge() {
    var D = window.KZ_LAB, deep = window.KZ_DEEP || {};
    D.topics.forEach(function (t) {
      ["A1", "A2", "B1", "B2", "C1"].forEach(function (l, i) {
        var d = deep[t.id] && deep[t.id][i], L = t.l[l]; if (!d) return;
        L.m = L.m || {};
        function add(str) { return str.split(";").map(function (x) { var p = x.split("="); if (p[1]) L.m[p[0].trim()] = p[1].trim(); return p[0].trim(); }).filter(Boolean); }
        L.warm = uniq(L.warm.concat(sp(d[0]))); L.stems = sp(d[1]); L.starts = sp(d[2]); L.says = sp(d[3]);
        L.words = uniq(L.words.concat(add(d[4]))); L.expr = uniq(L.expr.concat(add(d[5])));
      });
    });
  })();
  var GAMES = {
    wyr: { i: "⚖️", n: "هذا أو هذا", how: "يختار جهة خلال 5 ثوانٍ ويدافع 30 ثانية. زميله يسأله: Why?", secs: 30, d: [
      sp("Tea or coffee?|Sea or mountains?|Morning or night?|Rice or bread?|Phone or TV?|Summer or winter?|City or village?|Football or swimming?|Cat or bird?|Home food or restaurant?|Friend's house or your house?|Walk or drive?|Read or watch?|Big family or small family?"),
      sp("Would you rather live without internet or without a car?|Would you rather be rich and busy, or poor and free?|Would you rather speak every language or play every instrument?|Would you rather travel to the past or the future?|Would you rather work from home or in an office?|Would you rather have a great boss and low pay, or the opposite?|Would you rather forget your childhood or your last year?|Would you rather cook every day or clean every day?|Would you rather be famous or respected?|Would you rather always be early or always be lucky?|Would you rather lose your phone or your wallet?|Would you rather know the truth that hurts or a comfortable lie?"),
      sp("Would you rather be understood or admired?|Would you rather have certainty or possibility?|Would you rather be the best in a small place or average among the best?|Would you rather remember everything or forget at will?|Would you rather be trusted or be liked?|Would you rather change one past decision or see one future one?|Would you rather have more time or more courage?|Would you rather live in a strict fair society or a free unfair one?|Would you rather be right alone or wrong with everyone?|Would you rather leave a great work or a great family?")] },
    debate: { i: "🥊", n: "ركن المناظرة", how: "واحد مع وواحد ضد (يظهر الدور على الشاشة). دقيقة لكل طرف، ثم رد، ثم يتبادلان.", secs: 60, d: [
      sp("Summer is better than winter.|Children should have phones.|Village life is better than city life.|Breakfast is the best meal.|Cats are better than dogs.|Friday should be for family only.|Football is boring.|Everyone should cook."),
      sp("Online learning is better than classrooms.|Money can buy happiness.|Social media does more harm than good.|Every young person should work before university.|Homework should be banned.|Cars should be banned from city centres.|It is better to have a skill than a degree.|Parents should check their children's phones.|Success is mostly luck.|Weddings cost too much."),
      sp("Artificial intelligence will make people less capable.|Failure teaches more than success.|A society should reward effort, not talent.|Privacy is already dead.|Tradition is the enemy of progress.|Charity treats symptoms and protects causes.|University is overrated.|Neutrality is a form of taking sides.|Convenience is making us weaker.|Freedom without money is an illusion.")] },
    hot: { i: "🔥", n: "الكرسي الساخن", how: "المتكلم يتقمص الشخصية، والباقي يمطرونه بالأسئلة دقيقتين. ممنوع يقول: I don't know.", secs: 120, d: [
      ["You are a taxi driver.", "You are a doctor.", "You are a chef in a big restaurant.", "You are a new student.", "You are a shop owner.", "You are a farmer.", "You are a teacher for one day.", "You are a famous football player."],
      ["You are a pilot who just landed in a storm.", "You are a man who found a bag full of money and returned it.", "You are a woman who opened her own business from home.", "You are a student who got the first place in the country.", "You are a traveller who visited 30 countries.", "You are a man who lived one year without a phone.", "You are a person applying for your dream job. The class is the interview panel.", "You are a grandfather remembering life 50 years ago."],
      ["You are a minister defending an unpopular decision.", "You are an inventor whose invention caused an unexpected problem.", "You are a journalist who refused to publish a story.", "You are a CEO announcing a mistake that cost customers.", "You are a scientist whose findings nobody wants to hear.", "You are a judge explaining a merciful sentence.", "You are someone who gave up wealth for a simple life.", "You are a person from the year 2075 describing our time."]] },
    taboo: { i: "🤫", n: "اشرح بدون ما تقول", how: "الكلمة السرية تظهر في جوال المتكلم وعندك فقط. يشرحها بدون الكلمات الممنوعة، والباقي يخمّنون.", secs: 60, secret: 1, d: [
      sp("Banana:fruit,yellow,eat|School:study,teacher,class|Phone:call,message,mobile|Rain:water,sky,cloud|Doctor:sick,hospital,medicine|Car:drive,road,wheel|Bed:sleep,night,room|Fish:sea,swim,water|Book:read,page,paper|Key:door,open,lock|Milk:white,cow,drink|Bread:eat,flour,breakfast|Teacher:school,student,class|Market:buy,sell,shop|Chair:sit,table,wood|Sun:hot,sky,day"),
      sp("Airport:plane,travel,flight|Salary:money,job,month|Wedding:marry,bride,party|Password:computer,secret,account|Neighbour:house,next,live|Interview:job,question,company|Umbrella:rain,wet,hold|Passport:travel,country,photo|Electricity:light,power,wire|Ambulance:hospital,emergency,car|Recipe:cook,food,ingredients|Traffic:cars,road,late|Homework:school,teacher,do|Battery:charge,phone,power|Discount:price,cheap,sale|Dream:sleep,night,hope"),
      sp("Patience:wait,calm,time|Inflation:price,money,economy|Nostalgia:past,memory,miss|Reputation:people,think,name|Compromise:agree,both,middle|Procrastination:later,delay,lazy|Hypocrisy:say,different,lie|Generosity:give,kind,share|Privacy:secret,personal,hide|Habit:every,day,repeat|Ambition:goal,success,want|Deadline:time,finish,date|Rumour:people,say,true|Integrity:honest,values,right|Burnout:tired,work,stress|Irony:opposite,expect,funny")] },
    story: { i: "📖", n: "سلسلة القصة", how: "كل واحد جملة واحدة تكمل اللي قبلها، ولازم تدخل رموزك الثلاثة. اضغط «بطاقة جديدة» لمنعطف جديد.", secs: 0, d: [
      ["One morning, I opened my door and …", "Ali went to the market and …", "My phone rang at night and …", "We were on the bus when …", "In my grandmother's house there is …", "Today is a very strange day because …"],
      ["I never believed in luck until that day, when …", "The letter had no name on it, but …", "When the lights went out, we realised …", "A stranger at the station gave me a small box and said …", "I was about to leave my job when …", "Twenty years later, I went back to my old school and …"],
      ["Nobody in the village spoke about the old house, until …", "The last thing my grandfather wrote was a single line: …", "I had rehearsed the speech for weeks; then I saw who was sitting in the front row …", "The city woke to find every clock showing a different time …", "She returned the money, and that was when the trouble began …", "By the time we understood what the machine was doing, …"]] },
    minute: { i: "⏱", n: "دقيقة بدون توقف", how: "يتكلم دقيقة كاملة بدون سكوت أكثر من 3 ثوانٍ. زملاؤه يعدّون التوقفات.", secs: 60, d: [
      sp("My family|My favorite food|My day|My house|My friend|Friday|My city|The weather today|My phone|My school"),
      sp("The best day of my life|A person I admire|What I would do with a free week|My biggest fear|A skill I want to learn|The most useful thing I own|A rule I would change|An embarrassing moment|Why sleep matters|My childhood game|A trip I will never forget|What makes a good teacher"),
      sp("The most underrated virtue|Something I changed my mind about|The sound of my childhood|Why people resist good advice|What silence can say|A small decision that changed a lot|The difference between being busy and being useful|What we will miss in twenty years|The price of being polite|If I could redesign one institution")] },
    group: { i: "🧭", n: "قرار المجموعة", how: "المجموعة كلها لازم تتفق خلال 3 دقائق. كل واحد يتكلم مرة على الأقل ويعترض بأدب مرة.", secs: 180, d: [
      [["رحلة للبحر. اختاروا 3 أشياء فقط.", "Water · Ball · Phone · Food · Hat · Book · Money · Umbrella"], ["ضيف عندكم الليلة. اختاروا الأكل.", "Rice · Fish · Chicken · Soup · Salad · Sweets · Tea · Juice"], ["غرفة صف جديدة. اختاروا 3 أشياء.", "Fan · Board · Chairs · Books · Computer · Water · Clock · Flowers"]],
      [["انقطعت الكهرباء أسبوعاً. اختاروا 3 أشياء فقط.", "Torch · Gas cooker · Power bank · Radio · Candles · Water tank · Board games · Solar panel"], ["معكم مبلغ للحي. رتبوا الأولويات.", "Street lights · Playground · Clinic · Water · Library · Cleaning · Road repair"], ["مديركم أعطاكم ميزة واحدة للموظفين.", "Free lunch · Friday afternoon off · Training course · Small raise · Work from home · Health insurance"], ["جزيرة لمدة شهر. اختاروا 4 أشياء.", "Knife · Fishing net · Tent · Lighter · Medicine box · Mirror · Rope · Notebook"]],
      [["لجنة منحة دراسية: مرشح واحد فقط.", "The top student from a rich family · An average student who supports their family · A gifted student with poor attendance · A 35-year-old returning to study"], ["مستشفى بجهاز واحد وأربعة مرضى. ما معياركم؟", "The youngest · The sickest · The one who arrived first · The one most likely to recover"], ["سياسة جديدة: اختاروا إصلاحاً واحداً.", "Teacher pay · Free school meals · Public transport · Clean water · Job training · Internet for all"]]] },
    truths: { i: "🕵️", n: "حقيقتان وكذبة", how: "يقول ثلاث جمل عن نفسه، واحدة كذب. الباقي يسألونه أسئلة ثم يصوّتون.", secs: 90, d: [
      ["About food you ate", "About your family", "About things you can do", "About places you visited", "About your morning", "About animals"],
      ["About your childhood", "About your school days", "About a journey", "About your work or study", "About something scary", "About a person you met", "About your habits"],
      ["About a risk you took", "About a belief you changed", "About your proudest moment", "About a misunderstanding", "About an unusual talent", "About a lesson learned the hard way"]] },
    fix: { i: "🔧", n: "صلّح الجملة", how: "سباق: أول واحد يقول الجملة الصحيحة بصوت واضح ياخذ نقطة. ثم «اكشف الحل».", secs: 0, reveal: 1, d: [
      sp("He go to school.=He goes to school.|I am like tea.=I like tea.|She have two sister.=She has two sisters.|I no understand.=I don't understand.|Where you live?=Where do you live?|He is a honest man.=He is an honest man.|There is many books.=There are many books.|I am 20 years.=I am 20 years old.|She can to swim.=She can swim.|This is my brother car.=This is my brother's car.|I wake up at the morning.=I wake up in the morning.|He don't like fish.=He doesn't like fish."),
      sp("Yesterday I go to the market.=Yesterday I went to the market.|I didn't saw him.=I didn't see him.|I am living here since 2020.=I have been living here since 2020.|She is more taller than me.=She is taller than me.|I look forward to see you.=I look forward to seeing you.|If I will have time, I will come.=If I have time, I will come.|He told to me the story.=He told me the story.|I am agree with you.=I agree with you.|She suggested me to go.=She suggested that I go.|We discussed about the problem.=We discussed the problem.|I have visited Cairo last year.=I visited Cairo last year.|People is very kind there.=People are very kind there."),
      sp("Despite of the rain, we went.=Despite the rain, we went.|If I would have known, I would have come.=If I had known, I would have come.|Hardly I had arrived when it started.=Hardly had I arrived when it started.|The number of students are increasing.=The number of students is increasing.|I wish I studied harder last year.=I wish I had studied harder last year.|He is used to work at night.=He is used to working at night.|Not only he sings, but he writes.=Not only does he sing, but he writes.|It's high time we leave.=It's high time we left.|I'd rather you don't tell him.=I'd rather you didn't tell him.|No sooner he left than she arrived.=No sooner had he left than she arrived.|Each of them have a key.=Each of them has a key.|Had I knew, I would have helped.=Had I known, I would have helped.")] }
  };
  var DICE = sp("🚗|🐪|🔑|🌧️|📱|💰|🍞|⚽|🏥|✈️|📚|🕯️|🐈|🎁|🚪|🌙|☕|👵|🧳|🔥|🌊|🏔️|⏰|📷|🍉|🐦|🛒|✉️|🧒|🕌");

  // the guided two-person dialogue: every step says who speaks, what to do and what to say
  function flow(D, L, level) {
    var G = D.levels[level], a = BAND[level] === 0 ? 30 : BAND[level] === 1 ? 45 : 60, q = BAND[level] === 0 ? 20 : 15;
    function st(who, ar, en, tips, secs, part) { return { who: who, ar: ar, en: en, tips: tips, secs: secs, part: part }; }
    var list = [], bag = {};
    function any(arr, n) { bag[n] = bag[n] || []; var left = arr.filter(function (x) { return bag[n].indexOf(x) < 0; }); var x = (left.length ? left : arr)[Math.floor(Math.random() * (left.length || arr.length))]; bag[n].push(x); return x; }
    [0, 1].forEach(function (r) {
      var x = r, y = 1 - r, ques = any(L.warm, "q");
      list.push(st(x, "{me} اسأل {you} هذا السؤال", ques, [], q, "الجزء ١ · أسئلة"));
      list.push(st(y, "{me} جاوب على {you} بجملتين على الأقل", ques, L.frames, a, "الجزء ١ · أسئلة"));
      var more = any(L.warm, "q");
      list.push(st(x, "✋ {me} قاطعه بأدب واسأله", "Sorry to interrupt, but … " + more, [], q, "الجزء ١ · أسئلة"));
      list.push(st(y, "{me} جاوب وادعم كلامك", more, G.help, a, "الجزء ١ · أسئلة"));
      list.push(st(y, "✏️ {me} كمّل هذه الجملة وزد عليها", any(L.stems || L.frames, "s"), L.words.slice(0, 4), a, "الجزء ١ · أسئلة"));
      list.push(st(x, "{me} ردّ على كلام {you}: وافق أو اعترض", "React to the answer.", G.react, q, "الجزء ١ · أسئلة"));
    });
    var story = any(L.starts || L.frames, "c");
    list.push(st(0, "📖 {me} أكمل من هنا", story, [], a, "الجزء ٢ · أكمل القصة"));
    list.push(st(1, "📖 {me} خذ القصة من {you} وأكملها", "… and then, suddenly, …", [], a, "الجزء ٢ · أكمل القصة"));
    list.push(st(0, "➕ {me} أنهِ القصة وأدخل هذه الجملة", any(L.says || L.frames, "i"), [], a, "الجزء ٢ · أكمل القصة"));
    var S2 = "الجزء ٣ · تمثيل: " + L.scene.ar;
    list.push(st(0, "{me} ابدأ أنت المشهد", L.scene.a, L.expr.slice(0, 3), a, S2));
    list.push(st(1, "{me} رد عليه في دورك", L.scene.b, L.expr.slice(3, 6), a, S2));
    list.push(st(0, "{me} أكمل ولا تطلع من الشخصية", "Answer and ask a question.", G.react, a, S2));
    list.push(st(1, "⚡ منعطف! {me} تصرّف", L.scene.tw, G.help, a, S2));
    list.push(st(0, "{me} رد على المنعطف وأنهوا المشهد", "Find a solution and end the conversation.", G.help, a, S2));
    list.push(st(1, "{me} لخّص: إيش قال {you}؟", "My partner said that …", ["My partner thinks …", "He / She said that …", "I agree, because …"], a, "الجزء ٤ · الختام"));
    list.push(st(0, "{me} دورك: لخّص رأي {you} وقل رأيك", "You said that … , but I think …", ["As I understand it, …", "We both think …", "The difference is …"], a, "الجزء ٤ · الختام"));
    return list;
  }

  function deal(k, level, used) {
    var g = GAMES[k], list = g.d[BAND[level]], left = list.map(function (x, i) { return i; }).filter(function (i) { return used.indexOf(i) < 0; });
    if (!left.length) { used.length = 0; left = list.map(function (x, i) { return i; }); }
    var n = left[Math.floor(Math.random() * left.length)]; used.push(n);
    var it = list[n], o = { k: k, seq: Date.now(), secs: g.secs };
    if (k === "taboo") { var p = it.split(":"); o.word = p[0]; o.ban = p[1].split(","); }
    else if (k === "fix") { var f = it.split("="); o.text = f[0]; o.answer = f[1]; }
    else if (k === "group") { o.ar = it[0]; o.items = it[1].split(" · "); }
    else o.text = it;
    if (k === "story") o.dice = DICE.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 3);
    return o;
  }

  function gameHtml(S, esc) {
    var G = S.game, g = GAMES[G.k], nm = function (id) { return esc((S.names || {})[id] || ""); };
    var h = '<div style="color:#D4AF37;font-weight:900;font-size:1.3rem">' + g.i + " " + g.n + "</div>";
    if (G.k === "taboo") h += G.reveal ? '<h2 class="sl-en sl-big">' + esc(G.word) + "</h2>" : '<h2 class="sl-big">❓ ❓ ❓</h2><div>' + (S.speaker ? "🎙 " + nm(S.speaker) + " يشرح… خمّنوا الكلمة" : "اختر المتكلم من «مين يتكلم»") + "</div>";
    else if (G.k === "group") h += "<div>" + esc(G.ar) + '</div><div class="sl-tiles">' + G.items.map(function (x, i) { return '<span class="sl-tile" style="animation-delay:' + i * 0.08 + 's">' + esc(x) + "</span>"; }).join("") + "</div>";
    else if (G.k === "story") h += '<div style="font-size:4rem;letter-spacing:14px">' + G.dice.join("") + '</div><h2 class="sl-en">' + esc(G.text) + "</h2>";
    else if (G.k === "debate") {
      h += '<h2 class="sl-en sl-big">' + esc(G.text) + "</h2>";
      var d = S.duo && S.duo.ids;
      h += '<div class="sl-cards"><div class="sl-card">👍 FOR<br>' + (d ? nm(d[0]) : "الأول") + '<br><small>I believe this because …</small></div><div class="sl-card">👎 AGAINST<br>' + (d ? nm(d[1]) : "الثاني") + "<br><small>I see your point, but …</small></div></div>";
    } else if (G.k === "hot") h += '<h2 class="sl-en sl-big">' + esc(G.text) + "</h2><div>🎙 " + (S.speaker ? nm(S.speaker) : "…") + ' على الكرسي</div><div class="sl-en" style="opacity:.85">Who … ? · Why did you … ? · What happened when … ? · How did you feel … ?</div>';
    else if (G.k === "truths") h += '<h2 class="sl-en sl-big">' + esc(G.text) + '</h2><div class="sl-tiles"><span class="sl-tile">1</span><span class="sl-tile">2</span><span class="sl-tile">3</span></div><div>ثلاث جمل، واحدة منها كذب</div>';
    else h += '<h2 class="sl-en sl-big">' + esc(G.text) + "</h2>" + (G.reveal ? '<h2 class="sl-en sl-big" style="color:#7CFC9A">✔ ' + esc(G.answer) + "</h2>" : "");
    if (G.ends) h += '<div class="sl-count sl-en" data-ends="' + G.ends + '"></div>';
    return h;
  }

  function flowHtml(S, esc) {
    var F = S.flow, s = F.steps[F.n], ids = F.ids, nm = function (i) { return esc((S.names || {})[ids[i]] || ""); };
    var ar = esc(s.ar).replace(/\{me\}/g, "<b>" + nm(s.who) + "</b>").replace(/\{you\}/g, "<b>" + nm(1 - s.who) + "</b>");
    var nx = F.steps[F.n + 1];
    return '<div class="sl-prog"><span style="width:' + Math.round((F.n + 1) / F.steps.length * 100) + '%"></span></div><div style="opacity:.8;font-size:.95rem">' + esc(s.part) + " · خطوة " + (F.n + 1) + " من " + F.steps.length + "</div>" +
      '<div class="sl-say">🎙 ' + ar + '</div><h2 class="sl-en">' + esc(s.en) + "</h2>" +
      (s.tips && s.tips.length ? '<div class="sl-tiles">' + s.tips.slice(0, 5).map(function (t) { return '<span class="sl-tile g">' + esc(t) + "</span>"; }).join("") + "</div>" : "") +
      (nx ? '<div style="opacity:.65;font-size:.9rem">التالي: ' + nm(nx.who) + "</div>" : '<div style="opacity:.8">🏁 آخر خطوة</div>');
  }

  function board(S, esc) {
    var p = S.pts || {}, ids = Object.keys(p).filter(function (i) { return p[i] > 0; }).sort(function (a, b) { return p[b] - p[a]; }).slice(0, 5);
    if (!ids.length) return "";
    return '<div class="sl-tiles">' + ids.map(function (id, i) { return '<span class="sl-tile' + (i ? "" : " g") + '">' + (["🥇", "🥈", "🥉"][i] || "⭐") + " " + esc((S.names || {})[id] || "") + " · " + p[id] + "</span>"; }).join("") + "</div>";
  }

  function report(name, level, topic, e, pts, used) {
    var lines = ["تقرير محادثة — KIMZA Academy", "الطالب: " + name + " · المستوى: " + level, "الموضوع: " + topic, ""];
    CRIT.forEach(function (c) { if (e[c[0]]) lines.push(c[1] + ": " + "⭐".repeat(e[c[0]]) + " (" + GRADE[e[c[0]]] + ")"); });
    if (pts) lines.push("نقاط اليوم: " + pts);
    if (used && used.length) lines.push("من تعابير الحصة: " + used.slice(0, 6).join("، "));
    if (e.note) lines.push("", "ملاحظة المعلم: " + e.note);
    return lines.join("\n");
  }

  var css = [
    ".sl-big{font-size:clamp(1.5rem,3.8vw,2.8rem)!important}",
    ".sl-say{font-size:clamp(1.25rem,2.8vw,2.1rem);background:#D4AF37;color:#0B1F44;border-radius:18px;padding:8px 22px;font-weight:700;animation:slDrop .4s both}",
    "body.sl-full .sl-say{font-size:clamp(1.6rem,3.6vw,3rem)}",
    ".sl-prog{width:min(520px,90%);height:8px;background:#ffffff22;border-radius:9px;overflow:hidden;flex:none}.sl-prog span{display:block;height:100%;background:#D4AF37;transition:width .4s}",
    ".sl-count{font-size:3.4rem;font-weight:900;color:#ffd54f}",
    ".sl-tabs{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px}.sl-tabs button{flex:1;min-width:110px;border:2px solid var(--line,#ccc);background:transparent;color:inherit;border-radius:12px;padding:5px;font:800 .85rem inherit;cursor:pointer}.sl-tabs button.on{background:#0B1F44;color:#D4AF37;border-color:#D4AF37}",
    ".sl-pane{border:2px solid #D4AF37;border-radius:14px;padding:8px;margin-bottom:6px}.sl-pane[hidden]{display:none}",
    ".sl-games{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:6px}.sl-games button{border:2px solid var(--line,#ccc);background:transparent;color:inherit;border-radius:12px;padding:6px 4px;font:700 .82rem inherit;cursor:pointer}.sl-games button b{display:block;font-size:1.35rem}.sl-games button.on{background:#0B1F44;border-color:#D4AF37;color:#D4AF37}",
    ".sl-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px}.sl-row .btn{padding:4px 10px;font-size:.82rem;min-height:0}",
    ".sl-secret{background:#c62828;color:#fff;border-radius:12px;padding:8px 14px;font-weight:800;direction:ltr;text-align:center}",
    ".sl-topics{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;margin:10px 0}",
    ".sl-topic{border:2px solid var(--line,#ccc);border-radius:18px;padding:12px;text-align:center;cursor:pointer;background:var(--surface,transparent);color:inherit;font:inherit;transition:transform .15s,border-color .15s;position:relative}",
    ".sl-topic:hover{transform:translateY(-3px)}.sl-topic.on{border-color:#D4AF37;box-shadow:0 0 0 3px #D4AF3755}.sl-topic i{font-style:normal;font-size:2.4rem;display:block}.sl-topic small{display:block;opacity:.75;direction:ltr;margin-top:4px;line-height:1.35}.sl-topic em{position:absolute;top:6px;inset-inline-start:8px;font-style:normal;font-size:.72rem;color:#2e7d32}",
    ".sl-pills{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.sl-pill{border:2px solid var(--line,#ccc);background:transparent;color:inherit;border-radius:30px;padding:5px 14px;font:700 .9rem inherit;cursor:pointer}.sl-pill.on{background:#0B1F44;border-color:#D4AF37;color:#D4AF37}",
    ".sl-go{position:sticky;bottom:0;background:var(--bg,#fff);padding:10px 0;display:flex;gap:10px;flex-wrap:wrap;align-items:center;z-index:20}",
    ".sl-crit{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:4px 0}.sl-crit span{min-width:70px;font-weight:700}.sl-crit button{border:1px solid var(--line,#ccc);background:transparent;color:inherit;border-radius:10px;padding:2px 9px;cursor:pointer}.sl-crit button.on{background:#D4AF37;color:#0B1F44;border-color:#D4AF37}",
    ".sl-mine{display:grid;gap:10px;margin-top:10px}.sl-now{background:#D4AF37;color:#0B1F44;border-radius:18px;padding:16px;text-align:center;font-size:1.3rem;font-weight:800;animation:slSlam .4s both}",
    ".sl-word{border:2px solid var(--line,#ccc);background:transparent;color:inherit;border-radius:14px;padding:6px 12px;margin:3px;font:700 1rem inherit;cursor:pointer;direction:ltr}.sl-word small{display:block;font-weight:400;opacity:.75;direction:rtl}",
    ".sl-hand{display:flex;gap:8px;flex-wrap:wrap}.sl-hand button{flex:1;min-width:140px}"
  ].join("");

  return { PLANS: PLANS, CRIT: CRIT, GRADE: GRADE, GAMES: GAMES, BAND: BAND, flow: flow, deal: deal, gameHtml: gameHtml, flowHtml: flowHtml, board: board, report: report, css: css };
})();
