"""Lets Arabic food names reach the English food table ("فراخ مشوية")."""

import re

_ARABIC_WORD = re.compile(r"[\u0621-\u064A\u064B-\u0652]+")
_DIACRITICS = re.compile(r"[\u0640\u064B-\u0652]")
_LETTERS = str.maketrans({"أ": "ا", "إ": "ا", "آ": "ا", "ى": "ي", "ة": "ه", "ؤ": "و", "ئ": "ي"})

# English word(s) -> the ways Egyptians write them.
_WORDS = {
    # Dishes
    "koshari": "كشري كشرى",
    "foul": "فول",
    "medames": "مدمس",
    "taameya": "طعمية طعميه فلافل",
    "molokhia": "ملوخية",
    "mahshi": "محشي محشى",
    "grape leaves": "عنب",
    "bechamel": "بشاميل",
    "fattah": "فتة",
    "hawawshi": "حواوشي",
    "shakshuka": "شكشوكة",
    "moussaka": "مسقعة",
    "bamia": "بامية",
    "kofta": "كفتة",
    "kebda": "كبدة",
    "bessara": "بصارة",
    "tehina": "طحينة",
    "baladi": "بلدي",
    "feteer": "فطير",
    "basbousa": "بسبوسة",
    "konafa": "كنافة",
    "om ali": "علي",
    "vermicelli": "شعرية",
    "shawarma": "شاورما",
    # Staples
    "rice": "رز ارز",
    "baladi bread": "عيش رغيف",
    "bread": "خبز",
    "pasta": "مكرونة معكرونة",
    "oats": "شوفان",
    "flour": "دقيق",
    "corn": "ذرة",
    "potatoes": "بطاطس بطاطا",
    "pizza": "بيتزا",
    "burger": "برجر",
    "soup": "شوربة",
    "salad": "سلطة",
    # Protein
    "chicken": "فراخ دجاج فرخة",
    "breast": "صدر صدور",
    "thigh": "ورك وراك",
    "beef": "لحمة لحم بقري",
    "ground": "مفروم مفرومة",
    "turkey": "رومي",
    "fish": "سمك",
    "tilapia": "بلطي",
    "tuna": "تونة",
    "salmon": "سلمون",
    "shrimp": "جمبري",
    "egg": "بيض بيضة",
    "lentils": "عدس",
    "chickpeas": "حمص",
    "beans": "فاصوليا لوبيا",
    # Dairy and fats
    "milk": "لبن حليب",
    "yogurt": "زبادي",
    "cheese": "جبنة جبن",
    "feta": "فيتا",
    "butter": "زبدة",
    "ghee": "سمنة",
    "cream": "قشطة كريمة",
    "oil": "زيت",
    "olive": "زيتون",
    # Vegetables and fruit
    "tomatoes": "طماطم",
    "cucumber": "خيار",
    "onions": "بصل",
    "garlic": "ثوم توم",
    "carrots": "جزر",
    "eggplant": "باذنجان بتنجان",
    "zucchini": "كوسة",
    "spinach": "سبانخ",
    "lettuce": "خس",
    "cabbage": "كرنب",
    "peas": "بسلة",
    "peppers": "فلفل",
    "banana": "موز",
    "apple": "تفاح تفاحة",
    "orange": "برتقال برتقالة",
    "mango": "مانجو مانجا",
    "watermelon": "بطيخ",
    "strawberries": "فراولة",
    "grapes": "عنبة",
    "dates": "بلح تمر",
    "guava": "جوافة",
    "figs": "تين",
    "pomegranate": "رمان",
    "lemon": "ليمون",
    # Snacks and drinks
    "honey": "عسل",
    "sugar": "سكر",
    "chocolate": "شوكولاتة شيكولاتة",
    "biscuits": "بسكويت",
    "chips": "شيبسي",
    "almonds": "لوز",
    "walnuts": "جوز",
    "peanuts": "سوداني",
    "coffee": "قهوة",
    "tea": "شاي",
    "juice": "عصير",
    # Preparation
    "boiled": "مسلوق مسلوقة",
    "grilled": "مشوي مشوية",
    "fried": "مقلي مقلية محمر محمرة",
    "roasted": "محمص",
    "cooked": "مطبوخ مطبوخة",
}


def _fold(word: str) -> str:
    """Drop spelling differences: diacritics, hamza, final ة/ه and ى/ي, and "ال"."""
    word = _DIACRITICS.sub("", word).translate(_LETTERS)
    return word[2:] if word.startswith("ال") and len(word) > 4 else word


_TRANSLATIONS = {
    _fold(word): english for english, words in _WORDS.items() for word in words.split()
}


def translate(text: str) -> str:
    """Replace known Arabic words with English ones and drop the others."""
    return _ARABIC_WORD.sub(lambda m: f" {_TRANSLATIONS.get(_fold(m.group()), '')} ", text)
