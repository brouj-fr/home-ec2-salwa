
  (function () {
    var siteShell = document.getElementById("siteShell");
    var simMount = document.getElementById("simMount");
    var mainNav = document.getElementById("mainNav");
    var grid = document.getElementById("recipeGrid");
    var searchInput = document.getElementById("searchInput");
    var filterPills = document.getElementById("filterPills");

    var recipes = (window.KitchenSim && window.KitchenSim.recipes) || [];
    var activeCat = "all";

    function recipeById(id) {
      for (var i = 0; i < recipes.length; i++) if (recipes[i].id === id) return recipes[i];
      return null;
    }
    function recipesOnPage(p) {
      return recipes.filter(function (r) { return r.page === p; });
    }

    var UNITS = [
      {
        id: "u1", title: "الوحدة الأولى: أسس التغذية وسلامة الغذاء", pages: "ص 1 – 32", start: 1, end: 32,
        lessons: [
          {
            id: "l1", title: "العناصر الغذائية وأهميتها للجسم", start: 1, end: 14,
            objectives: ["التعرّف على العناصر الغذائية الستة الأساسية ووظيفة كل منها.", "التمييز بين مصادر الطاقة (الكربوهيدرات والدهون) وعناصر البناء (البروتينات).", "إدراك دور الفيتامينات والأملاح المعدنية والماء في الوقاية والحيوية."],
            summary: "يحتاج جسم الإنسان إلى غذاء متكامل يحتوي على الكربوهيدرات والدهون لإمداده بالطاقة، والبروتينات لبناء الأنسجة وتجديدها، والفيتامينات والأملاح المعدنية لتنظيم العمليات الحيوية والوقاية من الأمراض، إضافة إلى الماء الذي يشكّل الوسط الحيوي لجميع التفاعلات.",
            points: ["الكربوهيدرات: مصدر الطاقة السريع (الخبز، الأرز، الشوفان، المعكرونة).", "البروتينات: لبناء العضلات والأنسجة (اللحوم، الدواجن، البيض، البقوليات).", "الفيتامينات والمعادن: في الخضر والفواكه الطازجة والحليب.", "الماء: ضروري للهضم وتنظيم حرارة الجسم (6–8 أكواب يومياً)."],
            safety: "التنويع بين المجموعات الغذائية يحمي من سوء التغذية وفقر الدم ونقص الفيتامينات.",
            recipes: []
          },
          {
            id: "l2", title: "الهرم الغذائي وتخطيط الوجبات المتوازنة", start: 15, end: 22,
            objectives: ["قراءة أقسام الهرم الغذائي والحصص اليومية الموصى بها.", "تخطيط وجبة إفطار وغداء وعشاء متوازنة ومناسبة لمرحلة المراهقة."],
            summary: "يركّز تخطيط الوجبات المتوازنة على مراعاة العمر والنشاط البدني وتنوّع الألوان والنكهات والقوام، مع الإكثار من الحبوب الكاملة والخضروات والفواكه والاعتدال في الدهون والسكريات.",
            points: ["قاعدة التوازن: وجود مصدر نشويات + بروتين + خضار أو فاكهة في كل وجبة.", "وجبة الإفطار ترفع التركيز والنشاط الدراسي وتمنع الخمول.", "توزيع الوجبات إلى 3 وجبات رئيسية ووجبتين خفيفتين صحيتين."],
            safety: "تجنّب الوجبات السريعة عالية الصوديوم والدهون المشبعة، والاعتماد على الطبخ المنزلي النظيف.",
            recipes: []
          },
          {
            id: "l3", title: "قواعد السلامة والنظافة في المطبخ وحفظ الأغذية", start: 23, end: 32,
            objectives: ["تطبيق قواعد النظافة الشخصية ونظافة الأدوات قبل وأثناء الطهي.", "منع التلوث الخلطي بين اللحوم النيئة والخضروات الطازجة.", "الالتزام بدرجات الحرارة الآمنة للطهي والتبريد."],
            summary: "سلامة الغذاء تبدأ بغسل اليدين جيداً بالماء والصابون لمدة 20 ثانية، واستخدام ألواح تقطيع منفصلة للحوم النيئة والخضروات، وحفظ الأطعمة سريعة التلف في الثلاجة على درجة أقل من 4° مئوية.",
            points: ["غسل اليدين وربط الشعر وارتداء المريول النظيف قبل دخول المطبخ.", "فصل أدوات اللحوم والدواجن النيئة عن السلطات والخبز.", "عدم ترك الأطعمة المطبوخة في درجة حرارة الغرفة لأكثر من ساعتين.", "التحقق من تاريخ الصلاحية وسلامة العبوات قبل الاستخدام."],
            safety: "التلوث الخلطي هو السبب الأكثر شيوعاً للتسمم الغذائي المنزلي؛ احرص دائماً على التعقيم والفصل.",
            recipes: []
          }
        ]
      },
      {
        id: "u2", title: "الوحدة الثانية: الخضر والفواكه والسلطات والعصائر", pages: "ص 33 – 60", start: 33, end: 60,
        lessons: [
          {
            id: "l4", title: "القيمة الغذائية للخضر والفواكه وغسلها وتقطيعها", start: 33, end: 55,
            objectives: ["بيان أهمية غسل الخضر والفواكه قبل التقطيع للحفاظ على الفيتامينات الذائبة في الماء.", "اختيار الخضروات والفواكه الطازجة ذات اللون الزاهي والقوام المتماسك."],
            summary: "تُعدّ الخضر والفواكه المصدر الأول لفيتامين C وفيتامين A والألياف ومضادات الأكسدة. ويجب غسلها جيداً تحت الماء الجاري قبل تقطيعها حتى لا تُفقد الفيتامينات القابلة للذوبان في الماء.",
            points: ["تُغسل الثمار كاملة أولاً ثم تُصفّى وتُقطّع مباشرة قبل التقديم.", "إضافة عصير الليمون يمنع اسمرار التفاح والموز (الأكسدة).", "تقليل التقليب يحافظ على شكل القطع وقيمتها الغذائية."],
            safety: "لا تنقع الخضار المقطّعة في الماء لفترة طويلة حتى لا تتسرّب الفيتامينات والأملاح.",
            recipes: []
          },
          {
            id: "l5", title: "تطبيقات السلطات الطازجة وتتبيلاتها", start: 56, end: 57,
            objectives: ["إعداد سلطة الفواكه والسلطة الخضراء بطريقة صحية وبدون حرارة.", "إضافة التتبيلة قبل التقديم مباشرة للحفاظ على قرمشة الخس والخضار."],
            summary: "تُحضّر السلطات الطازجة بدون حرارة بعد غسل المكونات وتصفيتها جيداً. في سلطة الفواكه (ص 56) يُضاف عصير الليمون والعسل وتُبرّد 15–30 دقيقة، وفي السلطة الخضراء (ص 57) تُخلط التتبيلة في وعاء صغير وتُسكب عند التقديم فقط.",
            points: ["سلطة الفواكه (ص 56): تفاح، موز، برتقال، فراولة، كيوي، عنب، وعصير ليمون.", "السلطة الخضراء (ص 57): خس، خيار، طماطم، فلفل أخضر، زيت زيتون وليمون.", "تُقدّم السلطات باردة تماماً بدون أي طهي."],
            safety: "غسل جميع الفواكه والخضروات الورقية جيداً تحت الماء الجاري وتصفيتها قبل التقطيع.",
            recipes: ["fruitSalad", "greenSalad"]
          },
          {
            id: "l6", title: "العصائر الطبيعية الطازجة", start: 58, end: 60,
            objectives: ["تحضير عصير البرتقال والجزر والزنجبيل بالخلاط الكهربائي.", "تقديم العصير الطازج في أكواب زجاجية فوراً للاستفادة من فيتامين C."],
            summary: "العصائر الطبيعية الطازجة بديل صحي مثالي للمشروبات الغازية؛ إذ تجمع بين فيتامين C من البرتقال وبيتا كاروتين من الجزر ونكهة الزنجبيل المنعشة، وتُقدّم باردة فور عصرها في أكواب زجاجية.",
            points: ["تُخلط قطع البرتقال والجزر والزنجبيل مع الثلج في الخلاط الكهربائي.", "يُسكب العصير في أكواب التقديم ويُشرب فوراً قبل تأكسد فيتامين C."],
            safety: "التأكد من إغلاق غطاء الخلاط بإحكام قبل التشغيل وعدم إدخال أي أداة داخل الإبريق أثناء الدوران.",
            recipes: ["juice"]
          }
        ]
      },
      {
        id: "u3", title: "الوحدة الثالثة: اللحوم والدواجن والبقوليات والأطباق الكويتية", pages: "ص 61 – 75", start: 61, end: 75,
        lessons: [
          {
            id: "l7", title: "اللحوم الحمراء وطرق طهيها الآمنة", start: 61, end: 65,
            objectives: ["التعرّف على القيمة الغذائية للحوم الحمراء كمصدر للحديد والبروتين عالي الجودة.", "تطبيق وصفة كرات الكفتة بصلصة الطماطم على نار متوسطة ثم هادئة."],
            summary: "اللحوم الحمراء غنية بالبروتين الكامل والحديد سهل الامتصاص وفيتامين B12. عند إعداد كرات الكفتة بصلصة الطماطم (ص 64) تُحمّر الكرات على نار متوسطة ثم تُترك لتنضج تماماً داخل صلصة الطماطم على نار هادئة.",
            points: ["تتبيل اللحم المفروم بالبصل والثوم والبقدونس وتشكيله كرات متساوية.", "الطهي الكامل حتى زوال اللون الوردي من الداخل تماماً."],
            safety: "غسل اليدين والأسطح مباشرة بعد لمس اللحم النيئ وتذويب اللحم المجمد في الثلاجة فقط.",
            bookQuote: { pg: 61, text: "تغسل الطيور جيداً بالماء، وخليط من الطحين والملح لإزالة بقايا الدم من الداخل والخارج ثم تشطف جيداً بالماء البارد." },
            safeNote: "لا تُغسَل الدواجن النيّئة تحت الماء لأن الرذاذ ينشر البكتيريا في المطبخ؛ تُنظَّف بإزالة الدهون الزائدة وتُطهى جيداً، ثم تُغسَل اليدان والأدوات والأسطح بالماء والصابون.",
            recipes: ["kofta"]
          },
          {
            id: "l8", title: "الدواجن وسلامة التعامل معها", start: 66, end: 69,
            objectives: ["تطبيق وصفة صدور الدجاج المحشية بالخضروات (ص 66).", "الجمع بين التحمير السريع في المقلاة وإكمال النضج في الفرن على 180°."],
            summary: "تُعدّ صدور الدجاج مصدراً ممتازاً للبروتين قليل الدهون. تُحشى بالسبانخ والجزر والفلفل، وتُحمّر على الوجهين في المقلاة حتى تأخذ لوناً ذهبياً ثم تُكمل نضجها في الفرن لمدة 20–25 دقيقة.",
            points: ["تحمير الصدور على الوجهين دون احتراق يحبس العصارة داخلها.", "إكمال النضج بالفرن يضمن سلامة الدجاج ونضجه حتى المنتصف."],
            safety: "عدم استخدام لوح تقطيع الدجاج النيئ للخضروات الجاهزة للأكل، والتأكد من تمام نضج الدجاج.",
            bookQuote: { pg: 66, text: "اغسلي صدور الدجاج ونظفيها وافتحيها من الوسط على شكل جيب دون فصلها." },
            safeNote: "لا تُغسَل الدواجن النيّئة تحت الماء لأن الرذاذ ينشر البكتيريا في المطبخ؛ تُنظَّف بإزالة الدهون الزائدة وتُطهى جيداً، ثم تُغسَل اليدان والأدوات والأسطح بالماء والصابون.",
            recipes: ["chicken"]
          },
          {
            id: "l9", title: "البقوليات والحبوب والأطباق الكويتية الشعبية", start: 70, end: 75,
            objectives: ["إدراك التكامل البروتيني عند دمج البقوليات (الماش والعدس والفول) مع الحبوب (الأرز والخبز).", "تطبيق شطيرة الفول (ص 70)، المموش الكويتي (ص 71)، والمعدس الكويتي (ص 72)."],
            summary: "دمج البقوليات مع الحبوب يعطي بروتيناً نباتياً متكاملاً وغنياً بالألياف؛ وهو سر القيمة الغذائية العالية في المموش الكويتي (أرز وماش أخضر) والمعدس الكويتي (أرز وعدس بني) وشطيرة الفول بالخضروات المشوية.",
            points: ["شطيرة الفول (ص 70): تُدهن بالفول وتُرتّب فوقها الكوسا والباذنجان المشوي والخس وتُقدّم باردة.", "المموش (ص 71): يُطهى الماش نصف استواء ثم يُضاف الأرز والبهارات (كمون وكزبرة وكركم).", "المعدس (ص 72): يُحمّر البصل ويُرفع نصفه للتزيين ثم يُطهى العدس والأرز مع الكركم والكمون."],
            safety: "تهدئة النار وتغطية القدر عند جفاف الماء في المموش والمعدس لمدة 20 دقيقة يمنع الالتصاق.",
            recipes: ["foulSandwich", "mamoush", "maadas"]
          }
        ]
      },
      {
        id: "u4", title: "الوحدة الرابعة: الحليب والبيض ومنتجاتهما والفطائر", pages: "ص 76 – 86", start: 76, end: 86,
        lessons: [
          {
            id: "l10", title: "الحليب ومنتجاته وأطباق الكالسيوم", start: 76, end: 81,
            objectives: ["التعرّف على أهمية الحليب كمصدر أساسي للكالسيوم وفيتامين D لبناء العظام والأسنان.", "تطبيق شوربة الخضروات بالحليب (ص 78) ومهلبية الشوفان بالحليب والعسل (ص 79)."],
            summary: "الحليب غذاء شبه متكامل يدخل في أطباق مالحة وحلوة. يجب تحريك الحليب باستمرار على نار متوسطة أو هادئة حتى لا يفور أو يلتصق بقاع القدر.",
            points: ["شوربة الخضروات بالحليب (ص 78): جزر وكوسا مطهوة بالزبدة والحليب.", "مهلبية الشوفان (ص 79): حليب وشوفان مع تحريك مستمر 8–10 دقائق ثم العسل والفانيليا والقرفة."],
            safety: "حفظ الحليب مبرداً دائماً ومراقبة القدر باستمرار أثناء التسخين لمنع الفوران.",
            recipes: ["milksoup", "oatMuhallabia"]
          },
          {
            id: "l11", title: "البيض وطرق طهيه: فطائر البيض والكريب", start: 82, end: 86,
            objectives: ["التأكد من صلاحية البيض الطازج قبل الاستخدام.", "تطبيق فطائر البيض بالفرن (ص 84) والكريب الحلو (ص 84) باستخدام أداة فرد الكريب."],
            summary: "البيض مصدر مثالي للبروتين والفيتامينات. في فطائر البيض (ص 84) تُدهن القوالب الصغيرة ويُخفق البيض مع الحليب والملح وتُضاف الخضروات والجبن المبشور ثم يُسكب في القوالب ويُخبز في الفرن 15–20 دقيقة. وفي الكريب الحلو (ص 84) يُفرد الخليط طبقة رقيقة على المقلاة بأداة الفرد ويُحشى بالفواكه.",
            points: ["فطائر البيض: دهن القوالب + خفق البيض والحليب والملح + إضافة الخضار والجبن + الخبز بالفرن.", "الكريب الحلو: بيض وحليب ودقيق وفانيليا تُفرد بأداة فرد الكريب على المقلاة وتُحشى بالموز والتمر والفراولة."],
            safety: "فحص البيض في وعاء جانبي قبل إضافته للخليط، وغسل اليدين بعد التعامل مع قشر البيض.",
            recipes: ["eggTarts", "sweetCrepe"]
          }
        ]
      },
      {
        id: "u5", title: "الوحدة الخامسة: الحساء (الشوربات)", pages: "ص 87 – 94", start: 87, end: 94,
        lessons: [
          {
            id: "l12", title: "أنواع الحساء وطرق إعداده وتقديمه", start: 87, end: 94,
            objectives: ["التمييز بين الحساء الصافي (مثل شوربة الدجاج بالشعرية) والحساء الكريمي/المهروس (الطماطم والفطر والعدس) والحساء الغني بالخضار (الإيطالية).", "تطبيق وصفات الشوربات الخمس في الكتاب (ص 88 – ص 92)."],
            summary: "يُعدّ الحساء فاتحاً صحياً للشهية ووجبة دافئة غنية بالسوائل والفيتامينات. يُطهى على نار هادئة لاستخلاص النكهات والحفاظ على العناصر الغذائية، ويُقدّم ساخناً مع الخبز المحمّص أو الليمون.",
            points: ["شوربة الدجاج بالشعرية (ص 88): مرق دجاج مع شعرية رفيعة وعصير طماطم.", "شوربة الطماطم (ص 89) وشوربة الفطر (ص 90): قوام ناعم وكريمي غني.", "الشوربة الإيطالية (ص 91): خضار وفاصوليا بيضاء ومعكرونة وجبن مبشور.", "حساء العدس بالخضروات (ص 92): غسل الخضار والعدس أولاً ثم الطهي والخلط."],
            safety: "تجنّب الغليان الشديد للحساء المحتوي على الحليب أو الكريمة، وتقديم الشوربات ساخنة مباشرة.",
            recipes: ["chickenNoodle", "tomatoSoup", "mushroomSoup", "italianSoup", "lentil"]
          }
        ]
      },
      {
        id: "u6", title: "الوحدة السادسة: الصلصات الأساسية والحديثة والمراجعة", pages: "ص 95 – 113", start: 95, end: 113,
        lessons: [
          {
            id: "l13", title: "الصلصات الأساسية الساخنة", start: 95, end: 99,
            objectives: ["إتقان إعداد الرو (الزبدة والدقيق) كأساس للبشاميل والصلصة البنية.", "تطبيق البشاميل (ص 96)، الصلصة البنية (ص 97)، صلصة الطماطم (ص 98)، وصلصة الكاري (ص 99)."],
            summary: "تُضيف الصلصات نكهة ورطوبة وقيمة غذائية للأطباق الرئيسية. يعتمد نجاحها على التحريك المستمر على نار هادئة لمنع تكتّل الدقيق والحصول على قوام مخملي ناعم.",
            points: ["البشاميل (ص 96): زبدة ودقيق وحليب مع تحريك متواصل بدون تكتل.", "الصلصة البنية (ص 97): تحمير الدقيق مع الزبدة حتى اللون البني ثم إضافة المرق.", "صلصة الطماطم (ص 98) وصلصة الكاري (ص 99): غنية بالتوابل والخضار العطرية."],
            safety: "التقليب المستمر على نار هادئة يمنع احتراق قاع القدر وتكوّن الكتل.",
            recipes: ["bechamel", "brownSauce", "tomatoSauce", "currySauce"]
          },
          {
            id: "l14", title: "الصلصات الخاصة والباردة والحمام المائي", start: 100, end: 102,
            objectives: ["إعداد صلصة الشوكولاتة على الحمام المائي باستخدام الكاكاو البودر (ص 101).", "تطبيق صلصة الجوز الشركسية (ص 100)، صلصة الليمون (ص 102)، وصلصة السيزر الباردة (ص 102)."],
            summary: "تتنوع الصلصات الخاصة بين ما يُعدّ بالخلاط مثل الشركسية (ص 100)، وما يُطهى على الحمام المائي لحماية الشوكولاتة من الاحتراق (ص 101)، والصلصات الحامضية والباردة مثل الليمون والسيزر (ص 102).",
            points: ["صلصة الجوز الشركسية (ص 100): تُخلط بالخلاط ثم تُرفع على نار هادئة.", "صلصة الشوكولاتة (ص 101): شوكولاتة بودر (كاكاو) مع المقادير على حمام مائي وتُضاف الزبدة أخيراً بعد الرفع عن النار.", "صلصة السيزر (ص 102): تُخلط باردة بدون نار وتُبرّد قبل التقديم."],
            safety: "في الحمام المائي يجب ألا يلامس قاع الإناء العلوي سطح الماء المغلي مباشرة.",
            recipes: ["walnutSauce", "chocolateSauce", "lemonSauce", "caesar"]
          },
          {
            id: "l15", title: "المراجعة الشاملة وتقويم مقرر الغذاء والتغذية", start: 103, end: 113,
            objectives: ["مراجعة شاملة لمهارات المطبخ وسلامة الغذاء والعناصر الغذائية.", "الاستعداد للتطبيق العملي والتقويم النهائي للمقرر."],
            summary: "تضم الصفحات الختامية (ص 103 – 115) تدريبات التقويم الشامل، وجداول السعرات الحرارية والبدائل الصحية، وقواعد ترتيب المائدة وآداب التقديم، ومشاريع تخطيط الوجبات المتكاملة.",
            points: ["مراجعة طرق الطهي الصحية: السلق، البخار، الفرن، والشواء بدل القلي العميق.", "تقييم جودة الطبق بناءً على: النظافة، درجة الحرارة، القوام، النكهة، والتزيين المعتدل.", "اختبر معلوماتك الآن في قسم الألعاب التعليمية!"],
            safety: "الالتزام الدائم بالنظافة وتنظيم مكان العمل قبل وبعد الطهي هو أساس النجاح في المطبخ.",
            recipes: []
          }
        ]
      }
    ];

    var ALL_LESSONS = [];
    UNITS.forEach(function (u) {
      u.lessons.forEach(function (l) {
        l.unitId = u.id;
        l.unitTitle = u.title;
        ALL_LESSONS.push(l);
      });
    });

    /* صفحة ملف الكتاب = رقم الصفحة المطبوع + 2 (الغلاف وصفحات المطلع قبلها) */
    function bookFile(L) { return L.start <= 1 ? 15 : Math.min(115, L.start + 2); }

    var VIEWS = ["home", "lessons", "book", "maps", "games", "worksheets"];
    function switchView(name, arg) {
      window.KitchenSim.unmount();
      simMount.innerHTML = "";
      siteShell.hidden = false;
      VIEWS.forEach(function (v) {
        var el = document.getElementById("view-" + v);
        if (el) el.hidden = (v !== name);
      });
      mainNav.querySelectorAll(".nav-btn").forEach(function (b) {
        b.classList.toggle("on", b.getAttribute("data-view") === name);
      });
      if (name === "lessons") {
        if (arg) renderLessonDetail(arg);
        else renderLessonsHub();
      } else if (name === "book") {
        window.BookViewer.mount(document.getElementById("bookRoot"), arg);
      } else if (name === "maps") {
        if (window.HecMaps) window.HecMaps.render(document.getElementById("mapsApp"), arg || "u1");
      } else if (name === "games") {
        if (arg) startGame(arg);
        else renderGamesHub();
      } else if (name === "worksheets") {
        if (window.HecWorksheets) window.HecWorksheets.render(document.getElementById("wsApp"), arg || "");
      }
      if (name !== "maps" && window.HecMaps) window.HecMaps.unmount();
      window.scrollTo(0, 0);
      if (name !== "book") { try { history.replaceState(null, "", "#" + name + (arg ? "/" + arg : "")); } catch (e) {} }
    }

    mainNav.addEventListener("click", function (e) {
      var b = e.target.closest(".nav-btn[data-view]");
      if (b) switchView(b.getAttribute("data-view"));
    });

    function catOf(r) {
      if (r.cold || r.id === "juice" || r.id === "foulSandwich" || r.id === "fruitSalad" || r.id === "greenSalad") return "cold";
      if (r.id.indexOf("Soup") >= 0 || r.id === "milksoup" || r.id === "chickenNoodle" || r.id === "lentil") return "soup";
      if (r.id.indexOf("Sauce") >= 0 || r.id === "bechamel" || r.id === "oatMuhallabia" || r.id === "sweetCrepe") return "sauce";
      return "main";
    }

    function renderGrid() {
      var q = (searchInput.value || "").trim().toLowerCase();
      var list = recipes.filter(function (r) {
        var okCat = activeCat === "all" || catOf(r) === activeCat;
        var okQ = !q || r.name.toLowerCase().indexOf(q) >= 0 || r.short.toLowerCase().indexOf(q) >= 0 || String(r.page).indexOf(q) >= 0;
        return okCat && okQ;
      });
      grid.innerHTML = "";
      list.forEach(function (r) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "rcard";
        var photo = (window.DISH_PHOTOS && window.DISH_PHOTOS[r.id]) || "";
        btn.innerHTML =
          '<div class="rcard-art"><img src="' + photo + '" alt="' + r.name + '" loading="lazy"><span class="rcard-pg-pill">ص ' + r.page + '</span></div>' +
          '<h3>' + r.name + '</h3>';
        btn.addEventListener("click", function () { openSim(r.id, 1, false); });
        grid.appendChild(btn);
      });
    }

    function renderLessonsHub() {
      var hub = document.getElementById("lessonsHub");
      var det = document.getElementById("lessonDetailWrap");
      hub.hidden = false; det.hidden = true;
      var html = '<div class="sec-banner"><div><h2>شروح دروس مقرر الغذاء والتغذية</h2><p>جميع وحدات ودروس الكتاب (15 درساً في 6 وحدات) مرتبطة بصفحات الكتاب والوصفات العملية.</p></div></div>';
      UNITS.forEach(function (u) {
        html += '<section class="unit-card"><div class="unit-head"><h3>' + u.title + '</h3><span class="unit-pg">' + u.pages + '</span></div><div class="lesson-list">';
        u.lessons.forEach(function (l) {
          var rCount = l.recipes.length ? (' · ' + l.recipes.length + ' وصفة عملية') : '';
          html += '<button type="button" class="lesson-item" data-lid="' + l.id + '"><b>' + l.title + '</b><small>ص ' + l.start + ' – ' + l.end + rCount + '</small></button>';
        });
        html += '</div></section>';
      });
      hub.innerHTML = html;
      hub.querySelectorAll(".lesson-item").forEach(function (b) {
        b.addEventListener("click", function () { renderLessonDetail(b.getAttribute("data-lid")); });
      });
    }

    function renderLessonDetail(lid) {
      var L = null;
      for (var i = 0; i < ALL_LESSONS.length; i++) if (ALL_LESSONS[i].id === lid) { L = ALL_LESSONS[i]; break; }
      if (!L) { renderLessonsHub(); return; }
      var hub = document.getElementById("lessonsHub");
      var det = document.getElementById("lessonDetailWrap");
      hub.hidden = true; det.hidden = false;

      var relHtml = "";
      if (L.recipes.length) {
        relHtml = '<h4 style="margin:18px 0 8px;font-family:Changa,Tajawal,sans-serif;font-size:17px">الوصفات العملية في هذا الدرس</h4><div class="rel-recipes">';
        L.recipes.forEach(function (rid) {
          var r = recipeById(rid);
          if (!r) return;
          var ph = (window.DISH_PHOTOS && window.DISH_PHOTOS[r.id]) || "";
          relHtml += '<button type="button" class="rcard" data-cook="' + r.id + '"><div class="rcard-art"><img src="' + ph + '" alt="' + r.name + '"></div><h3>' + r.name + '</h3></button>';
        });
        relHtml += '</div>';
      }

      det.innerHTML =
        '<div class="lesson-detail">' +
          '<div class="lesson-meta">' +
            '<button type="button" class="tag" id="btnBackLessons">→ العودة لجميع الدروس</button>' +
            '<span class="tag green">' + L.unitTitle + '</span>' +
            '<button type="button" class="tag amber" id="btnOpenLessonBook">افتح في الكتاب (ص ' + L.start + ')</button>' +
          '</div>' +
          '<h2>' + L.title + '</h2>' +
          '<div class="lesson-box"><h4>أهداف الدرس</h4><ul>' + L.objectives.map(function (o) { return '<li>' + o + '</li>'; }).join("") + '</ul></div>' +
          '<div class="lesson-box"><h4>الشرح المفصّل</h4><p>' + L.summary + '</p><ul>' + L.points.map(function (pt) { return '<li>' + pt + '</li>'; }).join("") + '</ul></div>' +
          '<div class="lesson-box safe"><h4>سلامة الغذاء — قاعدة ذهبية</h4><p>' + L.safety + '</p></div>' +
          (L.bookQuote ? '<div class="lesson-box quote"><h4>من الكتاب (ص ' + L.bookQuote.pg + ')</h4><p>«' + L.bookQuote.text + '»</p></div>' : '') +
          (L.safeNote ? '<div class="lesson-box safe-note" role="note"><h4>ملاحظة سلامة</h4><p>' + L.safeNote + '</p></div>' : '') +
          relHtml +
        '</div>';

      document.getElementById("btnBackLessons").addEventListener("click", renderLessonsHub);
      document.getElementById("btnOpenLessonBook").addEventListener("click", function () { switchView("book", bookFile(L)); });
      det.querySelectorAll("button[data-cook]").forEach(function (b) {
        b.addEventListener("click", function () { openSim(b.getAttribute("data-cook"), 1, false); });
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }


    var GAMES = [
      { id: "g1", ico: "🥗", title: "تصنيف المجموعات الغذائية", desc: "صنّف 12 مكوّناً غذائياً في مجموعتها الصحيحة (خضار وفواكه، بروتينات، حبوب وبقوليات، ألبان)." },
      { id: "g2", ico: "🛡️", title: "اختبار سلامة الغذاء والطهي", desc: "6 أسئلة سريعة من دروس الكتاب حول الغسيل والتبريد ودرجات الحرارة والحمام المائي." },
      { id: "g3", ico: "🍳", title: "طابق الوصفة بالأداة والمكوّن", desc: "صِل كل وصفة من الكتاب بأداة طهيها أو مكوّنها المميّز (المموش، الكريب، فطائر البيض…)." },
      { id: "g4", ico: "🥣", title: "تحدي الشوربات والصلصات", desc: "ميّزي بين الشوربات والصلصات الساخنة والباردة وطرق إعدادها الصحيحة كما في الكتاب." }
    ];

    function renderGamesHub() {
      var hub = document.getElementById("gamesHub");
      var arena = document.getElementById("gameArenaWrap");
      hub.hidden = false; arena.hidden = true;
      var html = '<div class="sec-banner"><div><h2>الألعاب التعليمية التفاعلية</h2><p>8 ألعاب ممتعة لمراجعة دروس مقرر الغذاء والتغذية وتثبيت المعلومات.</p></div></div><div class="games-grid">';
      GAMES.forEach(function (g) {
        html += '<button type="button" class="gcard" data-gid="' + g.id + '"><div class="gcard-ico">' + g.ico + '</div><h3>' + g.title + '</h3><p>' + g.desc + '</p><span style="color:#D97736;font-weight:800;font-size:13px">ابدأ اللعب ←</span></button>';
      });
      /* ألعاب مصوّرة إضافية من الموقع السابق (x1…x4) */
      if (window.HecGames) {
        window.HecGames.list().forEach(function (g) {
          html += '<button type="button" class="gcard gcard-x" data-gid="' + g.id + '"><div class="gcard-ico"><img src="' + g.img + '" alt="' + g.title + '"></div><h3>' + g.title + '</h3><p>' + g.intro + '</p><span style="color:#D97736;font-weight:800;font-size:13px">ابدأ اللعب ←</span></button>';
        });
      }
      html += '</div>';
      hub.innerHTML = html;
      hub.querySelectorAll(".gcard").forEach(function (b) {
        b.addEventListener("click", function () { startGame(b.getAttribute("data-gid")); });
      });
    }

    function startGame(gid) {
      var hub = document.getElementById("gamesHub");
      var arena = document.getElementById("gameArenaWrap");
      hub.hidden = true; arena.hidden = false;
      arena.classList.remove("bx");
      if (/^x\d$/.test(gid) && window.HecGames) { arena.classList.add("bx"); window.HecGames.play(arena, gid); }
      else if (gid === "g1") runSortGame(arena);
      else if (gid === "g2") runQuizGame(arena, "g2");
      else if (gid === "g3") runMatchGame(arena);
      else runQuizGame(arena, "g4");
      try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch (e) { window.scrollTo(0, 0); }
    }

    function runSortGame(arena) {
      var bins = [
        { id: "veg", name: "خضروات وفواكه 🥗" },
        { id: "pro", name: "لحوم وبيض 🍗" },
        { id: "grn", name: "حبوب وبقوليات 🌾" },
        { id: "dai", name: "حليب وألبان 🥛" }
      ];
      var items = [
        { t: "تفاح وكيوي", b: "veg" }, { t: "خس وخيار", b: "veg" }, { t: "سبانخ وجزر", b: "veg" },
        { t: "صدور الدجاج", b: "pro" }, { t: "كرات الكفتة", b: "pro" }, { t: "البيض", b: "pro" },
        { t: "الماش الأخضر", b: "grn" }, { t: "العدس والأرز", b: "grn" }, { t: "الشوفان", b: "grn" },
        { t: "الحليب الطازج", b: "dai" }, { t: "الجبن المبشور", b: "dai" }, { t: "الزبادي", b: "dai" }
      ];
      var selected = 0, score = 0, done = [];
      function draw() {
        var left = items.filter(function (_, i) { return done.indexOf(i) < 0; });
        if (!left.length) {
          arena.innerHTML = '<div class="game-arena" style="text-align:center"><h2>🎉 أحسنت! أنهيت التصنيف</h2><p style="font-size:18px;font-weight:800;color:#4A7C59">نتيجتك: ' + score + ' / ' + items.length + '</p><div style="display:flex;gap:10px;justify-content:center;margin-top:16px"><button type="button" class="b-btn primary" id="gReplay">إعادة اللعب</button><button type="button" class="b-btn" id="gBack">الألعاب الأخرى</button></div></div>';
          document.getElementById("gReplay").addEventListener("click", function () { runSortGame(arena); });
          document.getElementById("gBack").addEventListener("click", renderGamesHub);
          return;
        }
        if (done.indexOf(selected) >= 0) { for (var k = 0; k < items.length; k++) if (done.indexOf(k) < 0) { selected = k; break; } }
        arena.innerHTML =
          '<div class="game-arena">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px">' +
              '<button type="button" class="b-btn" id="gBack">→ الألعاب</button>' +
              '<span class="score-pill">النقاط: ' + score + ' / ' + items.length + '</span>' +
            '</div>' +
            '<h3 style="margin:0 0 6px;font-family:Changa,Tajawal,sans-serif">اختر المكوّن ثم اضغط على مجموعته الغذائية الصحيحة</h3>' +
            '<div class="sort-chips">' + items.map(function (it, i) { return done.indexOf(i) >= 0 ? "" : '<button type="button" class="s-chip ' + (i === selected ? "sel" : "") + '" data-i="' + i + '">' + it.t + '</button>'; }).join("") + '</div>' +
            '<div class="sort-bins">' + bins.map(function (bn) { return '<div class="sort-bin" data-b="' + bn.id + '"><b>' + bn.name + '</b></div>'; }).join("") + '</div>' +
            '<p id="sortMsg" style="margin:12px 0 0;font-weight:800;min-height:24px;color:#4A7C59"></p>' +
          '</div>';
        document.getElementById("gBack").addEventListener("click", renderGamesHub);
        arena.querySelectorAll(".s-chip").forEach(function (c) {
          c.addEventListener("click", function () { selected = +c.getAttribute("data-i"); draw(); });
        });
        arena.querySelectorAll(".sort-bin").forEach(function (bn) {
          bn.addEventListener("click", function () {
            var target = bn.getAttribute("data-b");
            if (items[selected].b === target) { score++; done.push(selected); draw(); }
            else {
              document.getElementById("sortMsg").style.color = "#C45C3A";
              document.getElementById("sortMsg").textContent = "حاول مرة أخرى! فكّر في مصدر «" + items[selected].t + "».";
            }
          });
        });
      }
      draw();
    }

    function runQuizGame(arena, gid) {
      var qs = gid === "g2" ? [
        { q: "متى تُغسل الخضروات والفواكه للحفاظ على الفيتامينات الذائبة في الماء؟", opts: ["قبل التقطيع مباشرة", "بعد التقطيع بنصف ساعة", "بعد إضافة التتبيلة", "لا تحتاج غسيل"], a: 0 },
        { q: "كيف تُطهى صلصة الشوكولاتة بالكاكاو البودر (ص 101) دون أن تحترق؟", opts: ["على نار عالية مباشرة", "على الحمام المائي مع إضافة الزبدة أخيراً", "في الفرن على 220°", "في الخلاط بدون حرارة"], a: 1 },
        { q: "ما خطوة التحضير الأساسية قبل إدخال فطائر البيض (ص 84) إلى الفرن؟", opts: ["غلي البيض بقشره", "دهن القوالب وخفق البيض والحليب والملح وإضافة الخضار والجبن وسكبها في القوالب", "قليها في الزيت العميق", "تجميدها ساعتين"], a: 1 },
        { q: "أي من الوجبات التالية تُقدّم باردة بدون طهي ولا بخار؟", opts: ["المعدس الكويتي", "سلطة الفواكه وشطيرة الفول وعصير البرتقال", "كرات الكفتة", "شوربة الدجاج بالشعرية"], a: 1 },
        { q: "ما الأداة المستخدمة لفرد خليط الكريب الحلو طبقة رقيقة على المقلاة؟", opts: ["أداة فرد الكريب (الماسحة الخشبية)", "المبشرة", "المصفاة", "الهاون"], a: 0 },
        { q: "ما الحرارة المناسبة لإكمال نضج صدور الدجاج المحشية في الفرن (ص 66)؟", opts: ["80° مئوية", "180° مئوية لمدة 20–25 دقيقة", "300° مئوية", "بدون فرن"], a: 1 }
      ] : [
        { q: "ما المكوّن الذي يميّز المموش الكويتي عن المعدس الكويتي؟", opts: ["الماش الأخضر في المموش والعدس في المعدس", "البطاطس في المموش", "الشعرية في المعدس", "كلاهما نفس المكوّن"], a: 0 },
        { q: "أي من الصلصات التالية تُعدّ وتُقدّم باردة تماماً؟", opts: ["صلصة البشاميل", "صلصة السيزر (ص 102)", "الصلصة البنية", "صلصة الكاري"], a: 1 },
        { q: "ما أساس إعداد الصلصة البيضاء (البشاميل ص 96)؟", opts: ["زبدة ودقيق وحليب مع تحريك مستمر", "عصير ليمون وزيت", "طماطم وبصل فقط", "شوكولاتة وكاكاو"], a: 0 },
        { q: "بماذا تُقدّم وصفة عصير البرتقال والجزر والزنجبيل (ص 58)؟", opts: ["في صحن مسطّح", "في أكواب زجاجية بارداً فور الخلط", "في قدر ساخن", "في صينية فرن"], a: 1 },
        { q: "أي شوربة تحتوي على الفاصوليا البيضاء والمعكرونة والجبن المبشور؟", opts: ["الشوربة الإيطالية (ص 91)", "شوربة الدجاج بالشعرية", "حساء العدس", "مهلبية الشوفان"], a: 0 }
      ];
      var idx = 0, score = 0, locked = false;
      function draw() {
        if (idx >= qs.length) {
          arena.innerHTML = '<div class="game-arena" style="text-align:center"><h2>🏆 انتهى الاختبار!</h2><p style="font-size:20px;font-weight:800;color:#4A7C59">نتيجتك: ' + score + ' / ' + qs.length + '</p><div style="display:flex;gap:10px;justify-content:center;margin-top:16px"><button type="button" class="b-btn primary" id="qReplay">إعادة المحاولة</button><button type="button" class="b-btn" id="qBack">الألعاب الأخرى</button></div></div>';
          document.getElementById("qReplay").addEventListener("click", function () { runQuizGame(arena, gid); });
          document.getElementById("qBack").addEventListener("click", renderGamesHub);
          return;
        }
        locked = false;
        var cur = qs[idx];
        arena.innerHTML =
          '<div class="game-arena">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px">' +
              '<button type="button" class="b-btn" id="qBack">→ الألعاب</button>' +
              '<span class="score-pill">السؤال ' + (idx + 1) + ' / ' + qs.length + ' · النقاط: ' + score + '</span>' +
            '</div>' +
            '<h3 style="margin:0 0 10px;font-family:Changa,Tajawal,sans-serif;font-size:19px">' + cur.q + '</h3>' +
            '<div class="q-opts">' + cur.opts.map(function (o, i) { return '<button type="button" class="q-opt" data-i="' + i + '">' + o + '</button>'; }).join("") + '</div>' +
          '</div>';
        document.getElementById("qBack").addEventListener("click", renderGamesHub);
        arena.querySelectorAll(".q-opt").forEach(function (b) {
          b.addEventListener("click", function () {
            if (locked) return;
            locked = true;
            var pick = +b.getAttribute("data-i");
            if (pick === cur.a) { score++; b.classList.add("ok"); }
            else { b.classList.add("no"); arena.querySelector('.q-opt[data-i="' + cur.a + '"]').classList.add("ok"); }
            setTimeout(function () { idx++; draw(); }, 950);
          });
        });
      }
      draw();
    }

    function runMatchGame(arena) {
      var pairs = [
        { l: "فطائر البيض (ص 84)", r: "قوالب صغيرة مدهونة + الفرن" },
        { l: "الكريب الحلو (ص 84)", r: "المقلاة + أداة فرد الكريب" },
        { l: "صلصة الشوكولاتة (ص 101)", r: "الحمام المائي + كاكاو بودر" },
        { l: "المموش الكويتي (ص 71)", r: "الماش الأخضر والأرز والبهارات" },
        { l: "عصير البرتقال والجزر (ص 58)", r: "الخلاط الكهربائي + أكواب باردة" },
        { l: "صلصة السيزر (ص 102)", r: "خفق بارد بدون حرارة" }
      ];
      var rightOrder = [3, 0, 5, 1, 4, 2];
      var selL = -1, matched = [];
      function draw() {
        if (matched.length === pairs.length) {
          arena.innerHTML = '<div class="game-arena" style="text-align:center"><h2>🌟 ممتاز! طابقت كل الوصفات بنجاح</h2><p style="font-size:18px;font-weight:800;color:#4A7C59">6 / 6 مطابقة كاملة</p><div style="display:flex;gap:10px;justify-content:center;margin-top:16px"><button type="button" class="b-btn primary" id="mReplay">لعب مجدداً</button><button type="button" class="b-btn" id="mBack">الألعاب الأخرى</button></div></div>';
          document.getElementById("mReplay").addEventListener("click", function () { runMatchGame(arena); });
          document.getElementById("mBack").addEventListener("click", renderGamesHub);
          return;
        }
        arena.innerHTML =
          '<div class="game-arena">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px">' +
              '<button type="button" class="b-btn" id="mBack">→ الألعاب</button>' +
              '<span class="score-pill">المطابقات: ' + matched.length + ' / ' + pairs.length + '</span>' +
            '</div>' +
            '<h3 style="margin:0 0 6px;font-family:Changa,Tajawal,sans-serif">اختر وصفة من اليمين ثم طابقها مع أداتها أو مكوّنها من اليسار</h3>' +
            '<div class="match-cols">' +
              '<div>' + pairs.map(function (p, i) { return '<button type="button" class="m-card ' + (matched.indexOf(i) >= 0 ? "done" : (selL === i ? "sel" : "")) + '" data-l="' + i + '">' + p.l + '</button>'; }).join("") + '</div>' +
              '<div>' + rightOrder.map(function (idx) { return '<button type="button" class="m-card ' + (matched.indexOf(idx) >= 0 ? "done" : "") + '" data-r="' + idx + '">' + pairs[idx].r + '</button>'; }).join("") + '</div>' +
            '</div>' +
          '</div>';
        document.getElementById("mBack").addEventListener("click", renderGamesHub);
        arena.querySelectorAll("[data-l]").forEach(function (b) {
          b.addEventListener("click", function () {
            var i = +b.getAttribute("data-l");
            if (matched.indexOf(i) >= 0) return;
            selL = i; draw();
          });
        });
        arena.querySelectorAll("[data-r]").forEach(function (b) {
          b.addEventListener("click", function () {
            var i = +b.getAttribute("data-r");
            if (matched.indexOf(i) >= 0 || selL < 0) return;
            if (selL === i) { matched.push(i); selL = -1; draw(); }
            else { b.style.borderColor = "#C45C3A"; setTimeout(function () { b.style.borderColor = ""; }, 450); }
          });
        });
      }
      draw();
    }

    function openSim(recipeId, stage, picker) {
      siteShell.hidden = true;
      window.KitchenSim.unmount();
      simMount.innerHTML = "";
      window.KitchenSim.mount(simMount, picker ? { picker: true, stage: 1 } : { recipe: recipeId, stage: stage || 1 });
    }

    document.getElementById("btnOpenSimPicker").addEventListener("click", function () { openSim(null, 1, true); });
    document.getElementById("btnHeroStart").addEventListener("click", function () { openSim(null, 1, true); });
    document.getElementById("btnHeroBook").addEventListener("click", function () { switchView("book", 1); });

    filterPills.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-cat]");
      if (!b) return;
      activeCat = b.getAttribute("data-cat");
      filterPills.querySelectorAll(".pill").forEach(function (p) { p.classList.toggle("on", p === b); });
      renderGrid();
    });
    searchInput.addEventListener("input", renderGrid);

    /* ---------- التوجيه عبر الرابط (#home، #book/94، #sim/lentil/2 …) ---------- */
    function lessonForBoxPdf(pdf) {
      var best = ALL_LESSONS[0];
      ALL_LESSONS.forEach(function (l) { if (bookFile(l) <= pdf) best = l; });
      return best.id;
    }
    function routeTo(hash) {
      var p = String(hash || "#home").replace(/^#/, "").split("/");
      var v = p[0] || "home", a = p[1] || "", b = p[2] || "";
      if (v === "sim") {
        if (recipeById(a)) openSim(a, parseInt(b, 10) || 1, false); else openSim(null, 1, true);
      } else if (v === "lesson") {
        /* روابط الخرائط: رقم درس الكتاب -> أقرب درس في الشرح */
        var L0 = null, SL = (window.SITE && window.SITE.lessons) || [];
        for (var i = 0; i < SL.length; i++) if (SL[i].id === a) L0 = SL[i];
        switchView("lessons", L0 ? lessonForBoxPdf(L0.pdf) : "");
      } else if (v === "worksheet") switchView("worksheets", a);
      else if (VIEWS.indexOf(v) >= 0) switchView(v, a);
      else switchView("home");
    }
    document.addEventListener("click", function (e) {
      var a = e.target.closest("a[href^='#']");
      if (!a) return;
      e.preventDefault();
      routeTo(a.getAttribute("href"));
    });
    window.addEventListener("hashchange", function () { routeTo(location.hash || "#home"); });

    /* بطاقات الدخول السريع لعارض الكتاب والخرائط وأوراق العمل */
    (function () {
      var q = document.getElementById("quickLinks"); if (!q) return;
      var KA = window.KArt, items = [
        { h: "#book", ic: "book", t: "عارض الكتاب", d: "صفحات الكتاب الأصلية (115 صفحة) مع التكبير والفهرس" },
        { h: "#maps", ic: "mindmap", t: "الخرائط التفاعلية", d: "خريطة ذهنية لكل وحدة بدروسها ومفاهيمها" },
        { h: "#worksheets", ic: "paper", t: "أوراق العمل", d: "ست أوراق تُحلّ على الشاشة وتُطبع نسختين في A4" }
      ];
      q.innerHTML = items.map(function (it) {
        return '<a class="qcard" href="' + it.h + '">' + (KA ? KA.html("icon:" + it.ic, "q-ic") : "") + '<span><b>' + it.t + '</b><small>' + it.d + '</small></span></a>';
      }).join("");
      if (KA) KA.hydrate(q);
    })();

    renderGrid();
    routeTo(location.hash || "#home");
  })();
