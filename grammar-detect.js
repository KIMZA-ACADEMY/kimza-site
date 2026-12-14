/* Rule-based grammar finder: reports only structures that really appear in the selected text, with the exact words. */
(function () {
  "use strict";
  var set = function (s) { var o = Object.create(null); s.split(" ").forEach(function (w) { o[w] = 1; }); return o; };
  var BASE = set("accept add agree allow answer appear arrive ask bake bark be beat become begin believe belong borrow break bring brush build burn buy call carry catch celebrate change chase check choose clean climb close collect come compare complain cook copy cost cough count cover cross cry cut dance decide deliver describe destroy die discover discuss do draw dream dress drink drive drop dry earn eat end enjoy enter escape explain fail fall fear feed feel fight fill find finish fit fix fly fold follow forget forgive form freeze get give go greet grow guess happen hate have hear help hide hit hold hope hug hunt hurry hurt imagine improve include invite join joke jump keep kick kill kiss knock know laugh lay lead learn leave lend let lie lift light like listen live lock look lose love make manage mark marry matter mean meet mention mind miss mix move need notice obey offer open order own pack paint park pass pay phone pick place plan plant play point pour practise practice pray prefer prepare press pretend prevent produce promise protect pull punish push put rain reach read realise realize receive record refuse remember remind remove rent repair repeat reply report rest return ride ring rise roll rub run rush sail save say see seem sell send set shake share shine shoot shop shout show shut sing sink sit sleep slip smell smile smoke snow sound speak spell spend spill stand start stay steal step stick stop study succeed suggest suit supply support suppose surprise swim swing take talk taste teach tear tell thank think throw tie touch train travel treat try turn type understand use visit wait wake walk want warm warn wash waste watch water wave wear weigh welcome win wish wonder work worry wrap write");
  var IRR_PAST = {}, IRR_PP = {};
  ("arise:arose:arisen be:was:been be:were:been beat:beat:beaten become:became:become begin:began:begun bend:bent:bent bite:bit:bitten blow:blew:blown break:broke:broken bring:brought:brought build:built:built buy:bought:bought catch:caught:caught choose:chose:chosen come:came:come cost:cost:cost cut:cut:cut dig:dug:dug do:did:done draw:drew:drawn drink:drank:drunk drive:drove:driven eat:ate:eaten fall:fell:fallen feed:fed:fed feel:felt:felt fight:fought:fought find:found:found fly:flew:flown forget:forgot:forgotten forgive:forgave:forgiven freeze:froze:frozen get:got:got give:gave:given go:went:gone grow:grew:grown have:had:had hear:heard:heard hide:hid:hidden hit:hit:hit hold:held:held hurt:hurt:hurt keep:kept:kept know:knew:known lay:laid:laid lead:led:led leave:left:left lend:lent:lent let:let:let lie:lay:lain light:lit:lit lose:lost:lost make:made:made mean:meant:meant meet:met:met pay:paid:paid put:put:put read:read:read ride:rode:ridden ring:rang:rung rise:rose:risen run:ran:run say:said:said see:saw:seen sell:sold:sold send:sent:sent set:set:set shake:shook:shaken shine:shone:shone shoot:shot:shot show:showed:shown shut:shut:shut sing:sang:sung sink:sank:sunk sit:sat:sat sleep:slept:slept speak:spoke:spoken spend:spent:spent stand:stood:stood steal:stole:stolen stick:stuck:stuck swim:swam:swum swing:swung:swung take:took:taken teach:taught:taught tear:tore:torn tell:told:told think:thought:thought throw:threw:thrown understand:understood:understood wake:woke:woken wear:wore:worn win:won:won write:wrote:written").split(" ").forEach(function (t) { var p = t.split(":"); IRR_PAST[p[1]] = p[0]; IRR_PP[p[2]] = p[0]; });
  var SUBJ = set("i you we they he she it who"), THIRD = set("he she it who"), MODAL = set("can could may might must should would will shall"), BE = set("am is are was were be been being"), DET = set("a an the this that these those my your his her its our their some any no every each"), PREP = set("in on at to from of for with about under over between among behind near by into onto through during without against across around along inside outside beside below above after before since until upon within toward towards off up down past like"), CONJ = set("and but or so because although though however while when if unless until since before after whereas as therefore moreover then yet"), FREQ = set("always usually often sometimes never rarely seldom already just still yet ever soon now then today too very also only"), NOTLY = set("family only early friendly lovely lonely ugly silly holy reply apply supply fly july italy belly jelly ally rely daily"), ADJED = set("tired interested bored excited worried married scared pleased surprised closed finished born called supposed used");

  function toks(sent) {
    var s = sent.replace(/[’‘]/g, "'").replace(/\b(can)'t\b/gi, "$1 not").replace(/\bwon't\b/gi, "will not").replace(/(\w)n't\b/gi, "$1 not").replace(/(\w)'re\b/gi, "$1 are").replace(/(\w)'m\b/gi, "$1 am").replace(/(\w)'ve\b/gi, "$1 have").replace(/(\w)'ll\b/gi, "$1 will");
    s = s.replace(/\b(it|he|she|that|there|what|where|who)'s\b/gi, "$1 is");
    var out = [], m, re = /[A-Za-z]+(?:'[A-Za-z]+)?|[,;:()"—-]/g;
    while ((m = re.exec(s))) out.push({ w: m[0], l: m[0].toLowerCase(), p: !/[A-Za-z]/.test(m[0]) });
    return out;
  }
  function baseOfS(w) { var c = [w.replace(/ies$/, "y"), w.replace(/es$/, ""), w.replace(/s$/, "")]; if (w === "has") return "have"; if (w === "does") return "do"; if (w === "goes") return "go"; if (!/s$/.test(w)) return null; for (var i = 0; i < 3; i++) if (c[i] !== w && BASE[c[i]]) return c[i]; return null; }
  function stemOk(s) { return BASE[s] || BASE[s + "e"] || (/(.)\1$/.test(s) && BASE[s.slice(0, -1)]); }
  function isEd(w) { if (!/ed$/.test(w) || w.length < 4) return false; var s = w.slice(0, -2); return !!(stemOk(s) || BASE[w.slice(0, -1)] || (/i$/.test(s) && BASE[s.slice(0, -1) + "y"])); }
  function isIng(w) { if (!/ing$/.test(w) || w.length < 5) return false; var s = w.slice(0, -3); return !!(stemOk(s) || BASE[s.replace(/y$/, "ie")]); }
  function isPP(w) { return !!IRR_PP[w] || isEd(w); }
  function isAdv(w) { return !!FREQ[w] || w === "not" || (/ly$/.test(w) && w.length > 4 && !NOTLY[w]); }

  var R = {
    psimple: [1, "المضارع البسيط", "Present Simple", "المثبت: Subject + verb(s) · النفي: do/does not + verb · السؤال: Do/Does + subject + verb?", "للعادات والحقائق والأشياء المتكررة أو الثابتة.", [["She works in a bank.", "هي تعمل في بنك."], ["Do you like tea?", "هل تحب الشاي؟"]]],
    pbe: [1, "فعل الكينونة في المضارع", "Present Simple of BE", "Subject + am / is / are + اسم أو صفة أو مكان", "لوصف حالة أو هوية أو مكان الآن.", [["He is a doctor.", "هو طبيب."], ["We are at home.", "نحن في البيت."]]],
    past: [1, "الماضي البسيط", "Past Simple", "المثبت: Subject + verb-ed (أو الشكل الشاذ) · النفي: did not + verb · السؤال: Did + subject + verb?", "لحدث بدأ وانتهى في الماضي.", [["I visited Cairo last year.", "زرت القاهرة العام الماضي."], ["She went home.", "ذهبت إلى البيت."]]],
    wasbe: [1, "فعل الكينونة في الماضي", "Past of BE", "Subject + was / were + ...", "لوصف حالة أو مكان في الماضي.", [["It was cold.", "كان الجو بارداً."], ["They were happy.", "كانوا سعداء."]]],
    pcont: [1, "المضارع المستمر", "Present Continuous", "Subject + am / is / are + verb-ing", "لشيء يحدث الآن أو ترتيب قريب.", [["I am reading.", "أنا أقرأ الآن."], ["They are playing.", "هم يلعبون."]]],
    pastcont: [1, "الماضي المستمر", "Past Continuous", "Subject + was / were + verb-ing", "لحدث كان مستمراً في وقت ماضٍ.", [["I was sleeping at ten.", "كنت نائماً عند العاشرة."]]],
    perfect: [1, "المضارع التام", "Present Perfect", "Subject + have / has + past participle", "لحدث ماضٍ له أثر الآن أو وقته غير محدد.", [["I have finished.", "لقد انتهيت."], ["She has been to Paris.", "سبق أن زارت باريس."]]],
    pastperf: [1, "الماضي التام", "Past Perfect", "Subject + had + past participle", "لحدث وقع قبل حدث آخر في الماضي.", [["The train had left when we arrived.", "كان القطار قد غادر حين وصلنا."]]],
    going: [1, "المستقبل بـ going to", "Future with going to", "Subject + am / is / are + going to + verb", "لنية أو خطة مقررة أو توقع واضح.", [["I am going to study.", "سأذاكر."]]],
    will: [1, "المستقبل بـ will", "Future with will", "Subject + will + verb", "لقرار فوري أو وعد أو توقع.", [["I will help you.", "سأساعدك."]]],
    modal: [1, "الأفعال الناقصة", "Modal Verbs", "Subject + modal + verb (بصيغته الأصلية بلا to)", "للقدرة (can) والنصيحة (should) والإلزام (must) والاحتمال (may/might) والطلب المهذب (could/would).", [["You should rest.", "ينبغي أن ترتاح."], ["Can you swim?", "هل تستطيع السباحة؟"]]],
    passive: [1, "المبني للمجهول", "Passive Voice", "Object + be + past participle (+ by ...)", "حين يهمنا ما وقع أكثر من فاعله.", [["The house was built in 1990.", "بُني البيت عام 1990."]]],
    cond: [1, "الجملة الشرطية", "Conditional", "If + condition, result", "لربط شرط بنتيجته.", [["If it rains, we will stay.", "إن أمطرت سنبقى."]]],
    rel: [1, "جملة الصلة", "Relative Clause", "noun + who / which / that / where / whose + ...", "لإضافة معلومة عن اسم دون بدء جملة جديدة.", [["The man who called is my uncle.", "الرجل الذي اتصل عمي."]]],
    there: [1, "There is / There are", "There is / are", "There + is / are / was / were + noun", "لقول إن شيئاً موجود.", [["There is a book on the table.", "يوجد كتاب على الطاولة."]]],
    quest: [1, "تركيب السؤال", "Question Form", "(Wh-) + helping verb + subject + verb?", "لطلب معلومة أو تأكيد.", [["Where do you live?", "أين تسكن؟"]]],
    infin: [0, "المصدر مع to", "To-infinitive", "to + verb", "بعد أفعال مثل want / need أو لبيان الغرض.", [["I want to learn.", "أريد أن أتعلم."]]],
    compar: [0, "المقارنة والتفضيل", "Comparative / Superlative", "adj-er / more + adj + than · the adj-est / the most + adj", "لمقارنة شيئين أو تفضيل واحد على الجميع.", [["She is taller than me.", "هي أطول مني."], ["It is the best day.", "إنه أفضل يوم."]]],
    prep: [0, "حروف الجر", "Prepositions", "preposition + noun / pronoun", "لبيان المكان أو الزمان أو الاتجاه أو العلاقة.", [["on the table · at night", "على الطاولة · في الليل"]]],
    conj: [0, "أدوات الربط", "Connecting Words", "clause + connector + clause", "لربط الأفكار: and للإضافة، but للتضاد، because للسبب، so للنتيجة.", [["I stayed because it rained.", "بقيت لأن السماء أمطرت."]]],
    pron: [0, "الضمائر", "Pronouns", "يحل الضمير محل الاسم: فاعل (he) · مفعول (him) · ملكية (his)", "لتجنب تكرار الاسم.", [["Ali has a car. He loves it.", "عند علي سيارة. هو يحبها."]]],
    adv: [0, "الظروف", "Adverbs", "تصف الفعل أو الصفة: كيف؟ متى؟ كم مرة؟", "ظروف التكرار تأتي قبل الفعل الأساسي وبعد be.", [["He always speaks slowly.", "هو يتكلم دائماً ببطء."]]],
    art: [0, "أدوات التعريف والتنكير", "Articles", "a / an + مفرد غير محدد · the + محدد", "a/an لأول ذكر، و the لشيء معروف.", [["I saw a dog. The dog was big.", "رأيت كلباً. كان الكلب كبيراً."]]]
  };
  var PNAME = { subj: "ضمير فاعل", obj: "ضمير مفعول", poss: "ضمير ملكية", refl: "ضمير منعكس", dem: "اسم إشارة" };
  var PRON = { i: "subj", he: "subj", she: "subj", we: "subj", they: "subj", you: "subj", it: "subj", me: "obj", him: "obj", us: "obj", them: "obj", my: "poss", your: "poss", his: "poss", its: "poss", our: "poss", their: "poss", mine: "poss", yours: "poss", hers: "poss", ours: "poss", theirs: "poss", myself: "refl", yourself: "refl", himself: "refl", herself: "refl", itself: "refl", ourselves: "refl", themselves: "refl", this: "dem", these: "dem", those: "dem" };

  function analyse(text) {
    var found = {}, order = [];
    function add(k, words, why, unsure) {
      var f = found[k]; if (!f) { f = found[k] = { key: k, primary: !!R[k][0], ar: R[k][1], en: R[k][2], form: R[k][3], when: R[k][4], ex: R[k][5], words: [], why: [], unsure: false }; order.push(k); }
      if (f.words.indexOf(words) < 0) { f.words.push(words); if (why && f.why.length < 4) f.why.push(why); }
      if (unsure) f.unsure = true;
    }
    String(text || "").split(/(?<=[.!?])\s+/).forEach(function (sent) {
      var t = toks(sent); if (!t.length) return;
      function w(i) { return t[i] && !t[i].p ? t[i].l : ""; }
      function span(a, b) { return t.slice(a, b + 1).map(function (x) { return x.w; }).join(" "); }
      function after(i) { var j = i + 1; while (isAdv(w(j))) j++; return j; }
      var used = {};
      var first = w(0), isQ = /\?\s*["']?\s*$/.test(sent);
      if (isQ) add("quest", span(0, Math.min(2, t.length - 1)), "تبدأ الجملة بـ «" + span(0, 0) + "» وتنتهي بعلامة سؤال.");
      for (var i = 0; i < t.length; i++) {
        var x = w(i); if (!x) continue;
        var j = after(i), y = w(j);
        if (x === "there" && /^(is|are|was|were)$/.test(w(i + 1))) { add("there", span(i, i + 1), "تقول إن شيئاً موجود."); used[i + 1] = 1; }
        if (/^(am|is|are|was|were)$/.test(x) && !used[i]) {
          var past = x === "was" || x === "were";
          if (!y && isQ) { j = i + 2; y = w(j); }
          if (y === "going" && w(j + 1) === "to" && BASE[w(j + 2)]) { add("going", span(i, j + 2), "«" + span(i, j + 2) + "» تعبّر عن خطة أو توقع."); used[j] = used[j + 1] = used[j + 2] = 1; }
          else if (isIng(y)) { add(past ? "pastcont" : "pcont", span(i, j), "«" + span(i, j) + "»: فعل الكينونة + فعل منتهٍ بـ ing يدل على استمرار الحدث" + (past ? " في الماضي." : " الآن.")); used[j] = 1; }
          else if (isPP(y)) { var adj = !!ADJED[y] && w(j + 1) !== "by"; add("passive", span(i, j), adj ? "قد تكون «" + y + "» صفةً تصف الحالة لا مبنياً للمجهول." : "«" + span(i, j) + "»: فعل الكينونة + اسم المفعول، فالفاعل الحقيقي غير مذكور أو يأتي بعد by.", adj); used[j] = 1; }
          else add(past ? "wasbe" : "pbe", span(i, i), "«" + t[i].w + "» هنا هي الفعل الأساسي في الجملة.");
          continue;
        }
        if (/^(have|has|had)$/.test(x) && !used[i] && isPP(y)) { add(x === "had" ? "pastperf" : "perfect", span(i, j), "«" + span(i, j) + "»: " + x + " + اسم المفعول."); used[j] = 1; continue; }
        if (MODAL[x] && !used[i]) {
          var k = j; if (SUBJ[y] || DET[y]) k = after(j);
          var v = BASE[w(k)] ? k : -1;
          add(x === "will" || x === "shall" ? "will" : "modal", v >= 0 ? span(i, v) : t[i].w, "«" + t[i].w + "» " + ({ can: "تدل على القدرة أو الإذن", could: "تدل على قدرة في الماضي أو طلب مهذب", may: "تدل على الاحتمال أو الإذن", might: "تدل على احتمال ضعيف", must: "تدل على الإلزام أو اليقين", should: "تقدّم نصيحة", would: "للطلب المهذب أو موقف مفترض", will: "تنقل الفعل إلى المستقبل", shall: "للاقتراح أو المستقبل" })[x] + (v >= 0 ? "، ويأتي الفعل بعدها «" + t[v].w + "» بصيغته الأصلية." : "."), x === "may" && /^[A-Z]/.test(t[i].w) && i > 0);
          if (v >= 0) used[v] = 1; continue;
        }
        if (/^(do|does|did)$/.test(x) && !used[i]) {
          var k2 = j; if (!BASE[w(k2)]) k2 = after(j); if (!BASE[w(k2)]) k2 = after(k2);
          if (BASE[w(k2)] && (w(i + 1) === "not" || isQ)) { add(x === "did" ? "past" : "psimple", span(i, k2), "«" + t[i].w + "» فعل مساعد " + (isQ ? "لتكوين السؤال" : "لتكوين النفي") + "، والفعل بعده بصيغته الأصلية."); used[k2] = 1; continue; }
        }
        if (used[i] || used["v" + i]) continue;
        var p = i - 1; while (p >= 0 && isAdv(w(p))) p--;
        var prev = w(p);
        if (x === "to" && BASE[y] && j === i + 1) { add("infin", span(i, j), "«" + span(i, j) + "»: المصدر بعد to."); used[j] = 1; continue; }
        if (IRR_PAST[x] && (SUBJ[prev] || (prev && !DET[prev] && !MODAL[prev] && !PREP[prev] && !BE[prev] && x !== IRR_PAST[x]))) { var amb = IRR_PAST[x] === x; add("past", t[i].w, "«" + t[i].w + "» الشكل الماضي من الفعل " + IRR_PAST[x] + (amb ? " (وشكله مثل المضارع، فالسياق يحدد الزمن)." : "."), amb || !SUBJ[prev]); continue; }
        if (isEd(x) && !BASE[x] && (SUBJ[prev] || (prev && !DET[prev] && !BE[prev] && !PREP[prev] && !/^(have|has|had)$/.test(prev)))) { add("past", t[i].w, "«" + t[i].w + "» فعل منتهٍ بـ ed يدل على حدث مضى.", !SUBJ[prev]); continue; }
        if (BASE[x] && x !== "be" && /^(i|you|we|they)$/.test(prev) && !IRR_PAST[x]) { add("psimple", span(p, i), "الفاعل «" + t[p].w + "» مع الفعل «" + t[i].w + "» بصيغته الأصلية."); continue; }
        if (baseOfS(x) && !DET[prev] && !PREP[prev] && prev && !MODAL[prev]) { if (THIRD[prev]) add("psimple", span(p, i), "أضيفت s إلى «" + t[i].w + "» لأن الفاعل «" + t[p].w + "» مفرد غائب."); else if (DET[w(p - 1)]) add("psimple", span(p, i), "«" + t[i].w + "» فعل بعد فاعل مفرد «" + t[p].w + "».", true); }
      }
      for (i = 0; i < t.length; i++) {
        x = w(i); if (!x) continue; var nx = w(i + 1);
        if (PREP[x] && !(x === "to" && BASE[nx]) && !(/^(after|before|since|until|like)$/.test(x) && (SUBJ[nx] || x === "like" && SUBJ[w(i - 1)]))) { var obj = t[i + 1] && !t[i + 1].p ? span(i, i + (DET[nx] && t[i + 2] && !t[i + 2].p ? 2 : 1)) : t[i].w; add("prep", obj, "«" + t[i].w + "» تربط ما بعدها ببقية الجملة: «" + obj + "»."); }
        if (CONJ[x] && !(/^(after|before|since|until)$/.test(x) && !SUBJ[nx])) add("conj", t[i].w, "«" + t[i].w + "» " + ({ and: "تضيف فكرة", but: "تُظهر تضاداً", or: "تعطي خياراً", so: "تبيّن النتيجة", because: "تبيّن السبب", although: "تُظهر تناقضاً", though: "تُظهر تناقضاً", however: "تُظهر تضاداً", when: "تحدد الوقت", while: "تربط حدثين متزامنين", if: "تضع شرطاً", unless: "تعني «إلا إذا»" }[x] || "تربط جزأين من الكلام") + ".", x === "so" && !(i === 0 || t[i - 1].p));
        if (PRON[x]) add("pron", t[i].w, "«" + t[i].w + "»: " + PNAME[PRON[x]] + ".", x === "that");
        if (x === "her") add("pron", t[i].w, "«" + t[i].w + "»: " + (nx && !PREP[nx] && !CONJ[nx] ? "على الأرجح ضمير ملكية قبل اسم." : "على الأرجح ضمير مفعول."), true);
        if (x === "a" || x === "an" || x === "the") add("art", span(i, Math.min(t.length - 1, i + 1)), "«" + t[i].w + "» قبل «" + (t[i + 1] ? t[i + 1].w : "") + "»: " + (x === "the" ? "شيء محدد معروف." : "شيء مفرد غير محدد."));
        if (isAdv(x) && x !== "not" && x !== "then" && x !== "yet") add("adv", t[i].w, "«" + t[i].w + "» " + (/^(always|usually|often|sometimes|never|rarely|seldom)$/.test(x) ? "تبيّن كم مرة يحدث الشيء." : /ly$/.test(x) ? "تصف طريقة أو درجة." : "تحدد الوقت أو الدرجة."));
        if (/^(who|which|whose|where|that)$/.test(x) && i > 0 && w(i - 1) && !PREP[w(i - 1)] && !/^(know|knew|think|thought|say|said|ask|asked|wonder|see|saw|hope|believe|so)$/.test(w(i - 1)) && !(x === "that" && (!nx || DET[nx]))) { if (w(i - 1) && !BASE[w(i - 1)]) add("rel", span(i - 1, Math.min(t.length - 1, i + 2)), "«" + t[i].w + "» تعود على «" + t[i - 1].w + "» وتضيف معلومة عنه.", x === "that" || x === "where"); }
        if (x === "than" && i > 0) add("compar", span(Math.max(0, i - 2), i), "وجود than يدل على مقارنة.");
        else if ((x === "most" && w(i - 1) === "the" && nx) || (x === "best" || x === "worst") && w(i - 1) === "the") add("compar", span(i - 1, x === "most" ? i + 1 : i), "صيغة تفضيل على الجميع.");
        if (x === "if") add("cond", t.map(function (z) { return z.w; }).slice(i, i + 6).join(" "), "if تضع شرطاً، وبقية الجملة نتيجته.", i > 0 && /^(know|ask|see|wonder)/.test(w(i - 1)));
      }
    });
    return order.map(function (k) { return found[k]; }).sort(function (a, b) { return (b.primary - a.primary); });
  }
  var cache = {};
  var api = { analyse: function (t) { return cache[t] || (cache[t] = analyse(t)); } };
  if (typeof window !== "undefined") window.KZ_DETECT = api; else module.exports = api;
})();
