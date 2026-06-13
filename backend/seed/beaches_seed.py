"""Seed the Shate2na database with real Lebanese beaches, reviews and stats.

Run from inside backend/:

    python -m seed.beaches_seed

The script is idempotent: if beaches already exist it prints a message and
exits without duplicating anything. It calls Base.metadata.create_all first
so it works on a fresh SQLite file with zero setup.
"""

from __future__ import annotations

import datetime
from collections import Counter

from models.database import (
    Amenity,
    Base,
    Beach,
    BeachStats,
    CrowdLevel,
    EntranceFee,
    Region,
    Review,
    SessionLocal,
    engine,
)

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

# Busier-last ordering used to break ties when computing the crowd mode.
CROWD_ORDER: list[CrowdLevel] = [
    CrowdLevel.EMPTY,
    CrowdLevel.QUIET,
    CrowdLevel.MODERATE,
    CrowdLevel.BUSY,
    CrowdLevel.PACKED,
]


def _cover(slug: str) -> str:
    """Picsum cover URL per CONTRACT.md."""
    return f"https://picsum.photos/seed/{slug}/800/500"


def _d(year: int, month: int, day: int) -> datetime.date:
    return datetime.date(year, month, day)


def _most_common_crowd(levels: list[CrowdLevel]) -> str | None:
    """Mode of crowd levels; ties broken by the busier level."""
    if not levels:
        return None
    counts = Counter(levels)
    best_count = max(counts.values())
    tied = [lvl for lvl, n in counts.items() if n == best_count]
    busiest = max(tied, key=lambda lvl: CROWD_ORDER.index(lvl))
    return busiest.value


def _amenities(
    parking: bool,
    showers: bool,
    toilets: bool,
    restaurants: bool,
    cafes: bool,
    sun_beds: bool,
    water_sports: bool,
    lifeguard: bool,
    pet: bool,
    family: bool,
) -> dict[str, bool]:
    return {
        "has_parking": parking,
        "has_showers": showers,
        "has_toilets": toilets,
        "has_restaurants": restaurants,
        "has_cafes": cafes,
        "has_sun_beds": sun_beds,
        "has_water_sports": water_sports,
        "has_lifeguard": lifeguard,
        "is_pet_friendly": pet,
        "is_family_friendly": family,
    }


# ---------------------------------------------------------------------------
# Beach data — 21 real Lebanese beaches across all 4 regions.
# Coordinates are real approximate locations on the Lebanese coast.
# ---------------------------------------------------------------------------

BEACHES: list[dict] = [
    # ----------------------------- NORTH ---------------------------------
    {
        "slug": "palm-islands-tripoli",
        "name_en": "Palm Islands (Tripoli)",
        "name_ar": "جزر النخيل (طرابلس)",
        "region": Region.NORTH,
        "latitude": 34.4956,
        "longitude": 35.7669,
        "entrance_fee": EntranceFee.PAID,
        "is_public": True,
        "description_en": (
            "A protected nature reserve of three flat rocky islands off the "
            "coast of Tripoli, reached by a short boat ride from El Mina "
            "port. The shallow turquoise water and white sandy patches make "
            "it one of the most unique swims in Lebanon, and the islands are "
            "a nesting ground for sea turtles and migratory birds. The "
            "reserve opens to visitors in summer only, so check the season "
            "before you sail."
        ),
        "description_ar": (
            "محمية طبيعية من ثلاث جزر صخرية مسطّحة قبالة شاطئ طرابلس، يوصلك "
            "إليها مركب صغير من ميناء المينا. المياه الفيروزية الضحلة والرمال "
            "البيضاء تجعلها من أجمل أماكن السباحة في لبنان، وهي أيضاً موطن "
            "لتعشيش السلاحف البحرية والطيور المهاجرة. المحمية تفتح أبوابها "
            "للزوار صيفاً فقط، فاسأل عن الموسم قبل أن تبحر."
        ),
        "amenities": _amenities(False, False, True, False, False, False, False, True, False, True),
    },
    {
        "slug": "chekka-beach",
        "name_en": "Chekka Beach",
        "name_ar": "شاطئ شكا",
        "region": Region.NORTH,
        "latitude": 34.3275,
        "longitude": 35.7236,
        "entrance_fee": EntranceFee.FREE,
        "is_public": True,
        "description_en": (
            "A long stretch of sandy shore south of Tripoli where families "
            "from Koura and Batroun gather every weekend. The water stays "
            "calm and shallow for a good distance out, which makes it a "
            "favorite for kids learning to swim. Simple beach cafes serve "
            "coffee, arguileh and fresh juice right on the sand."
        ),
        "description_ar": (
            "شريط رملي طويل جنوب طرابلس تقصده عائلات الكورة والبترون في عطلة "
            "كل أسبوع. المياه تبقى هادئة وضحلة لمسافة طويلة، ما يجعله مفضلاً "
            "للأطفال الذين يتعلمون السباحة. مقاهٍ بسيطة على الرمل تقدّم "
            "القهوة والأركيلة والعصير الطازج."
        ),
        "amenities": _amenities(True, True, True, False, True, True, False, False, True, True),
    },
    {
        "slug": "batroun-white-beach",
        "name_en": "Batroun Public Beach (White Beach)",
        "name_ar": "شاطئ البترون الشعبي (الشاطئ الأبيض)",
        "region": Region.NORTH,
        "latitude": 34.2553,
        "longitude": 35.6566,
        "entrance_fee": EntranceFee.FREE,
        "is_public": True,
        "description_en": (
            "Batroun's beloved free public beach, known locally as the White "
            "Beach for its pale pebbles and unusually clear water. It sits a "
            "short walk from the old souk, the Phoenician sea wall and the "
            "town's famous lemonade stands. Come early on summer weekends — "
            "the small bay fills up fast."
        ),
        "description_ar": (
            "شاطئ البترون الشعبي المجاني، المعروف محلياً بالشاطئ الأبيض بسبب "
            "حصاه الفاتح ومياهه الصافية على نحو لافت. يبعد دقائق مشياً عن "
            "السوق القديم والسور الفينيقي وأكشاك الليموناضة الشهيرة. احضر "
            "باكراً في نهايات الأسبوع صيفاً، فالخليج الصغير يمتلئ بسرعة."
        ),
        "amenities": _amenities(True, False, True, True, True, False, False, False, True, True),
    },
    {
        "slug": "anfeh-tahet-el-rih",
        "name_en": "Anfeh Tahet el Rih",
        "name_ar": "أنفة تحت الريح",
        "region": Region.NORTH,
        "latitude": 34.3479,
        "longitude": 35.7283,
        "entrance_fee": EntranceFee.FREE,
        "is_public": True,
        "description_en": (
            "Anfeh's 'Tahet el Rih' shoreline is famous for its whitewashed "
            "huts and old salt flats that earned it the nickname 'Santorini "
            "of Lebanon'. The rocky platforms drop into some of the clearest "
            "blue water on the northern coast. Small tavernas above the "
            "rocks serve mezze and cold drinks with a view of the salinas."
        ),
        "description_ar": (
            "شاطئ 'تحت الريح' في أنفة مشهور بأكواخه البيضاء وملّاحاته القديمة "
            "حتى لُقّب بـ'سانتوريني لبنان'. المصاطب الصخرية تنزل إلى مياه من "
            "أصفى ما تجده على الساحل الشمالي. مطاعم صغيرة فوق الصخور تقدّم "
            "المازة والمشروبات الباردة بإطلالة على الملّاحات."
        ),
        "amenities": _amenities(True, True, True, True, True, True, False, False, False, True),
    },
    {
        "slug": "heri-bay",
        "name_en": "Heri Bay",
        "name_ar": "خليج الهري",
        "region": Region.NORTH,
        "latitude": 34.3119,
        "longitude": 35.7081,
        "entrance_fee": EntranceFee.PAID,
        "is_public": False,
        "description_en": (
            "A quiet bay between Chekka and Anfeh where the water turns a "
            "deep sapphire just a few meters out. Heri's small resorts and "
            "chalets line the cliff, each with ladders dropping straight "
            "into the sea — there is little sand, but the swimming is "
            "superb. Sunsets here over the open Mediterranean are worth the "
            "trip on their own."
        ),
        "description_ar": (
            "خليج هادئ بين شكا وأنفة يتحوّل فيه لون المياه إلى أزرق عميق على "
            "بعد أمتار قليلة. منتجعات وشاليهات الهري الصغيرة تصطف على الجرف، "
            "ولكل منها سلالم تنزل مباشرة إلى البحر — الرمل قليل لكن السباحة "
            "رائعة. غروب الشمس هنا فوق المتوسط المفتوح يستحق الرحلة وحده."
        ),
        "amenities": _amenities(True, True, True, True, True, True, True, True, False, True),
    },
    {
        "slug": "kfar-abida",
        "name_en": "Kfar Abida Beach",
        "name_ar": "شاطئ كفر عبيدا",
        "region": Region.NORTH,
        "latitude": 34.2272,
        "longitude": 35.6517,
        "entrance_fee": EntranceFee.FREE,
        "is_public": True,
        "description_en": (
            "A laid-back stretch of pebble coves and rocky points just south "
            "of Batroun, popular with campers and paddleboarders. The seabed "
            "alternates between pebbles and seagrass meadows, and the water "
            "stays glassy on most mornings. Locals pitch tents under the "
            "olive trees and grill by the water late into the night."
        ),
        "description_ar": (
            "امتداد هادئ من الخلجان الحصوية والرؤوس الصخرية جنوب البترون "
            "مباشرة، يحبّه المخيّمون وهواة التجديف الواقف. قاع البحر يتنوّع "
            "بين الحصى ومروج الأعشاب البحرية، والمياه تبقى صافية كالمرآة في "
            "معظم الصبحيات. يخيّم الأهالي تحت أشجار الزيتون ويشوون قرب الماء "
            "حتى ساعات الليل المتأخرة."
        ),
        "amenities": _amenities(True, False, False, False, False, False, True, False, True, False),
    },
    # -------------------------- MOUNT LEBANON ----------------------------
    {
        "slug": "byblos-public-beach",
        "name_en": "Byblos Public Beach",
        "name_ar": "شاطئ جبيل الشعبي",
        "region": Region.MOUNT_LEBANON,
        "latitude": 34.1206,
        "longitude": 35.6453,
        "entrance_fee": EntranceFee.FREE,
        "is_public": True,
        "description_en": (
            "A sandy public beach right below the historic old town of "
            "Byblos, with the Crusader castle and the ancient port a "
            "five-minute walk away. The bay is gentle and family-friendly, "
            "and you can rent a parasol or simply lay your towel on the "
            "free sand. Evenings bring live music drifting over from the "
            "old souk's bars."
        ),
        "description_ar": (
            "شاطئ رملي عام أسفل مدينة جبيل التاريخية مباشرة، على بعد خمس "
            "دقائق مشياً من القلعة الصليبية والميناء القديم. الخليج هادئ "
            "ومناسب للعائلات، ويمكنك استئجار شمسية أو فرش منشفتك على الرمل "
            "المجاني. في المساء تصلك الموسيقى الحية من حانات السوق القديم."
        ),
        "amenities": _amenities(True, True, True, True, True, True, False, True, False, True),
    },
    {
        "slug": "amchit-beach",
        "name_en": "Amchit Beach",
        "name_ar": "شاطئ عمشيت",
        "region": Region.MOUNT_LEBANON,
        "latitude": 34.1442,
        "longitude": 35.6394,
        "entrance_fee": EntranceFee.PAID,
        "is_public": False,
        "description_en": (
            "Amchit's coast mixes rocky swimming platforms with one of "
            "Lebanon's oldest seaside campgrounds, perched on the cliffs "
            "north of Byblos. The water below the bluffs is deep and clean, "
            "drawing free divers and spear fishers all season. Chalets and "
            "a camping village make it an easy weekend escape from the city."
        ),
        "description_ar": (
            "يجمع شاطئ عمشيت بين مصاطب صخرية للسباحة وواحد من أقدم مخيّمات "
            "الساحل اللبناني فوق الجروف شمال جبيل. المياه تحت الجرف عميقة "
            "ونظيفة، يقصدها هواة الغطس الحر وصيد السمك طوال الموسم. "
            "الشاليهات وقرية التخييم تجعل منه مهرباً سهلاً لنهاية الأسبوع "
            "بعيداً عن المدينة."
        ),
        "amenities": _amenities(True, True, True, True, False, True, True, False, True, True),
    },
    {
        "slug": "jounieh-bay",
        "name_en": "Jounieh Bay Beach",
        "name_ar": "شاطئ خليج جونية",
        "region": Region.MOUNT_LEBANON,
        "latitude": 33.9808,
        "longitude": 35.6178,
        "entrance_fee": EntranceFee.PAID,
        "is_public": False,
        "description_en": (
            "The famous crescent bay below Harissa, where the Téléférique "
            "cable car climbs straight from the coast to Our Lady of "
            "Lebanon. Most of the shore is lined with beach resorts and "
            "seafood restaurants, with jet skis buzzing across the bay all "
            "summer. Stay for the evening — the bay's lights wrapping around "
            "the mountains are a Lebanese postcard."
        ),
        "description_ar": (
            "الخليج الهلالي الشهير تحت حريصا، حيث يصعد التلفريك من الساحل "
            "مباشرة إلى سيدة لبنان. معظم الشاطئ تصطف عليه المنتجعات ومطاعم "
            "السمك، والجِت سكي يجوب الخليج طوال الصيف. ابقَ حتى المساء — "
            "أضواء الخليج الملتفّة حول الجبال بطاقة بريدية لبنانية بامتياز."
        ),
        "amenities": _amenities(True, True, True, True, True, True, True, True, False, True),
    },
    {
        "slug": "jiyeh-beach",
        "name_en": "Jiyeh Beach",
        "name_ar": "شاطئ الجية",
        "region": Region.MOUNT_LEBANON,
        "latitude": 33.6433,
        "longitude": 35.4083,
        "entrance_fee": EntranceFee.PAID,
        "is_public": False,
        "description_en": (
            "One of the rare genuinely sandy beaches on the central coast, "
            "lined with resorts ranging from simple family spots to flashy "
            "weekend clubs. The golden sand shelves slowly into warm water, "
            "great for long swims and beach volleyball. On clear days you "
            "can see from Beirut's skyline to the Chouf mountains behind you."
        ),
        "description_ar": (
            "من الشواطئ الرملية الحقيقية النادرة على الساحل الأوسط، تصطف "
            "عليه منتجعات تتراوح بين العائلي البسيط ونوادي نهاية الأسبوع "
            "الصاخبة. الرمل الذهبي ينحدر ببطء نحو مياه دافئة مثالية للسباحة "
            "الطويلة والكرة الطائرة الشاطئية. في الأيام الصافية ترى أفق "
            "بيروت من جهة وجبال الشوف خلفك من جهة أخرى."
        ),
        "amenities": _amenities(True, True, True, True, True, True, True, True, False, True),
    },
    {
        "slug": "damour-beach",
        "name_en": "Damour Beach",
        "name_ar": "شاطئ الدامور",
        "region": Region.MOUNT_LEBANON,
        "latitude": 33.7081,
        "longitude": 35.4339,
        "entrance_fee": EntranceFee.FREE,
        "is_public": True,
        "description_en": (
            "A wide, wild sandy beach at the mouth of the Damour river, "
            "backed by banana plantations instead of buildings. It is one of "
            "the longest free stretches of sand near Beirut, drawing surfers "
            "in winter and big family picnics in summer. Facilities are "
            "minimal, so bring everything you need — and take your trash "
            "back with you."
        ),
        "description_ar": (
            "شاطئ رملي عريض وبرّي عند مصب نهر الدامور، تحيط به مزارع الموز "
            "بدل الأبنية. هو من أطول الامتدادات الرملية المجانية قرب بيروت، "
            "يقصده راكبو الأمواج شتاءً والعائلات للنزهات الكبيرة صيفاً. "
            "الخدمات قليلة جداً، فخذ معك كل ما تحتاجه — وأعد نفاياتك معك."
        ),
        "amenities": _amenities(True, False, False, False, False, False, True, False, True, True),
    },
    {
        "slug": "khalde-beach",
        "name_en": "Khalde Beach",
        "name_ar": "شاطئ خلدة",
        "region": Region.MOUNT_LEBANON,
        "latitude": 33.7794,
        "longitude": 35.4669,
        "entrance_fee": EntranceFee.FREE,
        "is_public": True,
        "description_en": (
            "Khalde's sandy shore sits just south of Beirut's airport, where "
            "planes glide low over swimmers on final approach. The beach "
            "mixes free public sand with budget-friendly resorts, popular "
            "with city families escaping the heat. The sunsets, framed by "
            "landing lights and the open sea, are oddly cinematic."
        ),
        "description_ar": (
            "يمتد شاطئ خلدة الرملي جنوب مطار بيروت مباشرة، حيث تمرّ الطائرات "
            "منخفضة فوق رؤوس السابحين قبل الهبوط. الشاطئ مزيج من رمل عام "
            "مجاني ومنتجعات شعبية الأسعار، تقصده عائلات المدينة هرباً من "
            "الحر. الغروب هنا، بين أضواء الهبوط والبحر المفتوح، سينمائي على "
            "نحو غريب."
        ),
        "amenities": _amenities(True, True, True, True, True, True, False, False, False, True),
    },
    # ------------------------------ BEIRUT --------------------------------
    {
        "slug": "ramlet-el-bayda",
        "name_en": "Ramlet el Bayda",
        "name_ar": "رملة البيضا",
        "region": Region.BEIRUT,
        "latitude": 33.8842,
        "longitude": 35.4768,
        "entrance_fee": EntranceFee.FREE,
        "is_public": True,
        "description_en": (
            "Beirut's last free public sandy beach, stretching along the "
            "southern end of the corniche. Despite the city pressing in on "
            "all sides, it remains the place where Beirutis of every "
            "background swim, jog and watch the sunset together. Vendors "
            "wheel carts of kaak and fresh almonds along the sand all "
            "afternoon."
        ),
        "description_ar": (
            "آخر شاطئ رملي عام مجاني في بيروت، يمتد عند الطرف الجنوبي "
            "للكورنيش. رغم زحف المدينة من كل الجهات، يبقى المكان الذي يسبح "
            "فيه البيارتة من كل الخلفيات ويركضون ويتفرّجون على الغروب معاً. "
            "باعة الكعك واللوز الأخضر يجوبون الرمل بعرباتهم طوال فترة العصر."
        ),
        "amenities": _amenities(True, True, True, False, True, True, False, True, False, True),
    },
    {
        "slug": "dalieh-raouche",
        "name_en": "Dalieh of Raouche",
        "name_ar": "دالية الروشة",
        "region": Region.BEIRUT,
        "latitude": 33.8903,
        "longitude": 35.4672,
        "entrance_fee": EntranceFee.FREE,
        "is_public": True,
        "description_en": (
            "A raw limestone headland beside Pigeon Rocks where Beirut "
            "families have fished, swum and picnicked for generations. Small "
            "coves and natural pools hide between the rocks, and fishermen "
            "still launch their wooden boats from the tiny harbor. It is an "
            "open, unpolished commons — one of the last pieces of wild coast "
            "left in the capital."
        ),
        "description_ar": (
            "رأس صخري كلسي بكر بجانب صخرة الروشة، حيث تصطاد عائلات بيروت "
            "وتسبح وتتنزّه منذ أجيال. خلجان صغيرة وبرك طبيعية تختبئ بين "
            "الصخور، وما زال الصيادون يُنزلون قواربهم الخشبية من المرفأ "
            "الصغير. مساحة مفتوحة على حالها — من آخر ما تبقّى من الساحل "
            "البرّي في العاصمة."
        ),
        "amenities": _amenities(False, False, False, False, False, False, False, False, True, False),
    },
    # ------------------------------ SOUTH ---------------------------------
    {
        "slug": "saida-corniche",
        "name_en": "Saida Corniche Beach",
        "name_ar": "شاطئ كورنيش صيدا",
        "region": Region.SOUTH,
        "latitude": 33.5614,
        "longitude": 35.3711,
        "entrance_fee": EntranceFee.FREE,
        "is_public": True,
        "description_en": (
            "A sandy public strip along Saida's seafront promenade, looking "
            "straight at the old Sea Castle. Families come down after the "
            "souk closes to swim, fly kites and share thermoses of coffee on "
            "the breakwater. The smell of grilled corn and the call of the "
            "kaak sellers are part of the experience."
        ),
        "description_ar": (
            "شريط رملي عام على طول كورنيش صيدا البحري، يطل مباشرة على قلعة "
            "البحر القديمة. تنزل العائلات بعد إقفال السوق للسباحة وتطيير "
            "الطائرات الورقية وتشارُك ترامس القهوة على الحاجز البحري. رائحة "
            "الذرة المشوية ونداء بائعي الكعك جزء من التجربة."
        ),
        "amenities": _amenities(True, False, True, True, True, False, False, False, False, True),
    },
    {
        "slug": "rmeileh-beach",
        "name_en": "Rmeileh Beach",
        "name_ar": "شاطئ الرميلة",
        "region": Region.SOUTH,
        "latitude": 33.6233,
        "longitude": 35.3958,
        "entrance_fee": EntranceFee.PAID,
        "is_public": False,
        "description_en": (
            "A golden bay halfway between Beirut and Saida, home to a string "
            "of laid-back beach resorts and bamboo-roofed bars. The sand is "
            "soft, the water shallow and warm, and weekends bring DJs and "
            "beach volleyball tournaments. Midweek it turns sleepy — perfect "
            "if all you want is a sunbed and silence."
        ),
        "description_ar": (
            "خليج ذهبي في منتصف الطريق بين بيروت وصيدا، تتوزّع عليه منتجعات "
            "هادئة وحانات مسقوفة بالقصب. الرمل ناعم والمياه ضحلة ودافئة، "
            "وتمتلئ عطلات نهاية الأسبوع بحفلات الدي جي ودورات الكرة الطائرة "
            "الشاطئية. وسط الأسبوع يصبح المكان ناعساً — مثالي إن كان كل ما "
            "تريده كرسي شمس وهدوءاً."
        ),
        "amenities": _amenities(True, True, True, True, True, True, True, True, False, True),
    },
    {
        "slug": "sarafand-beach",
        "name_en": "Sarafand Beach",
        "name_ar": "شاطئ الصرفند",
        "region": Region.SOUTH,
        "latitude": 33.4519,
        "longitude": 35.2911,
        "entrance_fee": EntranceFee.FREE,
        "is_public": True,
        "description_en": (
            "The shore of ancient Sarepta, where Phoenician glassmakers once "
            "worked, is today a relaxed fishing-town beach. Wooden boats bob "
            "offshore and small fish restaurants grill the morning's catch a "
            "few steps from the water. The sand is coarse and golden, and "
            "the crowd is almost entirely local."
        ),
        "description_ar": (
            "شاطئ الصرفند، مدينة صربتا الفينيقية القديمة حيث صنع الفينيقيون "
            "الزجاج، هو اليوم شاطئ بلدة صيادين هادئ. القوارب الخشبية ترسو "
            "قبالة الشاطئ ومطاعم السمك الصغيرة تشوي صيد الصباح على خطوات من "
            "الماء. الرمل خشن ذهبي، والروّاد كلهم تقريباً من أبناء المنطقة."
        ),
        "amenities": _amenities(True, False, True, True, True, False, False, False, True, True),
    },
    {
        "slug": "adloun-beach",
        "name_en": "Adloun Beach",
        "name_ar": "شاطئ عدلون",
        "region": Region.SOUTH,
        "latitude": 33.4036,
        "longitude": 35.2625,
        "entrance_fee": EntranceFee.FREE,
        "is_public": True,
        "description_en": (
            "A quiet stretch of sand and Phoenician-era rock-cut harbor "
            "remains between Sarafand and Tyre. Sea turtles still nest on "
            "the quieter sections, and conservation volunteers mark the "
            "nests every summer. Bring snorkel gear — the rocky shelves at "
            "either end of the beach hide octopus and shoals of bream."
        ),
        "description_ar": (
            "امتداد هادئ من الرمل وبقايا مرفأ فينيقي منحوت في الصخر بين "
            "الصرفند وصور. ما زالت السلاحف البحرية تعشّش في الأجزاء الهادئة، "
            "ويعلّم المتطوعون البيئيون الأعشاش كل صيف. خذ معك معدات الغطس — "
            "المصاطب الصخرية عند طرفي الشاطئ تخبئ الأخطبوط وأسراب السمك."
        ),
        "amenities": _amenities(True, False, False, False, False, False, False, False, True, True),
    },
    {
        "slug": "tyre-public-beach",
        "name_en": "Tyre Public Beach",
        "name_ar": "شاطئ صور الشعبي",
        "region": Region.SOUTH,
        "latitude": 33.2614,
        "longitude": 35.2089,
        "entrance_fee": EntranceFee.FREE,
        "is_public": True,
        "description_en": (
            "Lebanon's most celebrated sandy beach, a long arc of soft white "
            "sand inside the UNESCO-protected Tyre Coast Nature Reserve. The "
            "water is famously clear and shallow, and simple chalk-painted "
            "cabanas serve fresh fish and cold drinks on the sand. Sea "
            "turtles nest at the southern end, so respect the marked zones "
            "in season."
        ),
        "description_ar": (
            "أشهر شاطئ رملي في لبنان، قوس طويل من الرمل الأبيض الناعم داخل "
            "محمية شاطئ صور الطبيعية المصنّفة من اليونسكو. مياهه مشهورة "
            "بصفائها وقلّة عمقها، وأكواخه البسيطة المطلية بالكلس تقدّم السمك "
            "الطازج والمشروبات الباردة على الرمل. تعشّش السلاحف البحرية عند "
            "الطرف الجنوبي، فاحترم المناطق المحددة في موسم التعشيش."
        ),
        "amenities": _amenities(True, True, True, True, True, True, False, True, False, True),
    },
    {
        "slug": "naqoura-beach",
        "name_en": "Naqoura Beach",
        "name_ar": "شاطئ الناقورة",
        "region": Region.SOUTH,
        "latitude": 33.1181,
        "longitude": 35.1392,
        "entrance_fee": EntranceFee.FREE,
        "is_public": True,
        "description_en": (
            "Lebanon's southernmost shore, where white chalk cliffs drop "
            "into water so clear it looks Caribbean. The rocky coves around "
            "the old fishing port are a snorkeler's dream, with caves and "
            "natural arches carved by the sea. It is far from everything — "
            "which is exactly why those who make the drive keep coming back."
        ),
        "description_ar": (
            "أقصى الساحل اللبناني جنوباً، حيث تنحدر الصخور الكلسية البيضاء "
            "إلى مياه من شدة صفائها تشبه الكاريبي. الخلجان الصخرية حول ميناء "
            "الصيد القديم حلم لهواة الغطس، بكهوفها وأقواسها الطبيعية التي "
            "نحتها البحر. بعيدة عن كل شيء — وهذا بالضبط ما يجعل من يقطع "
            "الطريق إليها يعود إليها دائماً."
        ),
        "amenities": _amenities(True, False, True, True, True, False, True, False, True, False),
    },
    {
        "slug": "mansouri-turtle-beach",
        "name_en": "Mansouri Turtle Beach",
        "name_ar": "شاطئ المنصوري (شاطئ السلاحف)",
        "region": Region.SOUTH,
        "latitude": 33.1869,
        "longitude": 35.1758,
        "entrance_fee": EntranceFee.FREE,
        "is_public": True,
        "description_en": (
            "A protected nesting beach south of Tyre where loggerhead and "
            "green turtles haul out every summer to lay their eggs. The "
            "Orange House project has guarded the nests here for decades, "
            "and visitors can join early-morning hatchling releases in "
            "season. The swimming is lovely too — just keep lights off the "
            "sand after dark."
        ),
        "description_ar": (
            "شاطئ تعشيش محمي جنوب صور تخرج إليه السلاحف ضخمة الرأس والسلاحف "
            "الخضراء كل صيف لتضع بيوضها. مشروع 'البيت البرتقالي' يحرس "
            "الأعشاش هنا منذ عقود، ويمكن للزوار مرافقة إطلاق الصغار عند "
            "الفجر في الموسم. السباحة هنا جميلة أيضاً — فقط أبقِ الأضواء "
            "بعيدة عن الرمل بعد حلول الظلام."
        ),
        "amenities": _amenities(True, False, False, False, False, False, False, False, False, True),
    },
]


# ---------------------------------------------------------------------------
# Sample reviews — keyed by beach slug. 2-5 reviews for 14 beaches,
# varied ratings 3-5 (with decimals), varied crowd levels,
# visit dates between June 2025 and May 2026.
# Fields: (display_name, overall_rating, cleanliness, crowd, water, comment_en, comment_ar, visit_date)
# ---------------------------------------------------------------------------

REVIEWS: dict[str, list[tuple]] = {
    "tyre-public-beach": [
        ("Maya H.", 5.0, 5, CrowdLevel.BUSY, 5,
         "The clearest water in Lebanon, hands down. Worth the drive from Beirut.",
         "أصفى مياه في لبنان بلا منازع. تستاهل الطريق من بيروت.",
         _d(2025, 7, 19)),
        ("Hussein F.", 4.5, 4, CrowdLevel.PACKED, 5,
         "Packed on Sunday but the sand and sea make up for it.",
         "مزحوم يوم الأحد بس الرمل والبحر بيعوّضوا.",
         _d(2025, 8, 10)),
        ("Rita G.", 5.0, 5, CrowdLevel.MODERATE, 5,
         "Went on a weekday in September, pure paradise.",
         "رحنا يوم أسبوع بأيلول، جنة بكل معنى الكلمة.",
         _d(2025, 9, 4)),
        ("Karim S.", 4.0, 4, CrowdLevel.BUSY, 4,
         "Great cabanas and fresh fish. Parking gets tricky after noon.",
         "الأكواخ حلوة والسمك طازج. الباركينغ بيصير صعب بعد الضهر.",
         _d(2025, 6, 28)),
        ("Joelle A.", 4.5, 5, CrowdLevel.QUIET, 5,
         "Early May swim, beach almost empty and spotless.",
         "سباحة أول أيار، الشط شبه فاضي ونظيف لأبعد حد.",
         _d(2026, 5, 9)),
    ],
    "ramlet-el-bayda": [
        ("Omar Z.", 3.5, 3, CrowdLevel.PACKED, 3,
         "Crowded and not the cleanest, but it is free and it is Beirut.",
         "مزحوم ومش أنظف شي، بس مجاني وهيدي بيروت.",
         _d(2025, 7, 27)),
        ("Lina K.", 3.0, 2, CrowdLevel.BUSY, 3,
         "Needs more care from the municipality. Sunset still beautiful.",
         "بحاجة اهتمام أكتر من البلدية. الغروب بيبقى حلو.",
         _d(2025, 8, 16)),
        ("Tarek M.", 4.0, 3, CrowdLevel.MODERATE, 4,
         "Morning swims here before work are a Beirut ritual.",
         "السباحة الصبح هون قبل الشغل طقس بيروتي أصيل.",
         _d(2025, 9, 23)),
        ("Dana B.", 3.5, 3, CrowdLevel.BUSY, 3,
         "Lively atmosphere, vendors everywhere, water okay near the rocks.",
         "أجواء حيوية وباعة بكل مكان، المي ماشي الحال قرب الصخر.",
         _d(2026, 5, 17)),
    ],
    "batroun-white-beach": [
        ("Elie R.", 4.5, 4, CrowdLevel.BUSY, 5,
         "Crystal water and lemonade two minutes away. Classic Batroun.",
         "مياه كريستال والليموناضة على دقيقتين. بترون كلاسيك.",
         _d(2025, 7, 12)),
        ("Nour S.", 4.0, 4, CrowdLevel.MODERATE, 4,
         "Pebbles, not sand, so bring water shoes. Otherwise perfect.",
         "حصى مش رمل، فخود معك حذاء مي. غير هيك كامل مكمّل.",
         _d(2025, 8, 3)),
        ("Charbel K.", 5.0, 5, CrowdLevel.QUIET, 5,
         "September swim with the bay to ourselves. Magic.",
         "سباحة بأيلول والخليج كلو إلنا. سحر.",
         _d(2025, 9, 11)),
        ("Yasmina D.", 4.0, 4, CrowdLevel.BUSY, 4,
         "Gets packed by noon on Saturdays, go early.",
         "بيصير مليان عالضهر أيام السبت، روحوا بكير.",
         _d(2026, 5, 23)),
    ],
    "anfeh-tahet-el-rih": [
        ("Georges N.", 5.0, 5, CrowdLevel.MODERATE, 5,
         "The white huts and blue water feel like Greece without the flight.",
         "الأكواخ البيضا والمي الزرقا بتحسّك باليونان بلا طيارة.",
         _d(2025, 7, 5)),
        ("Hala W.", 4.5, 4, CrowdLevel.BUSY, 5,
         "Amazing mezze above the rocks. Ladders into deep clear water.",
         "مازة خرافية فوق الصخر. سلالم عالمي العميقة الصافية.",
         _d(2025, 8, 24)),
        ("Rami K.", 4.0, 4, CrowdLevel.QUIET, 4,
         "Quiet in June, salt flats glowing at sunset.",
         "هادي بحزيران، والملّاحات بتلمع وقت الغروب.",
         _d(2025, 6, 14)),
    ],
    "jiyeh-beach": [
        ("Samer T.", 4.0, 4, CrowdLevel.BUSY, 4,
         "Real sand, warm water, good resort food. Pricey on weekends.",
         "رمل حقيقي ومي دافية وأكل منيح بالمنتجع. غالي ويكند.",
         _d(2025, 7, 26)),
        ("Mira A.", 4.5, 5, CrowdLevel.MODERATE, 4,
         "Spent the whole day on the volleyball court. Great vibe.",
         "قضّينا النهار كلو عملعب الطائرة. جو رائع.",
         _d(2025, 9, 6)),
        ("Bilal H.", 3.5, 3, CrowdLevel.PACKED, 3,
         "August Sunday was overwhelming, music too loud for kids.",
         "أحد آب كان فوق طاقتنا، والموسيقى عالية عالولاد.",
         _d(2025, 8, 17)),
    ],
    "naqoura-beach": [
        ("Zeinab M.", 5.0, 5, CrowdLevel.EMPTY, 5,
         "Snorkeled the caves alone all morning. Unreal clarity.",
         "غطست عالكهوف لحالي كل الصبح. صفاء ما بيتصدّق.",
         _d(2025, 6, 21)),
        ("Tony F.", 4.5, 5, CrowdLevel.QUIET, 5,
         "Long drive but the white cliffs are worth every minute.",
         "الطريق طويلة بس الصخور البيضا بتسوى كل دقيقة.",
         _d(2025, 9, 13)),
        ("Farah J.", 4.5, 4, CrowdLevel.QUIET, 5,
         "Cleanest water I have seen in Lebanon. Bring your own shade.",
         "أنظف مي شفتها بلبنان. خود معك شمسيتك.",
         _d(2026, 5, 30)),
    ],
    "byblos-public-beach": [
        ("Carla E.", 4.0, 4, CrowdLevel.BUSY, 4,
         "Swim, then dinner in the old souk. Perfect Byblos day.",
         "سباحة وبعدا عشا بالسوق القديم. نهار جبيلي مثالي.",
         _d(2025, 7, 20)),
        ("Marwan D.", 4.5, 4, CrowdLevel.MODERATE, 4,
         "Lifeguard on duty and calm water, easy with the kids.",
         "منقذ موجود والمي هادية، مريح مع الولاد.",
         _d(2025, 8, 31)),
        ("Aya S.", 3.5, 3, CrowdLevel.PACKED, 3,
         "Too crowded mid-August, sand could be cleaner.",
         "كتير مزحوم نص آب، والرمل بدو تنظيف أحسن.",
         _d(2025, 8, 15)),
    ],
    "damour-beach": [
        ("Hadi C.", 4.0, 3, CrowdLevel.QUIET, 4,
         "Wild and wide, surfed small waves in April.",
         "برّي وواسع، ركبت موج خفيف بنيسان.",
         _d(2026, 4, 8)),
        ("Reem N.", 4.5, 4, CrowdLevel.MODERATE, 4,
         "Family picnic under the banana trees, kids loved the sand bars.",
         "نزهة عيلة تحت شجر الموز، الولاد انبسطوا عجزر الرمل.",
         _d(2025, 7, 13)),
    ],
    "jounieh-bay": [
        ("Nadine B.", 4.0, 4, CrowdLevel.BUSY, 3,
         "Resort day with the Téléférique ride after. The bay view never gets old.",
         "نهار منتجع وبعدو تلفريك. إطلالة الخليج ما بتقدم بتشيخ.",
         _d(2025, 8, 9)),
        ("Fadi G.", 3.5, 3, CrowdLevel.PACKED, 3,
         "Jet skis everywhere in July, not for quiet swimmers.",
         "جت سكي بكل مكان بتموز، مش للي بدو سباحة هادية.",
         _d(2025, 7, 6)),
        ("Cynthia R.", 4.5, 4, CrowdLevel.MODERATE, 4,
         "Evening swim with the mountain lights coming on. Beautiful.",
         "سباحة مسائية وضو الجبل عم يولّع. حلو كتير.",
         _d(2025, 9, 20)),
    ],
    "saida-corniche": [
        ("Ali Q.", 3.5, 3, CrowdLevel.BUSY, 3,
         "Swimming with the Sea Castle in front of you is special.",
         "السباحة وقلعة البحر قبالك شي مميز.",
         _d(2025, 7, 18)),
        ("Rola Z.", 4.0, 3, CrowdLevel.MODERATE, 3,
         "Best after sunset with corn and kaak from the carts.",
         "أحلى شي بعد الغروب مع ذرة وكعك من العربات.",
         _d(2025, 6, 27)),
    ],
    "palm-islands-tripoli": [
        ("Wissam K.", 5.0, 5, CrowdLevel.MODERATE, 5,
         "The boat ride from El Mina plus turquoise shallows — a must once a summer.",
         "ركوب المركب من المينا مع المي الفيروزية — تجربة لازم تنعمل كل صيف.",
         _d(2025, 7, 30)),
        ("Tala B.", 4.5, 5, CrowdLevel.QUIET, 5,
         "Saw turtle tracks on the sand. Take cash for the boat.",
         "شفنا آثار سلاحف عالرمل. خودوا كاش للمركب.",
         _d(2025, 6, 22)),
        ("Khaled O.", 4.0, 4, CrowdLevel.BUSY, 4,
         "August weekend boats were full, go on a weekday.",
         "مراكب ويكند آب كانت مليانة، روحوا يوم أسبوع.",
         _d(2025, 8, 23)),
    ],
    "chekka-beach": [
        ("Sara Y.", 4.0, 4, CrowdLevel.MODERATE, 4,
         "Shallow for ages, perfect for my two kids.",
         "ضحل لمسافة طويلة، مثالي لولادي التنين.",
         _d(2025, 8, 2)),
        ("Abbas L.", 3.5, 3, CrowdLevel.BUSY, 3,
         "Good coffee on the sand but weekends get loud.",
         "قهوة طيبة عالرمل بس الويكند بيصير صوت عالي.",
         _d(2025, 7, 11)),
    ],
    "mansouri-turtle-beach": [
        ("Layal H.", 5.0, 5, CrowdLevel.EMPTY, 5,
         "Watched hatchlings reach the sea at dawn. Unforgettable.",
         "تفرّجنا عصغار السلاحف عم يوصلوا عالبحر مع الفجر. ما بينتسى.",
         _d(2025, 8, 20)),
        ("Jad P.", 4.5, 4, CrowdLevel.QUIET, 5,
         "Quiet, clean, and the Orange House volunteers are lovely.",
         "هادي ونظيف، ومتطوعين البيت البرتقالي قمة اللطف.",
         _d(2025, 6, 29)),
    ],
    "rmeileh-beach": [
        ("Maroun S.", 4.0, 4, CrowdLevel.BUSY, 4,
         "Soft sand and good music. Sunbeds fill up fast on Saturdays.",
         "رمل ناعم وموسيقى حلوة. الكراسي بتمتلئ بسرعة أيام السبت.",
         _d(2025, 7, 5)),
        ("Nada F.", 3.0, 3, CrowdLevel.PACKED, 3,
         "Too packed during the beach party, could not find a spot.",
         "كتير مزحوم وقت الحفلة، ما لقينا محل.",
         _d(2025, 8, 30)),
    ],
}


# ---------------------------------------------------------------------------
# Seeding
# ---------------------------------------------------------------------------


def main() -> None:
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        existing = db.query(Beach).count()
        if existing > 0:
            print(
                f"Database already seeded ({existing} beaches found). "
                "Nothing to do."
            )
            return

        # Naive UTC (datetime.datetime.utcnow is deprecated on Python 3.12+).
        now = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
        beaches_by_slug: dict[str, Beach] = {}

        # 1) Beaches + amenity rows
        for entry in BEACHES:
            beach = Beach(
                name_en=entry["name_en"],
                name_ar=entry["name_ar"],
                region=entry["region"],
                description_en=entry["description_en"],
                description_ar=entry["description_ar"],
                latitude=entry["latitude"],
                longitude=entry["longitude"],
                cover_image_url=_cover(entry["slug"]),
                entrance_fee=entry["entrance_fee"],
                is_public=entry["is_public"],
                created_at=now,
            )
            beach.amenities = Amenity(**entry["amenities"])
            db.add(beach)
            beaches_by_slug[entry["slug"]] = beach

        db.flush()  # assign beach ids

        # 2) Reviews
        total_reviews = 0
        for slug, review_rows in REVIEWS.items():
            beach = beaches_by_slug[slug]
            for (
                display_name,
                overall_rating,
                cleanliness_score,
                crowd_level,
                water_quality,
                comment_en,
                comment_ar,
                visit_date,
            ) in review_rows:
                review = Review(
                    beach_id=beach.id,
                    display_name=display_name,
                    overall_rating=overall_rating,
                    cleanliness_score=cleanliness_score,
                    crowd_level=crowd_level,
                    water_quality=water_quality,
                    comment_en=comment_en,
                    comment_ar=comment_ar,
                    visit_date=visit_date,
                    # Submitted shortly after the visit, so ordering is sane.
                    created_at=datetime.datetime.combine(
                        visit_date, datetime.time(18, 30)
                    )
                    + datetime.timedelta(days=1),
                )
                db.add(review)
                total_reviews += 1

        db.flush()

        # 3) BeachStats for EVERY beach (zeros/None when unreviewed)
        for slug, beach in beaches_by_slug.items():
            review_rows = REVIEWS.get(slug, [])
            if review_rows:
                ratings = [row[1] for row in review_rows]
                cleanliness = [row[2] for row in review_rows]
                crowds = [row[3] for row in review_rows]
                water = [row[4] for row in review_rows]
                stats = BeachStats(
                    beach_id=beach.id,
                    avg_overall_rating=round(sum(ratings) / len(ratings), 2),
                    avg_cleanliness_score=round(
                        sum(cleanliness) / len(cleanliness), 2
                    ),
                    avg_water_quality=round(sum(water) / len(water), 2),
                    most_common_crowd_level=_most_common_crowd(crowds),
                    total_reviews=len(review_rows),
                    last_updated=now,
                )
            else:
                stats = BeachStats(
                    beach_id=beach.id,
                    avg_overall_rating=None,
                    avg_cleanliness_score=None,
                    avg_water_quality=None,
                    most_common_crowd_level=None,
                    total_reviews=0,
                    last_updated=now,
                )
            db.add(stats)

        db.commit()

        # 4) Summary (kept ASCII-only so it prints cleanly on any console)
        region_counts = Counter(entry["region"] for entry in BEACHES)
        reviewed_beaches = len(REVIEWS)
        print("Shate2na seed complete.")
        print(f"  Beaches:       {len(BEACHES)}")
        print(f"    North:         {region_counts[Region.NORTH]}")
        print(f"    Mount Lebanon: {region_counts[Region.MOUNT_LEBANON]}")
        print(f"    Beirut:        {region_counts[Region.BEIRUT]}")
        print(f"    South:         {region_counts[Region.SOUTH]}")
        print(f"  Amenity rows:  {len(BEACHES)}")
        print(f"  Reviews:       {total_reviews} across {reviewed_beaches} beaches")
        print(f"  Stats rows:    {len(BEACHES)} (one per beach)")
    finally:
        db.close()


if __name__ == "__main__":
    main()
